import { NextResponse } from 'next/server';
import { countKey } from '@/lib/date';
import { kvGet, kvIncr } from '@/lib/redis';

export const dynamic = 'force-dynamic';

// 回したときに1足して、みんなの本日の通算回数を返す
export async function POST() {
  const n = await kvIncr(countKey(), 60 * 60 * 24 * 40);
  return NextResponse.json({ n });
}

export async function GET() {
  return NextResponse.json({ n: (await kvGet<number>(countKey())) ?? 0 });
}
