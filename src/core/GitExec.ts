// git の子プロセス実行を 1 か所に集める。
// 失敗は例外で投げず Result で返す。エラーをどう見せるかは呼ぶ側が決める。

import { execFileSync } from 'node:child_process';

type GitExecResult =
  | { readonly ok: true; readonly value: Buffer }
  | { readonly ok: false; readonly reason: string; readonly status: number | null };

interface GitExecOptions {
  readonly input?: string;
  readonly maxBufferBytes?: number;
}

const DEFAULT_MAX_BUFFER_BYTES = 256 * 1024 * 1024;

/** 終了コードは Error の型に無いので、in で絞り込んでから読む */
function exitStatus(error: unknown): number | null {
  if (typeof error !== 'object' || error === null || !('status' in error)) return null;
  return typeof error.status === 'number' ? error.status : null;
}

/** 呼び出し側が例外ではなく結果で分岐できるように、失敗も返り値にする */
export function runGit(root: string, args: readonly string[], options?: GitExecOptions): GitExecResult {
  const maxBuffer = options?.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
  const input = options?.input;
  try {
    const value = input === undefined
      ? execFileSync('git', ['-C', root, ...args], { maxBuffer, stdio: ['ignore', 'pipe', 'pipe'] })
      : execFileSync('git', ['-C', root, ...args], { input, maxBuffer, stdio: ['pipe', 'pipe', 'pipe'] });
    return { ok: true, value };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message.trim() : String(error),
      status: exitStatus(error),
    };
  }
}
