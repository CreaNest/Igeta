// node --test dist/checks/DocTemplateCheck.legacyRules.test.js
// 旧い構成の文書は、雛形を新しい構成の木へ移す前の必須節・行数上限・ID の接頭辞と形式 (core/LegacyTemplateRules.ts) で
// 検査され、新しい構成の文書は雛形そのもので検査されること (REQ-106、ADR-0005 決定 1・3・4)。
// 雛形は、旧い構成の値と食い違うように作った一時の置き場に置く (実際の雛形が今後変わっても、このテストは動く)。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ExitCode } from '../core/ExitCode.js';
import type { Violation } from '../core/Report.js';
import { Cli } from '../cli/Cli.js';
import { TemplateCheckCommand } from '../cli/commands/checkCommands.js';
import { DocTemplateCheck, type DocTemplateOptions, type DocTemplateResult } from './DocTemplateCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

/** 旧い構成の function-list の雛形の必須節 (LEGACY_TEMPLATE_RULES と同じ) */
const LEGACY_SECTIONS = ['機能一覧', '機能別の状態・権限', 'カバレッジ確認'];

/** 雛形と食い違う function-list の雛形: 必須節が 1 つ多く、行数上限が 20 行、ID は ZZ001 の形 (旧い構成の値は FN-nnn) */
const LIVE_TEMPLATE = [
  '---',
  'id: <kebab-slug>',
  'kind: function-list',
  'arc42: 1',
  'id_prefix: ZZ',
  'id_pattern: bare-numeric',
  'line_limit: 20',
  'depends_on: []',
  'relates_to: []',
  '---',
  '',
  '# 機能一覧',
  '',
  '> **TL;DR**: 雛形。',
  '',
  '## 関連',
  '',
  '| 区分 | 文書 | 対応 ID |',
  '|---|---|---|',
  '| 上流 (depends_on) | なし | — |',
  '| 下流 | (生成索引が出す) | — |',
  '',
  '## 機能一覧',
  '',
  '| ZZ001 | 内容 |',
  '',
  '## 新しい節',
  '',
].join('\n');

/** 旧い構成の必須節を満たす function-list。長さは filler 行で調整する */
function functionListDoc(id: string, fillerLines = 0): string {
  return [
    '---',
    `id: ${id}`,
    'kind: function-list',
    'arc42: 1',
    'depends_on: []',
    'relates_to: []',
    '---',
    '',
    '# 機能一覧',
    '',
    '> **TL;DR**: 機能一覧。',
    '',
    '## 関連',
    '',
    '| 区分 | 文書 | 対応 ID |',
    '|---|---|---|',
    '| 上流 (depends_on) | なし | — |',
    '| 下流 | なし | — |',
    '',
    ...LEGACY_SECTIONS.flatMap((section) => [`## ${section}`, '', '| FN-001 | 内容 |', '']),
    ...Array.from({ length: fillerLines }, () => 'x'),
    '',
  ].join('\n');
}

/** 固定の表に無い kind の文書。置き場所からは kind が決まらない場所に置く */
function customNoteDoc(): string {
  return [
    '---',
    'id: custom-note',
    'kind: custom-note',
    'depends_on: []',
    'relates_to: []',
    '---',
    '',
    '# カスタムノート',
    '',
    '> **TL;DR**: メモ。',
    '',
    '## 関連',
    '',
    '| 区分 | 文書 | 対応 ID |',
    '|---|---|---|',
    '| 上流 (depends_on) | なし | — |',
    '| 下流 | なし | — |',
    '',
  ].join('\n');
}

/** 固定の表に無い kind の雛形。表に在る kind だけの時と区別できるようにする */
const CUSTOM_NOTE_TEMPLATE = [
  '---',
  'id: custom-note-template',
  'kind: custom-note',
  '---',
  '',
  '# カスタムノート',
  '',
  '## 関連',
  '',
].join('\n');

