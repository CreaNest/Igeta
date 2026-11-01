// node --test dist/checks/GlossaryCheck.rows.test.js
// テスト仕様 16 の GL1〜GL5・GL9: 用語集の本数・表の列・行の形・退いた節 (TST-107・109・110・114)。版は違反になる 1.0.0。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GLOSSARY_PATH, glossaryDoc } from './glossaryDoc.test-support.js';
import { locations, makeDir, makeRepo, row, runGlossary, write } from './glossary/tree.test-support.js';

const OLD_GLOSSARY = ['---', 'id: glossary', 'kind: glossary', '---', '', '## 2. 用語', '', '| 用語 | 定義 | 混同しやすい語 |', '|---|---|---|', '| 予約 | 枠を押さえたこと | — |', ''].join('\n');

describe('GlossaryCheck: 用語集の本数と表 (GL1・GL2)', () => {
  it('[TST-107] 旧い構成の repo と docs の無い repo は、何も読まない', () => {
    const legacy = makeDir();
    write(legacy, 'docs/product/01-requirements.md', '---\nkind: requirements\n---\n\n# 要件\n');
    assert.deepEqual(runGlossary(legacy), { violations: [], warnings: [] });
    assert.deepEqual(runGlossary(makeDir()), { violations: [], warnings: [] });
  });

  it('[TST-109] 用語集が無い / 2 本ある / 旧い 3 列、はどれも 1 件で、ソースとの突き合わせは当てない', () => {
    const missing = makeDir();
    write(missing, 'docs/person/README.md', '# person\n');
    assert.deepEqual(locations(runGlossary(missing)), ['docs/person/design/shared']);

    const twice = makeRepo([]);
    write(twice, 'docs/person/design/shared/11-glossary.md', glossaryDoc());
    const twiceResult = runGlossary(twice);
    assert.deepEqual(locations(twiceResult), ['docs/person/design/shared']);
    assert.match(twiceResult.violations[0]?.message ?? '', /2 本ある/);

    const old = makeDir();
    write(old, GLOSSARY_PATH, OLD_GLOSSARY);
    const oldResult = runGlossary(old);
    assert.deepEqual(locations(oldResult), [`${GLOSSARY_PATH}:8`]);
    assert.match(oldResult.violations[0]?.message ?? '', /英語識別子・まとまり/);
  });
});

describe('GlossaryCheck: 行の形 (GL3〜GL5)', () => {
  it('[TST-110] 識別子の悪い形 5 つは 5 件 / まとまり bookng は 1 件 / 用語の重複と識別子の重複は 2 件', () => {
    const badForms = [row('空', ''), row('二つ', '`Booking`・`Slot`'), row('スネーク', '`reserved_at`'), row('日本語', '予約'), row('仮置き', '`<識別子>`')];
    assert.equal(runGlossary(makeRepo(badForms)).violations.length, 5);

    assert.equal(runGlossary(makeRepo([row('予約', '—', 'bookng')], ['booking'])).violations.length, 1);

    const duplicated = makeRepo([row('施設', '—'), row('施設', '—'), row('予約', '`Booking`', 'booking'), row('予約枠', '`Booking`', 'booking')], ['booking']);
    write(duplicated, 'apps/shop/backend/src/modules/booking/application/booking.ts', 'export class Booking {}\n');
    const result = runGlossary(duplicated);
    assert.deepEqual(locations(result), [`${GLOSSARY_PATH}:14`, `${GLOSSARY_PATH}:16`]);
  });
});

describe('GlossaryCheck: 表が分かれた用語集 (GL2〜GL5)', () => {
  it('[TST-120] 2 つ目の「用語」の見出しの表の行も GL3 で見る。小見出しを挟んだ表は列の欠けにならず、5 列の崩れた表は GL2 で見出しの行を指す', () => {
    const lines = [
      '---', 'id: glossary', 'kind: glossary', '---', '', '## 2. 用語', '', '### 2.1 予約', '',
      '| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |', '|---|---|---|---|---|', row('施設', '—'), '',
      '| 場面 | 使う語 | 使わない語 |', '|---|---|---|', '| 受付 | 予約 | 仮押さえ |', '',
      '## 2b. 用語 (請求)', '',
      '| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |', '|---|---|---|---|---|', row('請求', '`billing_id`'), '',
      '| 用語 | 英語識別子 | まとまり | 意味 |', '|---|---|---|---|', '| 枠 | — | — | 時間帯 |', '',
    ];
    const root = makeDir();
    write(root, GLOSSARY_PATH, lines.join('\n'));
    assert.deepEqual(locations(runGlossary(root)), [`${GLOSSARY_PATH}:24`, `${GLOSSARY_PATH}:22`]);
  });
});

describe('GlossaryCheck: 退いた節 (GL9)', () => {
  it('[TST-114] domain-model の「6. 用語の対応」と context-contract の「3. 用語」は 2 件。ほかの見出しとコードフェンスの中は数えない', () => {
    const root = makeRepo([], ['booking']);
    write(root, 'docs/ai/specs/booking/domain/01-booking.md', '---\nkind: domain-model\n---\n\n## 5. 図\n\n## 6. 用語の対応\n');
    write(root, 'docs/ai/specs/booking/contract.md', '---\nkind: context-contract\n---\n\n```markdown\n## 3. 用語\n```\n\n## 3. 用語\n\n## 4. 用語の補足\n');
    assert.deepEqual(locations(runGlossary(root)).sort(), ['docs/ai/specs/booking/contract.md:9', 'docs/ai/specs/booking/domain/01-booking.md:7']);
  });
});
