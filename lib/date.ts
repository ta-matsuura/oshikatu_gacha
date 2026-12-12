// 日本時間の日付キー（例: 2026-12-12）
export function jstDay(d = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(d);
}
export const countKey = (day = jstDay()) => `count:${day}`;
