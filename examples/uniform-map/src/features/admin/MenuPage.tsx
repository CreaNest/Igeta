import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';

/** SCR-FN4-02 管理メニュー */
export function MenuPage() {
  const navigate = useNavigate();

  async function logout() {
    await api('/admin/logout', { method: 'POST' }).catch(() => undefined);
    navigate('/admin/login');
  }

  return (
    <div className="form-page narrow">
      <h1>運営管理メニュー</h1>
      <ul className="menu">
        <li>
          <Link to="/admin/reviews">レビュー管理</Link>
        </li>
        <li>
          <Link to="/admin/listings">通販リンク管理</Link>
        </li>
        <li>
          <Link to="/admin/shops/new">店舗登録</Link>
        </li>
      </ul>
      <button type="button" className="secondary" onClick={() => void logout()}>
        ログアウト
      </button>
    </div>
  );
}

export function BackToMenu() {
  return (
    <p>
      <Link to="/admin">管理メニューへ</Link>
    </p>
  );
}
