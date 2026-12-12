import Shell from '@/components/Shell';
import Gacha from '@/components/Gacha';
import { POOL } from '@/lib/pool';

export default function Home() {
  return (
    <Shell total={POOL.length}>
      <div className="lead">
        <span className="dot" />
        <div>
          <h1>今日はだれに出会える？</h1>
          <p className="sub">{POOL.length.toLocaleString('ja-JP')}人のアーティスト・アイドルから1人が出てくるよ</p>
        </div>
      </div>
      <Gacha />
    </Shell>
  );
}
