import Image from 'next/image'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { Clasp } from '@/components/icons'
import { Medal } from '@/components/medal'
import { Tilt } from '@/components/tilt'
import type { PlayReport } from '@/lib/types'
import { cn } from '@/lib/utils'

// 奥（左右）から手前（中央）の順。手前ほど大きくずれて、奥行きが出る
const CARD_SLOTS = [
  { className: 'left-[6%] top-5 -rotate-6 sm:left-[14%]', lift: '3px' },
  { className: 'right-[6%] top-5 rotate-6 text-right sm:right-[14%]', lift: '3px' },
  { className: 'left-1/2 top-1 z-10 -ml-[21%] sm:-ml-[110px]', lift: '9px' },
]

/** ウォレットの先頭。革の財布から最近の記録が立ち上がって見える */
export function WalletHero({
  recentReports,
  stats,
  children,
}: {
  recentReports: PlayReport[]
  stats: { label: string; value: string | number }[]
  /** 右側に置く操作ボタン */
  children: React.ReactNode
}) {
  // 1件目（最新）を手前の中央に置く
  const [latest, second, third] = recentReports
  const cards = [third, second, latest]

  return (
    <Tilt max={0}>
      {latest && (
        <div className="relative mx-auto h-24 max-w-2xl sm:h-32">
          {cards.map(
            (report, index) =>
              report && (
                <div key={report.id} className={cn('absolute w-[42%] sm:w-[220px]', CARD_SLOTS[index].className)}>
                  <div className="tilt-lift" style={{ '--lift': CARD_SLOTS[index].lift } as React.CSSProperties}>
                    <Link
                      href={`/reports/${report.id}`}
                      aria-label={report.scenario_name}
                      className="thick relative block h-40 overflow-hidden rounded-2xl border border-border bg-card transition-transform duration-300 hover:-translate-y-2 focus-visible:-translate-y-2 motion-reduce:transition-none"
                    >
                      <span className="block truncate px-3 py-2 text-xs font-semibold">{report.scenario_name}</span>
                      <span className="relative block h-full bg-muted">
                        {report.cover_image_url ? (
                          <Image src={report.cover_image_url} alt="" fill sizes="220px" className="object-cover object-top" />
                        ) : (
                          <BookOpen className="mx-auto h-14 w-14 pt-5 text-foreground/15" />
                        )}
                      </span>
                    </Link>
                  </div>
                </div>
              ),
          )}
        </div>
      )}

      <div className="leather stitched relative z-20 rounded-3xl px-6 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Medal icon={Clasp} size="lg" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">ウォレット</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">作成した記録</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">{children}</div>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-x-7 gap-y-3 border-t sm:flex sm:flex-wrap border-border/60 pt-4">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold leading-tight tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Tilt>
  )
}
