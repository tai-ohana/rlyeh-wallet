import Image from 'next/image'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import type { HeroSource } from '@/lib/latest-report'
import type { PlayReport } from '@/lib/types'
import { cn } from '@/lib/utils'

const EYEBROWS: Record<HeroSource, string> = {
  self: 'あなたの最新の通過',
  friend: 'フレンドの最新の通過',
  streamer: 'フォロー中の配信者の最新の通過',
}

const RESULT_LABELS: Record<string, string> = { success: '成功', failure: '失敗', other: 'その他' }
const END_TYPE_LABELS: Record<string, string> = {
  clear: 'クリア',
  bad_end: 'バッドエンド',
  dead: '全滅',
  ongoing: '継続中',
}

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' }) : null
}

/**
 * ホーム先頭の「最新の通過」。画像の横に、投稿者とセッションのステータスを並べる。
 * 表示幅が狭いときだけ縦に積む。
 */
export function HeroReportCard({ report, source }: { report: PlayReport; source: HeroSource }) {
  const { profile } = report
  const name = profile?.display_name || profile?.username
  const participants = report.participants ?? []
  const keepers = participants.filter((p) => p.role === 'KP')
  const players = participants.filter((p) => p.role === 'PL')
  const participantName = (p: (typeof participants)[number]) =>
    p.profile?.display_name || p.username.replace(/^@/, '')

  const status = [
    { label: '結果', value: report.end_type ? END_TYPE_LABELS[report.end_type] : report.result && RESULT_LABELS[report.result] },
    { label: 'プレイ日', value: formatDate(report.play_date_start) },
    { label: '時間', value: report.play_duration ? `${report.play_duration}時間` : null },
    { label: 'KP', value: keepers.map(participantName).join('、') },
    { label: 'PL', value: players.map(participantName).join('、'), wide: true },
  ].filter((item) => item.value)

  return (
    <section className="@container border-b border-border/40 py-4">
      <h2 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold">
        <Sparkles className="h-4 w-4 text-amber-500" />
        {EYEBROWS[source]}
      </h2>

      <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card transition-colors hover:border-primary/30 @lg:flex-row">
        {/* カード全体を記録へのリンクにする */}
        <Link
          href={`/reports/${report.id}`}
          aria-label={`${report.scenario_name}の記録を見る`}
          className="absolute inset-0 z-10 rounded-2xl"
        />

        <div className="relative aspect-[16/9] shrink-0 overflow-hidden bg-muted @lg:aspect-auto @lg:min-h-[220px] @lg:w-[44%] @lg:max-w-[380px]">
          {report.cover_image_url ? (
            <Image
              src={report.cover_image_url}
              alt=""
              fill
              priority
              sizes="(max-width: 640px) 100vw, 380px"
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-zinc-600 to-zinc-900 px-5">
              <span className="line-clamp-3 text-center text-lg font-bold text-white/90">{report.scenario_name}</span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
          {profile && (
            <Link
              href={`/user/${profile.username}`}
              className="relative z-20 flex min-w-0 max-w-full items-center gap-2 self-start text-sm hover:underline"
            >
              <Avatar className="h-7 w-7">
                <AvatarImage src={profile.avatar_url || undefined} alt="" />
                <AvatarFallback className="text-xs">{name?.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="truncate font-semibold">{name}</span>
              <span className="truncate text-xs text-muted-foreground">@{profile.username}</span>
            </Link>
          )}

          <div>
            <h3 className="line-clamp-2 text-lg font-bold leading-snug">{report.scenario_name}</h3>
            {report.scenario_author && (
              <p className="truncate text-xs text-muted-foreground">
                {report.scenario_author}
              </p>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {status.map(({ label, value, wide }) => (
              <div key={label} className={cn('min-w-0', wide && 'col-span-2')}>
                <dt className="text-[11px] text-muted-foreground">{label}</dt>
                <dd className="truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {report.impression && (
            <p className="line-clamp-2 border-t border-border/40 pt-2.5 text-sm leading-relaxed text-muted-foreground">
              {report.impression}
            </p>
          )}
        </div>
      </article>
    </section>
  )
}

/** 自分・フレンド・配信者のどの記録もまだないとき */
export function HeroReportCardEmpty() {
  return (
    <div className="border-b border-border/40 py-4">
      <Link
        href="/reports/new"
        className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/50 px-6 py-8 text-center transition-colors hover:border-primary/50 hover:bg-card"
      >
        <Sparkles className="h-7 w-7 text-primary/70" />
        <p className="text-sm font-medium">最初の通過を記録しよう</p>
        <p className="max-w-xs text-xs text-muted-foreground">
          セッションの記憶はあなたの財産。ここに大切に残していきます。
        </p>
      </Link>
    </div>
  )
}
