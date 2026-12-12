# 推しガチャ

ガチャを回すと、アーティスト・アイドルが1人出てくる人物当てクイズです。
3つのヒントから4択で当てて、結果や出題をSNSでシェアできます。

## しくみ

- **ヒント**：約500人分（J-POP・K-POP）を作り置きしています。AIのAPIは使わないので、利用料はかかりません。
- **4択の選択肢**：同じグループの人を最大2人、残りは同じ性別・同じジャンルの人から自動で選びます。
- **抽選**：作り置きした人の中から抽選します。管理画面で「契約アーティスト」にした人は10倍出やすくなります。
- **合言葉**：合言葉を入れた人だけが遊べます。シェア用のページと画像だけは、XなどのSNSで表示できるよう公開しています。

## 画面

| URL | 内容 |
| --- | --- |
| `/` | ガチャ |
| `/zukan` | 出会い図鑑（ブラウザに保存） |
| `/admin` | 管理画面（契約アーティストの設定、本日の回数） |
| `/s/xxxx` | シェア用ページ（OGP画像つき） |

## 環境変数

`.env.example` を参照してください。

| 名前 | 内容 |
| --- | --- |
| `SITE_PASSCODE` | サイトの合言葉 |
| `ADMIN_PASSCODE` | 管理画面の合言葉 |
| `NEXT_PUBLIC_SITE_URL` | 公開URL（省略可。省略時はアクセスされたURLを使う） |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Upstash Redis の REST URL とトークン（本番では必須） |

## Cloudflare へのデプロイ

Cloudflare Workers（OpenNext）で動かします。設定は `wrangler.jsonc` と `open-next.config.ts` です。

- ビルドコマンド: `npx opennextjs-cloudflare build`
- デプロイコマンド: `npx opennextjs-cloudflare deploy`
- 環境変数は Cloudflare のダッシュボードの「設定」→「変数とシークレット」に登録します
- 手元で Cloudflare と同じ環境を試すときは `.dev.vars` に環境変数を書いて `npm run preview`

## ローカルで動かす

```bash
npm install
cp .env.example .env.local   # 値を入れる
npm run dev
```

## ヒントデータの編集

`data/hints/*.txt` に1行1人で書いてあります。

```
名前|グループ|性別(M/F)|ジャンル|出身|事務所|タイアップ|ヒント2|ヒント3|紹介文|イメージカラー
```

空欄の項目はヒント1のタグに表示されません。編集したら次のコマンドでチェックして `data/hints.json` を作り直します。

```bash
python3 scripts/build_hints.py --write
```

名前やグループ名がヒントに入っていないか、避けたい話題が入っていないか、文字数などを自動でチェックします。

<!-- redeploy: 2026-12-12T12:55:31Z -->
