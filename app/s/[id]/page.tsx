import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { loadShare, siteUrl } from '@/lib/share';

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const s = await loadShare(id);
  const title = s?.type === 'result' ? `推しガチャで「${s.label}」に出会った` : 'この人だれかわかる？｜推しガチャ';
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const img = `${siteUrl(host ? `https://${host}` : undefined)}/api/og/${id}`;
  return {
    title,
    description: '3つのヒントで人物を当てる、推し活ガチャ',
    openGraph: { title, images: [{ url: img, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, images: [img] },
    robots: { index: false },
  };
}

export default async function SharePage({ params }: P) {
  const { id } = await params;
  const s = await loadShare(id);
  return (
    <main className="share-page">
      <div className="brand"><span className="dot" />推しガチャ</div>
      <div className="card share-card" style={{ borderTopColor: s?.color || '#8b7cf6' }}>
        {!s && <p>このシェアは見つかりませんでした。</p>}
        {s?.type === 'quiz' && (
          <>
            <h1>この人だれかわかる？</h1>
            {s.hints.map((h, i) => (
              <div className="hint" key={i}><b>ヒント{i + 1}</b><span>{h}</span></div>
            ))}
          </>
        )}
        {s?.type === 'result' && (
          <>
            <p className="sub">{s.no}</p>
            <h1>{s.label}</h1>
            <p className="emo">{s.emo}</p>
            <p>{s.intro}</p>
          </>
        )}
      </div>
      <Link className="btn primary big" href="/">推しガチャで遊ぶ</Link>
    </main>
  );
}
