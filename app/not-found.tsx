import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4">
      <Image
        src="/logo.png"
        alt="R'lyeh Wallet"
        width={64}
        height={64}
        className="mb-6 opacity-60"
      />
      <p className="text-6xl font-bold text-muted-foreground mb-2">404</p>
      <h1 className="text-xl font-semibold mb-2">ページが見つかりません</h1>
      <p className="text-muted-foreground text-sm mb-8 text-center max-w-xs">
        このページは存在しないか、深淵に飲み込まれてしまいました。
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/dashboard">ダッシュボードへ</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">トップへ</Link>
        </Button>
      </div>
    </div>
  )
}
