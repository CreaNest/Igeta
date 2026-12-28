// 保護の重なりを源ごとに読み、迂回と必須の検査だけを判定する。警告は既存の 4 項目の成否と分けるため。

import { callApi } from './GhApi.js';
import type { ApiOutcome, GhRunner } from './GhApi.js';

type JsonObject = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value);
const isUnknownArray = (value: unknown): value is readonly unknown[] => Array.isArray(value);

export interface ExtraItem {
  readonly label: string;
  readonly state: 'ok' | 'missing' | 'unknown';
  readonly detail: string;
}

type Requirement = 'pullRequest' | 'ownerReview' | 'dismissStale';

type Requirements = Readonly<Record<Requirement, boolean>>;

type BypassAssessment =
  | { readonly kind: 'no-bypass' }
  | { readonly kind: 'bypass'; readonly reasons: readonly string[] }
  | { readonly kind: 'unknown'; readonly reason: string };

interface Source {
  readonly name: string;
  readonly requires: Requirements;
  readonly bypass: BypassAssessment;
}

interface UnreadableSetting {
  readonly name: string;
  readonly reason: string;
}

interface SourcesRead {
  readonly sources: readonly Source[];
  readonly unreadable: readonly UnreadableSetting[];
}

const emptyRead: SourcesRead = { sources: [], unreadable: [] };
const REQUIREMENTS: readonly Requirement[] = ['pullRequest', 'ownerReview', 'dismissStale'];

const unique = (values: readonly string[]): string[] => [...new Set(values)];
const requiresAny = (source: Source): boolean => REQUIREMENTS.some((requirement) => source.requires[requirement]);

function classicFailureReason(outcome: ApiOutcome): string {
  if (outcome.kind === 'not-found') return 'ブランチ保護の問い合わせが 404 Not Found';
  if (outcome.kind === 'failed') return outcome.reason;
  return 'ブランチ保護の応答がオブジェクトでない';
}

function readClassicSource(outcome: ApiOutcome): SourcesRead {
  // 保護が無い契約・無いブランチは、読めないのではなく源が無い
  if (outcome.kind === 'not-protected' || outcome.kind === 'unavailable') return emptyRead;
  if (outcome.kind !== 'body') return { sources: [], unreadable: [{ name: 'ブランチ保護', reason: classicFailureReason(outcome) }] };
  const body = outcome.body;
  if (!isObject(body)) return { sources: [], unreadable: [{ name: 'ブランチ保護', reason: 'ブランチ保護の応答がオブジェクトでない' }] };

  const reviews = body['required_pull_request_reviews'];
  const requires: Requirements = {
    pullRequest: isObject(reviews),
    ownerReview: isObject(reviews) && reviews['require_code_owner_reviews'] === true,
    dismissStale: isObject(reviews) && reviews['dismiss_stale_reviews'] === true,
  };

  const reasons: string[] = [];
  const enforceAdmins = body['enforce_admins'];
  if (!(isObject(enforceAdmins) && enforceAdmins['enabled'] === true)) {
    reasons.push('ブランチ保護: 管理者に適用しない (enforce_admins が無効)');
  }
  let allowanceCount = 0;
  const allowances = isObject(reviews) ? reviews['bypass_pull_request_allowances'] : undefined;
  if (isObject(allowances)) {
    for (const key of ['users', 'teams', 'apps'] as const) {
      const actors = allowances[key];
      if (isUnknownArray(actors)) allowanceCount += actors.length;
    }
  }
  if (allowanceCount > 0) reasons.push(`ブランチ保護: PR の必須を迂回できる人・team・app が ${allowanceCount} 件`);

  return {
    sources: [
      {
        name: 'ブランチ保護',
        requires,
        bypass: reasons.length === 0 ? { kind: 'no-bypass' } : { kind: 'bypass', reasons },
      },
    ],
    unreadable: [],
  };
}

interface PullRequestGroup {
  readonly id: number | undefined;
  readonly rules: JsonObject[];
}

function groupPullRequestRules(rules: readonly unknown[]): readonly PullRequestGroup[] {
  const groups = new Map<string, PullRequestGroup>();
  for (const rule of rules) {
    if (!isObject(rule) || rule['type'] !== 'pull_request') continue;
    const id = rule['ruleset_id'];
    const numericId = typeof id === 'number' ? id : undefined;
    const key = numericId === undefined ? 'invalid' : String(numericId);
    let group = groups.get(key);
    if (group === undefined) {
      group = { id: numericId, rules: [] };
      groups.set(key, group);
    }
    group.rules.push(rule);
  }
  return [...groups.values()];
}

