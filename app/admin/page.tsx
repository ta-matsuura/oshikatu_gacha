'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

type State = { contracted: string[]; total: number; today: number };
const label = (k: string) => {
  const [n, g] = k.split('|');
  return g ? `${n}（${g}）` : n;
};

export default function Admin() {
  const [st, setSt] = useState<State | null>(null);
  const [locked, setLocked] = useState(false);
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [pool, setPool] = useState<[string, string][]>([]);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');

  async function load() {
    const r = await fetch('/api/admin');
    if (r.status === 401) return setLocked(true);
    setLocked(false);
    setSt(await r.json());
  }
  useEffect(() => {
    load();
    fetch('/api/pool').then((r) => r.json()).then(setPool).catch(() => {});
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login', pass }) });
    if (r.ok) load();
    else setErr('合言葉がちがいます');
  }

  async function act(action: 'add' | 'remove' | 'clear', key: string) {
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, key }) });
    if (!r.ok) return setNote('操作に失敗しました');
    const d = await r.json();
    if (st) setSt({ ...st, contracted: d.contracted });
    setNote(action === 'clear' ? `${label(key)} のヒントを次回作り直します` : '');
  }

  const con = useMemo(() => new Set(st?.contracted ?? []), [st]);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return pool.map(([n, g]) => `${n}|${g}`).filter((k) => label(k).toLowerCase().includes(s)).slice(0, 60);
  }, [q, pool]);

  if (locked)
    return (
      <main className="gate">
        <form className="card gate-card" onSubmit={login}>
          <h1>管理画面</h1>
          <p className="sub">管理用の合言葉を入れてください。</p>
          <input className="input" type="password" value={pass} onChange={(e) => setPass(e.target.value)} aria-label="管理用の合言葉" autoFocus />
          {err && <p className="err">{err}</p>}
          <button className="btn primary big" disabled={!pass}>入る</button>
        </form>
      </main>
    );
  if (!st) return null;

  const k = st.contracted.length;
  const rate = (k * 10) / (st.total - k + k * 10) * 100;

  return (
    <main className="main" style={{ display: 'grid', gap: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" className="brand"><span className="dot" />推しガチャ 管理</Link>
        <Link href="/" className="btn">ガチャに戻る</Link>
      </div>
      <div className="grid-cards">
        <div className="card"><span className="sub">本日のガチャ回数</span><h2 style={{ fontSize: 32 }}>{st.today.toLocaleString('ja-JP')}回</h2></div>
        <div className="card"><span className="sub">契約アーティスト</span><h2 style={{ fontSize: 32 }}>{k}人</h2></div>
        <div className="card"><span className="sub">契約アーティストが出る確率</span><h2 style={{ fontSize: 32 }}>{rate.toFixed(1)}%</h2><span className="sub">全{st.total.toLocaleString('ja-JP')}人・出やすさ10倍</span></div>
      </div>
      {note && <p className="sub" role="status">{note}</p>}
      <section className="card" style={{ display: 'grid', gap: 12 }}>
        <h2 style={{ fontSize: 20 }}>契約アーティスト</h2>
        {k === 0 && <p className="sub">まだいません。下の検索から追加してください。</p>}
        <div className="list">
          {st.contracted.map((key) => (
            <div className="it" key={key}>
              <span>{label(key)}</span>
              <div className="row">
                <button className="btn" onClick={() => act('clear', key)}>ヒント作り直し</button>
                <button className="btn" onClick={() => act('remove', key)}>外す</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="card" style={{ display: 'grid', gap: 12 }}>
        <h2 style={{ fontSize: 20 }}>名簿から探す</h2>
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="名前・グループ名（例：乃木坂、JO1）" aria-label="名簿を検索" />
        <div className="list">
          {hits.map((key) => (
            <div className="it" key={key}>
              <span>{label(key)}</span>
              <div className="row">
                <button className="btn" onClick={() => act('clear', key)}>ヒント作り直し</button>
                {con.has(key) ? (
                  <button className="btn" onClick={() => act('remove', key)}>外す</button>
                ) : (
                  <button className="btn primary" onClick={() => act('add', key)}>契約に追加</button>
                )}
              </div>
            </div>
          ))}
          {q && hits.length === 0 && <p className="sub">見つかりませんでした</p>}
        </div>
      </section>
    </main>
  );
}
