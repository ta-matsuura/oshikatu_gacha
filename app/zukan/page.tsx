import Shell from '@/components/Shell';
import Zukan from '@/components/Zukan';
import { POOL } from '@/lib/pool';

export default function Page() {
  return (
    <Shell total={POOL.length}>
      <Zukan total={POOL.length} />
    </Shell>
  );
}
