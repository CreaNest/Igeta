// node --test dist/checks/TemplatesLayoutCheck.test.js
// templates/ の登録制 (spec 11 の TST-101〜103・301〜305・309)。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { IGETA_ROOT } from '../core/Paths.js';
import { TemplatesLayoutCheck } from './TemplatesLayoutCheck.js';
import type { TemplatesRegistry } from './TemplatesRegistry.js';
import { TEMPLATES_REGISTRY } from './TemplatesRegistry.js';

const roots: string[] = [];

function makeTemplates(paths: readonly string[]): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-tpl-layout-'));
  roots.push(root);
  for (const path of paths) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), '');
  }
  return root;
}

const VALID = [
  '.github/p.md', 'README.md', 'docs/a.md', 'backend/README.md', 'backend/hono/a', 'backend/nestjs/a', 'backend/rust/a',
  'frontend/admin/a', 'frontend/web/a', 'mobile/ios/a',
];

const messagesOf = async (templatesDir: string, registry?: TemplatesRegistry): Promise<string[]> => {
  const found = await new TemplatesLayoutCheck({ templatesDir, isInnerChecked: false, ...(registry === undefined ? {} : { registry }) })
    .run({ targetRoot: templatesDir, igetaRoot: IGETA_ROOT });
  return found.map((item) => item.message);
};

// 試し用の registry による登録漏れの文を除き、雛形の中の結果だけを確かめる
const innerResultsOf = (found: readonly { severity: string; message: string }[]) =>
  found
    .filter((item) => item.message.startsWith('['))
    .map((item) => [item.severity, item.message] as const);

after(() => roots.forEach((root) => rmSync(root, { recursive: true, force: true })));

