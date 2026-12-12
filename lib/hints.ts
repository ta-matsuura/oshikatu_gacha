import raw from '@/data/hints.json';

// 作り置きのヒントデータ（data/hints/*.txt から scripts_build_hints.py で生成）
export type Entry = { n: string; g: string; sex: 'M' | 'F'; genre: string; prof: string[]; hint2: string; hint3: string; intro: string; color: string };
export const ENTRIES = raw as Entry[];

export type Hints = { prof: string[]; hint2: string; hint3: string; decoys: string[]; color: string; intro: string; sources: string[] };

const label = (e: { n: string; g: string }) => (e.g ? `${e.n}（${e.g}）` : e.n);
const groupOf = (g: string) => g.replace(/^元/, '');
const pick = <T,>(arr: T[], k: number) => [...arr].sort(() => Math.random() - 0.5).slice(0, k);

export function findEntry(n: string, g: string) {
  return ENTRIES.find((e) => e.n === n && e.g === g) ?? null;
}

// 4択の不正解：ソロならソロの人から、グループメンバーなら同じグループの人を最大2人＋ほかのグループの人から。
// できるだけ同じ性別・同じジャンルの人を選び、ヒント1のタグだけで絞り込めないようにする
function decoysFor(e: Entry): string[] {
  const solo = !e.g;
  const others = ENTRIES.filter((x) => x.n !== e.n && !!x.g === !solo);
  const out: Entry[] = solo ? [] : pick(others.filter((x) => groupOf(x.g) === groupOf(e.g)), 2);
  const tiers = [
    others.filter((x) => x.sex === e.sex && x.genre === e.genre),
    others.filter((x) => x.sex === e.sex),
    ENTRIES.filter((x) => x.n !== e.n && x.sex === e.sex),
  ];
  for (const t of tiers) {
    if (out.length >= 3) break;
    out.push(...pick(t.filter((x) => !out.includes(x)), 3 - out.length));
  }
  return out.map(label);
}

export function hintsFor(n: string, g: string): Hints | null {
  const e = findEntry(n, g);
  if (!e) return null;
  return { prof: e.prof, hint2: e.hint2, hint3: e.hint3, decoys: decoysFor(e), color: e.color, intro: e.intro, sources: [] };
}
