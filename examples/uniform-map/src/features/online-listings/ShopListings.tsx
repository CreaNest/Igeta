import { useEffect, useState } from 'react';
import type { ListingView } from '../../../shared/types';
import { api } from '../../api';
import { formatPrice } from '../../format';
import { ExternalLink } from './ListingCard';

/** SCR-FN1-02 のネット販売欄 (FN_3 §6-3)。その店舗の販売中の通販リンクを新着順に全件 */
export function ShopListings({ shopId }: { shopId: string }) {
  const [listings, setListings] = useState<ListingView[] | null>(null);

  useEffect(() => {
    api<ListingView[]>(`/shops/${shopId}/listings`)
      .then(setListings)
      .catch(() => setListings([]));
  }, [shopId]);

  return (
    <section aria-labelledby="shop-listings-heading">
      <h2 id="shop-listings-heading">ネットで買えるユニフォーム</h2>
      {listings !== null && listings.length === 0 && <p className="empty">この店舗のネット販売情報はありません</p>}
      {listings !== null && listings.length > 0 && (
        <ul className="shop-listings" aria-label="ネットで買えるユニフォーム">
          {listings.map((l) => (
            <li key={l.id}>
              <span>{l.uniform.label}</span>
              <span>{formatPrice(l.price)}</span>
              <ExternalLink href={l.url} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
