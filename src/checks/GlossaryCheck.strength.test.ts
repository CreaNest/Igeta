// node --test dist/checks/GlossaryCheck.strength.test.js
// テスト仕様 16 の GL10・GL11: 版による強さ、init 直後、範囲が空のときの警告、設定の誤り (TST-106・108・115・116・118)。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Cli } from '../cli/Cli.js';
import { InitCommand } from '../cli/commands/InitCommand.js';
import { ExitCode } from '../core/ExitCode.js';
import { IGETA_ROOT } from '../core/Paths.js';
import { DocsCheck } from './DocsCheck.js';
import { igetaRootWithVersion, makeDir, makeRepo, row, runGlossary, VIOLATION_VERSION, write } from './glossary/tree.test-support.js';

const WARNING_VERSION = '0.6.0';

/** init --owner @lead した直後の repo */
async function initRepo(): Promise<string> {
  const root = makeDir();
  const code = await new Cli().register(new InitCommand()).run(['init', '--owner', '@lead', '--root', root], {
    cwd: root,
    igetaRoot: IGETA_ROOT,
    stdout: () => undefined,
    stderr: () => undefined,
  });
  assert.equal(code, ExitCode.Ok);
  return root;
}

/** 指摘が 1 件 (退いた節) だけ出る repo。範囲のソースは無く、識別子の行も無い */
function repoWithOneFinding(): string {
  const root = makeRepo([], ['booking']);
  write(root, 'docs/ai/specs/booking/contract.md', '---\nkind: context-contract\n---\n\n## 3. 用語\n');
  return root;
}

describe('GlossaryCheck: init 直後と版 (GL10・GL11)', () => {
  it('[TST-106] init 直後 (用語集の行 0・コード 0) は、版 0.6.0 でも 1.0.0 でも違反 0・警告 0', async () => {
    const root = await initRepo();
    for (const version of [WARNING_VERSION, VIOLATION_VERSION]) assert.deepEqual(runGlossary(root, version), { violations: [], warnings: [] }, version);
  });

  it('[TST-118] 版 1.0.0 で init した直後の repo の docs-check は違反 0', async () => {
    const root = await initRepo();
    const docsCheck = new DocsCheck();
    assert.deepEqual(await docsCheck.run({ targetRoot: root, igetaRoot: igetaRootWithVersion(VIOLATION_VERSION) }), []);
  });

  it('[TST-115] 指摘 1 件は、版 0.6.0 で警告だけ / 1.0.0 で違反だけ / 版が読めないと検査不能 1 件', () => {
    const root = repoWithOneFinding();
    const warned = runGlossary(root, WARNING_VERSION);
    assert.deepEqual([warned.violations.length, warned.warnings.length], [0, 1]);
    assert.match(warned.warnings[0] ?? '', /警告。Igeta 1\.0\.0 から違反/);
    const violated = runGlossary(root, VIOLATION_VERSION);
    assert.deepEqual([violated.violations.map((violation) => violation.severity), violated.warnings], [['violation'], []]);
    assert.deepEqual(runGlossary(root, '').violations.map((violation) => violation.severity), ['cannot-check']);
  });
});

describe('GlossaryCheck: 範囲と設定 (GL11)', () => {
  it('[TST-108] glossary.domain が [] なら、domain に用語集に無い export があっても指摘 0・警告 0', () => {
    const root = makeRepo([row('予約', '`Booking`', 'booking')], ['booking']);
    write(root, '.igeta.json', JSON.stringify({ glossary: { domain: [] } }));
    write(root, 'apps/shop/backend/src/modules/booking/domain/booking.ts', 'export class Booking {}\nexport class Stray {}\n');
    assert.deepEqual(runGlossary(root), { violations: [], warnings: [] });
  });

  it('[TST-116] 識別子の行があり範囲 0 件は警告 1 / domain 既定で 0 件・source ありは警告 1 / source の形・suffixes の形の誤りは検査不能 1 ずつ', () => {
    const noSource = runGlossary(makeRepo([row('予約', '`Booking`')]));
    assert.deepEqual([noSource.violations, noSource.warnings.length], [[], 1]);
    assert.match(noSource.warnings[0] ?? '', /glossary\.source/);

    const noDomain = makeRepo([]);
    write(noDomain, 'apps/shop/backend/src/main.ts', 'export const main = 1;\n');
    const noDomainResult = runGlossary(noDomain);
    assert.deepEqual([noDomainResult.violations, noDomainResult.warnings.length], [[], 1]);
    assert.match(noDomainResult.warnings[0] ?? '', /glossary\.domain/);

    for (const glossary of [{ source: 'apps' }, { suffixes: [1] }]) {
      const root = makeRepo([row('予約', '`Booking`')]);
      write(root, '.igeta.json', JSON.stringify({ glossary }));
      assert.deepEqual(runGlossary(root).violations.map((violation) => violation.severity), ['cannot-check'], JSON.stringify(glossary));
    }
  });
});
