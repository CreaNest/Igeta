// node --test dist/checks/DocGraphCheck.purpose.test.js
// init が置く 2 階層目の README.md を決まった目的の行で作るので、書き手が埋めなくても入口が読める (テスト仕様 04 の G7)。
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Cli } from '../cli/Cli.js';
import { DocsCheckCommand } from '../cli/commands/checkCommands.js';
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
  const root = mkdtempSync(join(tmpdir(), 'igeta-graph-purpose-'));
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

function doc(id: string, kind: string, dependsOn: readonly string[] = []): string[] {
  return [
    '---',
    `id: ${id}`,
    `title: ${id} の題名`,
    'type: design',
    `kind: ${kind}`,
    'status: active',
    'owners: [eng]',
    `depends_on: [${dependsOn.join(', ')}]`,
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

interface CommandRun {
  readonly code: ExitCode;
  readonly stdout: string[];
  readonly stderr: string[];
}

async function runCommand(command: DocsCheckCommand, root: string): Promise<CommandRun> {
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

const PURPOSES: ReadonlyArray<readonly [string, string]> = [
  ['docs/person/requirements/README.md', '要件の文書。`01-requirements.md` から始め、150 行を超えたらまとまりごとの文書へ分ける'],
  ['docs/person/design/README.md', '設計のうち、人が確定させる文書。全体共通は `shared/`、まとまりごとの文書はまとまりの名前のフォルダに置く'],
  ['docs/person/design/shared/README.md', '全体共通の設計の文書。入口は地図 (`00-map.md`)'],
];

const purposeLine = (purpose: string): string => `> このディレクトリの目的: ${purpose}`;

function readme(slug: string, purpose: string): string {
  return [
    '---',
    `id: ${slug}-index`,
    `title: ${slug} — 索引`,
    'type: index',
    'status: active',
    'owners: [eng]',
    '---',
    '',
    `# ${slug}`,
    '',
    purposeLine(purpose),
    '',
  ].join('\n');
}

describe('DocGraphCheck: README.md の目的の行', () => {
  it('[TST-118] init 直後の repo では、全部の README.md に「(要記入)」が無く、3 フォルダの目的の行は決まった文', async () => {
    const root = makeRoot();
    const initialized = await runInit(root);
    assert.equal(initialized.code, ExitCode.Ok, initialized.stderr.join('\n'));

    const readmes = globSync('docs/**/README.md', { cwd: root }).map((path) => path.split('\\').join('/'));
    for (const [path] of PURPOSES) assert.ok(readmes.includes(path), `${path} が無い: ${readmes.join(', ')}`);
    for (const relPath of readmes) {
      assert.equal(read(root, relPath).includes('(要記入)'), false, relPath);
    }
    for (const [path, purpose] of PURPOSES) {
      assert.ok(read(root, path).split('\n').includes(purposeLine(purpose)), `${path}: ${read(root, path)}`);
    }

    const checked = await runCommand(new DocsCheckCommand(), root);
    assert.equal(checked.code, ExitCode.Ok, checked.stderr.join('\n'));
  });

  it('[TST-118] 既に在る README.md の目的の行は、手書きでも「(要記入)」でも書き換えない', async () => {
    const root = makeRoot();
    writeBase(root);
    writeRaw(root, 'docs/person/requirements/README.md', readme('requirements', '手書きの目的'));
    writeRaw(root, 'docs/person/design/README.md', readme('design', '(要記入)'));
    writeRaw(root, 'docs/person/design/shared/README.md', readme('shared', '手書きの目的'));

    const first = await runGraph(root, true);
    assert.deepEqual(first.violations, [], `write 1 回目: ${detail(first)}`);
    const second = await runGraph(root, true);
    assert.deepEqual(second.violations, [], `write 2 回目: ${detail(second)}`);

    assert.ok(read(root, 'docs/person/requirements/README.md').split('\n').includes(purposeLine('手書きの目的')));
    assert.ok(read(root, 'docs/person/design/README.md').split('\n').includes(purposeLine('(要記入)')));
    assert.ok(read(root, 'docs/person/design/shared/README.md').split('\n').includes(purposeLine('手書きの目的')));
  });

  it('[TST-118] 表に無いフォルダ (docs/ai/specs/shared) は「(要記入)」で作る', async () => {
    const root = makeRoot();
    writeBase(root);
    write(root, 'docs/ai/specs/shared/01-crosscutting.md', doc('crosscutting', 'crosscutting', ['requirements']));

    const written = await runGraph(root, true);
    assert.deepEqual(written.violations, [], detail(written));

    assert.ok(
      read(root, 'docs/ai/specs/shared/README.md').split('\n').includes(purposeLine('(要記入)')),
      read(root, 'docs/ai/specs/shared/README.md'),
    );
  });

  it('[TST-118] 旧い構成の同じ名前のフォルダ (docs/design/shared) は「(要記入)」のまま', async () => {
    const root = makeRoot();
    // 上流を持たない文書は階層の違反になるので、根になれる kind にする
    write(root, 'docs/design/shared/01-x.md', doc('x', 'requirements'));

    const written = await runGraph(root, true);
    assert.deepEqual(written.violations, [], detail(written));

    assert.ok(
      read(root, 'docs/design/shared/README.md').split('\n').includes(purposeLine('(要記入)')),
      read(root, 'docs/design/shared/README.md'),
    );
  });

  it('[TST-118] 目的の文は文書体系の手引きのフォルダの図と食い違わない', () => {
    const guide = read(IGETA_ROOT, 'templates/docs/ai/handbook/how-to/01-document-taxonomy.md');
    const lines = guide.split('\n');
    const requirements = lines.find((line) => line.includes('requirements/') && line.includes('01-requirements.md'));
    assert.ok(requirements?.includes('150 行を超えたら'), requirements ?? 'requirements/ の行が無い');
    const shared = lines.find((line) => line.includes('shared/') && line.includes('全体共通') && line.includes('00-map.md'));
    assert.ok(shared !== undefined, 'shared/ の行に 全体共通 と 00-map.md が無い');
  });
});
