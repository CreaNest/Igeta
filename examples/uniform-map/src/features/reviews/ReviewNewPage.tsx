import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { ShopDetail } from '../../../shared/types';
import { api, ApiError } from '../../api';
import { ShopNotFound } from '../shop-detail/ShopDetailPage';

const SAVE_FAILED = '投稿できませんでした。時間をおいて再度お試しください';

/** SCR-FN2-01 レビュー投稿。検証はサーバーが正本で、返った文言を項目の下に出す */
export function ReviewNewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [shop, setShop] = useState<ShopDetail | null | 'not-found'>(null);
  const [nickname, setNickname] = useState('');
  const [rating, setRating] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api<ShopDetail>(`/shops/${id}`)
      .then(setShop)
      .catch(() => setShop('not-found'));
  }, [id]);

  if (shop === null) return <p role="status">読み込み中…</p>;
  if (shop === 'not-found') return <ShopNotFound />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await api(`/shops/${id}/reviews`, { method: 'POST', body: { nickname, rating: rating ? Number(rating) : null, body } });
      navigate(`/shops/${id}`, { state: { flash: 'レビューを投稿しました' } });
    } catch (e) {
      setErrors(e instanceof ApiError && (e.status === 400 || e.status === 409) ? e.errors : { form: SAVE_FAILED });
      setSending(false);
    }
  }

  return (
    <div className="form-page">
      <h1>レビューを書く</h1>
      <p className="muted">{shop.name}</p>
      <form onSubmit={submit} noValidate>
        {errors.form && (
          <p className="error-box" role="alert">
            {errors.form}
          </p>
        )}
        <label>
          ニックネーム
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} autoComplete="nickname" />
        </label>
        <FieldError message={errors.nickname} />

        <fieldset>
          <legend>評価</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="inline">
              <input type="radio" name="rating" value={n} checked={rating === String(n)} onChange={(e) => setRating(e.target.value)} />
              {n}点
            </label>
          ))}
        </fieldset>
        <FieldError message={errors.rating} />

        <label>
          本文
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} />
        </label>
        <p className="counter" aria-live="polite">
          {[...body].length}/1000
        </p>
        <FieldError message={errors.body} />

        <div className="actions">
          <button type="submit" disabled={sending}>
            投稿する
          </button>
          <button type="button" className="secondary" onClick={() => navigate(`/shops/${id}`)}>
            キャンセル
          </button>
        </div>
      </form>
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? <p className="field-error">{message}</p> : null;
}
