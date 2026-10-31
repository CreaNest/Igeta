import { describe, expect, it } from 'vitest';
import { LoginGuard } from '../../server/domain/admin-auth';

const at = (minutes: number) => new Date(Date.UTC(2026, 9, 31, 0, minutes));

describe('管理ログイン (FN_4 Rule 1.1.1・1.1.2)', () => {
  it('一致すれば ok、空は empty、違えば wrong', () => {
    const guard = new LoginGuard('secret');
    expect(guard.attempt('', at(0))).toBe('empty');
    expect(guard.attempt('x', at(0))).toBe('wrong');
    expect(guard.attempt('secret', at(0))).toBe('ok');
  });
  it('4 回失敗しても 5 回目に正しければ ok', () => {
    const guard = new LoginGuard('secret');
    for (let i = 0; i < 4; i += 1) expect(guard.attempt('x', at(0))).toBe('wrong');
    expect(guard.attempt('secret', at(0))).toBe('ok');
  });
  it('5 回目の失敗でロックし、14 分 59 秒後も正しいパスコードを拒む', () => {
    const guard = new LoginGuard('secret');
    for (let i = 0; i < 4; i += 1) guard.attempt('x', at(0));
    expect(guard.attempt('x', at(0))).toBe('locked');
    expect(guard.attempt('secret', new Date(at(15).getTime() - 1000))).toBe('locked');
  });
  it('15 分たてば解ける', () => {
    const guard = new LoginGuard('secret');
    for (let i = 0; i < 5; i += 1) guard.attempt('x', at(0));
    expect(guard.attempt('secret', at(15))).toBe('ok');
  });
  it('成功で連続失敗の回数が 0 に戻る', () => {
    const guard = new LoginGuard('secret');
    for (let i = 0; i < 4; i += 1) guard.attempt('x', at(0));
    guard.attempt('secret', at(0));
    for (let i = 0; i < 4; i += 1) expect(guard.attempt('x', at(0))).toBe('wrong');
  });
});
