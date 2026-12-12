import { env } from './env';

export const SITE_COOKIE = 'og_pass';
export const ADMIN_COOKIE = 'og_admin';

export async function sha(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function siteToken(): Promise<string | null> {
  const p = env('SITE_PASSCODE');
  return p ? sha('site:' + p) : null;
}

export async function adminToken(): Promise<string | null> {
  const p = env('ADMIN_PASSCODE');
  return p ? sha('admin:' + p) : null;
}
