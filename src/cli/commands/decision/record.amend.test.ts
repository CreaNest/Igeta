// node --test dist/cli/commands/decision/record.amend.test.js
// 改訂待ち (awaiting) を挟む decision-amend と、重なった未承認の改訂の拒否 (TST-113・114・116〜118・329・330・332〜337)。
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkIndexMarks, editFrontmatter, parseHistory } from '#decision/core';
import { DocGraphCheck } from '#checks/DocGraphCheck.js';
import { run, hasRule } from '#checks/DecisionStatusCheck.test-support.js';
import { APPROVER, DECISIONS, disposeAllRepos } from '#core/decision/decision.test-support.js';
import type { TestRepo } from '#core/decision/decision.test-support.js';
import { adrText, landAccepted, pullUrl } from '#core/decision/adr.test-support.js';
import { IGETA_ROOT } from '#core/Paths.js';
import { ExitCode } from '#core/ExitCode.js';
import { fixturePort, unavailablePort } from './port.test-support.js';
import { collectPending } from './pending.js';
import { recordDecision } from './record.js';
import { OTHER, newRepo, request, status } from './record.test-support.js';

after(disposeAllRepos);

interface PendingSeed {
  readonly repo: TestRepo;
  readonly path: string;
  readonly sha: string;
}

/** 承認済みの ADR を置き、印つきの本文変更 1 件を commit する。sha はその変更の commit */
function seedAmendmentPending(body = '決定の本文。', changedBody = '改訂した本文。'): PendingSeed {
  const repo = newRepo();
  const landed = landAccepted(repo, { number: '0001', slug: 'a', body });
  const pendingText = editFrontmatter(repo.read(landed.path).replace(body, changedBody), { awaiting: APPROVER.name });
  repo.write(landed.path, pendingText);
  const sha = repo.commit('ADR-0001 の本文を直す (#8)', '2026-10-20T09:00:00Z');
  return { repo, path: landed.path, sha };
}

const mergedAmendmentPort = (sha: string) => fixturePort({ pulls: { 8: { state: 'merged', author: 'ai', mergedBy: APPROVER.github, mergeCommit: sha, mergedAt: '2026-10-21' } }, commits: { 8: [sha] } });

const FIRST_LINE = '1 行目の決定。';
const SECOND_LINE = '2 行目の決定。';

/** 承認済みの ADR (本文 2 行) を置く。edit は、今の本文の 1 か所を変えて印を付けた文書を書く */
function seedAccepted(): { repo: TestRepo; path: string; edit: (from: string, to: string) => void } {
  const repo = newRepo();
  const { path } = landAccepted(repo, { number: '0001', slug: 'a', body: `${FIRST_LINE}\n\n間を空ける行。\n\n${SECOND_LINE}` });
  const edit = (from: string, to: string): void => repo.write(path, editFrontmatter(repo.read(path).replace(from, to), { awaiting: APPROVER.name }));
  return { repo, path, edit };
}

/** PR #9 (approver が merge 済み) を根拠に decision-amend を実行する */
const amendByPull9 = (repo: TestRepo, mergeCommit: string, commits: readonly string[]) =>
  recordDecision(request(repo, fixturePort({ pulls: { 9: { state: 'merged', author: 'ai', mergedBy: APPROVER.github, mergeCommit, mergedAt: '2026-10-21' } }, commits: { 9: commits } }), { verb: 'amend', target: '0001', evidence: pullUrl(9) }));

type RebaseStep = 'adr-1' | 'adr-2' | 'other';

/** PR の branch に steps の順で commit し、main へ rebase merge した形 (1 本ずつ別の sha で載せる) を作る */
function rebaseMerge(steps: readonly RebaseStep[]): { repo: TestRepo; path: string; mergeCommit: string; commits: readonly string[] } {
  const { repo, path, edit } = seedAccepted();
  repo.git('checkout', '-q', '-b', 'topic');
  const commits = steps.map((step) => {
    if (step === 'other') repo.write('src/other.ts', '// 別の変更\n');
    else if (step === 'adr-1') edit(FIRST_LINE, '1 行目を改訂。');
    else edit(SECOND_LINE, '2 行目を改訂。');
    return repo.commit(step);
  });
  repo.git('checkout', '-q', 'main');
  // main を先に進め、載せ直した commit の sha を branch と別にする
  repo.write('src/main.ts', '// main の変更\n');
  repo.commit('main の変更');
  repo.git('cherry-pick', ...commits);
  return { repo, path, mergeCommit: repo.git('rev-parse', 'HEAD').trim(), commits };
}