describe('TemplatesLayoutCheck (L1〜L3)', () => {
  // 雛形の中 (変種ごとの check-layout) を実物に掛けるのは、CI の check:templates-layout の step だけ
  it('[TST-101〜103] 実物の templates/ は、登録が違反 0', async () => {
    assert.deepEqual(await messagesOf(join(IGETA_ROOT, 'templates')), []);
  });

  it('[L3] 変種の置き場は expand の templateBaseDir と一致する', () => {
    assert.deepEqual(TEMPLATES_REGISTRY.variants.map((item) => item.folder), ['backend/hono', 'backend/nestjs', 'backend/rust', 'frontend/admin', 'frontend/web']);
  });

  it('[L1] 第 1 階層の登録名 (mobile) がファイルでも、例外でなく「実体が無い」で落ちる', async () => {
    const messages = await messagesOf(makeTemplates([...VALID.filter((item) => !item.startsWith('mobile/')), 'mobile']));
    assert.ok(messages.some((item) => item.includes('templates/mobile: 登録してあるが実体が無い')));
  });

  it('[TST-301][TST-309] 登録外の名前 (android-app・legacy-api) は落ちる', async () => {
    const messages = await messagesOf(makeTemplates([...VALID, 'android-app/a', 'legacy-api/a']));
    assert.equal(messages.filter((item) => item.includes('登録外')).length, 2);
  });

  it('[TST-302] 退役した api-module を戻すと落ちる', async () => {
    assert.ok((await messagesOf(makeTemplates([...VALID, 'api-module/a']))).some((item) => item.includes('templates/api-module: 登録外')));
  });

  it('[TST-303] 登録が 9 個になると上限で落ちる', async () => {
    const root = { ...TEMPLATES_REGISTRY.root, a: undefined, b: undefined, c: undefined };
    const messages = await messagesOf(makeTemplates(VALID), { ...TEMPLATES_REGISTRY, root });
    assert.ok(messages.some((item) => item.includes('上限 8')));
  });

  it('[TST-304] 登録だけ足して実体が無いと落ちる', async () => {
    const root = { ...TEMPLATES_REGISTRY.root, mobile: ['ios', 'android'] };
    const messages = await messagesOf(makeTemplates(VALID), { ...TEMPLATES_REGISTRY, root });
    assert.ok(messages.some((item) => item.includes('templates/mobile/android: 登録してあるが実体が無い')));
  });

  it('[TST-102] 第 2 階層の登録外は落ちる', async () => {
    assert.ok((await messagesOf(makeTemplates([...VALID, 'backend/go/a']))).some((item) => item.includes('templates/backend/go: 登録外')));
  });

  it('[TST-305] backend/go を登録して実体も置いても、ALL_VARIANTS に無ければ落ちる', async () => {
    const root = { ...TEMPLATES_REGISTRY.root, backend: ['hono', 'nestjs', 'rust', 'go'] };
    const messages = await messagesOf(makeTemplates([...VALID, 'backend/go/a']), { ...TEMPLATES_REGISTRY, root });
    assert.ok(messages.some((item) => item.includes('templates/backend/go: check-templates の変種にも除外にも登録が無い')));
  });

  it('[L3] mobile/android を登録して実体を置いても、除外の理由が無ければ落ちる (exempt は mobile にも効く)', async () => {
    const root = { ...TEMPLATES_REGISTRY.root, mobile: ['ios', 'android'] };
    const messages = await messagesOf(makeTemplates([...VALID, 'mobile/android/a']), { ...TEMPLATES_REGISTRY, root });
    assert.ok(messages.some((item) => item.includes('templates/mobile/android: check-templates の変種にも除外にも登録が無い')));
  });

  it('[L3] 除外に理由を書けば mobile/android は通り、置き場の無い除外は落ちる', async () => {
    const root = { ...TEMPLATES_REGISTRY.root, mobile: ['ios', 'android'] };
    const exempt = { ...TEMPLATES_REGISTRY.exempt, 'mobile/android': '自己検査が無い' };
    assert.deepEqual(await messagesOf(makeTemplates([...VALID, 'mobile/android/a']), { ...TEMPLATES_REGISTRY, root, exempt }), []);
    const stale = { ...TEMPLATES_REGISTRY.exempt, 'mobile/windows': 'x' };
    assert.ok((await messagesOf(makeTemplates(VALID), { ...TEMPLATES_REGISTRY, exempt: stale })).some((item) => item.includes('mobile/windows: 除外に書いてある')));
  });

  it('[L3] matrix の変種が登録に無いと、変種名つきで落ちる', async () => {
    const variants = TEMPLATES_REGISTRY.variants.filter((item) => item.variant !== 'rust');
    const messages = await messagesOf(makeTemplates(VALID), { ...TEMPLATES_REGISTRY, variants });
    assert.ok(messages.some((item) => item.includes('check-templates の変種 rust が templates/ の登録に無い')));
  });

  it('[L2] 第 2 階層のファイル (legacy.tgz) は落ち、README.md と OS の残骸は落ちない', async () => {
    const messages = await messagesOf(makeTemplates([...VALID, 'backend/legacy.tgz', 'backend/.DS_Store', 'backend/._x', 'Thumbs.db']));
    assert.deepEqual(messages, ['templates/backend/legacy.tgz: 登録外']);
  });

  it('[L4] 雛形の中の違反は変種名つきで全変種ぶん 1 回で出る', async () => {
    const body = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const files = ['hono', 'nestjs'].flatMap((name) => body.map((file) => `backend/${name}/src/${file}.ts`));
    const registry: TemplatesRegistry = {
      root: { backend: ['hono', 'nestjs'] },
      variants: [
        { variant: 'hono', folder: 'backend/hono', extensions: [] },
        { variant: 'nestjs', folder: 'backend/nestjs', extensions: [] },
      ],
      exempt: {},
    };
    const dir = makeTemplates(files);
    const found = await new TemplatesLayoutCheck({ templatesDir: dir, registry }).run({ targetRoot: dir, igetaRoot: IGETA_ROOT });
    const messages = found.map((item) => item.message);
    assert.equal(messages.filter((item) => item.startsWith('[hono]') && item.includes('本体が 8 本')).length, 1);
    assert.equal(messages.filter((item) => item.startsWith('[nestjs]') && item.includes('本体が 8 本')).length, 1);
  });

  it('src が無い変種は cannot-check で、別の変種の違反も同じ実行に出る', async () => {
    const body = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const dir = makeTemplates(['backend/hono/README.md', ...body.map((file) => `backend/nestjs/src/${file}.ts`)]);
    const registry: TemplatesRegistry = {
      root: { backend: ['hono', 'nestjs'] },
      variants: [
        { variant: 'hono', folder: 'backend/hono', extensions: [] },
        { variant: 'nestjs', folder: 'backend/nestjs', extensions: [] },
      ],
      exempt: {},
    };

    const found = await new TemplatesLayoutCheck({ templatesDir: dir, registry }).run({ targetRoot: dir, igetaRoot: IGETA_ROOT });

    const honoSrc = join(dir, 'backend', 'hono', 'src');
    const nestjsSrc = join(dir, 'backend', 'nestjs', 'src');
    assert.deepEqual(innerResultsOf(found), [
      ['cannot-check', `[hono] ENOENT: no such file or directory, scandir '${honoSrc}'。使い方: igeta-check-layout <dir> [--ext rs]`],
      ['violation', `[nestjs] ${nestjsSrc}: 本体が 8 本ある (上限 7)。まとまりごとにフォルダを分ける`],
    ]);
  });

  it('対応していない拡張子を登録した変種は cannot-check になる', async () => {
    const dir = makeTemplates(['backend/hono/src/a.ts']);
    const registry: TemplatesRegistry = {
      root: { backend: ['hono'] },
      variants: [{ variant: 'hono', folder: 'backend/hono', extensions: ['swift'] }],
      exempt: {},
    };

    const found = await new TemplatesLayoutCheck({ templatesDir: dir, registry }).run({ targetRoot: dir, igetaRoot: IGETA_ROOT });

    assert.deepEqual(innerResultsOf(found), [
      ['cannot-check', '[hono] --ext は ts,tsx,rs のどれか: swift。使い方: igeta-check-layout <dir> [--ext rs]'],
    ]);
  });

  it('rust の変種の本体 8 本は violation になる', async () => {
    const body = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const dir = makeTemplates(body.map((file) => `backend/rust/src/${file}.rs`));
    const registry: TemplatesRegistry = {
      root: { backend: ['rust'] },
      variants: [{ variant: 'rust', folder: 'backend/rust', extensions: ['rs'] }],
      exempt: {},
    };

    const found = await new TemplatesLayoutCheck({ templatesDir: dir, registry }).run({ targetRoot: dir, igetaRoot: IGETA_ROOT });

    const src = join(dir, 'backend', 'rust', 'src');
    assert.deepEqual(innerResultsOf(found), [
      ['violation', `[rust] ${src}: 本体が 8 本ある (上限 7)。まとまりごとにフォルダを分ける`],
    ]);
  });

  it('[L3] backend/constructor のような Object の名前は、除外に書いていなければ除外扱いにならない', async () => {
    const root = { ...TEMPLATES_REGISTRY.root, backend: ['hono', 'nestjs', 'rust', 'constructor'] };
    const messages = await messagesOf(makeTemplates([...VALID, 'backend/constructor/a']), { ...TEMPLATES_REGISTRY, root });
    assert.ok(messages.some((item) => item.includes('templates/backend/constructor: check-templates の変種にも除外にも登録が無い')));
  });

  it('[L2] 登録した名前がファイルだと、実体が無いとして落ちる', async () => {
    const messages = await messagesOf(makeTemplates([...VALID.filter((item) => item !== 'mobile/ios/a'), 'mobile/ios']));
    assert.ok(messages.some((item) => item.includes('templates/mobile/ios: 登録してあるが実体が無い')));
  });

  it('[L4] check-layout の script が無いときは違反でなく cannot-check になる', async () => {
    const dir = makeTemplates(VALID);
    const found = await new TemplatesLayoutCheck({ templatesDir: dir }).run({ targetRoot: dir, igetaRoot: dir });
    assert.ok(found.length > 0);
    assert.ok(found.every((item) => item.severity === 'cannot-check'));
  });

  it('[検査不能] templates/ が無い・利用 repo で打ったときは、例外や空振りの OK でなく cannot-check', async () => {
    const empty = makeTemplates([]);
    const missing = await new TemplatesLayoutCheck().run({ targetRoot: empty, igetaRoot: empty });
    const foreign = await new TemplatesLayoutCheck().run({ targetRoot: empty, igetaRoot: IGETA_ROOT });
    assert.deepEqual(missing.map((item) => item.severity), ['cannot-check']);
    assert.match(missing[0]?.message ?? '', /templates\/ が無い/);
    assert.deepEqual(foreign.map((item) => item.severity), ['cannot-check']);
    assert.match(foreign[0]?.message ?? '', /Igeta 自身の repo でだけ/);
  });
});
