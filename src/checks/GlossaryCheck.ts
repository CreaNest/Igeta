// 用語集の英語識別子とソースの名前を突き合わせる検査 (docs-check の 1 本)。
// Spec: docs/ai/specs/shared/tests/16-glossary.md の GL1〜GL11 / ADR-0020 決定 1・3・5・6・7。
//
// 新しい構成の repo だけを見る。用語集 (`person/design/shared/` の `kind: glossary`) が 1 本あること、用語の表の 5 列と
// 行の形 (GL1〜GL5)、識別子がソースにあること・ドメインの export が用語集にあること (GL6〜GL8)、退いた節 (GL9) を指摘する。
// 図は使わない (図が無い repo でも止まらない)。範囲は `.igeta.json` の `glossary` (既定は igeta expand の展開先)。
// 指摘は、Igeta の版が GLOSSARY_VIOLATION_FROM_MAJOR より前なら警告、以降なら違反 (TaskProgressCheck と同じ)。
// 範囲が空で照合できないこと (GL11 (b)(c)) は、版によらず警告にする。

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Check, CheckContext } from '../core/Check.js';
import { isDirectory } from '../core/DocFiles.js';
import { parseFrontmatter } from '../core/Frontmatter.js';
import { readGlossaryTable } from '../core/Glossary.js';
import type { ColumnProblem } from '../core/Glossary.js';
import { resolveGlossaryConfig } from '../core/GlossaryConfig.js';
import type { GlossaryConfig } from '../core/GlossaryConfig.js';
import { loadIgetaConfig } from '../core/IgetaConfig.js';
import type { Violation } from '../core/Report.js';
import { detectLayout } from '../core/Role.js';
import { enforcementFromVersion } from '../core/Version.js';
import { findGlossaryDocs, retiredSectionFindings } from './glossary/docs.js';
import { matchSource } from './glossary/match.js';
import { contextSlugs, inspectRows } from './glossary/rows.js';
import type { GlossaryFinding } from './glossary/rows.js';

/** 指摘を違反にする Igeta のメジャー版。これより前の版では警告 */
export const GLOSSARY_VIOLATION_FROM_MAJOR = 1;

const RULE = '用語集は 1 つで、英語識別子はソースの名前と一致させる (Igeta の ADR-0020)';

/** 1 回の検査で集めたもの。problems は検査不能、notes は版によらない警告 */
interface Collected {
  readonly findings: readonly GlossaryFinding[];
  readonly notes: readonly string[];
  readonly problems: readonly Violation[];
}

/** `.igeta.json` の glossary を読む。形が不正なら検査不能 */
function readGlossaryConfig(root: string): { readonly config: GlossaryConfig } | { readonly violation: Violation } {
  const loaded = loadIgetaConfig(root);
  if ('violation' in loaded) return loaded;
  if (loaded.config.glossaryProblem !== undefined) return { violation: loaded.config.glossaryProblem };
  return { config: resolveGlossaryConfig(loaded.config.glossary) };
}

/** 列が欠けた表の指摘 (GL2)。用語の表が無いときは用語集の file に、あれば表の見出しの行に付ける */
function columnFindings(problems: readonly ColumnProblem[], file: string): GlossaryFinding[] {
  return problems.map((problem) => ({
    message: `「用語」の見出しの表に列が無い: ${problem.missingColumns.join('・')}。${RULE}`,
    file,
    ...(problem.line === 0 ? {} : { line: problem.line }),
  }));
}

/** 用語集 1 本を読み、表の形・行の形・ソースとの突き合わせの結果を返す (GL2〜GL8・GL11) */
function inspectGlossary(root: string, glossaryRel: string): Collected {
  const docsDir = join(root, 'docs');
  const file = `docs/${glossaryRel}`;
  const lines = readFileSync(join(docsDir, glossaryRel), 'utf8').split(/\r?\n/);
  const table = readGlossaryTable(lines, parseFrontmatter(lines)?.bodyStart ?? 0);
  const tableFindings = columnFindings(table.columnProblems, file);
  if (!table.hasIdentifierTable) return { findings: tableFindings, notes: [], problems: [] };

  const rows = inspectRows(table.rows, contextSlugs(docsDir), file);
  const findings = [...tableFindings, ...rows.findings];
  const loaded = readGlossaryConfig(root);
  if ('violation' in loaded) return { findings, notes: [], problems: [loaded.violation] };
  const matched = matchSource(root, { file, entries: rows.entries }, loaded.config);
  return { findings: [...findings, ...matched.findings], notes: matched.notes, problems: [] };
}

/** 用語集の本数を見て (GL1)、1 本なら中身を検査する */
function inspectGlossaries(root: string, docsDir: string): Collected {
  const glossaries = findGlossaryDocs(docsDir);
  const [only] = glossaries;
  if (glossaries.length === 1 && only !== undefined) return inspectGlossary(root, only);
  const found = glossaries.length === 0 ? '無い' : `${glossaries.length} 本ある (${glossaries.join('・')})`;
  const message = `用語集 (docs/person/design/shared/ の kind: glossary) が${found}。プロダクトに 1 本置く。${RULE}`;
  return { findings: [{ message, file: 'docs/person/design/shared' }], notes: [], problems: [] };
}

/** 用語集の識別子とソースの名前を突き合わせる検査 */
export class GlossaryCheck implements Check {
  readonly name = 'glossary-check';
  #warnings: string[] = [];

  /** 直近の run() の警告 (1.0.0 より前の指摘と、範囲が空で照合できないこと) */
  get warnings(): readonly string[] {
    return this.#warnings;
  }

  run(ctx: CheckContext): readonly Violation[] {
    this.#warnings = [];
    const docsDir = join(ctx.targetRoot, 'docs');
    if (!isDirectory(docsDir) || detectLayout(docsDir) !== 'v4') return [];

    const collected = inspectGlossaries(ctx.targetRoot, docsDir);
    const findings = [...retiredSectionFindings(docsDir, 'docs'), ...collected.findings];
    this.#warnings.push(...collected.notes);
    return [...collected.problems, ...this.#applyEnforcement(ctx.igetaRoot, findings)];
  }

  /** 指摘を版で警告か違反にする。指摘があって版が読めなければ検査不能 1 件 (GL10) */
  #applyEnforcement(igetaRoot: string, findings: readonly GlossaryFinding[]): Violation[] {
    if (findings.length === 0) return [];
    const enforcement = enforcementFromVersion(igetaRoot, GLOSSARY_VIOLATION_FROM_MAJOR);
    if (enforcement.kind === 'cannot-check') {
      return [{ severity: 'cannot-check', message: `Igeta の版を読めないため、用語集の指摘を警告にするか違反にするかを決められない: ${enforcement.detail}` }];
    }
    if (enforcement.kind === 'violation') {
      return findings.map((finding) => ({ severity: 'violation', message: finding.message, file: finding.file, ...(finding.line === undefined ? {} : { line: finding.line }) }));
    }
    for (const finding of findings) {
      const location = finding.line === undefined ? finding.file : `${finding.file}:${finding.line}`;
      this.#warnings.push(`${location} ${finding.message} (警告。Igeta ${GLOSSARY_VIOLATION_FROM_MAJOR}.0.0 から違反)`);
    }
    return [];
  }
}
