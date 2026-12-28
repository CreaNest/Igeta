// node --test dist/checks/DocGraphCheck.omission.test.js
// 黙って落ちると書き損じに気づけないので、警告だけが増えることを通しで確かめる (テスト仕様 04 の G12)。
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Cli } from '../cli/Cli.js';
import { DocsCheckCommand, DocsGraphCommand } from '../cli/commands/checkCommands.js';
import { InitCommand } from '../cli/commands/InitCommand.js';
import { ExitCode } from '../core/ExitCode.js';
import { IGETA_ROOT } from '../core/Paths.js';
import type { Violation } from '../core/Report.js';
import { DocGraphCheck } from './DocGraphCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

function makeRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-graph-omission-'));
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

/** 章未割当の警告が混ざらないように arc42 を書かない */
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

/** 警告以外の違反が混ざらないように、依存の木の根になれる文書だけを置く */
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

function indexWarnings(result: RunResult): string[] {
  return result.warnings.filter((warning) => warning.startsWith('[index] '));
}

function assertOneIndexWarning(result: RunResult, path: string, reason: string, label: string): void {
  assert.deepEqual(result.violations, [], `${label}: ${detail(result)}`);
  assert.deepEqual(result.warnings, [`[index] ${path} が索引に載らない: ${reason}`], `${label}: ${detail(result)}`);
}

function assertNoIndexWarning(result: RunResult, label: string): void {
  assert.deepEqual(indexWarnings(result), [], `${label}: ${detail(result)}`);
}

/** 生成物 (依存グラフと README) に警告の文字を載せない。警告は stderr だけの情報 */
function assertGeneratedFilesHaveNoIndexWarning(root: string): void {
  const readmes = globSync('docs/**/README.md', { cwd: root }).map((path) => path.split('\\').join('/'));
  for (const relPath of ['docs/dependencies.md', ...readmes]) {
    assert.equal(read(root, relPath).includes('[index]'), false, relPath);
  }
}

const OMITTED_PATH = 'docs/person/requirements/02-omitted.md';
const META: readonly string[] = ['title: 落ちる文書', 'type: design', 'kind: requirements', 'status: active', 'owners: [eng]'];

function malformedText(start: string, idLines: readonly string[], end: string, kind = 'requirements'): string {
  const meta = META.map((line) => (line === 'kind: requirements' ? `kind: ${kind}` : line));
  return `${[start, ...idLines, ...meta, end, '', '# 落ちる文書'].join('\n')}\n`;
}

interface OmissionCase {
  readonly name: string;
  readonly text: string;
  readonly reason: string;
}

const OMISSION_CASES: readonly OmissionCase[] = [
  {
    name: '始まりの --- の後ろに空白',
    text: malformedText('--- ', ['id: omitted'], '---'),
    reason: '始まりの `---` の前後に空白がある',
  },
  {
    name: '終わりの --- の後ろに空白',
    text: malformedText('---', ['id: omitted'], '--- '),
    reason: '終わりの `---` の前後に空白がある',
  },
  {
    name: '終わりの --- で file が終わり改行が無い',
    text: ['---', 'id: omitted', ...META, '---'].join('\n'),
    reason: '終わりの `---` の後ろに改行が無い',
  },
  {
    name: 'id の行が無い',
    text: malformedText('---', [], '---'),
    reason: 'id が無い',
  },
  {
    name: 'id: だけ',
    text: malformedText('---', ['id:'], '---'),
    reason: 'id が空',
  },
  {
    name: 'ID: omitted',
    text: malformedText('---', ['ID: omitted'], '---'),
    reason: 'id の書き方が違う (`ID: omitted`。`id: <値>` と書く)',
  },
  {
    name: 'id : omitted',
    text: malformedText('---', ['id : omitted'], '---'),
    reason: 'id の書き方が違う (`id : omitted`。`id: <値>` と書く)',
  },
];

