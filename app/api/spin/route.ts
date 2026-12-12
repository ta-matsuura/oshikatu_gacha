import { NextRequest, NextResponse } from 'next/server';
import { drawPerson, keyOf, labelOf } from '@/lib/pool';
import { getHints } from '@/lib/gen';
import { kvIncr } from '@/lib/redis';

export const maxDuration = 60;

// 人物を抽選してヒントを返す。生成に失敗したら別の人で最大3回やり直す
export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const minute = Math.floor(Date.now() / 60000);
  if ((await kvIncr(`rl:${ip}:${minute}`, 120)) > 30) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const exclude: string[] = Array.isArray(body.exclude) ? body.exclude.slice(0, 20).map(String) : [];
  let lastErr = '';
  for (let i = 0; i < 3; i++) {
    const p = await drawPerson(exclude);
    try {
      const h = await getHints(p);
      return NextResponse.json({ person: { key: keyOf(p), n: p.n, g: p.g, c: p.c, label: labelOf(p) }, hints: h });
    } catch (e: any) {
      lastErr = e?.message || 'error';
      exclude.push(keyOf(p));
    }
  }
  return NextResponse.json({ error: 'failed', detail: lastErr }, { status: 502 });
}
