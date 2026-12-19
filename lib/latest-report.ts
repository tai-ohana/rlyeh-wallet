import type { PlayReport } from '@/lib/types'

export type HeroSource = 'self' | 'friend' | 'streamer'

export interface HeroReport {
  report: PlayReport
  source: HeroSource
}

/** 候補のうちプレイ日が最も新しいもの（同日なら登録が新しいもの）を返す */
export function pickLatestReport(
  candidates: { source: HeroSource; reports: PlayReport[] }[],
): HeroReport | null {
  const time = (value?: string | null) => (value ? new Date(value).getTime() : 0)

  return candidates
    .flatMap(({ source, reports }) => reports.map((report) => ({ source, report })))
    .reduce<HeroReport | null>((latest, item) => {
      if (!latest) return item
      const diff =
        time(item.report.play_date_start) - time(latest.report.play_date_start) ||
        time(item.report.created_at) - time(latest.report.created_at)
      return diff > 0 ? item : latest
    }, null)
}
