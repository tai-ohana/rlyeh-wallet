'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { Clasp, Lighthouse } from '@/components/icons'
import { Medal } from '@/components/medal'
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
    <div className="rounded-2xl bg-card thick border border-brass/30 p-4 mb-5">
      <div className="flex items-center gap-2 mb-3">
        <Medal icon={Clasp} />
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
    <div className="leather stitched rounded-2xl p-5 mb-5">
      <div className="flex items-center gap-3">
        <Medal icon={tier === 'streamer' ? Lighthouse : Clasp} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">ウォレット所有者</p>
          <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
            {tier === 'streamer' ? '配信者モード有効' : 'すべての記録機能を利用中'}
          </p>
        </div>
      </div>
    </div>
  )
}
