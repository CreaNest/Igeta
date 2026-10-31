import { createHash, timingSafeEqual } from 'node:crypto';

export const MAX_FAILURES = 5;
export const LOCK_MS = 15 * 60_000;

export type LoginResult = 'ok' | 'empty' | 'wrong' | 'locked';

/** 管理ログインの判定。5 回連続で失敗したら、5 回目の応答から 15 分ロックする */
export class LoginGuard {
  private failures = 0;
  private lockedUntil: number | null = null;

  constructor(private readonly passcode: string) {}

  attempt(input: string, now: Date): LoginResult {
    if (this.lockedUntil !== null) {
      if (now.getTime() < this.lockedUntil) return 'locked';
      this.lockedUntil = null;
      this.failures = 0;
    }
    if (input === '') return 'empty';
    if (sameSecret(input, this.passcode)) {
      this.failures = 0;
      return 'ok';
    }
    this.failures += 1;
    if (this.failures >= MAX_FAILURES) {
      this.lockedUntil = now.getTime() + LOCK_MS;
      return 'locked';
    }
    return 'wrong';
  }
}

function sameSecret(a: string, b: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export const LOGIN_MESSAGE: Record<Exclude<LoginResult, 'ok'>, string> = {
  empty: 'パスコードを入力してください',
  wrong: 'パスコードが正しくありません',
  locked: 'ログインを一時的に制限しています。15分後に再度お試しください',
};
