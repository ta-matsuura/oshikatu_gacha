import { NextResponse } from 'next/server';
import { POOL } from '@/lib/pool';

// 管理画面の検索用（サイトの合言葉が必要）
export async function GET() {
  return NextResponse.json(POOL.map((p) => [p.n, p.g]));
}
