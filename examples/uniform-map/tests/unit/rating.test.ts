import { describe, expect, it } from 'vitest';
import { averageRating } from '../../server/domain/rating';

describe('平均評価 (FN_1 Rule 3.1.2)', () => {
  it('0 件は平均なし', () => expect(averageRating([])).toEqual({ average: null, count: 0 }));
  it('4・4・5 は 4.3', () => expect(averageRating([4, 4, 5])).toEqual({ average: 4.3, count: 3 }));
  it('4・4・4・5 (4.25) は四捨五入で 4.3', () => expect(averageRating([4, 4, 4, 5]).average).toBe(4.3));
  it('1・2 (1.5) は 1.5', () => expect(averageRating([1, 2]).average).toBe(1.5));
});
