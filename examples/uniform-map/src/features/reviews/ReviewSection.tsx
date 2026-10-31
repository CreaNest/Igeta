import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Page, ReviewSort, ReviewView } from '../../../shared/types';
import { Field } from '../../Field';
import { api, query } from '../../api';
import { formatDate } from '../../format';
import { markReported, reportedIds } from './reported';

const PAGE_SIZE = 10;

/** SCR-FN1-02 のレビュー欄 (FN_2)。通報で非表示になったら onChanged で店舗詳細の評価を取り直す */
export function ReviewSection({ shopId, onChanged }: { shopId: string; onChanged: () => void }) {
  const [sort, setSort] = useState<ReviewSort>('new');
  const [items, setItems] = useState<ReviewView[]>([]);
  const [total, setTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [reported, setReported] = useState(reportedIds);
  const [message, setMessage] = useState('');

  const fetchPage = useCallback(
    (offset: number) => api<Page<ReviewView>>(`/shops/${shopId}/reviews${query({ sort, offset, limit: PAGE_SIZE })}`),
    [shopId, sort],
  );

  const reload = useCallback(
    (count = PAGE_SIZE) => {
      void Promise.all(Array.from({ length: Math.ceil(count / PAGE_SIZE) }, (_, i) => fetchPage(i * PAGE_SIZE))).then((pages) => {
        setItems(pages.flatMap((p) => p.items));
        setTotal(pages[0]?.total ?? 0);
        setLoaded(true);
      });
    },
    [fetchPage],
  );
  useEffect(() => reload(), [reload]);

  async function more() {
    const page = await fetchPage(items.length);
    setItems((current) => [...current, ...page.items]);
    setTotal(page.total);
  }

  async function report(review: ReviewView) {
    if (!window.confirm('このレビューを通報しますか？')) return;
    try {
      const result = await api<{ hidden: boolean }>(`/reviews/${review.id}/reports`, { method: 'POST' });
      markReported(review.id);
      setReported(reportedIds());
      setMessage('通報を受け付けました');
      if (result.hidden) {
        reload(items.length);
        onChanged();
      }
    } catch {
      setMessage('通報できませんでした。時間をおいて再度お試しください');
    }
  }

  return (
    <section className="reviews" aria-labelledby="reviews-heading">
      <div className="section-head">
        <h2 id="reviews-heading">レビュー</h2>
        <Link className="button" to={`/shops/${shopId}/reviews/new`}>
          レビューを書く
        </Link>
      </div>
      <Field label="並び順">
        {(id) => (
          <select id={id} value={sort} onChange={(e) => setSort(e.target.value as ReviewSort)}>
            <option value="new">新しい順</option>
            <option value="high">評価の高い順</option>
            <option value="low">評価の低い順</option>
          </select>
        )}
      </Field>
      {message && (
        <p className="flash" role="status">
          {message}
        </p>
      )}
      {loaded && items.length === 0 && <p className="empty">まだレビューはありません</p>}
      {items.map((review) => (
        <article key={review.id} className="review" aria-label={`${review.nickname}のレビュー`}>
          <header>
            <strong>{review.nickname}</strong>
            <span className="stars">★{review.rating}</span>
            <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
          </header>
          <p>{review.body}</p>
          <button type="button" className="link-button" disabled={reported.has(review.id)} onClick={() => void report(review)}>
            {reported.has(review.id) ? '通報済み' : '通報する'}
          </button>
        </article>
      ))}
      {items.length < total && (
        <button type="button" className="secondary" onClick={() => void more()}>
          もっと見る
        </button>
      )}
    </section>
  );
}
