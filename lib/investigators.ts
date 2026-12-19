/** 探索者と、閲覧者が見られるセッションの履歴。見られない記録は RLS により含まれない */
export const INVESTIGATOR_WITH_SESSIONS = `
  *,
  profile:profiles(id, username, display_name, avatar_url),
  sessions:play_report_participants(
    id, play_report_id, result,
    play_report:play_reports(id, scenario_name, play_date_start, cover_image_url)
  )
`
