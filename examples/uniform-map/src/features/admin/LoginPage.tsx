import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../api';
import { useFlash } from '../../useFlash';

/** SCR-FN4-01 管理ログイン */
export function LoginPage() {
  const navigate = useNavigate();
  const flash = useFlash();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api('/admin/login', { method: 'POST', body: { passcode } });
      navigate('/admin');
    } catch (e) {
      setError(e instanceof ApiError ? (e.errors.passcode ?? 'ログインできませんでした') : 'ログインできませんでした');
    }
  }

  return (
    <div className="form-page narrow">
      <h1>運営管理ログイン</h1>
      {flash && !error && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <label>
          パスコード
          <input type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} autoComplete="current-password" />
        </label>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit">ログイン</button>
      </form>
    </div>
  );
}
