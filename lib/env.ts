import { getCloudflareContext } from '@opennextjs/cloudflare';

// Cloudflare のシークレットを確実に読む。Cloudflare の外（ローカル開発など）では process.env を使う
export function env(name: string): string | undefined {
  try {
    const v = (getCloudflareContext().env as Record<string, unknown>)[name];
    if (typeof v === 'string' && v) return v;
  } catch {}
  const p = process.env[name];
  return p || undefined;
}

export function envSource(name: string): 'cloudflare' | 'process' | 'none' {
  try {
    const v = (getCloudflareContext().env as Record<string, unknown>)[name];
    if (typeof v === 'string' && v) return 'cloudflare';
  } catch {}
  return process.env[name] ? 'process' : 'none';
}