describe('decision-amend: 改訂待ち', () => {
  it('[TST-113] 承認済みの本文を直して awaiting を足した PR は、違反 0・改訂待ちの警告 1 件', () => {
    const repo = newRepo();
    const landed = landAccepted(repo, { number: '0001', slug: 'a' });
    repo.git('branch', 'base');
    const text = repo.read(landed.path);
    repo.write(landed.path, editFrontmatter(text.replace('決定の本文。', '決定の本文を 1 行直した。'), { awaiting: APPROVER.name }));
    repo.commit('ADR-0001 の本文を直す (#8)');
    const result = run(repo, 'base');
    assert.deepEqual(result.messages, [], result.messages.join('\n'));
    assert.equal(result.warnings.filter((warning) => warning.includes('改訂待ち')).length, 1, result.warnings.join('\n'));
  });

  it('[TST-114] merge 後に decision-amend で記録すると、status: amended・改訂の行が増え、awaiting と警告が消える', async () => {
    const { repo, path, sha } = seedAmendmentPending();
    const beforeRecord = run(repo, sha);
    assert.deepEqual(beforeRecord.messages, [], beforeRecord.messages.join('\n'));
    const outcome = await recordDecision(request(repo, mergedAmendmentPort(sha), { verb: 'amend', target: '0001', evidence: pullUrl(8) }));
    assert.equal(outcome.exitCode, ExitCode.Ok, outcome.lines.join('\n'));
    const text = repo.read(path);
    assert.match(text, /^status: amended$/m);
    assert.doesNotMatch(text, /^awaiting:/m);
    const rows = parseHistory(text.split('\n')).rows;
    assert.deepEqual(rows.map((row) => row.event), ['承認', '改訂']);
    assert.notEqual(rows[0]?.fingerprint, rows[1]?.fingerprint);
    repo.commit('ADR-0001 の改訂を記録');
    const afterRecord = run(repo, sha);
    assert.deepEqual(afterRecord.messages, [], afterRecord.messages.join('\n'));
    assert.deepEqual(afterRecord.warnings, [], afterRecord.warnings.join('\n'));
  });

  it('[TST-116] 改訂待ちは索引に「✅ 承認済 (改訂待ち)」と出て、decision-pending は decision-amend の候補を出す', async () => {
    const { repo } = seedAmendmentPending();
    const ctx = { targetRoot: repo.root, igetaRoot: IGETA_ROOT };
    const graph = new DocGraphCheck({ write: true });
    assert.deepEqual(await graph.run(ctx), []);
    assert.deepEqual(await graph.run(ctx), []);
    const index = repo.read(`${DECISIONS}/README.md`);
    assert.match(index, /✅ 承認済 \(改訂待ち\)/);
    assert.deepEqual(checkIndexMarks(index.split('\n')), []);
    const { entries } = collectPending({ root: repo.root, today: '2026-10-22', staleDays: 14 });
    const entry = entries.find((candidate) => candidate.number === '0001');
    assert.equal(entry?.isAmendment, true);
    assert.equal(entry?.candidate, `igeta decision-amend 0001 --by "${APPROVER.name}" --evidence https://github.com/acme/widgets/pull/8`);
  });

  it('[TST-329] 改訂待ちの本文の上に別の改訂を重ねた PR を根拠にすると、decision-amend は拒否して書かない', async () => {
    const repo = newRepo();
    const body = ['1 行目の決定。', '', '間を空ける行。', '', '2 行目の決定。'].join('\n');
    const landed = landAccepted(repo, { number: '0001', slug: 'a', body });
    const accepted = repo.read(landed.path);
    const first = editFrontmatter(accepted.replace('1 行目の決定。', '1 行目の決定を改訂 1。'), { awaiting: APPROVER.name });
    repo.write(landed.path, first);
    repo.commit('改訂 1');
    const second = repo.read(landed.path).replace('2 行目の決定。', '2 行目の決定を改訂 2。');
    repo.write(landed.path, second);
    const sha = repo.commit('改訂 2 (#9)');
    const before = repo.read(landed.path);
    const port = fixturePort({ pulls: { 9: { state: 'merged', author: 'ai', mergedBy: APPROVER.github, mergeCommit: sha, mergedAt: '2026-10-21' } }, commits: { 9: [sha] } });
    const outcome = await recordDecision(request(repo, port, { verb: 'amend', target: '0001', evidence: pullUrl(9) }));
    assert.equal(outcome.exitCode, ExitCode.Violation, outcome.lines.join('\n'));
    assert.match(outcome.lines.join('\n'), /承認されていない改訂/);
    assert.equal(status(repo), '');
    assert.equal(repo.read(landed.path), before);
  });

  it('[TST-330] 承認時の本文から分かれた 2 本の改訂が順に merge されると、2 本目を根拠にしても decision-amend は拒否', async () => {
    const repo = newRepo();
    const body = Array.from({ length: 10 }, (_, index) => `決定の行 ${index + 1}。`).join('\n\n');
    const landed = landAccepted(repo, { number: '0001', slug: 'a', body });
    repo.git('branch', 'base');
    const accepted = repo.read(landed.path);
    const variant = (line: string, replacement: string): string => editFrontmatter(accepted.replace(line, replacement), { awaiting: APPROVER.name });

    repo.git('checkout', '-q', '-b', 'amend-1');
    repo.write(landed.path, variant('決定の行 2。', '決定の行 2 を改訂。'));
    repo.commit('改訂 1 (#8)');

    repo.git('checkout', '-q', '-b', 'amend-2', 'base');
    repo.write(landed.path, variant('決定の行 9。', '決定の行 9 を改訂。'));
    const topicCommit = repo.commit('改訂 2 (#9)');

    repo.git('checkout', '-q', 'main');
    repo.git('merge', '--no-ff', '--no-edit', 'amend-1');
    repo.git('merge', '--no-ff', '--no-edit', 'amend-2');
    const mergeCommit = repo.git('rev-parse', 'HEAD').trim();
    const before = repo.read(landed.path);
    const port = fixturePort({ pulls: { 9: { state: 'merged', author: 'ai', mergedBy: APPROVER.github, mergeCommit, mergedAt: '2026-10-21' } }, commits: { 9: [topicCommit, mergeCommit] } });
    const outcome = await recordDecision(request(repo, port, { verb: 'amend', target: '0001', evidence: pullUrl(9) }));
    assert.equal(outcome.exitCode, ExitCode.Violation, outcome.lines.join('\n'));
    assert.match(outcome.lines.join('\n'), /承認されていない改訂/);
    assert.equal(status(repo), '');
    assert.equal(repo.read(landed.path), before);
  });

  it('[TST-332] 改訂の PR を approver でない人が merge した fixture と open の fixture は、どちらも拒否して書かない', async () => {
    for (const kind of ['other', 'open'] as const) {
      const { repo, path, sha } = seedAmendmentPending();
      const before = repo.read(path);
      const pull = kind === 'other'
        ? { state: 'merged' as const, author: 'ai', mergedBy: OTHER.github, mergeCommit: sha, mergedAt: '2026-10-21' }
        : { state: 'open' as const, author: 'ai', mergeCommit: sha };
      const port = fixturePort({ pulls: { 8: pull }, commits: { 8: [sha] } });
      const outcome = await recordDecision(request(repo, port, { verb: 'amend', target: '0001', evidence: pullUrl(8) }));
      assert.equal(outcome.exitCode, ExitCode.Violation, outcome.lines.join('\n'));
      assert.equal(status(repo), '');
      assert.equal(repo.read(path), before);
    }
  });

  it('[TST-333] recordDecision で却下した ADR の本文を変えて awaiting を足しても、印は効かず DS6', async () => {
    const repo = newRepo();
    repo.write(`${DECISIONS}/proposed/0003-cache.md`, adrText({ number: '0003', slug: 'cache', extra: { awaiting: APPROVER.name } }));
    repo.commit('ADR-0003 を提案 (#7)');
    const port = fixturePort({ pulls: { 9: { state: 'closed', author: 'ai', closedBy: APPROVER.github, closedAt: '2026-10-10' } } });
    const rejected = await recordDecision(request(repo, port, { verb: 'reject', target: '0003', evidence: pullUrl(9), reason: '重複するため' }));
    assert.equal(rejected.exitCode, ExitCode.Ok, rejected.lines.join('\n'));
    repo.commit('ADR-0003 の却下を記録');
    const path = `${DECISIONS}/rejected/2026/0003-cache.md`;
    const text = repo.read(path);
    repo.write(path, editFrontmatter(text.replace('決定の本文。', '却下後に変えた本文。'), { awaiting: APPROVER.name }));
    repo.commit('却下後に本文を変える');
    assert.ok(hasRule(run(repo).messages, 'DS6'), run(repo).messages.join('\n'));
  });

  it('[TST-334] 旧・新のどちらかが改訂待ちなら decision-supersede は拒否して書かない', async () => {
    for (const pendingSide of ['old', 'new'] as const) {
      const repo = newRepo();
      const old = landAccepted(repo, { number: '0001', slug: 'old' });
      const next = landAccepted(repo, { number: '0002', slug: 'new' });
      const pending = pendingSide === 'old' ? old : next;
      repo.write(pending.path, editFrontmatter(repo.read(pending.path).replace('決定の本文。', `${pendingSide} を改訂。`), { awaiting: APPROVER.name }));
      repo.commit('改訂待ち');
      const before = repo.read(pending.path);
      const outcome = await recordDecision(request(repo, unavailablePort, { verb: 'supersede', target: '0001', byAdr: '0002', by: undefined, evidence: undefined }));
      assert.equal(outcome.exitCode, ExitCode.Violation, outcome.lines.join('\n'));
      assert.match(outcome.lines.join('\n'), /改訂待ち/);
      assert.equal(status(repo), '');
      assert.equal(repo.read(pending.path), before);
    }
  });

  it('[TST-117] merge commit で入れた改訂の PR は記録できる', async () => {
    const { repo, path, edit } = seedAccepted();
    repo.git('checkout', '-q', '-b', 'topic');
    edit(FIRST_LINE, '1 行目を改訂。');
    const commit = repo.commit('改訂');
    repo.git('checkout', '-q', 'main');
    repo.git('merge', '--no-ff', '--no-edit', 'topic');
    const outcome = await amendByPull9(repo, repo.git('rev-parse', 'HEAD').trim(), [commit]);
    assert.equal(outcome.exitCode, ExitCode.Ok, outcome.lines.join('\n'));
    assert.match(repo.read(path), /^status: amended$/m);
  });

  it('[TST-118] rebase merge で、ADR を変える commit が最後の 1 つだけなら記録できる', async () => {
    const { repo, path, mergeCommit, commits } = rebaseMerge(['other', 'adr-1']);
    const outcome = await amendByPull9(repo, mergeCommit, commits);
    assert.equal(outcome.exitCode, ExitCode.Ok, outcome.lines.join('\n'));
    assert.match(repo.read(path), /^status: amended$/m);
  });

  it('[TST-335] 根拠の PR の直前の本文が承認時と違えば、PR の branch に main を取り込んだ commit があっても拒否して書かない', async () => {
    const { repo, path, edit } = seedAccepted();
    repo.git('checkout', '-q', '-b', 'topic');
    repo.write('src/other.ts', '// 別の変更\n');
    const other = repo.commit('ADR に触れない変更');
    repo.git('checkout', '-q', 'main');
    edit(FIRST_LINE, '1 行目を改訂。');
    repo.commit('別の PR の改訂 (#8)');
    repo.git('checkout', '-q', 'topic');
    repo.git('merge', '--no-ff', '--no-edit', 'main');
    const sync = repo.git('rev-parse', 'HEAD').trim();
    repo.git('checkout', '-q', 'main');
    repo.git('merge', '--no-ff', '--no-edit', 'topic');
    const before = repo.read(path);
    const outcome = await amendByPull9(repo, repo.git('rev-parse', 'HEAD').trim(), [other, sync]);
    assert.equal(outcome.exitCode, ExitCode.Violation, outcome.lines.join('\n'));
    assert.equal(status(repo), '');
    assert.equal(repo.read(path), before);
  });

  it('[TST-336] 今の本文が PR の途中の commit にだけあり、取り込んだ本文と違えば拒否して書かない', async () => {
    const { repo, path, edit } = seedAccepted();
    repo.git('checkout', '-q', '-b', 'topic');
    edit(FIRST_LINE, '1 行目の途中の案。');
    const draft = repo.commit('途中の案');
    const draftText = repo.read(path);
    edit('1 行目の途中の案。', '1 行目を改訂。');
    const final = repo.commit('取り込む案');
    repo.git('checkout', '-q', 'main');
    repo.git('merge', '--no-ff', '--no-edit', 'topic');
    const mergeCommit = repo.git('rev-parse', 'HEAD').trim();
    repo.write(path, draftText);
    repo.commit('途中の案に戻す');
    const outcome = await amendByPull9(repo, mergeCommit, [draft, final]);
    assert.equal(outcome.exitCode, ExitCode.Violation, outcome.lines.join('\n'));
    assert.equal(status(repo), '');
    assert.equal(repo.read(path), draftText);
  });

  it('[TST-337] rebase merge で「ADR → ADR」「ADR → 別の変更」の順の PR は、どちらも拒否して書かない', async () => {
    for (const steps of [['adr-1', 'adr-2'], ['adr-1', 'other']] as const) {
      const { repo, path, mergeCommit, commits } = rebaseMerge(steps);
      const before = repo.read(path);
      const outcome = await amendByPull9(repo, mergeCommit, commits);
      assert.equal(outcome.exitCode, ExitCode.Violation, `${steps.join(' → ')}: ${outcome.lines.join('\n')}`);
      assert.equal(status(repo), '');
      assert.equal(repo.read(path), before);
    }
  });
});
