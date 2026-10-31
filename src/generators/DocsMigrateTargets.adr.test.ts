// node --test dist/generators/DocsMigrateTargets.adr.test.js
// docs-migrate の ADR の置き場。状態のフォルダにある ADR は動かさず、旧い <年>/ の ADR は決定の段へ渡す (ADR-0013 決定 1)。
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fixturePort, unavailablePort } from '#cli/commands/decision/port.test-support.js';
import { APPROVER, DECISIONS, disposeAllRepos, makeRepo } from '#core/decision/decision.test-support.js';
import { adrText, pullUrl } from '#core/decision/adr.test-support.js';
import { ExitCode } from '#core/ExitCode.js';
import { legacyAdr, legacyPath, legacyRepo, run } from './DocsMigrateDecisions.test-support.js';
import { runMigrate } from './docsMigrate.test-support.js';
import { targetOf } from './DocsMigrateTargets.js';

after(disposeAllRepos);

describe('docs-migrate の ADR の置き場 (targetOf)', () => {
  it('[ADR-PLACE-1] 状態のフォルダにある accepted は、status が一致する限りその場に残る', () => {
    const path = 'person/decisions/accepted/2026/0001-x.md';
    assert.deepEqual(targetOf({ kind: 'adr', name: '0001-x.md', context: null, year: '2026', status: 'accepted', currentPath: path }), { kind: 'ok', path, contextDefaulted: false });
  });

  it('[ADR-PLACE-2] 状態のフォルダにある proposed は、平置きのまま残る', () => {
    const path = 'person/decisions/proposed/0013-y.md';
    assert.deepEqual(targetOf({ kind: 'adr', name: '0013-y.md', context: null, year: '2026', status: 'proposed', currentPath: path }), { kind: 'ok', path, contextDefaulted: false });
  });

  it('[ADR-PLACE-3] 状態のフォルダと status が食い違うときは、動かさずに止める', () => {
    const outcome = targetOf({ kind: 'adr', name: '0013-y.md', context: null, year: '2026', status: 'accepted', currentPath: 'person/decisions/proposed/0013-y.md' });
    assert.equal(outcome.kind, 'stop');
  });

  it('[ADR-PLACE-4] 旧い <年>/ の ADR は年のフォルダへ置き、状態への振り分けは決定の段に任せる', () => {
    const outcome = targetOf({ kind: 'adr', name: '0002-b.md', context: null, year: '2026', status: 'proposed', currentPath: 'person/decisions/2026/0002-b.md' });
    assert.deepEqual(outcome, { kind: 'ok', path: 'person/decisions/2026/0002-b.md', contextDefaulted: false });
  });
});

describe('docs-migrate の ADR の置き場 (repo 全体)', () => {
  it('[ADR-PLACE-5] 新しい構成の repo では、移す段が ADR を 1 件も動かさない (dry-run で MOVE・DELETE が出ない)', async () => {
    const repo = makeRepo();
    repo.write(`${DECISIONS}/accepted/2026/0001-x.md`, adrText({ number: '0001', slug: 'x', status: 'accepted', extra: { accepted: '2026-10-03' } }));
    repo.write(`${DECISIONS}/proposed/0013-y.md`, adrText({ number: '0013', slug: 'y', status: 'proposed' }));
    repo.commit('新しい構成');
    const result = await runMigrate(repo.root, ['--owner', '@sakakitani', '--dry-run']);
    const decisionMoves = result.out.filter((line) => /^(MOVE|DELETE) docs\/person\/decisions\//.test(line));
    assert.deepEqual(decisionMoves, []);
    repo.dispose();
  });

  it('[ADR-PLACE-6] 旧い構成の proposed は proposed/ へ行く (決定の段)', async () => {
    const repo = legacyRepo();
    legacyAdr(repo, '0003', 'pro', 'proposed');
    repo.commit('旧配置');
    assert.equal((await run(repo, unavailablePort)).exitCode, ExitCode.Ok);
    assert.equal(existsSync(join(repo.root, legacyPath('0003', 'pro'))), false);
    assert.match(repo.read(`${DECISIONS}/proposed/0003-pro.md`), new RegExp(`^awaiting: ${APPROVER.name}$`, 'm'));
  });

  it('[ADR-PLACE-7] 旧い構成の accepted は、根拠の行があれば accepted/<年>/ へ行く (決定の段)', async () => {
    const repo = legacyRepo();
    legacyAdr(repo, '0001', 'acc', 'accepted');
    const sha = repo.commit('旧配置 (#7)');
    const port = fixturePort({ pulls: { 7: { state: 'merged', author: 'ai', mergedBy: APPROVER.github, mergeCommit: sha, mergedAt: '2026-10-05' } }, commits: { 7: [sha] } });
    const outcome = await run(repo, port, [{ id: 'adr-0001-acc', by: APPROVER.name, evidence: pullUrl(7) }]);
    assert.equal(outcome.exitCode, ExitCode.Ok, outcome.lines.join('\n'));
    assert.equal(existsSync(join(repo.root, `${DECISIONS}/accepted/2026/0001-acc.md`)), true);
  });
});
