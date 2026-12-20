import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * 読み込み中の仮表示。実際の画面と同じ余白と形にして、内容が入ったときにずれないようにする。
 */
function Loading({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">読み込み中</span>
      <div aria-hidden className={className}>
        {children}
      </div>
    </div>
  )
}

const times = (n: number) => Array.from({ length: n }, (_, i) => i)

/** ホーム */
export function HomeSkeleton() {
  return (
    <Loading className="-my-6 min-h-screen xl:mr-[300px]">
      <div className="border-b border-border/40 px-5 py-3.5">
        <p className="text-xl font-bold tracking-tight">ホーム</p>
      </div>
      <div className="border-b border-border/40 px-4 py-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-2 h-5 w-40" />
        <div className="mt-4 flex gap-2">
          {times(3).map((i) => (
            <Skeleton key={i} className="h-8 w-24 rounded-full" />
          ))}
        </div>
      </div>
      <div className="mt-3 rounded-3xl border border-border/40 p-6">
        <Skeleton className="h-4 w-36" />
        <div className="mt-4 flex gap-5">
          <Skeleton className="aspect-[3/4] w-2/5 max-w-44 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {times(2).map((i) => (
          <Skeleton key={i} className="h-72 rounded-2xl" />
        ))}
      </div>
    </Loading>
  )
}

/** ウォレット */
export function WalletSkeleton() {
  return (
    <Loading className="space-y-6">
      <div className="pt-16 sm:pt-28">
        <div className="rounded-3xl border border-border/60 bg-card px-6 py-6 sm:px-8 sm:py-7">
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-full" />
            <div className="space-y-2">
              <p className="text-2xl font-bold tracking-tight md:text-3xl">ウォレット</p>
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-9 w-24" />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-x-7 gap-y-3 border-t border-border/60 pt-4 sm:flex">
            {times(6).map((i) => (
              <Skeleton key={i} className="h-10 w-12" />
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-9 w-full max-w-sm" />
        <Skeleton className="h-9 w-[120px]" />
        <Skeleton className="h-9 w-[100px]" />
      </div>
      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {times(8).map((i) => (
          <Skeleton key={i} className="h-52 rounded-3xl" />
        ))}
      </div>
    </Loading>
  )
}

/** 通知・ソーシャルのような、人の一覧 */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <Loading>
      {times(rows).map((i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border/40 px-5 py-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </Loading>
  )
}

/** 見出し付きの一覧ページ全体 */
export function ListPageSkeleton({ title }: { title: string }) {
  return (
    <div className="-my-6 mx-auto min-h-screen max-w-[600px] border-x border-border/40">
      <div className="border-b border-border/40 px-5 py-3.5">
        <p className="text-xl font-bold">{title}</p>
      </div>
      <ListSkeleton />
    </div>
  )
}

/** 探索者の一覧 */
export function InvestigatorsSkeleton() {
  return (
    <Loading className="space-y-6">
      <div className="space-y-2">
        <p className="text-2xl font-bold">探索者コレクション</p>
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-9 w-72 max-w-full" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {times(8).map((i) => (
          <Skeleton key={i} className="aspect-[2/3] rounded-2xl" />
        ))}
      </div>
    </Loading>
  )
}

/** 設定・記録の作成と編集のような入力画面 */
export function FormSkeleton() {
  return (
    <Loading className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      {times(2).map((card) => (
        <div key={card} className="space-y-6 rounded-xl border border-border/50 bg-card p-6">
          <Skeleton className="h-5 w-32" />
          {times(3).map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      ))}
    </Loading>
  )
}

/** 記録の詳細 */
export function ReportSkeleton() {
  return (
    <Loading className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-card p-6">
        <Skeleton className="size-12 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-40 w-full rounded-xl" />
    </Loading>
  )
}

/** 検索 */
export function SearchSkeleton() {
  return (
    <Loading className="space-y-6">
      <Skeleton className="h-24 w-full rounded-3xl" />
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="h-12 w-full" />
      <div className="space-y-3">
        {times(5).map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    </Loading>
  )
}
