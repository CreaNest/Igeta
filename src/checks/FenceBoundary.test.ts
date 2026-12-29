// node --test dist/checks/FenceBoundary.test.js
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { IGETA_ROOT } from '../core/Paths.js';
import type { Violation } from '../core/Report.js';
import { DocGraphCheck } from './DocGraphCheck.js';
import { DocTemplateCheck, type DocTemplateResult } from './DocTemplateCheck.js';
import { RoleBoundaryCheck, UNDECIDED_HEADING_MESSAGE } from './RoleBoundaryCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

function makeRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-fenceboundary-'));
  workspaces.push(root);
  return root;
}

function write(root: string, relPath: string, content: string): void {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function makeTemplateRoot(): string {
  const root = makeRoot();
  cpSync(join(IGETA_ROOT, 'templates', 'docs'), join(root, 'templates', 'docs'), { recursive: true });
  mkdirSync(join(root, 'docs'), { recursive: true });
  return root;
}

function roleDoc(body: readonly string[]): string {
  return ['---', 'kind: crosscutting', '---', '', '# 題名', '', ...body, ''].join('\n');
}

const posix = (path: string | undefined): string => (path ?? '').split('\\').join('/');

const undecidedOnly = (violations: readonly Violation[]): readonly Violation[] =>
  violations.filter((violation) => violation.message.startsWith(UNDECIDED_HEADING_MESSAGE));

describe('RoleBoundaryCheck: コードフェンスの境界', () => {
  it('[TST-130] フェンスの中の未決の見出しは違反にせず、フェンスでない所の見出しは違反にする', () => {
    const root = makeRoot();
    write(root, 'docs/ai/specs/shared/01-tab.md', roleDoc(['\t```', '## 未決', '\t```']));
    write(root, 'docs/ai/specs/shared/02-info.md', roleDoc([' ``` a`b', '## 未決', ' ``` ']));
    write(root, 'docs/ai/specs/shared/03-four.md', roleDoc(['````', '```', '## 未決', '```', '````']));
    write(root, 'docs/ai/specs/shared/04-list.md', roleDoc(['1. x', '', '    ```', '    ## 未決', '    ```']));
    write(root, 'docs/ai/specs/shared/05-fullwidth.md', roleDoc(['　## 未決']));

    const check = new RoleBoundaryCheck();
    const violations = check.run({ targetRoot: root, igetaRoot: IGETA_ROOT });
    assert.deepEqual(undecidedOnly(violations).map((violation) => `${posix(violation.file)}:${violation.line ?? 0}`), [
      'docs/ai/specs/shared/01-tab.md:8',
      'docs/ai/specs/shared/02-info.md:8',
    ]);
    assert.deepEqual(violations, undecidedOnly(violations));
  });
});

describe('DocGraphCheck: 本文リンクのコードフェンスの境界', () => {
  it('[TST-134] フェンスの中と AUTOGEN 区間の切れたリンクは違反にせず、フェンスでない所と HTML コメントの中は違反にする', async () => {
    const root = makeRoot();
    write(
      root,
      'docs/design/01-tab.md',
      roleDoc(['\t```', '[tab-open](./missing-tab-open.md)', '\t```', '[tab-body](./missing-tab-body.md)']),
    );
    write(
      root,
      'docs/design/02-info.md',
      roleDoc([' ``` a`b', '[info-out](./missing-info-out.md)', ' ``` ', '[info-in](./missing-info-in.md)', ' ``` ']),
    );
    write(
      root,
      'docs/design/03-four.md',
      roleDoc(['````', '```', '[four-in](./missing-four-in.md)', '```', '````', '[four-out](./missing-four-out.md)']),
    );
    write(
      root,
      'docs/design/04-list.md',
      roleDoc(['1. x', '', '    ```', '    [list-in](./missing-list-in.md)', '    ```', '', '[list-out](./missing-list-out.md)']),
    );
    write(
      root,
      'docs/design/05-comment-autogen.md',
      roleDoc([
        '<!-- [comment](./missing-comment.md) -->',
        '<!-- AUTOGEN:sample:start -->',
        '[generated](./missing-generated.md)',
        '<!-- AUTOGEN:sample:end -->',
      ]),
    );

    const violations = await new DocGraphCheck().run({ targetRoot: root, igetaRoot: IGETA_ROOT });
    const links = violations.filter((violation) => violation.message.startsWith('[link]'));
    assert.deepEqual(
      links.map((violation) => `${posix(violation.file)}:${violation.line ?? 0}`),
      [
        'docs/design/01-tab.md:8',
        'docs/design/01-tab.md:10',
        'docs/design/02-info.md:8',
        'docs/design/03-four.md:12',
        'docs/design/04-list.md:13',
        'docs/design/05-comment-autogen.md:7',
      ],
    );
  });
});

interface FunctionListDocOptions {
  readonly leadingLines?: readonly string[];
  readonly sections?: readonly string[];
}

function functionListDoc({
  leadingLines = [],
  sections = ['1. 機能一覧', '2. 機能別の状態・権限', '3. カバレッジ確認'],
}: FunctionListDocOptions = {}): string {
  return [
    '---',
    'id: function-list',
    'title: 機能一覧',
    'kind: function-list',
    'arc42: 1',
    'depends_on: []',
    'relates_to: []',
    '---',
    '',
    '# 機能一覧',
    '',
    '> **TL;DR**: 最小の機能一覧。',
    '',
    ...leadingLines,
    ...(leadingLines.length === 0 ? [] : ['']),
    '## 関連',
    '',
    '| 区分 | 文書 | 対応 ID |',
    '|---|---|---|',
    '| 上流 (depends_on) | なし (最上流) | — |',
    '| 下流 | [画面設計](./screen-spec.md) | SCR-001 |',
    '',
    ...sections.flatMap((section) => [`## ${section}`, '', '| FN-001 | 内容 |', '']),
  ].join('\n');
}

function analyzeFunctionList(content: string): DocTemplateResult {
  const root = makeTemplateRoot();
  write(root, 'docs/design/basic/function-list.md', content);
  return new DocTemplateCheck({}).analyze({ targetRoot: root, igetaRoot: root });
}

const missingSectionMessage = '必須の節がない: ## 機能別の状態・権限';
const withoutSecondSection = ['1. 機能一覧', '3. カバレッジ確認'];

describe('DocTemplateCheck: コードフェンスの境界', () => {
  it('[TST-130] tab と info の行はフェンスを開かず、後ろの必須の節を読む', () => {
    assert.deepEqual(analyzeFunctionList(functionListDoc({ leadingLines: ['\t```'] })).violations, []);
    assert.deepEqual(analyzeFunctionList(functionListDoc({ leadingLines: [' ``` a`b'] })).violations, []);
  });

  it('[TST-130] four と list のフェンスの中だけにある必須の節は数えない', () => {
    const four = functionListDoc({
      leadingLines: ['````', '```', '## 2. 機能別の状態・権限', '```', '````'],
      sections: withoutSecondSection,
    });
    const list = functionListDoc({
      leadingLines: ['1. x', '', '    ```', '    ## 2. 機能別の状態・権限', '    ```'],
      sections: withoutSecondSection,
    });
    for (const content of [four, list]) {
      assert.deepEqual(analyzeFunctionList(content).violations.map((violation) => violation.message), [missingSectionMessage]);
    }
  });

  it('[TST-130] ~~~ のフェンスの中だけにある必須の節は数えない', () => {
    const content = functionListDoc({
      leadingLines: ['~~~', '## 2. 機能別の状態・権限', '~~~'],
      sections: withoutSecondSection,
    });
    assert.deepEqual(analyzeFunctionList(content).violations.map((violation) => violation.message), [missingSectionMessage]);
  });
});
