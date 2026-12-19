'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Crown, FileText, Loader2, Sparkles, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

const UNLOCKED_FEATURES = [
  '画像・リンク無制限',
  'Markdown対応の詳細メモ',
  'プライベートノート',
  'フォルダで整理',
]

interface AcquireWalletButtonProps extends React.ComponentProps<typeof Button> {
  /** 完了画面を閉じたときに呼ばれる。ここで親がこのボタンを外してよい */
  onAcquired?: () => void
}

/** ウォレットを無料で取得するボタン。取得後に完了画面を出す。 */
export function AcquireWalletButton({ onAcquired, children, disabled, ...props }: AcquireWalletButtonProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  async function acquire() {
    setPending(true)
    const { error } = await createClient().rpc('acquire_wallet')
    setPending(false)
    if (error) {
      console.error('[acquire-wallet]', error.message)
      toast.error('ウォレットを取得できませんでした。時間をおいてもう一度お試しください')
      return
    }
    setDone(true)
  }

  function close(nextPath?: string) {
    setDone(false)
    onAcquired?.()
    if (nextPath) router.push(nextPath)
    router.refresh()
  }

  return (
    <>
      <Button {...props} disabled={disabled || pending} onClick={acquire}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
      </Button>

      <Dialog open={done} onOpenChange={(open) => !open && close()}>
        <DialogContent className="max-w-md !p-0 overflow-hidden rounded-3xl border-border/40">
          <div className="px-8 pt-10 pb-6 text-center">
            <div className="relative mx-auto mb-5 h-20 w-20">
              <div className="absolute inset-0 flex items-center justify-center rounded-3xl glass-strong border border-amber-400/40 shadow-depth-3">
                <Crown className="h-9 w-9 text-amber-400 fill-amber-400/30" />
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-emerald-500 shadow-depth-2">
                <Check className="h-4 w-4 text-white" strokeWidth={3} />
              </div>
              <Sparkles className="absolute -top-2 -left-3 h-4 w-4 text-amber-400 fill-amber-400/40" />
            </div>
            <DialogTitle className="text-2xl font-semibold tracking-tight">ウォレットを取得しました</DialogTitle>
            <DialogDescription className="mt-2 leading-relaxed">
              すべての記録機能が使えるようになりました。
            </DialogDescription>
          </div>

          <ul className="mx-8 space-y-1.5 rounded-2xl border border-border/30 bg-background/40 px-4 py-3">
            {UNLOCKED_FEATURES.map((text) => (
              <li key={text} className="flex items-center gap-2 text-xs text-foreground/80">
                <Check className="h-3 w-3 shrink-0 text-emerald-500" strokeWidth={3} />
                {text}
              </li>
            ))}
          </ul>

          <div className="space-y-2.5 px-8 pb-7 pt-5">
            <Button className="h-11 w-full gap-2 rounded-full" onClick={() => close('/reports/new')}>
              <FileText className="h-4 w-4" />
              セッションを記録する
            </Button>
            <Button variant="outline" className="h-11 w-full gap-2 rounded-full" onClick={() => close('/wallet')}>
              <Wallet className="h-4 w-4" />
              ウォレットを見る
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
