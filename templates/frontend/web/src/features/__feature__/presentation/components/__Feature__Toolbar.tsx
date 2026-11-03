// 一覧の上の操作。名称での絞り込み (欄の label は「絞り込み」) と追加ボタン。API を呼ばない。入力と押下は呼び出し元へ返す。

export interface __Feature__ToolbarProps {
  readonly query: string;
  readonly disabled?: boolean;
  readonly onQueryChange: (query: string) => void;
  readonly onAdd: () => void;
}

export function __Feature__Toolbar({ query, disabled = false, onQueryChange, onAdd }: __Feature__ToolbarProps) {
  return (
    <div>
      <label>
        絞り込み
        <input value={query} onChange={(event) => onQueryChange(event.target.value)} />
      </label>
      <button type="button" disabled={disabled} onClick={onAdd}>
        追加
      </button>
    </div>
  );
}
