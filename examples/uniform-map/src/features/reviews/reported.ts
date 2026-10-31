/** 同じブラウザで通報したレビュー ID。localStorage が使えない環境では、その画面の中だけ覚える */
const KEY = 'uniform-map:reported-reviews';
let memory = new Set<string>();

export function reportedIds(): Set<string> {
  try {
    memory = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    // localStorage が無い・壊れているときは memory を使う
  }
  return new Set(memory);
}

export function markReported(id: string): void {
  memory.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...reportedIds(), id]));
  } catch {
    // 保存できなくても、この画面の中では「通報済み」にする
  }
}
