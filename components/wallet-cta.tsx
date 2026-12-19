'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Crown, Sparkles, Check } from 'lucide-react'
import { AcquireWalletButton } from '@/components/acquire-wallet-button'

const TEASER_FEATURES = [
  '画像・リンク無制限',
  'Markdown詳細メモ',
  'プライベートノート',
  'フォルダで整理',
]

// ─────────────────────────────────────────
// WalletAcquireCTA — ウォレット未取得の人にサイドバーで出す
// ─────────────────────────────────────────
export function WalletAcquireCTA() {
  const [acquired, setAcquired] = useState(false)

  if (acquired) {
    return <WalletOwnerBadge tier="pro" />
  }

  return (
    <div className="rounded-2xl glass shadow-depth-1 border border-amber-400/20 p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-xl glass border border-amber-400/30 flex items-center justify-center shrink-0">
          <Crown className="w-4 h-4 text-amber-400" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">ウォレット未取得</p>
          <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">無料ですべての記録機能を使えます</p>
        </div>
      </div>

      <ul className="space-y-1 mb-3">
        {TEASER_FEATURES.map((text) => (
          <li key={text} className="flex items-center gap-2 text-[11px] text-foreground/70">
            <Check className="w-3 h-3 shrink-0 text-emerald-500" strokeWidth={3} />
            {text}
          </li>
        ))}
      </ul>

      <AcquireWalletButton
        size="sm"
        className="w-full rounded-full h-8 text-xs font-semibold"
        onAcquired={() => setAcquired(true)}
      >
        ウォレットを無料で取得
      </AcquireWalletButton>

      <Link
        href="/pricing"
        className="block text-center text-[10px] text-muted-foreground hover:text-foreground transition-colors mt-1.5"
      >
        詳細を見る
      </Link>
    </div>
  )
}

// ─────────────────────────────────────────
// WalletOwnerBadge — shown in sidebar for pro/streamer users
// ─────────────────────────────────────────
export function WalletOwnerBadge({ tier }: { tier: 'pro' | 'streamer' }) {
  return (
    <div className="relative rounded-2xl glass glass-sheen shadow-depth-1 border border-amber-400/30 p-3 mb-4 overflow-hidden">
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
      <div className="relative flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl glass-strong border border-amber-400/40 shadow-depth-1 flex items-center justify-center shrink-0">
          <Crown className="w-4 h-4 text-amber-400 fill-amber-400/30" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold leading-tight">ウォレット所有者</p>
            <Sparkles className="w-3 h-3 text-amber-400 fill-amber-400/40 shrink-0" />
          </div>
          <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
            {tier === 'streamer' ? '配信者モード有効' : 'すべての記録機能を利用中'}
          </p>
        </div>
      </div>
    </div>
  )
}
