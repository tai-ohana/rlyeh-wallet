import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'プライバシーポリシー',
}

export default function PrivacyPage() {
  return (
    <article className="prose prose-sm dark:prose-invert max-w-none">
      <h1 className="text-2xl font-bold mb-2">プライバシーポリシー</h1>
      <p className="text-sm text-muted-foreground mb-8">最終更新日：2026年4月29日</p>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">1. 収集する情報</h2>
        <p className="text-sm text-muted-foreground leading-7">本サービスは以下の情報を収集します。</p>
        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
          <li>メールアドレス・ユーザー名（登録時）</li>
          <li>Google OAuth利用時のプロフィール情報（名前・アイコン）</li>
          <li>投稿したセッション記録・画像・テキスト</li>
          <li>アクセスログ・利用状況（Vercel Analytics）</li>
          <li>決済情報（Stripeが管理・当サービスはカード番号を保持しません）</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">2. 利用目的</h2>
        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
          <li>本サービスの提供・運営・改善</li>
          <li>ユーザーサポート対応</li>
          <li>サービスに関する重要なお知らせの送信</li>
          <li>不正利用の防止</li>
          <li>課金・サブスクリプション管理</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">3. 第三者への提供</h2>
        <p className="text-sm text-muted-foreground leading-7">
          当サービスは、以下の場合を除きユーザーの個人情報を第三者に提供しません。
        </p>
        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
          <li>ユーザーの同意がある場合</li>
          <li>法令に基づく場合</li>
          <li>人の生命・身体・財産の保護のために必要な場合</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">4. 利用する外部サービス</h2>
        <div className="text-sm text-muted-foreground leading-7 space-y-2">
          <p><strong>Supabase</strong> — データベース・認証（<a href="https://supabase.com/privacy" className="underline" target="_blank" rel="noopener noreferrer">プライバシーポリシー</a>）</p>
          <p><strong>Stripe</strong> — 決済処理（<a href="https://stripe.com/jp/privacy" className="underline" target="_blank" rel="noopener noreferrer">プライバシーポリシー</a>）</p>
          <p><strong>Vercel</strong> — ホスティング・アナリティクス（<a href="https://vercel.com/legal/privacy-policy" className="underline" target="_blank" rel="noopener noreferrer">プライバシーポリシー</a>）</p>
          <p><strong>Google</strong> — OAuth認証（<a href="https://policies.google.com/privacy" className="underline" target="_blank" rel="noopener noreferrer">プライバシーポリシー</a>）</p>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">5. Cookie・アナリティクス</h2>
        <p className="text-sm text-muted-foreground leading-7">
          本サービスはセッション管理のためCookieを使用します。また、Vercel Analyticsによりページビューなどの匿名集計データを収集します。
          個人を特定するデータは収集しません。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">6. 個人情報の開示・訂正・削除</h2>
        <p className="text-sm text-muted-foreground leading-7">
          ユーザーは設定ページから自身のプロフィール情報を変更できます。
          アカウントの削除・個人情報の開示請求は<a href="/contact" className="underline">お問い合わせページ</a>よりご連絡ください。
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">7. お問い合わせ</h2>
        <p className="text-sm text-muted-foreground leading-7">
          プライバシーに関するお問い合わせは<a href="/contact" className="underline">こちら</a>よりご連絡ください。
        </p>
      </section>
    </article>
  )
}
