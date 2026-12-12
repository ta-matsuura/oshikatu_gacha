import { NextRequest, NextResponse } from 'next/server';
import { SITE_COOKIE, siteToken } from './lib/auth';

// 合言葉を入れていない人はゲート画面へ。シェアページとシェア画像はXなどから見えるよう公開
export async function middleware(req: NextRequest) {
  const expected = await siteToken();
  if (!expected) return NextResponse.next(); // 合言葉未設定なら素通し（開発用）
  if (req.cookies.get(SITE_COOKIE)?.value === expected) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'locked' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/gate';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/|favicon|icon|gate|api/gate|api/og|s/|robots.txt).*)'],
};
