import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { ListingView, Page, ShopSummary, UniformView } from '../../../shared/types';
import { Field } from '../../Field';
import { api, ApiError } from '../../api';
import { formatDate, formatPrice } from '../../format';
import { FieldError } from '../reviews/ReviewNewPage';
import { BackToMenu } from './MenuPage';

type Form = { uniformId: string; siteName: string; url: string; price: string; shopId: string };
const EMPTY: Form = { uniformId: '', siteName: '', url: '', price: '', shopId: '' };

function statusLabel(listing: ListingView): string {
  if (listing.status === 'ended') return '販売終了';
  return listing.needsCheck ? '販売中（要確認）' : '販売中';
}

/** SCR-FN4-04 通販リンク管理 */
export function ListingsAdminPage() {
  const [uniforms, setUniforms] = useState<UniformView[]>([]);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [listings, setListings] = useState<ListingView[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    void api<ListingView[]>('/admin/listings').then(setListings);
  }, []);
  useEffect(() => {
    void api<UniformView[]>('/uniforms').then(setUniforms);
    void api<Page<ShopSummary>>('/shops').then((page) => setShops(page.items));
    load();
  }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api('/admin/listings', { method: 'POST', body: { ...form } });
      setErrors({});
      setForm(EMPTY);
      setMessage('通販リンクを登録しました');
      load();
    } catch (e) {
      setMessage('');
      setErrors(e instanceof ApiError ? e.errors : { form: '登録できませんでした。時間をおいて再度お試しください' });
    }
  }

  async function check(listing: ListingView) {
    await api(`/admin/listings/${listing.id}/check`, { method: 'POST' });
    setMessage('最終確認日を更新しました');
    load();
  }

  async function end(listing: ListingView) {
    if (!window.confirm('この通販リンクを販売終了にしますか？')) return;
    await api(`/admin/listings/${listing.id}/end`, { method: 'POST' });
    setMessage('販売終了にしました');
    load();
  }

  const set = (key: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="admin-page">
      <h1>通販リンク管理</h1>
      {message && (
        <p className="flash" role="status">
          {message}
        </p>
      )}
      <form className="admin-form" onSubmit={submit} noValidate aria-labelledby="listing-form-heading">
        <h2 id="listing-form-heading">通販リンクを登録</h2>
        {errors.form && <p className="error-box">{errors.form}</p>}
        <Field label="ユニフォーム">
          {(id) => (
            <select id={id} value={form.uniformId} onChange={set('uniformId')}>
              <option value="">選択してください</option>
              {uniforms.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <FieldError message={errors.uniformId} />
        <label>
          販売サイト名
          <input value={form.siteName} onChange={set('siteName')} />
        </label>
        <FieldError message={errors.siteName} />
        <label>
          URL
          <input value={form.url} onChange={set('url')} inputMode="url" />
        </label>
        <FieldError message={errors.url} />
        <label>
          価格（税込）
          <input value={form.price} onChange={set('price')} inputMode="numeric" />
        </label>
        <FieldError message={errors.price} />
        <Field label="取扱店舗">
          {(id) => (
            <select id={id} value={form.shopId} onChange={set('shopId')}>
              <option value="">指定なし</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <button type="submit">登録する</button>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ユニフォーム</th>
              <th>販売サイト名</th>
              <th>価格</th>
              <th>取扱店舗</th>
              <th>最終確認日</th>
              <th>状態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id} aria-label={l.siteName}>
                <td>{l.uniform.label}</td>
                <td>{l.siteName}</td>
                <td>{formatPrice(l.price)}</td>
                <td>{l.shop?.name ?? '指定なし'}</td>
                <td>{formatDate(l.lastCheckedOn)}</td>
                <td>{statusLabel(l)}</td>
                <td>
                  {l.status === 'active' && (
                    <>
                      <button type="button" onClick={() => void check(l)}>
                        確認済みにする
                      </button>
                      <button type="button" className="secondary" onClick={() => void end(l)}>
                        販売終了にする
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <BackToMenu />
    </div>
  );
}
