import { Link } from 'react-router-dom';
import type { ListingView } from '../../../shared/types';
import { formatDate, formatPrice } from '../../format';

/** 外部の販売ページは新しいタブで開き、参照元を渡さない */
export function ExternalLink({ href }: { href: string }) {
  return (
    <a className="button" href={href} target="_blank" rel="noopener noreferrer nofollow">
      販売ページを開く
    </a>
  );
}

export function ListingCard({ listing }: { listing: ListingView }) {
  return (
    <article className="card" aria-label={listing.uniform.label}>
      <h3>{listing.uniform.label}</h3>
      {listing.needsCheck && <span className="badge">販売状況要確認</span>}
      <p className="price">{formatPrice(listing.price)}</p>
      <p>販売サイト: {listing.siteName}</p>
      {listing.shop && (
        <p>
          <Link to={`/shops/${listing.shop.id}`}>取扱店舗: {listing.shop.name}</Link>
        </p>
      )}
      <p className="muted">最終確認日: {formatDate(listing.lastCheckedOn)}</p>
      <ExternalLink href={listing.url} />
    </article>
  );
}
