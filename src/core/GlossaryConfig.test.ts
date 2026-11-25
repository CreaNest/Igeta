// node --test dist/core/GlossaryConfig.test.js
// `.igeta.json` の glossary の形の検査と既定値 (テスト仕様 16 の GL11)。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_GLOSSARY_DOMAIN, DEFAULT_GLOSSARY_EXCLUDE, DEFAULT_GLOSSARY_SOURCE, DEFAULT_GLOSSARY_SUFFIXES, parseGlossarySettings, resolveGlossaryConfig } from './GlossaryConfig.js';
import { parseIgetaConfig } from './IgetaConfig.js';

describe('GlossaryConfig', () => {
  it('書いてなければ既定値。suffixes は既定に足し、domain を書いたら既定ではない', () => {
    assert.deepEqual(resolveGlossaryConfig({}), {
      source: DEFAULT_GLOSSARY_SOURCE,
      domain: DEFAULT_GLOSSARY_DOMAIN,
      exclude: DEFAULT_GLOSSARY_EXCLUDE,
      suffixes: DEFAULT_GLOSSARY_SUFFIXES,
      isDefaultDomain: true,
    });
    const resolved = resolveGlossaryConfig({ domain: [], suffixes: ['Fee'] });
    assert.deepEqual([resolved.domain, resolved.suffixes.at(-1), resolved.isDefaultDomain], [[], 'Fee', false]);
  });

  it('形の誤り (オブジェクトでない・配列でない・glob にならない・PascalCase でない語) は検査不能', () => {
    for (const value of ['src', { source: 'apps' }, { exclude: ['/abs'] }, { domain: [1] }, { suffixes: ['fee'] }, { suffixes: [1] }]) {
      const parsed = parseGlossarySettings(value, '.igeta.json');
      assert.ok('violation' in parsed && parsed.violation.severity === 'cannot-check', JSON.stringify(value));
    }
  });

  it('.igeta.json の glossary の誤りは、ほかの設定を生かして glossaryProblem にだけ出る', () => {
    const loaded = parseIgetaConfig(JSON.stringify({ humanPaths: ['src/**'], glossary: { suffixes: [1] } }), '.igeta.json');
    assert.ok('config' in loaded);
    assert.deepEqual([loaded.config.humanPaths, loaded.config.glossary, loaded.config.glossaryProblem?.severity], [['src/**'], {}, 'cannot-check']);
  });
});
