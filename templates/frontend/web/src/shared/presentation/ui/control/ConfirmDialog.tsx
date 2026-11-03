// 確認ダイアログ (素の dialog)。確定 = true、やめる・Esc = false を、onResult に 1 回だけ返す。
// 開く・閉じるは request で決める (null = 閉じている)。呼び出し側は結果を受けて request を null に戻す。
// 確定ボタンの data-tone はサイト側の CSS の目印 (critical = 重大な操作)。

import { useCallback, useRef } from 'react';

export interface ConfirmRequest {
  readonly heading: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly tone?: 'critical' | 'auto';
}

export interface ConfirmDialogProps {
  readonly request: ConfirmRequest | null;
  readonly onResult: (confirmed: boolean) => void;
}

export function ConfirmDialog({ request, onResult }: ConfirmDialogProps) {
  return request === null ? null : <OpenModal request={request} onResult={onResult} />;
}

function OpenModal({ request, onResult }: { readonly request: ConfirmRequest; readonly onResult: (confirmed: boolean) => void }) {
  const settled = useRef(false);
  const latest = useRef(onResult);
  latest.current = onResult;

  const settle = useCallback((confirmed: boolean): void => {
    if (settled.current) return;
    settled.current = true;
    latest.current(confirmed);
  }, []);

  // Esc は dialog が cancel を出す。どの閉じ方でも結果は 1 回だけ。
  const attach = useCallback(
    (dialog: HTMLDialogElement | null) => {
      if (dialog === null) return undefined;
      const onCancel = (): void => settle(false);
      dialog.addEventListener('cancel', onCancel);
      try {
        dialog.showModal();
      } catch {
        // 未対応の環境でも、中身は描画されている
      }
      return () => {
        dialog.removeEventListener('cancel', onCancel);
      };
    },
    [settle],
  );

  return (
    <dialog ref={attach} aria-label={request.heading}>
      <h2>{request.heading}</h2>
      <p>{request.message}</p>
      <button type="button" data-tone={request.tone ?? 'auto'} onClick={() => settle(true)}>
        {request.confirmLabel}
      </button>
      <button type="button" onClick={() => settle(false)}>
        やめる
      </button>
    </dialog>
  );
}
