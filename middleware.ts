import { NextRequest, NextResponse } from 'next/server';
import { SITE_COOKIE, siteToken } from './lib/auth';

// 合言葉を入れていない人はゲート画面へ。シェアページとシェア画像はXなどから見えるよう公開
export async function middleware(req: NextRequest) {
  const expected = await siteToken();
  if (!expected) {
    // 合言葉が未設定のとき、本番では誰も入れないようにする（開発中だけ素通し）
    if (process.env.NODE_ENV !== 'production') return NextResponse.next();
    return new NextResponse('合言葉（SITE_PASSCODE）が設定されていません。', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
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
  matcher: ['/((?!_next/|favicon|icon|gate|api/gate|api/og|api/health|s/|robots.txt).*)'],
};
