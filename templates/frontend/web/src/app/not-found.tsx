// 見つかりません画面。どの経路にも一致しないときに出す。データは出さず、入口への案内だけ。

import { useNavigate } from '@/shared/application/hooks/navigate';

export function NotFound() {
  const navigate = useNavigate();
  return (
    <main>
      <div role="alert">
        <h1>ページが見つかりません</h1>
        <p>入口から選び直してください。</p>
        <button type="button" onClick={() => navigate('/')}>
          入口へ戻る
        </button>
      </div>
    </main>
  );
}
