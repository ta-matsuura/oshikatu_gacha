import Anthropic from '@anthropic-ai/sdk';
import { Person, keyOf, labelOf } from './pool';
import { kvDel, kvGet, kvSet } from './redis';

export type Hints = {
  prof: string[]; // ヒント1のタグ（性別・ジャンル・出身・事務所・タイアップ・最近の出演）
  hint2: string;
  hint3: string;
  decoys: string[];
  color: string;
  intro: string;
  sources: string[]; // 根拠にしたURL
  at: number;
};

const CACHE_TTL = 60 * 60 * 24 * 3; // 3日
const UA = 'oshikatu-gacha/0.1 (prototype)';
const cacheKey = (p: Person) => `hints:v1:${keyOf(p)}`;

export async function getHints(p: Person): Promise<Hints> {
  if (process.env.MOCK_HINTS === '1') return mock(p); // 画面確認用のダミー（APIキーなしで動かすとき）
  const hit = await kvGet<Hints>(cacheKey(p));
  if (hit) return hit;
  const h = await generate(p);
  await kvSet(cacheKey(p), h, CACHE_TTL);
  return h;
}

export async function clearHints(p: Person) {
  await kvDel(cacheKey(p));
}

// ---------- Wikipedia ----------
async function wiki(p: Person): Promise<{ title: string; url: string; text: string } | null> {
  const group = p.g.replace(/^元/, '');
  const q = group ? `${p.n} ${group}` : p.n;
  try {
    const s = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=1&format=json&origin=*`,
      { headers: { 'User-Agent': UA } }
    ).then((r) => r.json());
    const title: string | undefined = s?.query?.search?.[0]?.title;
    if (!title) return null;
    const e = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}&format=json&origin=*`,
      { headers: { 'User-Agent': UA } }
    ).then((r) => r.json());
    const page: any = Object.values(e?.query?.pages ?? {})[0];
    const text: string = page?.extract ?? '';
    if (!text) return null;
    return { title, url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`, text: text.slice(0, 9000) };
  } catch {
    return null;
  }
}

// ---------- 生成 ----------
type Item = { text: string | null; source?: string; evidence?: string } | null;
type Raw = {
  confident: boolean;
  profile: Record<'gender' | 'genre' | 'birthplace' | 'agency' | 'tieup' | 'recent', Item>;
  hint2: Item;
  hint3: Item;
  decoys: string[];
  color: string;
  intro: string;
};

const norm = (s: string) => s.replace(/[\s「」『』（）()、。・,.!！?？:："'“”]/g, '').toLowerCase();

function verified(item: Item, wikiText: string): string | null {
  if (!item || !item.text || item.text === 'null') return null;
  if (item.source === 'wikipedia') {
    // Wikipedia を根拠にした項目は、引用した一文が本文に本当にあるかを機械的に確かめる
    if (!item.evidence || !norm(wikiText).includes(norm(item.evidence).slice(0, 40))) return null;
  } else if (item.source !== 'web') {
    return null;
  }
  return item.text.trim();
}

async function generate(p: Person): Promise<Hints> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY が設定されていません');
  const client = new Anthropic({ apiKey: key });
  const w = await wiki(p);
  const today = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', dateStyle: 'long' }).format(new Date());

  const prompt = `あなたは推し活アプリ「推しガチャ」の人物当てクイズのヒント作成者です。今日は${today}です。
対象: 「${labelOf(p)}」（主な職業はアーティスト・アイドル）

【Wikipedia本文】${w ? `（記事: ${w.title}）\n${w.text}` : '\n（見つかりませんでした）'}

手順:
1. まずWikipedia本文を読む。記事が別人のものなら使わない。
2. web_search で、最近1か月の音楽番組出演・新しいタイアップ（映画・ドラマ・アニメ・CMの主題歌）・所属事務所の最新情報を調べる（検索は3回まで）。
3. 下のJSONを作る。各項目には根拠を付ける:
   - source: "wikipedia"（Wikipedia本文が根拠）または "web"（検索結果が根拠）
   - evidence: wikipedia の場合は本文からそのまま抜き出した40字以内の一文、web の場合は根拠ページのURL
   - 根拠がない・自信がない項目は null にする（推測で埋めない）

項目:
- profile.gender: "男性" または "女性"
- profile.genre: "J-POP" "K-POP" "ロック" "ヒップホップ" "演歌・歌謡曲" "アニソン" "ボカロ" "クラシック・インスト" から1つ
- profile.birthplace: 例 "神奈川県出身" "韓国出身"
- profile.agency: 例 "事務所：LDH" "事務所：アップフロント"（今の所属。元メンバーなら今の所属）
- profile.tieup: 例 "アニメ『〇〇』の主題歌を担当"（曲名に本人やグループの名前が入る場合は伏せる）
- profile.recent: 最近1か月の話題があれば。例 "先週『ミュージックステーション』に出演" "新曲がドラマ主題歌に決定"。なければ null
- hint2: 経歴の転機や意外な経歴（ファンなら気づき始める）。45字以内、ですます調
- hint3: 代表曲・代表作・大きな実績（ファンなら確実に当てられる）。45字以内、ですます調
- decoys: 同じジャンル・同じ性別で紛らわしい、実在のアーティスト・アイドル3人（「名前」または「名前（グループ名）」）
- color: イメージカラーの16進カラーコード
- intro: 正解発表時に添える40字以内の紹介文

守ること:
- 本人の名前・グループ名・芸名の一部はヒントに含めない
- 恋愛、家族、病気、事件、炎上、体型、年齢の話題は使わない
- 人物そのものに自信がなければ confident を false にする

最後に、次の形のJSONだけを \`\`\`json で囲んで出力:
{"confident":true,"profile":{"gender":{"text":"","source":"","evidence":""},"genre":{...},"birthplace":{...},"agency":{...},"tieup":{...},"recent":{...}},"hint2":{...},"hint3":{...},"decoys":["","",""],"color":"#rrggbb","intro":""}`;

  const res = await client.messages.create({
    model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
    max_tokens: 2500,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 } as any],
    messages: [{ role: 'user', content: prompt }],
  });

  const text = res.content.map((b: any) => (b.type === 'text' ? b.text : '')).join('\n');
  const urls = new Set<string>();
  for (const b of res.content as any[]) {
    if (b.type === 'text' && Array.isArray(b.citations)) for (const c of b.citations) if (c.url) urls.add(c.url);
  }
  const m = text.match(/```json\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
  if (!m) throw new Error('JSONが見つかりません');
  const v: Raw = JSON.parse(m[1]);
  if (!v.confident) throw new Error('自信なし');

  const wt = w?.text ?? '';
  const pr = v.profile || ({} as Raw['profile']);
  const prof = (['gender', 'genre', 'birthplace', 'agency', 'tieup', 'recent'] as const)
    .map((k) => verified(pr[k], wt))
    .filter((x): x is string => !!x);
  const hint2 = verified(v.hint2, wt);
  const hint3 = verified(v.hint3, wt);
  if (!hint2 || !hint3) throw new Error('ヒントの根拠を確認できません');
  for (const it of [v.hint2, v.hint3, ...Object.values(pr)]) if (it?.source === 'web' && it.evidence?.startsWith('https://')) urls.add(it.evidence);
  if (w) urls.add(w.url);

  const answer = labelOf(p);
  const decoys = (v.decoys || []).map(String).filter((d) => d && d !== answer && !d.startsWith(p.n)).slice(0, 3);
  if (decoys.length < 3) throw new Error('選択肢が足りません');

  return {
    prof,
    hint2,
    hint3,
    decoys,
    color: /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : '#8b7cf6',
    intro: String(v.intro || '').slice(0, 60),
    sources: [...urls].filter((u) => u.startsWith('https://')).slice(0, 6),
    at: Date.now(),
  };
}

function mock(p: Person): Hints {
  return {
    prof: ['女性', 'J-POP', '神奈川県出身', '事務所：サンプル', 'アニメ『サンプル』の主題歌を担当'],
    hint2: 'これはダミーのヒント2です。経歴の転機が入ります',
    hint3: 'これはダミーのヒント3です。代表作が入ります',
    decoys: ['ダミーA', 'ダミーB', 'ダミーC'],
    color: '#8b7cf6',
    intro: `${labelOf(p)}のダミー紹介文です`,
    sources: ['https://ja.wikipedia.org/'],
    at: Date.now(),
  };
}
