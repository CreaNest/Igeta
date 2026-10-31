import { useId, type ReactNode } from 'react';

/**
 * ラベルと入力欄を htmlFor で結ぶ。label で select を包むと、選択中の選択肢の文字まで
 * アクセシブル名に入ってしまうため、select は必ずこれを使う
 */
export function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
    </div>
  );
}
