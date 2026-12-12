import { NextResponse } from 'next/server';
import { envSource } from '@/lib/env';

export const dynamic = 'force-dynamic';

// 設定が読めているかだけを返す（値そのものは返さない）
export async function GET() {
  const names = ['SITE_PASSCODE', 'ADMIN_PASSCODE', 'KV_REST_API_URL', 'KV_REST_API_TOKEN'];
  return NextResponse.json(Object.fromEntries(names.map((n) => [n, envSource(n)])));
}
