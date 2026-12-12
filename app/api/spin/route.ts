import { NextRequest, NextResponse } from 'next/server';
import { drawPerson, keyOf, labelOf } from '@/lib/pool';
import { hintsFor } from '@/lib/hints';
import { kvIncr } from '@/lib/redis';

// 人物を抽選して、作り置きのヒントを返す
export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const minute = Math.floor(Date.now() / 60000);
  if ((await kvIncr(`rl:${ip}:${minute}`, 120)) > 60) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const exclude: string[] = Array.isArray(body.exclude) ? body.exclude.slice(0, 30).map(String) : [];
  const p = await drawPerson(exclude);
  const h = hintsFor(p.n, p.g);
  if (!h) return NextResponse.json({ error: 'failed' }, { status: 500 });
  return NextResponse.json({ person: { key: keyOf(p), n: p.n, g: p.g, c: p.c, label: labelOf(p) }, hints: h });
}