describe('DocGraphCheck: 索引から落ちる文書の警告', () => {
  for (const testCase of OMISSION_CASES) {
    it(`[TST-114] ${testCase.name}: write の有無で同じ警告 1 件を出し、違反にしない`, async () => {
      const root = makeRoot();
      writeBase(root);
      writeRaw(root, OMITTED_PATH, testCase.text);

      assertOneIndexWarning(await runGraph(root, true), OMITTED_PATH, testCase.reason, 'write 1 回目');
      assertOneIndexWarning(await runGraph(root, true), OMITTED_PATH, testCase.reason, 'write 2 回目');
      assertOneIndexWarning(await runGraph(root, false), OMITTED_PATH, testCase.reason, 'write なし');
      assertOneIndexWarning(await runGraph(root, true), OMITTED_PATH, testCase.reason, '収束後の write');
      assertGeneratedFilesHaveNoIndexWarning(root);
    });
  }

  it('[TST-114] CRLF と BOM の文書でも、正規化した後の同じ原因の文になる', async () => {
    const root = makeRoot();
    writeBase(root);
    const noId = OMISSION_CASES.find((testCase) => testCase.name === 'id の行が無い');
    if (noId === undefined) throw new Error('この試験の前提: id の行が無い形がある');
    writeRaw(root, OMITTED_PATH, `\ufeff${noId.text.replace(/\n/g, '\r\n')}`);

    assertOneIndexWarning(await runGraph(root, true), OMITTED_PATH, noId.reason, 'write 1 回目');
    assertOneIndexWarning(await runGraph(root, true), OMITTED_PATH, noId.reason, 'write 2 回目');
    assertOneIndexWarning(await runGraph(root, false), OMITTED_PATH, noId.reason, 'write なし');
  });

  it('[TST-114] 読めない frontmatter・生成索引・生成物・node_modules・nonDocPaths・旧い構成には警告を出さない', async () => {
    const root = makeRoot();
    writeBase(root);
    writeRaw(root, 'docs/person/design/shared/02-no-frontmatter.md', '# frontmatter が無い\n');
    writeRaw(root, 'docs/person/design/shared/03-leading-blank.md', '\n---\nid: x\n---\n\n# 先頭に空行\n');
    writeRaw(root, 'docs/person/design/shared/04-no-end.md', '---\nid: x\n\n# 終わりの --- が無い\n');
    writeRaw(root, 'docs/person/requirements/README.md', '# id の無い README\n');
    writeRaw(root, 'docs/person/design/shared/05-generated.md', '<!-- AUTOGENERATED BY test -->\n\n# 生成物\n');
    writeRaw(root, 'docs/person/node_modules/x/a.md', '---\ntitle: x\n---\n\n# node_modules\n');
    writeRaw(root, 'docs/demos/a.md', '---\ntitle: x\n---\n\n# nonDocPaths\n');
    writeRaw(root, '.igeta.json', '{"nonDocPaths":["docs/demos/**"]}\n');

    assertNoIndexWarning(await runGraph(root, true), 'write 1 回目');
    assertNoIndexWarning(await runGraph(root, true), 'write 2 回目');
    assertNoIndexWarning(await runGraph(root, false), 'write なし');

    const legacy = makeRoot();
    writeRaw(legacy, 'docs/product/01-no-id.md', '---\ntitle: x\n---\n\n# 旧い構成\n');
    assertNoIndexWarning(await runGraph(legacy, true), '旧い構成の write');
    assertNoIndexWarning(await runGraph(legacy, false), '旧い構成の write なし');
  });

  it('[TST-114] 2 本の文書が落ちる時は path の順に 2 件', async () => {
    const root = makeRoot();
    writeBase(root);
    writeRaw(root, 'docs/person/requirements/02-omitted.md', malformedText('---', [], '---'));
    writeRaw(root, 'docs/ai/handbook/how-to/01-omitted.md', malformedText('---', [], '---', 'guide'));

    const expected = [
      '[index] docs/ai/handbook/how-to/01-omitted.md が索引に載らない: id が無い',
      '[index] docs/person/requirements/02-omitted.md が索引に載らない: id が無い',
    ];
    for (const result of [await runGraph(root, true), await runGraph(root, true), await runGraph(root, false)]) {
      assert.deepEqual(result.violations, [], detail(result));
      assert.deepEqual(indexWarnings(result), expected, detail(result));
    }
  });
});

interface CommandRun {
  readonly code: ExitCode;
  readonly stdout: string[];
  readonly stderr: string[];
}

async function runCommand(command: DocsGraphCommand | DocsCheckCommand, root: string): Promise<CommandRun> {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const code = await command.run(['--root', root], {
    cwd: root,
    igetaRoot: IGETA_ROOT,
    stdout: (line) => stdout.push(line),
    stderr: (line) => stderr.push(line),
  });
  return { code, stdout, stderr: stderr.flatMap((line) => line.split('\n')) };
}

/** CLI 経由でないと終了コードを確かめられないので、InitCommand.test.ts の runInit と同じ形にする */
async function runInit(root: string): Promise<CommandRun> {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const code = await new Cli().register(new InitCommand()).run(['init', '--owner', '@lead', '--root', root], {
    cwd: root,
    igetaRoot: IGETA_ROOT,
    stdout: (line) => stdout.push(line),
    stderr: (line) => stderr.push(line),
  });
  return { code, stdout, stderr: stderr.flatMap((line) => line.split('\n')) };
}

describe('DocGraphCheck: 索引から落ちる文書の警告は終了コードを変えない', () => {
  it('[TST-114] docs-graph は警告を stderr に出して ExitCode.Ok。docs-check は id の行だけを消す前と後で終了コードが同じ', async () => {
    const root = makeRoot();
    const initialized = await runInit(root);
    assert.equal(initialized.code, ExitCode.Ok, initialized.stderr.join('\n'));
    const before = await runCommand(new DocsCheckCommand(), root);
    assert.equal(before.code, ExitCode.Ok, before.stderr.join('\n'));

    const target = 'docs/person/design/shared/10-glossary.md';
    const lines = read(root, target).split('\n');
    const idAt = lines.findIndex((line) => line.startsWith('id:'));
    assert.notEqual(idAt, -1, 'この試験の前提: id の行がある');
    lines.splice(idAt, 1);
    writeRaw(root, target, lines.join('\n'));

    await runCommand(new DocsGraphCommand(), root);
    const written = await runCommand(new DocsGraphCommand(), root);
    assert.equal(written.code, ExitCode.Ok, written.stderr.join('\n'));
    assert.ok(
      written.stderr.includes(`WARN [index] ${target} が索引に載らない: id が無い`),
      written.stderr.join('\n'),
    );

    const after = await runCommand(new DocsCheckCommand(), root);
    assert.equal(after.code, before.code, after.stderr.join('\n'));
  });

  it('[TST-114] Igeta 自身の docs と init 直後の repo では警告が 0 件', async () => {
    assertNoIndexWarning(await runGraph(IGETA_ROOT, false), 'Igeta 自身');

    const root = makeRoot();
    const initialized = await runInit(root);
    assert.equal(initialized.code, ExitCode.Ok, initialized.stderr.join('\n'));
    assertNoIndexWarning(await runGraph(root, false), 'init 直後');
  });
});
