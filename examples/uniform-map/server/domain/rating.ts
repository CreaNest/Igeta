import type { Rating } from '../../shared/types.js';

/** 平均評価。小数第 2 位を四捨五入して小数第 1 位まで (4・4・4・5 → 4.25 → 4.3) */
export function averageRating(ratings: number[]): Rating {
  if (ratings.length === 0) return { average: null, count: 0 };
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  return { average: Math.round((sum * 10) / ratings.length) / 10, count: ratings.length };
}