function groupRequirements(group: PullRequestGroup): Requirements {
  let ownerReview = false;
  let dismissStale = false;
  for (const rule of group.rules) {
    const parameters = rule['parameters'];
    if (!isObject(parameters)) continue;
    ownerReview ||= parameters['require_code_owner_review'] === true;
    dismissStale ||= parameters['dismiss_stale_reviews_on_push'] === true;
  }
  return { pullRequest: true, ownerReview, dismissStale };
}

function rulesetQueryFailure(outcome: ApiOutcome): string {
  if (outcome.kind === 'not-found' || outcome.kind === 'not-protected') return 'ruleset の問い合わせが 404';
  if (outcome.kind === 'unavailable') return `この契約では使えない (GitHub: ${outcome.message})`;
  if (outcome.kind === 'failed') return outcome.reason;
  return 'ruleset の応答がオブジェクトでない';
}

function readRulesetSource(run: GhRunner, cwd: string, group: PullRequestGroup): Source {
  const requires = groupRequirements(group);
  if (group.id === undefined) {
    return { name: 'ruleset', requires, bypass: { kind: 'unknown', reason: 'ruleset: ruleset_id が数でない' } };
  }

  const outcome = callApi(run, cwd, `repos/{owner}/{repo}/rulesets/${group.id}`);
  const name = `ruleset ${group.id}`;
  // 規則は既に効いているので、詳細だけが取れない時は、契約の理由でも源を無かったことにしない
  if (outcome.kind !== 'body') {
    return { name, requires, bypass: { kind: 'unknown', reason: `${name}: ${rulesetQueryFailure(outcome)}` } };
  }
  const body = outcome.body;
  if (!isObject(body)) {
    return { name, requires, bypass: { kind: 'unknown', reason: `${name}: ruleset の応答がオブジェクトでない` } };
  }
  const actors = body['bypass_actors'];
  if (!isUnknownArray(actors)) {
    return {
      name,
      requires,
      bypass: { kind: 'unknown', reason: `${name}: bypass_actors が返らない (ruleset への書き込み権限が要る)` },
    };
  }
  if (actors.length === 0) return { name, requires, bypass: { kind: 'no-bypass' } };

  const actorTypes: string[] = [];
  for (const actor of actors) {
    if (!isObject(actor)) continue;
    const type = actor['actor_type'];
    if (typeof type === 'string' && !actorTypes.includes(type)) actorTypes.push(type);
  }
  const types = actorTypes.length === 0 ? '' : ` (${actorTypes.join('・')})`;
  return {
    name,
    requires,
    bypass: { kind: 'bypass', reasons: [`${name}: 迂回できる相手が ${actors.length} 件${types}`] },
  };
}

function rulesFailureReason(outcome: ApiOutcome): string {
  if (outcome.kind === 'not-protected' || outcome.kind === 'not-found') return 'ruleset の問い合わせが 404';
  if (outcome.kind === 'failed') return outcome.reason;
  return 'ruleset の応答が配列でない';
}

function readRulesetSources(run: GhRunner, cwd: string, outcome: ApiOutcome): SourcesRead {
  // 契約で使えない ruleset は源が無いものとして数える
  if (outcome.kind === 'unavailable') return emptyRead;
  if (outcome.kind !== 'body') return { sources: [], unreadable: [{ name: 'ruleset', reason: rulesFailureReason(outcome) }] };
  const body = outcome.body;
  if (!isUnknownArray(body)) return { sources: [], unreadable: [{ name: 'ruleset', reason: 'ruleset の応答が配列でない' }] };
  return { sources: groupPullRequestRules(body).map((group) => readRulesetSource(run, cwd, group)), unreadable: [] };
}

function bypassItem(sources: readonly Source[], unreadable: readonly UnreadableSetting[]): ExtraItem {
  const label = '迂回を認めていない (管理者を含む)';
  const active = sources.filter(requiresAny);
  if (active.length === 0) {
    if (unreadable.length > 0) {
      return { label, state: 'unknown', detail: unique(unreadable.map(({ name, reason }) => `${name}: ${reason}`)).join(' / ') };
    }
    return { label, state: 'missing', detail: '迂回を止める設定が無い' };
  }

  const missingRequirements: Requirement[] = [];
  const unknownRequirements: Requirement[] = [];
  for (const requirement of REQUIREMENTS) {
    const requiring = active.filter((source) => source.requires[requirement]);
    if (requiring.some((source) => source.bypass.kind === 'no-bypass')) continue;
    if (unreadable.length > 0 || requiring.some((source) => source.bypass.kind === 'unknown')) unknownRequirements.push(requirement);
    else if (requiring.length > 0) missingRequirements.push(requirement);
  }

  if (missingRequirements.length > 0) {
    const reasons = active
      .filter((source) => source.bypass.kind === 'bypass' && missingRequirements.some((requirement) => source.requires[requirement]))
      .flatMap((source) => (source.bypass.kind === 'bypass' ? source.bypass.reasons : []));
    return { label, state: 'missing', detail: unique(reasons).join(' / ') || '迂回を止める設定が無い' };
  }
  if (unknownRequirements.length > 0) {
    const sourceReasons = active
      .filter((source) => source.bypass.kind === 'unknown' && unknownRequirements.some((requirement) => source.requires[requirement]))
      .map((source) => (source.bypass.kind === 'unknown' ? source.bypass.reason : ''));
    const reasons = [...unreadable.map(({ name, reason }) => `${name}: ${reason}`), ...sourceReasons].filter((reason) => reason !== '');
    return { label, state: 'unknown', detail: unique(reasons).join(' / ') || '読めない' };
  }

  const names = unique(active.filter((source) => source.bypass.kind === 'no-bypass').map((source) => source.name));
  return { label, state: 'ok', detail: names.join('・') };
}

