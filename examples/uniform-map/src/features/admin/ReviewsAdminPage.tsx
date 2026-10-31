import { useCallback, useEffect, useState } from 'react';
import type { AdminReviewView, ReviewStatus } from '../../../shared/types';
import { api } from '../../api';
import { BackToMenu } from './MenuPage';

const STATUS_LABEL: Record<ReviewStatus, string> = {
  public: '公開中',
  hidden_report: '非表示（通報）',
  hidden_admin: '非表示（運営）',
};

/** SCR-FN4-03 レビュー管理。通報数の降順、同じなら新しい順 (並びはサーバーが決める) */
export function ReviewsAdminPage() {
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [reviews, setReviews] = useState<AdminReviewView[] | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    void api<AdminReviewView[]>(`/admin/reviews${hiddenOnly ? '?hiddenOnly=1' : ''}`).then(setReviews);
  }, [hiddenOnly]);
  useEffect(load, [load]);

  async function change(review: AdminReviewView, action: 'hide' | 'restore') {
    await api(`/admin/reviews/${review.id}/${action}`, { method: 'POST' });
    setMessage(action === 'hide' ? 'レビューを非表示にしました' : 'レビューを再表示しました');
    load();
  }

  return (
    <div className="admin-page">
      <h1>レビュー管理</h1>
      {message && (
        <p className="flash" role="status">
          {message}
        </p>
      )}
      <label className="inline">
        <input type="checkbox" checked={hiddenOnly} onChange={(e) => setHiddenOnly(e.target.checked)} />
        非表示のみ表示
      </label>
      {reviews !== null && reviews.length === 0 && <p className="empty">レビューはありません</p>}
      {reviews !== null && reviews.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>店舗名</th>
                <th>ニックネーム</th>
                <th>評価</th>
                <th>本文</th>
                <th>通報数</th>
                <th>状態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id} aria-label={r.nickname}>
                  <td>{r.shopName}</td>
                  <td>{r.nickname}</td>
                  <td>★{r.rating}</td>
                  <td className="body-cell">{r.body}</td>
                  <td>{r.reportCount}</td>
                  <td>{STATUS_LABEL[r.status]}</td>
                  <td>
                    {r.status === 'public' ? (
                      <button type="button" onClick={() => void change(r, 'hide')}>
                        非表示にする
                      </button>
                    ) : (
                      <button type="button" onClick={() => void change(r, 'restore')}>
                        再表示する
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <BackToMenu />
    </div>
  );
}
