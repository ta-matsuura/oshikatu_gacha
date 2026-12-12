# 推しガチャ

ガチャを回すと、アーティスト・アイドルが1人出てくる人物当てクイズです。
3つのヒントから4択で当てて、結果や出題をSNSでシェアできます。

## しくみ

- **ヒント生成**：回すたびに日本語版Wikipediaの記事を取得し、ClaudeのWeb検索と組み合わせてヒントを作ります。Wikipediaを根拠にした項目は、引用した一文が本文にあるかを機械的に確かめ、確かめられないものは表示しません。
- **キャッシュ**：一度作ったヒントは3日間保存して使い回します。ユーザーが解いている間に、次のカプセルの分を裏で作っておきます。
- **抽選**：`data/pool.json` の名簿（約1,900人）から抽選します。管理画面で「契約アーティスト」にした人は10倍出やすくなります。
- **合言葉**：合言葉を入れた人だけが遊べます。シェア用のページと画像だけは、XなどのSNSで表示できるよう公開しています。

## 画面

| URL | 内容 |
| --- | --- |
| `/` | ガチャ |
| `/zukan` | 出会い図鑑（ブラウザに保存） |
| `/admin` | 管理画面（契約アーティストの設定、本日の回数、ヒントの作り直し） |
| `/s/xxxx` | シェア用ページ（OGP画像つき） |

## 環境変数

`.env.example` を参照してください。

| 名前 | 内容 |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude APIキー |
| `CLAUDE_MODEL` | 使うモデル（省略時 `claude-sonnet-5-5`） |
| `SITE_PASSCODE` | サイトの合言葉 |
| `ADMIN_PASSCODE` | 管理画面の合言葉 |
| `NEXT_PUBLIC_SITE_URL` | 公開URL（例 `https://oshikatu-gacha.vercel.app`） |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Upstash Redis（Vercel の Storage から追加すると自動で入る） |
| `MOCK_HINTS` | `1` にするとAIを使わずダミーのヒントで動く |

## ローカルで動かす

```bash
npm install
cp .env.example .env.local   # 値を入れる
npm run dev
```