interface ChecksSetting {
  readonly name: 'ブランチ保護' | 'ruleset';
  readonly state: 'satisfied' | 'unsatisfied' | 'unreadable';
  readonly detail: string;
}

function classicChecks(outcome: ApiOutcome): ChecksSetting {
  const name = 'ブランチ保護' as const;
  if (outcome.kind === 'not-protected') return { name, state: 'unsatisfied', detail: 'なし' };
  if (outcome.kind === 'unavailable') return { name, state: 'unsatisfied', detail: `この契約では使えない (GitHub: ${outcome.message})` };
  if (outcome.kind !== 'body') return { name, state: 'unreadable', detail: `読めない (${classicFailureReason(outcome)})` };
  const body = outcome.body;
  if (!isObject(body)) return { name, state: 'unreadable', detail: '読めない (ブランチ保護の応答がオブジェクトでない)' };
  const statusChecks = body['required_status_checks'];
  const contexts = isObject(statusChecks) ? statusChecks['contexts'] : undefined;
  const checks = isObject(statusChecks) ? statusChecks['checks'] : undefined;
  const satisfied = isObject(statusChecks) && ((isUnknownArray(contexts) && contexts.length > 0) || (isUnknownArray(checks) && checks.length > 0));
  return satisfied
    ? { name, state: 'satisfied', detail: '必須の検査がある' }
    : { name, state: 'unsatisfied', detail: 'この項目を要求していない' };
}

function rulesetChecks(outcome: ApiOutcome): ChecksSetting {
  const name = 'ruleset' as const;
  if (outcome.kind === 'unavailable') return { name, state: 'unsatisfied', detail: `この契約では使えない (GitHub: ${outcome.message})` };
  if (outcome.kind !== 'body') return { name, state: 'unreadable', detail: `読めない (${rulesFailureReason(outcome)})` };
  const body = outcome.body;
  if (!isUnknownArray(body)) return { name, state: 'unreadable', detail: '読めない (ruleset の応答が配列でない)' };
  const satisfied = body.some((rule) => {
    if (!isObject(rule) || rule['type'] !== 'required_status_checks') return false;
    const parameters = rule['parameters'];
    if (!isObject(parameters)) return false;
    const required = parameters['required_status_checks'];
    return isUnknownArray(required) && required.length > 0;
  });
  return satisfied
    ? { name, state: 'satisfied', detail: '必須の検査がある' }
    : { name, state: 'unsatisfied', detail: body.length === 0 ? 'なし' : 'この項目を要求していない' };
}

function checksItem(classicOutcome: ApiOutcome, rulesOutcome: ApiOutcome): ExtraItem {
  const label = '検査の成功が必須';
  const settings = [classicChecks(classicOutcome), rulesetChecks(rulesOutcome)];
  const satisfied = settings.filter((setting) => setting.state === 'satisfied').map((setting) => setting.name);
  if (satisfied.length > 0) return { label, state: 'ok', detail: satisfied.join('・') };
  const detail = settings.map((setting) => `${setting.name}: ${setting.detail}`).join(' / ');
  const state = settings.some((setting) => setting.state === 'unreadable') ? 'unknown' : 'missing';
  return { label, state, detail };
}

/** 迂回は branch rules だけでは分からないので、必要な ruleset の詳細を id ごとに 1 回読む。 */
export function readBypassAndChecks(
  run: GhRunner,
  cwd: string,
  classicOutcome: ApiOutcome,
  rulesOutcome: ApiOutcome,
): readonly ExtraItem[] {
  const classic = readClassicSource(classicOutcome);
  const rulesets = readRulesetSources(run, cwd, rulesOutcome);
  const sources = [...classic.sources, ...rulesets.sources];
  const unreadable = [...classic.unreadable, ...rulesets.unreadable];
  return [bypassItem(sources, unreadable), checksItem(classicOutcome, rulesOutcome)];
}
