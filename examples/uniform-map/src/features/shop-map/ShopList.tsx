import { Link } from 'react-router-dom';
import type { ShopSummary } from '../../../shared/types';
import { formatRatingShort } from '../../format';

export function ShopList({ shops }: { shops: ShopSummary[] }) {
  return (
    <ul className="shop-list" aria-label="店舗リスト">
      {shops.map((shop) => (
        <li key={shop.id}>
          <Link to={`/shops/${shop.id}`}>{shop.name}</Link>
          <span className="muted">
            {shop.prefName}
            {shop.address}
          </span>
          <span className="rating">{formatRatingShort(shop.rating)}</span>
        </li>
      ))}
    </ul>
  );
}
