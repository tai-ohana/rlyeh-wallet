import { Check } from 'lucide-react'
import { Clasp, Lighthouse } from '@/components/icons'
import { Medal } from '@/components/medal'
import { AcquireWalletButton } from '@/components/acquire-wallet-button'
import { SubscriptionCheckout } from '@/components/subscription-checkout'
import { getProductByTier } from '@/lib/subscription-products'
import { createClient } from '@/lib/supabase/server'

const FAQ = [
  {
    q: 'ウォレットは本当に無料ですか？',
    a: 'はい。取得にも利用にも料金はかかりません。支払い情報の登録も不要です。',
  },
  {
    q: 'ウォレットを取得しないとどうなりますか？',
    a: 'セッション記録はそのまま使えます。画像・リンクは1件の記録につき5つまで、感想は500文字までなどの上限があります。',
  },
  {
    q: '配信者プランだけ有料なのはなぜですか？',
    a: '配信活動に使う追加機能のためのプランです。記録を楽しむだけなら、ウォレットで十分です。',
  },
]

function FeatureList({ features }: { features: string[] }) {
  return (
    <ul className="space-y-3">
      {features.map((text) => (
        <li key={text} className="flex items-start gap-3 text-sm text-foreground/80">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          {text}
        </li>
      ))}
    </ul>
  )
}

export default async function PricingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = user
    ? await supabase.from('profiles').select('tier').eq('id', user.id).single()
    : { data: null }

  const wallet = getProductByTier('pro')!
  const streamer = getProductByTier('streamer')!
  const isStreamer = profile?.tier === 'streamer'
  const hasWallet = profile?.tier === 'pro' || isStreamer

  return (
    <div className="mx-auto max-w-3xl space-y-8 py-2">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">ウォレットと配信者プラン</h1>
        <p className="text-sm text-muted-foreground">
          記録のための機能は無料です。配信者向けの機能だけ有料です。
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-6 rounded-3xl bg-card border border-brass/40 p-6 thick">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Medal icon={Clasp} />
              {wallet.name}
            </h2>
            <p className="mt-3 text-3xl font-semibold tracking-tight">無料</p>
          </div>
          <FeatureList features={wallet.features} />
          <div className="mt-auto">
            {hasWallet ? (
              <p className="flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-500/10 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="h-4 w-4" />
                取得済み
              </p>
            ) : (
              <AcquireWalletButton className="h-11 w-full rounded-full">
                ウォレットを無料で取得
              </AcquireWalletButton>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-6 rounded-3xl bg-card border border-border/40 p-6 shadow-depth-1">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Medal icon={Lighthouse} />
              {streamer.name}
            </h2>
            <p className="mt-3 text-3xl font-semibold tracking-tight">
              {streamer.isAvailable ? `¥${streamer.priceYen.toLocaleString()}` : '準備中'}
            </p>
          </div>
          <FeatureList features={streamer.features} />
          <div className="mt-auto">
            {isStreamer ? (
              <p className="flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-500/10 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="h-4 w-4" />
                利用中
              </p>
            ) : streamer.isAvailable ? (
              <SubscriptionCheckout product={streamer} className="h-11 w-full rounded-full">
                {streamer.name}を購入
              </SubscriptionCheckout>
            ) : (
              <p className="flex h-11 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground">
                販売開始までお待ちください
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="space-y-4 rounded-2xl bg-card border border-border/40 px-6 py-5">
        <h2 className="text-sm font-semibold">よくある質問</h2>
        <dl className="space-y-4 text-sm">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <dt className="font-medium">{q}</dt>
              <dd className="mt-1 text-muted-foreground">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
