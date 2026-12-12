import { Redis } from '@upstash/redis';
import { env } from './env';

// データベース未設定でも動くよう、ない場合は null（開発用のメモリ保存に切り替え）
let client: Redis | null | undefined;
function getRedis(): Redis | null {
  if (client !== undefined) return client;
  const url = env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
  const token = env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

const mem = new Map<string, { v: unknown; exp: number }>();

export async function kvGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (redis) return (await redis.get<T>(key)) ?? null;
  const e = mem.get(key);
  if (!e || (e.exp && e.exp < Date.now())) return null;
  return e.v as T;
}

export async function kvSet(key: string, value: unknown, ttlSec?: number) {
  const redis = getRedis();
  if (redis) {
    if (ttlSec) await redis.set(key, value, { ex: ttlSec });
    else await redis.set(key, value);
    return;
  }
  mem.set(key, { v: value, exp: ttlSec ? Date.now() + ttlSec * 1000 : 0 });
}

export async function kvDel(key: string) {
  const redis = getRedis();
  if (redis) await redis.del(key);
  else mem.delete(key);
}

export async function kvIncr(key: string, ttlSec?: number): Promise<number> {
  const redis = getRedis();
  if (redis) {
    const n = await redis.incr(key);
    if (ttlSec && n === 1) await redis.expire(key, ttlSec);
    return n;
  }
  const cur = ((await kvGet<number>(key)) ?? 0) + 1;
  await kvSet(key, cur, ttlSec);
  return cur;
}

export async function kvSmembers(key: string): Promise<string[]> {
  const redis = getRedis();
  if (redis) return (await redis.smembers(key)) as string[];
  return ((await kvGet<string[]>(key)) ?? []).slice();
}

export async function kvSadd(key: string, member: string) {
  const redis = getRedis();
  if (redis) return void (await redis.sadd(key, member));
  const s = new Set(await kvSmembers(key));
  s.add(member);
  await kvSet(key, [...s]);
}

export async function kvSrem(key: string, member: string) {
  const redis = getRedis();
  if (redis) return void (await redis.srem(key, member));
  const s = new Set(await kvSmembers(key));
  s.delete(member);
  await kvSet(key, [...s]);
}
