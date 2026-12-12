'use client';
import { useState } from 'react';

export default function Gate() {
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const r = await fetch('/api/gate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pass }) });
    setBusy(false);
    if (r.ok) location.href = '/';
    else setErr('合言葉がちがいます');
  }
  return (
    <main className="gate">
      <div className="brand big"><span className="dot" />推しガチャ</div>
      <form className="card gate-card" onSubmit={submit}>
        <h1>合言葉を入れてね</h1>
        <p className="sub">試作版のため、合言葉を知っている人だけが遊べます。</p>
        <input className="input" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="合言葉" autoFocus aria-label="合言葉" />
        {err && <p className="err">{err}</p>}
        <button className="btn primary big" disabled={busy || !pass}>{busy ? '確認中…' : 'はじめる'}</button>
      </form>
    </main>
  );
}
