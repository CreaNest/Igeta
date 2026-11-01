// `.igeta.json` の `glossary` の節 (用語集の識別子とソースの突き合わせの範囲。ADR-0020 決定 6・テスト仕様 16 の GL11)。
// 設定ファイルを開くのは core/IgetaConfig.ts だけにし、ここは項目の形の検査と既定値だけを持つ (trace と同じ形)。
// 形の誤りは GlossaryCheck だけを検査不能にし、ほかの設定は生かす。

import { validateGlob } from '../gate/PathGlob.js';
import type { Violation } from './Report.js';

/** 識別子を探す範囲の既定。`igeta expand` が backend 3 変種と frontend を展開する先 */
export const DEFAULT_GLOSSARY_SOURCE: readonly string[] = ['apps/*/backend/src/**', 'apps/*/frontend/*/src/**'];

/** 逆向きの照合 (ドメインの export が用語集にあるか) の範囲の既定 */
export const DEFAULT_GLOSSARY_DOMAIN: readonly string[] = ['apps/*/backend/src/modules/*/domain/**'];

/** 逆向きから外す範囲の既定。port と error は技術の名前で、業務の語ではない */
export const DEFAULT_GLOSSARY_EXCLUDE: readonly string[] = [
  '**/domain/ports/**',
  '**/domain/errors/**',
  '**/domain/ports.rs',
  '**/domain/errors.rs',
];

/** 逆向きで用語の後ろに付けてよい語の既定。3 変種の雛形が domain/ に作る export から拾った */
export const DEFAULT_GLOSSARY_SUFFIXES: readonly string[] = ['Status', 'Name', 'Repository', 'AlreadyClosedError'];

/** `.igeta.json` の glossary に書いてあった項目。書いてない項目は undefined */
export interface GlossarySettings {
  readonly source?: readonly string[];
  readonly domain?: readonly string[];
  readonly exclude?: readonly string[];
  readonly suffixes?: readonly string[];
}

/** 既定値を足した、検査が使う設定 */
export interface GlossaryConfig {
  readonly source: readonly string[];
  readonly domain: readonly string[];
  readonly exclude: readonly string[];
  /** 既定の語に、設定で書いた語を足したもの (既定の語は外せない) */
  readonly suffixes: readonly string[];
  /** domain を書いていない (既定のまま)。既定の範囲が 0 件のときの警告 (GL11 (c)) に使う */
  readonly isDefaultDomain: boolean;
}

const GLOB_KEYS = ['source', 'domain', 'exclude'] as const;
const SUFFIX_RE = /^[A-Z][A-Za-z0-9]*$/;

const isStringList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** glob の項目 1 つの誤り。無ければ空文字 */
function globListProblem(record: Readonly<Record<string, unknown>>, key: (typeof GLOB_KEYS)[number]): string {
  const value = record[key];
  if (value === undefined) return '';
  if (!isStringList(value)) return `の ${key} は glob (文字列) の配列でなければならない`;
  for (const glob of value) {
    const reason = validateGlob(glob);
    if (reason !== null) return `の ${key} の ${JSON.stringify(glob)} は glob として使えない: ${reason}`;
  }
  return '';
}

/** suffixes の誤り。無ければ空文字 */
function suffixesProblem(value: unknown): string {
  if (value === undefined) return '';
  if (isStringList(value) && value.every((suffix) => SUFFIX_RE.test(suffix))) return '';
  return 'の suffixes は PascalCase の語 (例 "Fee") の配列でなければならない';
}

/** `glossary` の値 (JSON を読んだもの) の形を検査して GlossarySettings にする。undefined は「書いてない」 */
export function parseGlossarySettings(value: unknown, path: string): { readonly settings: GlossarySettings } | { readonly violation: Violation } {
  const fail = (message: string) => ({ violation: { severity: 'cannot-check', message: `${path} の glossary ${message}` } as const });
  if (value === undefined) return { settings: {} };
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail('はオブジェクトでなければならない');
  const record = value as Record<string, unknown>;
  for (const key of GLOB_KEYS) {
    const problem = globListProblem(record, key);
    if (problem !== '') return fail(problem);
  }
  const problem = suffixesProblem(record['suffixes']);
  if (problem !== '') return fail(problem);
  return { settings: record as GlossarySettings };
}

/** 設定の glossary を既定値で埋める */
export function resolveGlossaryConfig(settings: GlossarySettings): GlossaryConfig {
  return {
    source: settings.source ?? DEFAULT_GLOSSARY_SOURCE,
    domain: settings.domain ?? DEFAULT_GLOSSARY_DOMAIN,
    exclude: settings.exclude ?? DEFAULT_GLOSSARY_EXCLUDE,
    suffixes: [...DEFAULT_GLOSSARY_SUFFIXES, ...(settings.suffixes ?? [])],
    isDefaultDomain: settings.domain === undefined,
  };
}
