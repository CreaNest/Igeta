// node --test dist/checks/DocGraphCheck.guide.test.js
// 案内先を実行場所でなく repo の中身で決めるので、生成物が install の前後で変わらない (テスト仕様 04 の G13)。
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { DocsGraphCommand } from '../cli/commands/checkCommands.js';
import { IGETA_ROOT } from '../core/Paths.js';
import type { Violation } from '../core/Report.js';
import { DocGraphCheck } from './DocGraphCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

function makeRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-graph-guide-'));
  workspaces.push(root);
  return root;
}

function write(root: string, relPath: string, lines: readonly string[]): void {
  writeRaw(root, relPath, `${lines.join('\n')}\n`);
}

function writeRaw(root: string, relPath: string, content: string): void {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

const read = (root: string, relPath: string): string => readFileSync(join(root, relPath), 'utf8');

function doc(id: string, kind: string): string[] {
  return [
    '---',
    `id: ${id}`,
    `title: ${id} の題名`,
    'type: design',
    `kind: ${kind}`,
    'status: active',
    'owners: [eng]',
    'depends_on: []',
    'relates_to: []',
    '---',
    '',
    `# ${id}`,
  ];
}

function writeBase(root: string): void {
  write(root, 'docs/person/requirements/01-requirements.md', doc('requirements', 'requirements'));
  write(root, 'docs/person/design/shared/00-map.md', doc('map', 'map'));
}

interface RunResult {
  readonly violations: readonly Violation[];
  readonly warnings: readonly string[];
}

async function runGraph(root: string, writeMode: boolean): Promise<RunResult> {
  const check = new DocGraphCheck(writeMode ? { write: true } : {});
  const violations = await check.run({ targetRoot: root, igetaRoot: IGETA_ROOT });
  return { violations: [...violations], warnings: [...check.warnings] };
}

function detail(result: RunResult): string {
  return [...result.violations.map((violation) => `${violation.file ?? ''}:${violation.line ?? ''} ${violation.message}`), ...result.warnings].join('\n');
}

// 新規 README が後続のグラフに乗るので、2 回で収束させる。
async function converge(root: string): Promise<void> {
  const first = await runGraph(root, true);
  assert.deepEqual(first.violations, [], `write 1 回目: ${detail(first)}`);
  const second = await runGraph(root, true);
  assert.deepEqual(second.violations, [], `write 2 回目: ${detail(second)}`);
}

const SELF_GUIDE = 'templates/docs/ai/handbook/how-to/01-document-taxonomy.md';
const CONSUMER_GUIDE = `node_modules/igeta/${SELF_GUIDE}`;
const LEGACY_GUIDE_LINE = '> 規約: docs/guides/01-document-taxonomy.md 参照';
const LEGACY_REGENERATE_LINE = '> 再生成: `node scripts/generate-docs-graph.mjs --write`';
const V4_REGENERATE_LINE = '> 再生成: `npx igeta docs-graph`';
const guideLine = (path: string): string => `> 規約: \`${path}\` 参照`;
const occurrences = (text: string, needle: string): number => text.split(needle).length - 1;

interface PackageJson {
  readonly name: string;
  readonly files: readonly string[];
  readonly bin: Readonly<Record<string, string>>;
}

describe('DocGraphCheck: dependencies.md の案内', () => {
  it('[TST-117] 新しい構成では、利用 repo の手引きと npx igeta docs-graph を書く', async () => {
    const root = makeRoot();
    writeBase(root);
    await converge(root);

    const dependencies = read(root, 'docs/dependencies.md');
    const lines = dependencies.split('\n');
    assert.ok(lines.includes(guideLine(CONSUMER_GUIDE)), dependencies);
    assert.ok(lines.includes(V4_REGENERATE_LINE), dependencies);
    assert.equal(dependencies.includes('docs/guides/'), false, dependencies);
    assert.equal(occurrences(dependencies, 'scripts/generate-docs-graph.mjs'), 1, dependencies);
    assert.equal(lines[0]?.includes('scripts/generate-docs-graph.mjs'), true, dependencies);

    const checked = await runGraph(root, false);
    assert.deepEqual(checked.violations, [], detail(checked));
  });

  it('[TST-117] 検査する repo の直下に手引きがあれば、Igeta 自身のパスを書く', async () => {
    const root = makeRoot();
    writeBase(root);
    writeRaw(root, SELF_GUIDE, '# 文書体系\n');
    await converge(root);

    const dependencies = read(root, 'docs/dependencies.md');
    assert.ok(dependencies.split('\n').includes(guideLine(SELF_GUIDE)), dependencies);
    assert.equal(dependencies.includes(guideLine(CONSUMER_GUIDE)), false, dependencies);
  });

  it('[TST-117] 案内の先と再生成のコマンドは、配る package に在る', () => {
    const guideAtIgeta = CONSUMER_GUIDE.replace('node_modules/igeta/', '');
    assert.equal(existsSync(join(IGETA_ROOT, guideAtIgeta)), true, guideAtIgeta);
    // 利用 repo に届くのは package の files に入る物だけ。npx が探す名前は package の name と bin
    const { name, files, bin } = JSON.parse(read(IGETA_ROOT, 'package.json')) as PackageJson;
    assert.equal(name, 'igeta');
    assert.ok(files.includes('templates'), files.join(', '));
    assert.equal(bin['igeta'], 'dist/cli.js');
    assert.equal(new DocsGraphCommand().name, 'docs-graph');
  });

  it('[TST-117] 旧い構成では、案内の 2 行を変えない', async () => {
    const root = makeRoot();
    write(root, 'docs/product/01-r.md', doc('requirements', 'requirements'));
    await converge(root);

    const lines = read(root, 'docs/dependencies.md').split('\n');
    assert.ok(lines.includes(LEGACY_GUIDE_LINE), lines.join('\n'));
    assert.ok(lines.includes(LEGACY_REGENERATE_LINE), lines.join('\n'));
    assert.equal(lines.includes(V4_REGENERATE_LINE), false, lines.join('\n'));
  });

  it('[TST-117] 案内だけ古い生成物は out of date にし、write で直る', async () => {
    const root = makeRoot();
    writeBase(root);
    await converge(root);

    const current = read(root, 'docs/dependencies.md');
    const stale = current.replace(guideLine(CONSUMER_GUIDE), LEGACY_GUIDE_LINE).replace(V4_REGENERATE_LINE, LEGACY_REGENERATE_LINE);
    assert.notEqual(stale, current, 'この試験の前提: 案内の 2 行が新しい文');
    writeRaw(root, 'docs/dependencies.md', stale);

    const before = await runGraph(root, false);
    assert.equal(before.violations.length, 1, detail(before));
    assert.equal(before.violations[0]?.file, 'docs/dependencies.md');
    assert.match(before.violations[0]?.message ?? '', /依存グラフが out of date/);

    const written = await runGraph(root, true);
    assert.deepEqual(written.violations, [], detail(written));
    const after = await runGraph(root, false);
    assert.deepEqual(after.violations, [], detail(after));
  });
});
