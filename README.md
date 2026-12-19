# R'lyeh Wallet（ルルイエウォレット）

クトゥルフ神話TRPGのセッション記録を残して共有するWebサービスです。

- 本番: https://www.rlyehwallet.com （Vercel）
- 技術: Next.js 16 / React 19 / TypeScript / Supabase / Stripe / Tailwind CSS v4
- 構成やコード規約の詳細: [CLAUDE.md](CLAUDE.md)

**コードの正本はこのリポジトリの `main` ブランチです。** zipやフォルダのコピーで受け渡しはしません。

## ローカルで動かす

必要なもの: Git、Node.js 20.9以上（動作確認は 24）

```bash
git clone https://github.com/tai-ohana/rlyeh-wallet.git
cd rlyeh-wallet
npm ci
cp .env.example .env.local
```

`.env.local` に値を入れてから起動します。値はオーナーからパスワードマネージャーなどで受け取ってください。

```bash
npm run dev
```

http://localhost:3000 を開きます。`.env.local` が空でも利用規約などの静的なページは表示されますが、ログイン以降は動きません。

`.env.local` が指すSupabaseが本番の場合、ローカルでの操作も本番データに反映されます。接続先を必ず確認してください。

## 変更を出す流れ

1. `main` を最新にする: `git switch main && git pull`
2. 作業ブランチを作る: `git switch -c feat/変更内容`
3. `npm run build` が通ることを確認する（自動テストはありません）
4. pushしてPull Requestを作り、確認後に `main` へマージする

ビルドは型エラーを無視する設定です（`next.config.mjs`）。型は `npx tsc --noEmit` で確認できます。既存のエラーが約20件あります。

パッケージ管理はnpmです。`pnpm-lock.yaml` は中身が空の残骸なので使いません。

## 引き継ぎに必要な権限

| サービス | 用途 | 渡し方 |
|---|---|---|
| GitHub | コード | collaboratorとして招待 |
| Vercel | 本番公開、本番の環境変数 | メンバーとして招待 |
| Supabase | DB、ログイン、画像 | Organizationのメンバーとして招待 |
| Stripe | 決済 | チームメンバーとして招待 |
| Google Cloud | Googleログイン | プロジェクトのIAMで招待 |
| Formspree | お問い合わせフォームの受信 | オーナーが管理 |
| ドメイン | rlyehwallet.com | オーナーが管理 |

アカウントのパスワードは共有せず、各サービスの招待機能を使います。オーナー権限は手元に残してください。

## Supabaseを新しく作る場合

**`scripts/` のSQLを順番に流すだけでは、本番と同じDBになりません。** コードが使っている次のものがSQLに含まれていないためです。

- テーブル: `custom_tags`、`custom_folders`、`viewer_comments`
- `profiles` の列: `custom_url_slug`、`header_image_url`、`mini_character_url`、`custom_theme`、`accept_viewer_comments`、`accept_fusetter`、`require_mention_approval`
- `play_reports` の列: `end_description`、`is_favorite`

本番DBから構造を書き出すのが確実です（データは含まれません）。[Supabase CLI](https://supabase.com/docs/guides/cli) が必要です。

```bash
supabase login
supabase link --project-ref <本番のproject ref>
supabase db dump --linked -f schema.sql
```

書き出した `schema.sql` を新しいプロジェクトのSQL Editorで実行し、続けて次を設定します。

1. 画像用バケット: `scripts/012_create_storage_bucket.sql` を実行
2. Authentication > URL Configuration: Redirect URLsに `http://localhost:3000/**` と本番URLを追加
3. Authentication > Providers: Googleを有効にする

## Stripe

- 現在の販売は「ウォレット」の買い切り（¥980）です。金額は `app/actions/stripe.ts` と `lib/subscription-products.ts` にあります。CLAUDE.mdの月額プランの記述は古い内容です。
- Webhookの送信先は `https://www.rlyehwallet.com/api/webhooks/stripe`、イベントは `checkout.session.completed` と `payment_intent.succeeded` です。
- ローカルでは `stripe listen --forward-to localhost:3000/api/webhooks/stripe` を使い、表示された `whsec_...` を `.env.local` に入れます。

### 要確認: 購入後にプランが反映されない可能性

`scripts/017_monetization_refactor.sql` は `profiles.tier` に入る値を `free` / `supporter` / `streamer` に制限します。一方、Webhookは購入者の `tier` を `pro` に更新します。017が適用されたDBでは、決済は成功しても更新が拒否されます。販売を始める前に、SupabaseのSQL Editorで制約を確認してください。

```sql
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.profiles'::regclass and contype = 'c';
```
