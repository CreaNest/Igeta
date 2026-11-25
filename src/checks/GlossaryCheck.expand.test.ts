// node --test dist/checks/GlossaryCheck.expand.test.js
// テスト仕様 16 の TST-101・102・105: igeta expand で本当に展開した木 (hono・nestjs・rust・frontend) を、既定の範囲で突き合わせる。
import assert from 'node:assert/strict';
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { IGETA_ROOT } from '../core/Paths.js';
import { TemplateExpandModule } from '../generators/TemplateExpandModule.js';
import { locations, makeRepo, row, runGlossary, write } from './glossary/tree.test-support.js';

type Backend = 'hono' | 'nestjs' | 'rust';

const NAMES = { context: 'stock-item', aggregate: 'location', feature: 'location' };
const ROWS = [row('場所', '`Location`', 'stock-item'), row('名前', '`name`'), row('状態', '`status`')];
const MODULE = 'apps/shop/backend/src/modules';

/** 設計 (pr-b-design §2) の展開先の一覧。展開した木にこの path があることを確かめる */
const EXPECTED_PATHS: Readonly<Record<Backend | 'frontend', readonly string[]>> = {
  hono: [
    `${MODULE}/stock-item/domain/location.ts`,
    `${MODULE}/stock-item/domain/value-objects/location-name.ts`,
    `${MODULE}/stock-item/domain/ports/location.repository.port.ts`,
    `${MODULE}/stock-item/domain/errors/location-already-closed.error.ts`,
    `${MODULE}/stock-item/infrastructure/firestore/location.repository.ts`,
  ],
  nestjs: [
    `${MODULE}/stock-item/domain/location.ts`,
    `${MODULE}/stock-item/domain/value-objects/location-name.ts`,
    `${MODULE}/stock-item/domain/ports/location.repository.port.ts`,
    `${MODULE}/stock-item/domain/errors/location-already-closed.error.ts`,
    `${MODULE}/stock-item/infrastructure/firestore/location.repository.ts`,
  ],
  rust: [
    `${MODULE}/stock_item/domain/location.rs`,
    `${MODULE}/stock_item/domain/name.rs`,
    `${MODULE}/stock_item/domain/ports.rs`,
    `${MODULE}/stock_item/domain/errors.rs`,
    `${MODULE}/stock_item/infrastructure/firestore_tx.rs`,
  ],
  frontend: ['apps/shop/frontend/admin/src/features/location/domain/model.ts'],
};

/** 雛形の 1 単位を root に展開する */
function expandUnit(root: string, templatePath: string): void {
  const expand = new TemplateExpandModule({ targetRoot: root, igetaRoot: IGETA_ROOT });
  const plan = expand.prepare({ templatePath: join(IGETA_ROOT, 'templates', templatePath), app: 'shop', names: NAMES });
  assert.deepEqual([plan.violations, plan.missingNames], [[], []], templatePath);
  expand.execute(plan);
}

/** 用語集と、まとまり stock-item のフォルダを持つ repo に backend を展開する。hono には frontend も展開する */
function expandedRepo(backend: Backend): string {
  const root = makeRepo(ROWS, ['stock-item']);
  expandUnit(root, `backend/${backend}/src/modules/__context__`);
  if (backend === 'hono') expandUnit(root, 'frontend/admin/src/features/__feature__');
  return root;
}

const BACKENDS: readonly Backend[] = ['hono', 'nestjs', 'rust'];

describe('GlossaryCheck: 展開した木 (既定の範囲)', () => {
  it('[TST-101] hono・nestjs・rust と frontend を展開した木は、Location (stock-item)・name・status の用語集で指摘 0。展開先は設計の一覧と同じ', () => {
    for (const backend of BACKENDS) {
      const root = expandedRepo(backend);
      const expected = [...EXPECTED_PATHS[backend], ...(backend === 'hono' ? EXPECTED_PATHS.frontend : [])];
      for (const rel of expected) assert.ok(existsSync(join(root, rel)), `${backend}: 展開先に無い ${rel}`);
      assert.deepEqual(runGlossary(root), { violations: [], warnings: [] }, backend);
    }
  });

  it('[TST-102] hono の domain/location.ts に用語集に無い LocationCancellationFee を足すと、その宣言の行が 1 件', () => {
    const root = expandedRepo('hono');
    const rel = `${MODULE}/stock-item/domain/location.ts`;
    appendFileSync(join(root, rel), '\nexport type LocationCancellationFee = number;\n');
    const result = runGlossary(root);
    assert.equal(result.violations.length, 1, JSON.stringify(result.violations));
    assert.match(locations(result)[0] ?? '', new RegExp(`^${rel}:\\d+$`));
    assert.match(result.violations[0]?.message ?? '', /LocationCancellationFee/);
  });

  it('[TST-105] exclude を [] にすると、hono・nestjs は既定の suffixes で 0 件、rust は TransitionError・DomainError の 2 件', () => {
    for (const backend of BACKENDS) {
      const root = expandedRepo(backend);
      write(root, '.igeta.json', JSON.stringify({ glossary: { exclude: [] } }));
      const names = runGlossary(root).violations.map((violation) => /`(\w+)`/.exec(violation.message)?.[1]).sort();
      assert.deepEqual(names, backend === 'rust' ? ['DomainError', 'TransitionError'] : [], backend);
    }
  });
});
