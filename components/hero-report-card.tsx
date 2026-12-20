import Image from 'next/image'
import Link from 'next/link'
import { BookOpen, Contact, DoorOpen } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Medal } from '@/components/medal'
import { Tilt } from '@/components/tilt'
import type { HeroSource } from '@/lib/latest-report'
import type { PlayReport, PlayReportParticipant } from '@/lib/types'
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

const MAX_INVESTIGATORS = 3

/**
 * ホーム先頭の「最新の通過」。ほかの一覧と同じ大きさのカード・セッションの情報・探索者を横に並べる。
 * 幅が足りないときは探索者を下に回す。
 */
export function HeroReportCard({ report, source }: { report: PlayReport; source: HeroSource }) {
  const { profile } = report
  const name = profile?.display_name || profile?.username
  const participants = report.participants ?? []
  const keepers = participants.filter((p) => p.role === 'KP')
  const players = participants.filter((p) => p.role === 'PL')

  const status = [
    { label: '結果', value: report.end_type ? END_TYPE_LABELS[report.end_type] ?? report.end_type : report.result && RESULT_LABELS[report.result] },
    { label: 'プレイ日', value: formatDate(report.play_date_start) },
    { label: '時間', value: report.play_duration ? `${report.play_duration}時間` : null },
    { label: 'KP', value: keepers.map(participantName).join('、') },
    { label: 'PL', value: players.map(participantName).join('、'), wide: true },
  ].filter((item) => item.value)

  return (
    <section className="leather stitched @container my-4 rounded-3xl p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-1.5 text-sm font-bold">
        <DoorOpen className="h-4 w-4 text-primary" />
        {EYEBROWS[source]}
      </h2>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 @2xl:grid-cols-[200px_minmax(0,1fr)_210px] @2xl:gap-5">
        <Tilt max={10} glare className="self-start" innerClassName="rounded-2xl">
        <Link
          href={`/reports/${report.id}`}
          className="thick-stacked block overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-brass/60"
        >
          <div className="relative aspect-square bg-muted">
            {report.cover_image_url ? (
              <Image
                src={report.cover_image_url}
                alt=""
                fill
                priority
                sizes="(max-width: 640px) 40vw, 200px"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <BookOpen className="h-8 w-8 text-foreground/20" />
              </div>
            )}
          </div>
          <div className="p-3">
            <h3 className="line-clamp-2 text-sm font-bold leading-snug">{report.scenario_name}</h3>
            {report.scenario_author && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{report.scenario_author}</p>
            )}
          </div>
        </Link>
        </Tilt>

        <div className="flex min-w-0 flex-col gap-3 py-1">
          {profile && (
            <Link
              href={`/user/${profile.username}`}
              className="flex min-w-0 max-w-full items-center gap-2 self-start text-sm hover:underline"
            >
              <Avatar className="h-7 w-7">
                <AvatarImage src={profile.avatar_url || undefined} alt="" />
                <AvatarFallback className="text-xs">{name?.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="truncate font-semibold">{name}</span>
            </Link>
          )}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {status.map(({ label, value, wide }) => (
              <div key={label} className={cn('min-w-0', wide && 'col-span-2')}>
                <dt className="text-[11px] text-muted-foreground">{label}</dt>
                <dd className="truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {report.impression && (
            <p className="line-clamp-3 border-t border-border/40 pt-2.5 text-sm leading-relaxed text-muted-foreground">
              {report.impression}
            </p>
          )}
        </div>

        <HeroInvestigators
          players={players}
          editHref={source === 'self' ? `/reports/${report.id}/edit` : undefined}
        />
      </div>
    </section>
  )
}

function participantName(participant: PlayReportParticipant) {
  return participant.profile?.display_name || participant.username.replace(/^@/, '')
}

/** このセッションの探索者。登録済みなら探索者のページへ移動できる。 */
function HeroInvestigators({ players, editHref }: { players: PlayReportParticipant[]; editHref?: string }) {
  const characters = players.filter((p) => p.character_name)
  const hiddenCount = characters.length - MAX_INVESTIGATORS

  return (
    <div className="col-span-2 min-w-0 rounded-2xl border border-border/60 bg-card p-3 @2xl:col-span-1">
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Contact className="h-3.5 w-3.5" />
        探索者
      </h3>
      {characters.length === 0 ? (
        <div className="space-y-2 py-4 text-center text-xs text-muted-foreground">
          <p>探索者はまだ登録されていません</p>
          {editHref && (
            <Link href={editHref} className="inline-block font-medium text-foreground underline underline-offset-4">
              探索者を追加する
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-1 @md:grid-cols-2 @2xl:grid-cols-1">
          {characters.slice(0, MAX_INVESTIGATORS).map((p) => {
            const content = (
              <>
                <Avatar className="h-11 w-9 shrink-0 rounded-lg">
                  <AvatarImage src={p.investigator?.avatar_url || undefined} alt="" className="rounded-lg object-cover" />
                  <AvatarFallback className="rounded-lg text-sm">{p.character_name!.slice(0, 1)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{p.character_name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{participantName(p)}</span>
                </span>
              </>
            )
            return (
              <li key={p.id} className="min-w-0">
                {p.investigator ? (
                  <Link
                    href={`/investigators/${p.investigator.id}`}
                    className="flex items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-accent/50"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex items-center gap-2.5 p-1.5">{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {hiddenCount > 0 && <p className="mt-1 px-1.5 text-xs text-muted-foreground">ほか{hiddenCount}人</p>}
    </div>
  )
}

/** 自分・フレンド・配信者のどの記録もまだないとき */
export function HeroReportCardEmpty() {
  return (
    <div className="border-b border-border/40 py-4">
      <Link
        href="/reports/new"
        className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-8 text-center transition-colors hover:border-primary/50 hover:bg-card"
      >
        <Medal icon={DoorOpen} size="lg" />
        <p className="text-sm font-medium">最初の通過を記録しよう</p>
        <p className="max-w-xs text-xs text-muted-foreground">
          セッションの記憶はあなたの財産。ここに大切に残していきます。
        </p>
      </Link>
    </div>
  )
}
