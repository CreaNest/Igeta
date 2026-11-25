// テストの木に置く用語集 (テスト仕様 16)。新しい構成の木は用語集が無いと GL1 の指摘が出るので、
// 「違反 0・警告 0」を確かめる木 (TST-117) と GlossaryCheck のテストが、同じ 1 本を置く。

/** 用語集を置くパス (repo のルートからの相対) */
export const GLOSSARY_PATH = 'docs/person/design/shared/10-glossary.md';

/** 5 列の用語集。rows は表の行 (`| 用語 | \`Id\` | — | 定義 | — |` の形)。省略すると表は空 (init 直後と同じ) */
export function glossaryDoc(rows: readonly string[] = []): string {
  return [
    '---',
    'id: glossary',
    'kind: glossary',
    'arc42: 12',
    '---',
    '',
    '# 用語集',
    '',
    '## 2. 用語',
    '',
    '| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |',
    '|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}
