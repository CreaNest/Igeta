// GitHub の応答を gh 経由で読む境界。保護の判定から分け、同じ失敗の解釈を共有する。

import { spawnSync } from 'node:child_process';

export type GhResult =
  | { readonly kind: 'exited'; readonly status: number; readonly stdout: string; readonly stderr: string }
  /** gh を動かせなかった (PATH に無いなど)。reason は利用者に見せる */
  | { readonly kind: 'not-run'; readonly reason: string };

export type GhRunner = (args: readonly string[], cwd: string) => GhResult;

/** gh が応答しないまま、点検が止まり続けないための時間切れ (R7)。 */
const GH_TIMEOUT_MS = 60_000;

/** gh を実行する。timeoutMs を過ぎても終わらなければ打ち切って not-run にする (テストが短い時間に差し替える)。 */
export function runGh(args: readonly string[], cwd: string, timeoutMs: number = GH_TIMEOUT_MS): GhResult {
  // 無視できる信号では時間切れにならないため、打ち切りは SIGKILL にする
  const result = spawnSync('gh', [...args], { cwd, encoding: 'utf8', timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024 });
  if (result.error !== undefined) {
    const code = (result.error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return { kind: 'not-run', reason: 'gh が見つからない (PATH に無い)' };
    if (code === 'ETIMEDOUT') return { kind: 'not-run', reason: `gh が ${timeoutMs / 1000} 秒以内に終わらなかった` };
    return { kind: 'not-run', reason: `gh を実行できない: ${result.error.message}` };
  }
  if (result.status === null) return { kind: 'not-run', reason: `gh が signal ${String(result.signal)} で終わった` };
  return { kind: 'exited', status: result.status, stdout: result.stdout, stderr: result.stderr };
}

type JsonObject = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value);
const firstLine = (text: string): string => text.trim().split('\n')[0] ?? '';

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** `gh api` の結果。成功なら本文、失敗なら GitHub の応答の種類と理由。 */
export type ApiOutcome =
  | { readonly kind: 'body'; readonly body: unknown }
  | { readonly kind: 'not-protected' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'unavailable'; readonly message: string }
  | { readonly kind: 'failed'; readonly reason: string };

// 保護も ruleset も置けない契約のときに GitHub が返す文 (403)。契約の問題なので、読めなかったのではなく、使えない
const CONTRACT_MESSAGE = /upgrade to github|make this repository public/i;

export function callApi(run: GhRunner, cwd: string, path: string): ApiOutcome {
  const result = run(['api', path], cwd);
  if (result.kind === 'not-run') return { kind: 'failed', reason: result.reason };
  if (result.status === 0) {
    const body = parseJson(result.stdout);
    return body === undefined ? { kind: 'failed', reason: `gh api ${path} の出力を JSON として読めない` } : { kind: 'body', body };
  }
  const error = parseJson(result.stdout);
  const message = isObject(error) && typeof error['message'] === 'string' ? error['message'] : '';
  if (CONTRACT_MESSAGE.test(message)) return { kind: 'unavailable', message };
  if (message === 'Branch not protected') return { kind: 'not-protected' };
  if ((isObject(error) && error['status'] === '404') || /\(HTTP 404\)/.test(result.stderr)) return { kind: 'not-found' };
  return { kind: 'failed', reason: `gh api ${path} が失敗した (終了コード ${result.status}): ${firstLine(result.stderr)}` };
}
