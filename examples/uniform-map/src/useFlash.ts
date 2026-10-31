import { useLocation } from 'react-router-dom';

/** 画面を移るときに渡す完了メッセージ (「レビューを投稿しました」など) */
export type FlashState = { flash?: string } | null;

export function useFlash(): string | undefined {
  return (useLocation().state as FlashState)?.flash;
}
