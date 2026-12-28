// node --test dist/checks/ReferenceReading.test.js
// 参照でない項目の配列と depends_on の書き方を、向きと境界の検査で通し確かめる (テスト仕様 04 の G2・B5)。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { IGETA_ROOT } from '../core/Paths.js';
import type { Violation } from '../core/Report.js';
import { ContextBoundaryCheck } from './ContextBoundaryCheck.js';
import { DocGraphCheck } from './DocGraphCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

function makeRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-reference-reading-'));
  workspaces.push(root);
  return root;
}

function write(root: string, relPath: string, lines: readonly string[]): void {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${lines.join('\n')}\n`);
}

function docLines(id: string, kind: string, extra: readonly string[] = []): string[] {
  return [
    '---',
    `id: ${id}`,
    `title: ${id}`,
    'type: design',
    `kind: ${kind}`,
    'status: active',
    'owners: [eng]',
    ...extra,
    '---',
    '',
    `# ${id}`,
  ];
}

const ALPHA_PATH = 'docs/ai/specs/alpha/domain/01-x.md';
const PERSON_PATH = 'docs/person/design/shared/01-p.md';

function writeV4(root: string, dependencyLines: readonly string[]): void {
  write(root, 'docs/ai/specs/beta/domain/01-x.md', docLines('beta-inside', 'domain-model', ['context: beta', 'depends_on: [map]']));
  write(root, ALPHA_PATH, docLines('alpha-a', 'domain-model', ['context: alpha', ...dependencyLines]));
  write(root, PERSON_PATH, docLines('person-p', 'function-list', dependencyLines));
  write(root, 'docs/person/design/shared/00-map.md', docLines('map', 'map'));
}

const posixPath = (path: string | undefined): string => (path ?? '').split('\\').join('/');
const detail = (violations: readonly Violation[]): string =>
  violations.map((violation) => `${posixPath(violation.file)}:${violation.line ?? ''} ${violation.message}`).join('\n');

async function directionViolations(root: string): Promise<readonly Violation[]> {
  const violations = await new DocGraphCheck().run({ targetRoot: root, igetaRoot: IGETA_ROOT });
  return violations.filter((violation) => violation.message.startsWith('[direction]'));
}

function boundaryViolations(root: string, file?: string): readonly Violation[] {
  const violations = new ContextBoundaryCheck().run({ targetRoot: root, igetaRoot: root });
  return file === undefined ? violations : violations.filter((violation) => posixPath(violation.file) === file);
}

interface DependencyCase {
  readonly name: string;
  readonly lines: readonly string[];
}

const DEPENDENCY_CASES: readonly DependencyCase[] = [
  { name: '[x]', lines: ['depends_on: [beta-inside]'] },
  { name: 'ブロックの配列', lines: ['depends_on:', '  - beta-inside'] },
  { name: '[x]  # 注', lines: ['depends_on: [beta-inside]  # 注'] },
  { name: '[x]  #注', lines: ['depends_on: [beta-inside]  #注'] },
  { name: 'depends_on:  #注 とブロック', lines: ['depends_on:  #注', '  - beta-inside'] },
  { name: 'ブロックの行末の #注', lines: ['depends_on:', '  - beta-inside  #注'] },
  { name: '[] の後の継続行', lines: ['depends_on: []', '  - beta-inside'] },
  { name: '[map] の後の継続行', lines: ['depends_on: [map]', '  - beta-inside'] },
  { name: '1 つの値', lines: ['depends_on: beta-inside'] },
  { name: '引用符つき', lines: ['depends_on: ["beta-inside"]'] },
];

describe('参照の読み違い', () => {
  for (const testCase of DEPENDENCY_CASES) {
    it(`[TST-115] ${testCase.name}: 向きと境界の違反がちょうど 1 件`, async () => {
      const root = makeRoot();
      writeV4(root, testCase.lines);

      const directions = await directionViolations(root);
      assert.equal(directions.length, 1, detail(directions));
      assert.equal(posixPath(directions[0]?.file), PERSON_PATH);
      const boundaries = boundaryViolations(root);
      assert.equal(boundaries.length, 1, detail(boundaries));
      assert.equal(posixPath(boundaries[0]?.file), ALPHA_PATH);
    });
  }

  it('[TST-115] tags の配列に beta-inside を書いても、向きと境界の違反は 0 件', async () => {
    const cases: readonly DependencyCase[] = [
      { name: 'tags のブロックの配列', lines: ['depends_on: [map]', 'tags:', '  - beta-inside'] },
      { name: 'tags: [] の継続行', lines: ['depends_on: [map]', 'tags: []', '  - beta-inside'] },
    ];
    for (const testCase of cases) {
      const root = makeRoot();
      writeV4(root, testCase.lines);

      const directions = await directionViolations(root);
      assert.deepEqual(directions, [], `${testCase.name}: ${detail(directions)}`);
      const boundaries = boundaryViolations(root);
      assert.deepEqual(boundaries, [], `${testCase.name}: ${detail(boundaries)}`);
    }
  });

  it('[TST-115] external:beta-inside は境界の違反が 0 件', async () => {
    const root = makeRoot();
    writeV4(root, ['depends_on: [external:beta-inside]']);
    assert.deepEqual(boundaryViolations(root), []);
  });

  it('[TST-115] 旧い構成では [x] は違反 1 件、[x]  #注 は今と同じ 0 件', () => {
    const writeLegacy = (root: string, dependsOn: string): void => {
      write(root, 'docs/design/alpha/01-a.md', [
        '---',
        'id: alpha-a',
        'kind: requirements',
        'context: alpha',
        dependsOn,
        '---',
        '',
        '# alpha',
      ]);
      write(root, 'docs/design/beta/01-b.md', [
        '---',
        'id: beta-inside',
        'kind: requirements',
        'context: beta',
        'depends_on: []',
        '---',
        '',
        '# beta',
      ]);
    };

    const plain = makeRoot();
    writeLegacy(plain, 'depends_on: [beta-inside]');
    const plainViolations = boundaryViolations(plain, 'docs/design/alpha/01-a.md');
    assert.equal(plainViolations.length, 1, detail(plainViolations));

    const commented = makeRoot();
    writeLegacy(commented, 'depends_on: [beta-inside]  #注');
    assert.deepEqual(boundaryViolations(commented, 'docs/design/alpha/01-a.md'), []);
  });
});
