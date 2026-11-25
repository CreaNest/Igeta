// Provider を積む。公開 API (認証を付けない) の 1 つだけ。

import { useMemo, type ReactNode } from 'react';
import { ApiProvider } from '@/shared/application/hooks/api';
import { createApi } from '@/shared/infrastructure/create-api';

export function Providers({ children }: { readonly children: ReactNode }) {
  const api = useMemo(() => createApi(), []);
  return <ApiProvider api={api}>{children}</ApiProvider>;
}
