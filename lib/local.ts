// ブラウザだけに保存する情報（出会い図鑑・自分の今日の回数）
export type Met = { key: string; label: string; color: string; at: number; ok: boolean };

function read<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export const loadZukan = () => read<Met[]>('og-zukan', []);
export function addZukan(m: Met) {
  const list = loadZukan().filter((x) => x.key !== m.key);
  list.unshift(m);
  write('og-zukan', list);
  window.dispatchEvent(new Event('zukan'));
}

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
export const myCount = () => {
  const v = read<{ d: string; n: number }>('og-day', { d: '', n: 0 });
  return v.d === today() ? v.n : 0;
};
export function bumpMyCount() {
  const n = myCount() + 1;
  write('og-day', { d: today(), n });
  return n;
}
