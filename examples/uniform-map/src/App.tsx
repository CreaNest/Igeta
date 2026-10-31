import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { ListingsAdminPage } from './features/admin/ListingsAdminPage';
import { LoginPage } from './features/admin/LoginPage';
import { MenuPage } from './features/admin/MenuPage';
import { RequireAdmin } from './features/admin/RequireAdmin';
import { ReviewsAdminPage } from './features/admin/ReviewsAdminPage';
import { ShopNewPage } from './features/admin/ShopNewPage';
import { OnlineListPage } from './features/online-listings/OnlineListPage';
import { ReviewNewPage } from './features/reviews/ReviewNewPage';
import { ShopDetailPage } from './features/shop-detail/ShopDetailPage';
import { MapPage } from './features/shop-map/MapPage';

export function App() {
  return (
    <div className="app">
      <header className="site-header">
        <Link to="/" className="brand">
          ユニフォームマップ
        </Link>
        <nav aria-label="メイン">
          <NavLink to="/" end>
            店舗マップ
          </NavLink>
          <NavLink to="/online">ネット販売一覧</NavLink>
        </nav>
      </header>
      <main className="site-main">
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/shops/:id" element={<ShopDetailPage />} />
          <Route path="/shops/:id/reviews/new" element={<ReviewNewPage />} />
          <Route path="/online" element={<OnlineListPage />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<MenuPage />} />
            <Route path="/admin/reviews" element={<ReviewsAdminPage />} />
            <Route path="/admin/listings" element={<ListingsAdminPage />} />
            <Route path="/admin/shops/new" element={<ShopNewPage />} />
          </Route>
        </Routes>
      </main>
      <footer className="site-footer">
        <span>掲載の店舗・チーム・販売サイトは全て架空のサンプルです</span>
        <Link to="/admin">運営管理</Link>
      </footer>
    </div>
  );
}
