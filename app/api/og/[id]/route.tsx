import { ImageResponse } from 'next/og';
import { loadShare } from '@/lib/share';

export const runtime = 'nodejs';

// 画像に使う文字だけを含む日本語フォントを Google Fonts から取得
async function font(text: string, weight: 500 | 800): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@${weight}&text=${encodeURIComponent(text)}`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 6.1)' } }
    ).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await fetch(url).then((r) => r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await loadShare(id);
  const title = s?.type === 'result' ? `${s.label}に出会った` : 'この人だれかわかる？';
  const lines =
    s?.type === 'result'
      ? [s.ok ? `${s.emo}  ヒント${s.step + 1}で正解！` : `${s.emo}  わからなかった…`, s.no, s.intro]
      : s?.type === 'quiz'
        ? s.hints.map((h, i) => `ヒント${i + 1}：${h}`)
        : ['新しい推しに出会えるガチャ'];
  const all = '推しガチャ' + title + lines.join('') + 'あなたは何ヒントでわかる？答えは推しガチャで0123456789';
  const [f5, f8] = await Promise.all([font(all, 500), font(all, 800)]);
  const fonts = [f5 && { name: 'R', data: f5, weight: 500 as const }, f8 && { name: 'R', data: f8, weight: 800 as const }].filter(Boolean) as any[];

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 56, background: 'linear-gradient(135deg,#efeafe 0%,#e3ecff 100%)', fontFamily: 'R' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 36, fontWeight: 800, color: '#5b4bdb' }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: 'linear-gradient(135deg,#a855f7,#4f7cff)', display: 'flex' }} />
          推しガチャ
        </div>
        <div style={{ flex: 1, marginTop: 28, background: '#fff', borderRadius: 36, padding: '40px 48px', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 40px rgba(91,75,219,.15)', border: `6px solid ${s?.color || "#8b7cf6"}` }}>
          <div style={{ fontSize: 58, fontWeight: 800, color: '#1d1d2b', lineHeight: 1.15 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
            {lines.filter(Boolean).slice(0, 3).map((l, i) => (
              <div key={i} style={{ fontSize: 30, fontWeight: 500, color: '#3b3b4f', lineHeight: 1.35, display: 'flex' }}>
                {l.length > 44 ? l.slice(0, 43) + '…' : l}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'auto', fontSize: 28, fontWeight: 800, color: '#6d5df0', display: 'flex' }}>
            {s?.type === 'quiz' ? '答えは推しガチャで' : 'あなたは何ヒントでわかる？'}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, emoji: 'twemoji', ...(fonts.length ? { fonts } : {}) }
  );
}
