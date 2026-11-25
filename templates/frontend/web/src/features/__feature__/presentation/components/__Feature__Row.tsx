// 一覧の 1 行。受け取った値を文字として出し (HTML として差し込まない)、閉じるの操作は呼び出し元へ返す。API を呼ばない。
// 閉じ済み (と未知の状態) は操作できないので、ボタンに disabled の印を付ける。

import type { __Feature__Model } from '@/features/__feature__/domain/model';
import { canClose } from '@/features/__feature__/domain/rules';
import { STATUS_BADGE } from '@/features/__feature__/application/messages';
import { StatusBadge } from '@/shared/presentation/ui/label/StatusBadge';

export interface __Feature__RowProps {
  readonly item: __Feature__Model;
  /** 送信中など、操作を受けないとき。 */
  readonly disabled?: boolean;
  readonly onClose: (item: __Feature__Model) => void;
}

export function __Feature__Row({ item, disabled = false, onClose }: __Feature__RowProps) {
  const locked = disabled || !canClose(item.status);
  return (
    <tr>
      <td>{item.name}</td>
      <td>{item.id}</td>
      <td>
        <StatusBadge {...STATUS_BADGE[item.status]} />
      </td>
      <td>
        <button type="button" disabled={locked} data-tone="critical" onClick={() => onClose(item)}>
          終了
        </button>
      </td>
    </tr>
  );
}
