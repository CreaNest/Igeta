import type { Clock } from './clock.js';
import type { LoginGuard } from './domain/admin-auth.js';
import type { Store } from './store.js';

/** ルートが共有する状態。E2E の初期化で guard と sessions を作り直すため、可変のオブジェクトで渡す */
export type Deps = {
  store: Store;
  clock: Clock;
  guard: LoginGuard;
  sessions: Set<string>;
  passcode: string;
};
