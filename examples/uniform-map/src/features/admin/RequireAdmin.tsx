import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { api } from '../../api';

/** /admin 以下の入口。ログインしていなければ管理ログインへ移し「ログインしてください」を出す */
export function RequireAdmin() {
  const location = useLocation();
  const [state, setState] = useState<'checking' | 'ok' | 'denied'>('checking');

  useEffect(() => {
    api('/admin/session')
      .then(() => setState('ok'))
      .catch(() => setState('denied'));
  }, [location.pathname]);

  if (state === 'checking') return <p role="status">読み込み中…</p>;
  if (state === 'denied') return <Navigate to="/admin/login" replace state={{ flash: 'ログインしてください' }} />;
  return <Outlet />;
}
