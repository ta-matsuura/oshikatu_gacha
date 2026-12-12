import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, adminToken, sha } from '@/lib/auth';
import { CONTRACT_SET, contracted, findPerson, POOL } from '@/lib/pool';
import { kvGet, kvSadd, kvSrem } from '@/lib/redis';
import { countKey } from '@/lib/date';
import { clearHints } from '@/lib/gen';

async function isAdmin(req: NextRequest) {
  const t = await adminToken();
  return !!t && req.cookies.get(ADMIN_COOKIE)?.value === t;
}

export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) return NextResponse.json({ error: 'admin' }, { status: 401 });
  return NextResponse.json({
    contracted: [...(await contracted())],
    total: POOL.length,
    today: (await kvGet<number>(countKey())) ?? 0,
  });
}

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  if (b.action === 'login') {
    const t = await adminToken();
    if (!t || (await sha('admin:' + String(b.pass || '').trim())) !== t) return NextResponse.json({ ok: false }, { status: 401 });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, t, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 12 });
    return res;
  }
  if (!(await isAdmin(req))) return NextResponse.json({ error: 'admin' }, { status: 401 });
  const p = findPerson(String(b.key || ''));
  if (!p) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (b.action === 'add') await kvSadd(CONTRACT_SET, String(b.key));
  else if (b.action === 'remove') await kvSrem(CONTRACT_SET, String(b.key));
  else if (b.action === 'clear') await clearHints(p);
  return NextResponse.json({ ok: true, contracted: [...(await contracted())] });
}
