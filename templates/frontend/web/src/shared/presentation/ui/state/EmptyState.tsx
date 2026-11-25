import type { ReactNode } from 'react';

/** 空の状態。見出し・説明・次の行動のボタン (children)。 */
export function EmptyState({ heading, message, children }: { readonly heading: string; readonly message?: string; readonly children?: ReactNode }) {
  return (
    <section>
      <h2>{heading}</h2>
      {message !== undefined && <p>{message}</p>}
      {children !== undefined && <div>{children}</div>}
    </section>
  );
}
