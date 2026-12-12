'use client';
import { useEffect, useRef, useState } from 'react';
import Machine from './Machine';
import { addZukan, bumpMyCount, myCount } from '@/lib/local';

type Person = { key: string; n: string; g: string; c: boolean; label: string };
type Hints = { prof: string[]; hint2: string; hint3: string; decoys: string[]; color: string; intro: string; sources: string[] };
type Spin = { person: Person; hints: Hints };
type Phase = 'idle' | 'spinning' | 'ready' | 'quiz' | 'result';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nf = (n: number) => n.toLocaleString('ja-JP');

async function fetchSpin(exclude: string[]): Promise<Spin> {
  const r = await fetch('/api/spin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ exclude }) });
  if (r.status === 401) {
    location.href = '/gate';
    throw new Error('locked');
  }
  if (!r.ok) throw new Error(r.status === 429 ? 'rate' : 'failed');
  return r.json();
}

function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 150;
}

export default function Gacha() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [turns, setTurns] = useState(0);
  const [msg, setMsg] = useState('ハンドルを回して、新しい推しに出会おう');
  const [slow, setSlow] = useState(false);
  const [cur, setCur] = useState<Spin | null>(null);
  const [opts, setOpts] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [ok, setOk] = useState(false);
  const [opening, setOpening] = useState(false);
  const [me, setMe] = useState(0);
  const [all, setAll] = useState<number | null>(null);
  const [myNo, setMyNo] = useState({ me: 0, all: 0 });
  const [share, setShare] = useState<{ title: string; text: string; url: string } | null>(null);
  const shareImg = useRef<File | null>(null);
  const next = useRef<Promise<Spin> | null>(null);
  const recent = useRef<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMe(myCount());
    fetch('/api/count').then((r) => r.json()).then((d) => setAll(d.n)).catch(() => {});
    prefetch();
  }, []);

  function prefetch() {
    const p = fetchSpin(recent.current);
    p.catch(() => {});
    next.current = p;
  }

  async function spin() {
    if (phase === 'spinning') return;
    setPhase('spinning');
    setShare(null);
    setTurns((t) => t + 1);
    setMsg('ガラガラ…');
    setSlow(false);
    const mine = bumpMyCount();
    setMe(mine);
    const countP = fetch('/api/count', { method: 'POST' }).then((r) => r.json()).then((d) => d.n as number).catch(() => null);
    const slowT = setTimeout(() => setSlow(true), 1600);
    let data: Spin | null = null;
    const job = next.current ?? fetchSpin(recent.current);
    next.current = null;
    try {
      [data] = await Promise.all([job.catch(() => fetchSpin(recent.current)), sleep(1300)]);
    } catch (e: any) {
      clearTimeout(slowT);
      setSlow(false);
      setPhase('idle');
      setMsg(e?.message === 'rate' ? '混み合っています。少し待ってから回してね' : 'カプセルが詰まっちゃった。もう一回回してね');
      return;
    }
    clearTimeout(slowT);
    setSlow(false);
    const n = await countP;
    if (n) setAll(n);
    setMyNo({ me: mine, all: n ?? 0 });
    recent.current = [data.person.key, ...recent.current].slice(0, 20);
    setCur(data);
    setPhase('ready');
    setMsg('カプセルが出た！タップして開けよう');
    prefetch(); // 解いている間に次のカプセルを準備
  }

  async function openCapsule() {
    if (!cur || phase !== 'ready') return;
    setOpening(true);
    await sleep(500);
    setOpening(false);
    setOpts([cur.person.label, ...cur.hints.decoys].sort(() => Math.random() - 0.5));
    setWrong([]);
    setStep(0);
    setPhase('quiz');
    setMsg('');
    requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  const prof = cur ? [cur.person.g ? (cur.person.g.startsWith('元') ? '元グループメンバー' : 'グループメンバー') : 'ソロ', ...cur.hints.prof] : [];
  const hint1 = prof.join('／');

  function guess(o: string) {
    if (!cur || phase !== 'quiz') return;
    if (o === cur.person.label) return finish(true);
    setWrong((w) => [...w, o]);
    if (step >= 2) return finish(false);
    setStep((s) => s + 1);
  }

  const emo = (good: boolean, s: number) => [0, 1, 2].map((i) => (good ? (i < s ? '⬛' : i === s ? '🟩' : '⬜') : '⬛')).join('');

  async function makeShare(body: object, title: string, text: string) {
    setShare({ title, text, url: '' });
    try {
      const r = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      setShare({ title, text, url: d.url });
      // スマホでXに画像つきで投稿できるよう、シェア画像を先に取得しておく
      shareImg.current = null;
      fetch(`/api/og/${d.id}`)
        .then((x) => (x.ok ? x.blob() : null))
        .then((b) => { if (b) shareImg.current = new File([b], 'oshikatu-gacha.png', { type: 'image/png' }); })
        .catch(() => {});
    } catch {}
  }

  function finish(good: boolean) {
    if (!cur) return;
    setOk(good);
    setPhase('result');
    addZukan({ key: cur.person.key, label: cur.person.label, color: cur.hints.color, at: Date.now(), ok: good });
    const no = myNo.all ? `本日${nf(myNo.all)}回目のガチャ` : `今日${myNo.me}回目のガチャ`;
    const e = emo(good, step);
    const text = good
      ? `推しガチャ${no}で「${cur.person.label}」に出会った🎰\n${e} ヒント${step + 1}で正解！\nあなたは何ヒントでわかる？ #推しガチャ`
      : `推しガチャ${no}で「${cur.person.label}」に出会った🎰\n${e} 3ヒントでもわからなかった…\nあなたはわかる？ #推しガチャ`;
    makeShare(
      { type: 'result', label: cur.person.label, group: cur.person.g, emo: e, no, ok: good, step, color: cur.hints.color, intro: cur.hints.intro },
      '結果をシェア',
      text
    );
    requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function askFriend() {
    if (!cur) return;
    const shown = [hint1, cur.hints.hint2, cur.hints.hint3].slice(0, step + 1);
    const text = `この人だれかわかる？🤔\n${shown.map((h, i) => `ヒント${i + 1}：${h}`).join('\n')}\n\n答えは推しガチャで👉 #推しガチャ`;
    makeShare({ type: 'quiz', hints: shown, color: cur.hints.color }, '友達に出題（答えは載りません）', text);
  }

  // スマホ：画像つきで共有シートを開く（Xを選ぶと画像と文章がそのまま入る）
  // PC：Xの投稿画面を開く（リンクから人物名入りの画像カードが表示される）
  async function postX(e: React.MouseEvent) {
    if (!share) return;
    const f = shareImg.current;
    const mobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    if (mobile && f && navigator.canShare?.({ files: [f] })) {
      e.preventDefault();
      try {
        await navigator.share({ files: [f], text: share.text + (share.url ? `\n${share.url}` : '') });
      } catch {}
    }
  }

  const agentiUrl = (name: string) =>
    `https://search.yahoo.co.jp/chat/s/n?q=${encodeURIComponent(name)}&s=free_text&a=&fr=top_header_tpaichat_pc&frtype=tpaichat`;

  const xUrl = share ? `https://x.com/intent/post?text=${encodeURIComponent(share.text)}${share.url ? `&url=${encodeURIComponent(share.url)}` : ''}` : '#';
  const color = cur?.hints.color || '#8b7cf6';

  return (
    <div className="play">
      <section className="card stage">
        <Machine turns={turns} />
        {(phase === 'ready' || opening) && (
          <button className={`capsule ${opening ? 'open' : 'drop wait'}`} style={{ ['--cc' as any]: color }} onClick={openCapsule} aria-label="カプセルを開ける">
            <i /><b />
          </button>
        )}
        <p className="msg" aria-live="polite">{slow ? 'カプセルを準備中…' : msg}</p>
        {phase === 'spinning' && slow && <div className="loader"><span /></div>}
        <p className="cnt">
          {me ? `今日のあなた：${me}回目` : ''}
          {all ? `${me ? '　／　' : ''}みんなで本日${nf(all)}回` : ''}
        </p>
        {phase !== 'ready' && phase !== 'quiz' && (
          <button className="btn primary big" onClick={spin} disabled={phase === 'spinning'}>
            {phase === 'result' ? 'もう一回まわす' : 'ガチャを回す'}
          </button>
        )}
      </section>

      <section className="panel" ref={panel}>
        {(phase === 'idle' || phase === 'spinning' || phase === 'ready') && (
          <div className="card empty">
            <h2>あそびかた</h2>
            <div className="tip"><b>1</b><span>ガチャを回してカプセルを開けると、アーティストやアイドルが1人出てきます。</span></div>
            <div className="tip"><b>2</b><span>3つのヒントを見て、4つの中から「この人だれ？」を当てよう。外すと次のヒントが開きます。</span></div>
            <div className="tip"><b>3</b><span>途中で友達に出題したり、結果をシェアしたりできます。出会った人は図鑑にたまっていきます。</span></div>
          </div>
        )}

        {phase === 'quiz' && cur && (
          <>
            <h2>この人だれ？</h2>
            {[0, 1, 2].map((i) => (
              <div key={i} className={`hint ${i > step ? 'lock' : ''}`}>
                <b>ヒント{i + 1}</b>
                {i > step ? (
                  <span>？？？</span>
                ) : i === 0 ? (
                  <span className="chips">{prof.map((p) => <em key={p}>{p}</em>)}</span>
                ) : (
                  <span>{i === 1 ? cur.hints.hint2 : cur.hints.hint3}</span>
                )}
              </div>
            ))}
            <div className="choices">
              {opts.map((o) => (
                <button key={o} className={wrong.includes(o) ? 'x' : ''} disabled={wrong.includes(o)} onClick={() => guess(o)}>{o}</button>
              ))}
            </div>
            <div className="row">
              <button className="btn" onClick={() => setStep((s) => Math.min(2, s + 1))} disabled={step >= 2}>次のヒントを見る</button>
              <button className="btn dark" onClick={askFriend}>友達に出題する</button>
            </div>
          </>
        )}

        {phase === 'result' && cur && (
          <>
            <div className={`result ${isDark(color) ? '' : 'light'}`} style={{ ['--cc' as any]: color }}>
              <small>{ok ? `正解！ ヒント${step + 1}でわかった` : '残念…正解は'}</small>
              <h2>{cur.person.n}</h2>
              <span className="tag">{cur.person.g || 'ソロアーティスト'}</span>
              <p>{cur.hints.intro}</p>
              <p className="emo">{emo(ok, step)}</p>
              <p style={{ fontWeight: 700, fontSize: 14 }}>
                {myNo.all ? `本日${nf(myNo.all)}回目のガチャ（あなたは今日${myNo.me}回目）` : `今日${myNo.me}回目のガチャ`}
              </p>
            </div>
            <div className="cta">
              {cur.person.c && (
                <>
                  <strong>{cur.person.n}のコンテンツがあります</strong>
                  <button className="btn primary">コンテンツを見る（準備中）</button>
                </>
              )}
              <strong>もっと知りたくなったら</strong>
              <div className="row">
                <a className="btn primary" href={agentiUrl(cur.person.g ? `${cur.person.n} ${cur.person.g}` : cur.person.n)} target="_blank" rel="noopener noreferrer">もっと知る</a>
                <a className="btn" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(cur.person.label + ' 公式')}`} target="_blank" rel="noopener noreferrer">YouTubeで探す</a>
                <a className="btn" href={`https://open.spotify.com/search/${encodeURIComponent(cur.person.g || cur.person.n)}`} target="_blank" rel="noopener noreferrer">Spotifyで探す</a>
              </div>
            </div>
            {cur.hints.sources.length > 0 && (
              <div className="sources">
                ヒントの根拠：
                {cur.hints.sources.map((u, i) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer">{(() => { try { return new URL(u).hostname; } catch { return `出典${i + 1}`; } })()}</a>
                ))}
              </div>
            )}
          </>
        )}

        {phase === 'result' && <p className="sub">ヒントは試作用に作成したデータです。内容に誤りがあればお知らせください。</p>}

        {share && (
          <div className="share">
            <strong>{share.title}</strong>
            <pre>{share.text}{share.url ? `\n${share.url}` : '\n（シェア用リンクを作成中…）'}</pre>
            <div className="row">
              <a className="btn dark" href={xUrl} target="_blank" rel="noopener noreferrer" onClick={postX} aria-disabled={!share.url}>Xでポスト</a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