function writeRootFile(root: string, relPath: string, content: string): void {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function makeRepo(docs: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-legacyrules-'));
  workspaces.push(root);
  writeRootFile(root, join('templates', 'docs', 'person', 'design', 'shared', '01-function-list.md'), LIVE_TEMPLATE);
  for (const [relPath, content] of Object.entries(docs)) writeRootFile(root, join('docs', relPath), content);
  return root;
}

function runCheck(
  root: string,
  options: DocTemplateOptions = {},
): { result: DocTemplateResult; warnings: readonly string[] } {
  const check = new DocTemplateCheck({ requireKind: true, ...options });
  const result = check.analyze({ targetRoot: root, igetaRoot: root });
  return { result, warnings: check.warnings };
}

const DEFAULT_CUSTOM_TEMPLATES: Readonly<Record<string, string>> = { '01-function-list.md': LIVE_TEMPLATE };

function makeCustomTemplateRepo(
  docs: Readonly<Record<string, string>>,
  templates: Readonly<Record<string, string>> = DEFAULT_CUSTOM_TEMPLATES,
): { root: string; templatesDir: string } {
  const root = makeRepo(docs);
  for (const [relPath, content] of Object.entries(templates)) writeRootFile(root, join('custom-templates', relPath), content);
  return { root, templatesDir: join(root, 'custom-templates') };
}

function analyzeWithCustomTemplates(
  docs: Readonly<Record<string, string>>,
  templates: Readonly<Record<string, string>> = DEFAULT_CUSTOM_TEMPLATES,
): { root: string; templatesDir: string; result: DocTemplateResult; warnings: readonly string[] } {
  const repo = makeCustomTemplateRepo(docs, templates);
  return { ...repo, ...runCheck(repo.root, { templatesDir: repo.templatesDir }) };
}

function analyze(docs: Readonly<Record<string, string>>): readonly Violation[] {
  return runCheck(makeRepo(docs)).result.violations;
}

const messagesOf = (violations: readonly Violation[], file: string): readonly string[] =>
  violations.filter((violation) => (violation.file ?? '').split('\\').join('/') === `docs/${file}`).map((violation) => violation.message);

describe('DocTemplateCheck: 旧い構成の文書は旧い構成の必須節で、新しい構成の文書は雛形で検査する', () => {
  it('旧い構成の置き場所の文書は、雛形が求める新しい節が無くても通る', () => {
    const violations = analyze({ 'design/basic/function-list.md': functionListDoc('legacy-function-list') });
    assert.deepEqual(messagesOf(violations, 'design/basic/function-list.md'), []);
  });

  it('新しい構成の置き場所の文書は、雛形が求める節が無ければ違反になる', () => {
    const violations = analyze({ 'person/design/shared/01-function-list.md': functionListDoc('v4-function-list') });
    assert.ok(messagesOf(violations, 'person/design/shared/01-function-list.md').some((message) => message.includes('必須の節がない: ## 新しい節')));
  });

  it('旧い構成の文書には行数上限が無く (旧い構成の function-list は上限なし)、新しい構成の ○ の kind の人の文書には雛形の上限を当てない (行数の違反は PersonFormCheck の 1 件だけ)', () => {
    const violations = analyze({
      'design/basic/function-list.md': functionListDoc('legacy-function-list', 100),
      'person/design/shared/01-function-list.md': functionListDoc('v4-function-list', 100),
    });
    assert.deepEqual(messagesOf(violations, 'design/basic/function-list.md'), []);
    const lineMessages = messagesOf(violations, 'person/design/shared/01-function-list.md').filter((message) => message.includes('行数上限'));
    assert.equal(lineMessages.length, 1, lineMessages.join('\n'));
    assert.match(lineMessages[0] ?? '', /^人の文書の行数上限 \(100\) を超えている: \d+ 行/);
  });

  it('ID の接頭辞・形式は、旧い構成の文書は旧い構成の値 (FN-nnn) で検査し、新しい構成の文書は雛形の値 (ZZ001) で検査する', () => {
    const violations = analyze({
      'design/basic/function-list.md': functionListDoc('legacy-function-list').replace('| FN-001 | 内容 |', '| FN-1 | 内容 |'),
      'person/design/shared/01-function-list.md': functionListDoc('v4-function-list'),
    });
    assert.deepEqual(messagesOf(violations, 'design/basic/function-list.md'), ['ID 形式が不正: FN-1 (FN-nnn の 3 桁)']);
    assert.ok(messagesOf(violations, 'person/design/shared/01-function-list.md').some((message) => message.includes('ZZnnn の ID が 1 件もない')));
  });
});

const customTemplatesWarning = (dir: string, kinds: readonly string[]): string =>
  `--templates の雛形 (${dir}) の必須の節・行数上限・ID の形を、次の kind の検査に使っていない: ${kinds.join('・')}。旧い構成 (docs/ の直下に person・ai・client が無い) の文書は、固定の表 (v0.4.0 の雛形の値) で検査する。新しい構成へ移すと (\`igeta docs-migrate\`)、渡した雛形で検査する`;

describe('[TST-109] template-check: 旧い構成で独自の雛形を使わない kind を警告に出す', () => {
  it('固定の表に在る kind を独自の雛形で検査しないことを 1 行警告し、違反は変えない', () => {
    const docs = {
      'design/basic/function-list.md': functionListDoc('legacy-function-list').replace('| FN-001 | 内容 |', '| FN-1 | 内容 |'),
    };
    const repo = makeCustomTemplateRepo(docs);
    const withTemplates = runCheck(repo.root, { templatesDir: repo.templatesDir });
    const withoutTemplates = runCheck(repo.root);
    assert.deepEqual(withTemplates.warnings, [customTemplatesWarning('custom-templates', ['function-list'])]);
    assert.equal(withoutTemplates.result.violations.length, 1);
    assert.deepEqual(withTemplates.result.violations, withoutTemplates.result.violations);
  });

  it('同じ kind の文書が 2 本あっても警告は 1 件で、kind は 1 回だけ出る', () => {
    const { warnings } = analyzeWithCustomTemplates({
      'design/basic/function-list.md': functionListDoc('legacy-function-list'),
      'design/basic/02-function-list.md': functionListDoc('legacy-function-list-2'),
    });
    assert.equal(warnings.length, 1);
    assert.equal((warnings[0]?.match(/function-list/g) ?? []).length, 1);
  });

  it('templatesDir を渡さなければ警告は空', () => {
    const { warnings } = runCheck(makeRepo({ 'design/basic/function-list.md': functionListDoc('legacy-function-list') }));
    assert.deepEqual(warnings, []);
  });

  it('新しい構成の repo では --templates を含む警告を出さない', () => {
    const { warnings } = analyzeWithCustomTemplates({
      'person/design/shared/01-function-list.md': functionListDoc('v4-function-list'),
    });
    assert.equal(warnings.some((warning) => warning.includes('--templates')), false);
  });

  it('固定の表に無い kind の文書だけなら警告は空で、その文書は検査される', () => {
    const { result, warnings } = analyzeWithCustomTemplates(
      { 'notes/custom.md': customNoteDoc() },
      { '01-function-list.md': LIVE_TEMPLATE, '02-custom-note.md': CUSTOM_NOTE_TEMPLATE },
    );
    assert.equal(result.checkedCount, 1);
    assert.deepEqual(warnings, []);
  });

  async function run(argv: readonly string[], cwd: string): Promise<{ code: number; out: string[]; err: string[] }> {
    const out: string[] = [];
    const err: string[] = [];
    const code = await new Cli().register(new TemplateCheckCommand()).run(['template-check', ...argv], {
      cwd,
      igetaRoot: cwd,
      stdout: (line) => out.push(line),
      stderr: (line) => err.push(line),
    });
    return { code, out, err };
  }

  it('旧い構成の repo に --templates を渡すと WARN を 1 行出し、渡さない時の終了コードと stdout は同じ', async () => {
    const docs = { 'design/basic/function-list.md': functionListDoc('legacy-function-list') };
    const { root, templatesDir } = makeCustomTemplateRepo(docs);
    const withTemplates = await run(['--root', root, '--templates', templatesDir], root);
    assert.equal(withTemplates.code, ExitCode.Ok, withTemplates.err.join('\n'));
    assert.deepEqual(withTemplates.out, ['OK template-check']);
    assert.equal(withTemplates.err.length, 1);
    assert.ok((withTemplates.err[0] ?? '').startsWith('WARN --templates の雛形'));

    const withoutTemplates = await run(['--root', root], root);
    assert.equal(withoutTemplates.code, ExitCode.Ok, withoutTemplates.err.join('\n'));
    assert.deepEqual(withoutTemplates.out, ['OK template-check']);
    assert.deepEqual(withoutTemplates.err, []);
  });
});
