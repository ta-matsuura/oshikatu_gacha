'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadZukan, Met } from '@/lib/local';

export default function Zukan({ total }: { total: number }) {
  const [list, setList] = useState<Met[] | null>(null);
  useEffect(() => setList(loadZukan()), []);
  if (!list) return null;
  const pct = Math.min(100, (list.length / total) * 100);
  const okN = list.filter((m) => m.ok).length;
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="lead">
        <span className="dot" />
        <div>
          <h1>出会い図鑑</h1>
          <p className="sub">このブラウザで出会った人がたまっていきます</p>
        </div>
      </div>
      <div className="card" style={{ display: 'grid', gap: 10 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ fontSize: 34 }}>{list.length}<small style={{ fontSize: 16, color: 'var(--sub)' }}> / {total.toLocaleString('ja-JP')}人</small></h2>
          <span className="sub">正解 {okN}人</span>
        </div>
        <div className="bar"><span style={{ width: `${Math.max(pct, list.length ? 1 : 0)}%` }} /></div>
      </div>
      {list.length === 0 ? (
        <div className="card empty">
          <p style={{ margin: 0 }}>まだだれにも出会っていません。</p>
          <Link className="btn primary" href="/">ガチャを回す</Link>
        </div>
      ) : (
        <div className="grid-cards">
          {list.map((m) => (
            <div key={m.key} className="mini" style={{ ['--cc' as any]: m.color }}>
              <b>{m.label}</b>
              <span>{new Date(m.at).toLocaleDateString('ja-JP')}・{m.ok ? '正解' : '不正解'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
