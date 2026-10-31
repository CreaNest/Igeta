import L from 'leaflet';
import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import type { ShopSummary } from '../../../shared/types';
import { formatRatingShort } from '../../format';

const JAPAN_CENTER: L.LatLngExpression = [36.5, 138.0];
const pinIcon = L.divIcon({ className: 'pin', html: '<span class="pin-dot"></span>', iconSize: [22, 22], iconAnchor: [11, 22], popupAnchor: [0, -20] });

/** 全ピンが入る範囲に合わせる (最大ズーム 12)。0 件のときは表示範囲を変えない */
function FitToShops({ shops }: { shops: ShopSummary[] }) {
  const map = useMap();
  const key = shops.map((s) => s.id).join(',');
  useEffect(() => {
    if (shops.length === 0) return;
    map.fitBounds(L.latLngBounds(shops.map((s) => [s.lat, s.lng] as [number, number])), { maxZoom: 12, padding: [24, 24] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

export function ShopMap({ shops }: { shops: ShopSummary[] }) {
  return (
    <section className="map" aria-label="店舗の地図">
      <MapContainer center={JAPAN_CENTER} zoom={5} scrollWheelZoom className="map-canvas">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {shops.map((shop) => (
          <Marker key={shop.id} position={[shop.lat, shop.lng]} icon={pinIcon} title={shop.name}>
            <Popup>
              <div className="popup">
                <strong>{shop.name}</strong>
                <span>{formatRatingShort(shop.rating)}</span>
                <Link to={`/shops/${shop.id}`}>詳細を見る</Link>
              </div>
            </Popup>
          </Marker>
        ))}
        <FitToShops shops={shops} />
      </MapContainer>
    </section>
  );
}
