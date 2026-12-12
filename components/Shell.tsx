'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { loadZukan } from '@/lib/local';

const NAV = [
  { href: '/', label: 'ガチャ', icon: '🎰' },
  { href: '/zukan', label: '出会い図鑑', icon: '📖' },
];

export default function Shell({ children, total }: { children: React.ReactNode; total?: number }) {
  const path = usePathname();
  const [met, setMet] = useState(0);
  useEffect(() => {
    const up = () => setMet(loadZukan().length);
    up();
    window.addEventListener('zukan', up);
    return () => window.removeEventListener('zukan', up);
  }, []);
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="brand"><span className="dot" />推しガチャ</Link>
        <Link href="/" className="btn primary full">🎰 ガチャを回す</Link>
        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={path === n.href ? 'on' : ''}>
              <span aria-hidden>{n.icon}</span>{n.label}
            </Link>
          ))}
        </nav>
        <div className="stat">
          出会った人
          <b>{met}人{total ? <small style={{ fontSize: 13, color: 'var(--sub)' }}> / {total.toLocaleString('ja-JP')}人</small> : null}</b>
        </div>
      </aside>
      <header className="top">
        <Link href="/" className="brand"><span className="dot" />推しガチャ</Link>
        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>{n.label}</Link>
          ))}
        </nav>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
