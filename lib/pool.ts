import raw from '@/data/pool.json';
import { kvSmembers } from './redis';

export type Person = { n: string; g: string };
export const POOL: Person[] = (raw as [string, string][]).map(([n, g]) => ({ n, g }));

export const keyOf = (p: Person) => `${p.n}|${p.g}`;
export const labelOf = (p: Person) => (p.g ? `${p.n}（${p.g}）` : p.n);
export const findPerson = (key: string) => POOL.find((p) => keyOf(p) === key) ?? null;

export const CONTRACT_WEIGHT = 10;
export const CONTRACT_SET = 'contracted';

export async function contracted(): Promise<Set<string>> {
  return new Set(await kvSmembers(CONTRACT_SET));
}

export async function drawPerson(exclude: string[] = []): Promise<Person & { c: boolean }> {
  const con = await contracted();
  const ex = new Set(exclude);
  const list = POOL.filter((p) => !ex.has(keyOf(p)));
  const total = list.reduce((s, p) => s + (con.has(keyOf(p)) ? CONTRACT_WEIGHT : 1), 0);
  let r = Math.random() * total;
  for (const p of list) {
    r -= con.has(keyOf(p)) ? CONTRACT_WEIGHT : 1;
    if (r < 0) return { ...p, c: con.has(keyOf(p)) };
  }
  const p = list[0];
  return { ...p, c: con.has(keyOf(p)) };
}
