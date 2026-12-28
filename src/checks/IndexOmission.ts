// 索引の読み方を広げると生成物が変わるので、ここでは原因の文言だけを作る。

import { parseFrontmatter } from '../core/Frontmatter.js';

const stripComment = (value: string): string => value.replace(/\s+#.*$/, '').trim();
const isArrayItem = (line: string | undefined): boolean => line?.startsWith('  - ') === true;

export function omissionReason(text: string): string | null {
  const lines = text.split('\n');
  const parsed = parseFrontmatter(lines);
  if (parsed === null) return null;

  const end = parsed.bodyStart - 1;
  const reasons: string[] = [];
  if (lines[0] !== '---') reasons.push('始まりの `---` の前後に空白がある');
  if (lines[end] !== '---') reasons.push('終わりの `---` の前後に空白がある');
  if (end === lines.length - 1) reasons.push('終わりの `---` の後ろに改行が無い');

  const frontmatterLines = lines.slice(1, end);
  const looseIdLines = frontmatterLines.filter((line) => /^\s*id\s*:/i.test(line));
  // 厳密な読み方では同じ鍵を後ろの行が上書きするので、原因も最後の `id:` を見る。
  let exactIdAt = -1;
  for (const [index, line] of frontmatterLines.entries()) {
    if (/^id:/.test(line)) exactIdAt = index;
  }
  if (looseIdLines.length === 0) {
    reasons.push('id が無い');
  } else if (exactIdAt === -1) {
    reasons.push(`id の書き方が違う (\`${looseIdLines[0]?.trim() ?? ''}\`。\`id: <値>\` と書く)`);
  } else {
    const value = stripComment(/^id:(.*)$/.exec(frontmatterLines[exactIdAt] ?? '')?.[1] ?? '');
    const continuesArray = isArrayItem(frontmatterLines[exactIdAt + 1]);
    if (value === '' && !continuesArray) reasons.push('id が空');
    if ((value.startsWith('[') && value.endsWith(']')) || (value === '' && continuesArray)) {
      reasons.push('id が 1 つの文字列でない');
    }
  }

  return reasons.length === 0 ? 'frontmatter を読めない' : reasons.join('・');
}
