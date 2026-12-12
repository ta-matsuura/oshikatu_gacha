import { kvGet, kvSet } from './redis';

export type Share =
  | { type: 'quiz'; hints: string[]; color: string }
  | { type: 'result'; label: string; group: string; emo: string; no: string; ok: boolean; step: number; color: string; intro: string };

export async function saveShare(s: Share): Promise<string> {
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  await kvSet(`share:${id}`, s, 60 * 60 * 24 * 60);
  return id;
}

export async function loadShare(id: string): Promise<Share | null> {
  if (!/^[a-z0-9]{12}$/.test(id)) return null;
  return kvGet<Share>(`share:${id}`);
}

export function siteUrl(fallback?: string) {
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback || 'http://localhost:3000').replace(/\/$/, '');
}
