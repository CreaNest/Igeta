import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ShopDetail } from '../../../shared/types';
import { api, ApiError } from '../../api';
import { formatAverage } from '../../format';
import { useFlash } from '../../useFlash';
import { ShopListings } from '../online-listings/ShopListings';
import { ReviewSection } from '../reviews/ReviewSection';

type State = { status: 'loading' } | { status: 'not-found' } | { status: 'error' } | { status: 'ok'; shop: ShopDetail };

/** SCR-FN1-02 店舗詳細。レビュー欄は FN_2、ネット販売欄は FN_3 */
export function ShopDetailPage() {
  const { id = '' } = useParams();
  const flash = useFlash();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(() => {
    api<ShopDetail>(`/shops/${id}`)
      .then((shop) => setState({ status: 'ok', shop }))
      .catch((e) => setState({ status: e instanceof ApiError && e.status === 404 ? 'not-found' : 'error' }));
  }, [id]);
  useEffect(load, [load]);

  if (state.status === 'loading') return <p role="status">読み込み中…</p>;
  if (state.status === 'not-found') return <ShopNotFound />;
  if (state.status === 'error') return <p role="alert">店舗情報を取得できませんでした。時間をおいて再度お試しください</p>;

  const { shop } = state;
  return (
    <article className="shop-detail">
      {flash && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      <h1>{shop.name}</h1>
      <div className="rating-summary" aria-label="評価">
        {shop.rating.count === 0 ? (
          <span>レビューはまだありません</span>
        ) : (
          <>
            <span className="stars">{formatAverage(shop.rating)}</span>
            <span>レビュー{shop.rating.count}件</span>
          </>
        )}
      </div>

      <table className="info">
        <tbody>
          <InfoRow label="住所" value={`${shop.prefName}${shop.address}`} />
          <InfoRow label="営業時間" value={shop.hours} />
          <InfoRow label="電話番号" value={shop.phone} />
          <InfoRow label="取扱チーム" value={shop.teams.map((t) => t.name).join('、') || null} />
        </tbody>
      </table>

      <section aria-labelledby="uniforms-heading">
        <h2 id="uniforms-heading">取扱ユニフォーム</h2>
        {shop.uniforms.length === 0 ? (
          <p className="empty">取扱ユニフォームの情報はありません</p>
        ) : (
          <ul className="uniform-list" aria-label="取扱ユニフォーム">
            {shop.uniforms.map((u) => (
              <li key={u.id}>{u.label}</li>
            ))}
          </ul>
        )}
      </section>

      <ShopListings shopId={shop.id} />
      <ReviewSection shopId={shop.id} onChanged={load} />

      <p>
        <Link to="/">マップに戻る</Link>
      </p>
    </article>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{value ?? '未登録'}</td>
    </tr>
  );
}

export function ShopNotFound() {
  return (
    <div className="not-found">
      <p role="alert">店舗が見つかりません</p>
      <Link to="/">マップに戻る</Link>
    </div>
  );
}
