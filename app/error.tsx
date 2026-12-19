'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4">
      <p className="text-5xl font-bold text-muted-foreground mb-4">500</p>
      <h1 className="text-xl font-semibold mb-2">エラーが発生しました</h1>
      <p className="text-muted-foreground text-sm mb-8 text-center max-w-xs">
        予期しないエラーが発生しました。時間をおいて再度お試しください。
      </p>
      <div className="flex gap-3">
        <Button onClick={reset}>再試行</Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">ダッシュボードへ</Link>
        </Button>
      </div>
    </div>
  )
}
