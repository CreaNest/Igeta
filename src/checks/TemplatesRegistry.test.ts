// node --test dist/checks/TemplatesRegistry.test.js
// templates/ の変種の置き場 (Issue #30 の 2 件目)。登録と expand が、同じ VARIANT_FOLDERS の表から出ることを確かめる。
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { IGETA_ROOT } from '../core/Paths.js';
import { VARIANT_FOLDERS, templateBaseDir } from '../generators/TemplateExpandModule.js';
import { TEMPLATES_REGISTRY } from './TemplatesRegistry.js';

describe('templates/ の変種の置き場', () => {
  it('登録の置き場は従来の対応のとおり (backend/<変種>、frontend/admin・frontend/web) で、VARIANT_FOLDERS と一致する', () => {
    const registered = TEMPLATES_REGISTRY.variants.map((item) => [item.variant, item.folder]);
    assert.deepEqual(registered, [
      ['hono', 'backend/hono'],
      ['nestjs', 'backend/nestjs'],
      ['rust', 'backend/rust'],
      ['frontend', 'frontend/admin'],
      ['frontend-web', 'frontend/web'],
    ]);
    for (const item of TEMPLATES_REGISTRY.variants) assert.equal(item.folder, VARIANT_FOLDERS[item.variant]);
  });

  it('expand が使う templateBaseDir は、登録の置き場と同じ path を指す', () => {
    for (const item of TEMPLATES_REGISTRY.variants) {
      const fromRoot = relative(join(IGETA_ROOT, 'templates'), templateBaseDir(IGETA_ROOT, item.variant));
      assert.equal(fromRoot.split('\\').join('/'), item.folder);
    }
  });

  it('登録された変種の置き場は、実在する雛形のフォルダ', () => {
    for (const item of TEMPLATES_REGISTRY.variants) assert.equal(existsSync(join(IGETA_ROOT, 'templates', item.folder)), true, item.folder);
  });
});
