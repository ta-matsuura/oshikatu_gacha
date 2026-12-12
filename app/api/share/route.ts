import { NextRequest, NextResponse } from 'next/server';
import { saveShare, Share, siteUrl } from '@/lib/share';

const clip = (s: unknown, n: number) => String(s ?? '').slice(0, n);

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#8b7cf6';
  let s: Share;
  if (b.type === 'quiz') {
    s = { type: 'quiz', hints: (Array.isArray(b.hints) ? b.hints : []).slice(0, 3).map((h: unknown) => clip(h, 120)), color };
  } else {
    s = { type: 'result', label: clip(b.label, 60), group: clip(b.group, 40), emo: clip(b.emo, 12), no: clip(b.no, 40), ok: !!b.ok, step: Number(b.step) || 0, color, intro: clip(b.intro, 80) };
  }
  const id = await saveShare(s);
  return NextResponse.json({ id, url: `${siteUrl(req.nextUrl.origin)}/s/${id}` });
}
