import { NextRequest, NextResponse } from 'next/server';
import { SITE_COOKIE, siteToken, sha } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const { pass } = await req.json().catch(() => ({ pass: '' }));
  const expected = await siteToken();
  if (!expected || (await sha('site:' + String(pass || '').trim())) !== expected) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SITE_COOKIE, expected, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return res;
}
