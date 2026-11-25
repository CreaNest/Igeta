// 色 (tone) と字だけの印。意味を知らない小さな見た目。状態 → 語の表は feature が持ち、語と tone をここへ渡す。
// tone は data-tone 属性に出す (色はサイト側の CSS が決める)。

export interface StatusBadgeProps {
  readonly label: string;
  /** 省くと tone なし。 */
  readonly tone?: 'success' | 'warning' | 'critical' | 'info';
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return tone === undefined ? (
    <span className="badge">{label}</span>
  ) : (
    <span className="badge" data-tone={tone}>
      {label}
    </span>
  );
}
