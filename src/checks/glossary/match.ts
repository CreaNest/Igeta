// 用語集の識別子とソースの名前の突き合わせ (テスト仕様 16 の GL6〜GL8・GL11)。
// 範囲を読んで、識別子 → ソース (GL6・GL7) と、ドメインの export → 識別子 (GL8) の 2 つの向きで照合する。

import { matchesGlob } from '../../gate/PathGlob.js';
import type { GlossaryConfig } from '../../core/GlossaryConfig.js';
import { toKebab, toSnake } from '../../core/Naming.js';
import { listSourceFiles, readSourceFile } from '../../core/SourceNames.js';
import type { SourceFile } from '../../core/SourceNames.js';
import { NONE } from './rows.js';
import type { GlossaryEntry, GlossaryFinding } from './rows.js';

/** 突き合わせの結果。notes は版によらず警告にするもの (GL11 (b)(c)) */
export interface MatchResult {
  readonly findings: readonly GlossaryFinding[];
  readonly notes: readonly string[];
}

/** 行のまとまりで数えるファイル。`—` の行は全部、まとまり c の行は c のファイルだけ */
const filesFor = (entry: GlossaryEntry, files: readonly SourceFile[]): readonly SourceFile[] =>
  entry.context === NONE ? files : files.filter((file) => file.context === entry.context);

/** 識別子がソースに無い指摘 (GL6・GL7) */
function missingInSource(entries: readonly GlossaryEntry[], files: readonly SourceFile[], glossaryFile: string): GlossaryFinding[] {
  return entries.flatMap((entry): GlossaryFinding[] => {
    const scope = filesFor(entry, files);
    const where = entry.context === NONE ? '範囲のソース' : `まとまり ${entry.context} のソース`;
    if (entry.form === 'type') {
      const isDeclared = scope.some((file) => file.declarations.some((declaration) => declaration.name === entry.identifier));
      return isDeclared ? [] : [{ message: `\`${entry.identifier}\` の export の宣言が${where}に無い`, file: glossaryFile, line: entry.line }];
    }
    if (entry.form === 'attribute') {
      const forms = [entry.identifier, toSnake(toKebab(entry.identifier)), toKebab(entry.identifier)];
      const isUsed = scope.some((file) => forms.some((form) => file.words.has(form)));
      return isUsed ? [] : [{ message: `\`${entry.identifier}\` (${forms.slice(1).join('・')} の形も) が${where}に語として出ない`, file: glossaryFile, line: entry.line }];
    }
    return [];
  });
}

/** ドメインの export が用語集の識別子 (と後ろの語) に無い指摘 (GL8) */
function missingInGlossary(entries: readonly GlossaryEntry[], domainFiles: readonly SourceFile[], suffixes: readonly string[]): GlossaryFinding[] {
  const types = entries.filter((entry) => entry.form === 'type');
  return domainFiles.flatMap((file) =>
    file.declarations.flatMap((declaration): GlossaryFinding[] => {
      const isCovered = types.some((entry) => {
        const isSameContext = entry.context === NONE || entry.context === file.context;
        const names = [entry.identifier, ...suffixes.map((suffix) => `${entry.identifier}${suffix}`)];
        return isSameContext && names.includes(declaration.name);
      });
      if (isCovered) return [];
      return [{ message: `ドメインの export \`${declaration.name}\` が用語集の識別子 (と後ろに付けてよい語 ${suffixes.join('・')}) に無い`, file: file.rel, line: declaration.line }];
    }),
  );
}

/** 突き合わせる用語集。file は repo のルートからの相対パス */
export interface GlossaryInput {
  readonly file: string;
  readonly entries: readonly GlossaryEntry[];
}

/** 範囲を読んで突き合わせる */
export function matchSource(root: string, glossary: GlossaryInput, config: GlossaryConfig): MatchResult {
  const { file: glossaryFile, entries } = glossary;
  const sourceRels = listSourceFiles(root, config.source);
  const domainRels = listSourceFiles(root, config.domain);
  const files = [...new Set([...sourceRels, ...domainRels])].sort().map((rel) => readSourceFile(root, rel));
  const domainSet = new Set(domainRels.filter((rel) => !config.exclude.some((glob) => matchesGlob(rel, glob))));
  const domainFiles = files.filter((file) => domainSet.has(file.rel));

  const notes: string[] = [];
  if (config.isDefaultDomain && domainRels.length === 0 && sourceRels.length > 0) {
    notes.push(`glossary.domain の既定 (${config.domain.join('・')}) に当たるファイルが無い。.igeta.json の glossary.domain にドメインの範囲を書くか、[] で逆向きの照合を外す`);
  }
  const hasIdentifiers = entries.some((entry) => entry.form !== 'none');
  if (hasIdentifiers && files.length === 0) {
    notes.push(`用語集に英語識別子があるのに、glossary.source (${config.source.join('・')}) に当たるソースが無いので、識別子の実在を見ていない`);
    return { findings: [], notes };
  }
  return { findings: [...missingInSource(entries, files, glossaryFile), ...missingInGlossary(entries, domainFiles, config.suffixes)], notes };
}
