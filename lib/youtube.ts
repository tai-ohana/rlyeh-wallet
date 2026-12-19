import type { SupabaseClient } from '@supabase/supabase-js'
import type { YouTubeLink } from '@/lib/types'

export type YouTubeLinkInput = {
  youtube_url: string
  title: string
  link_type: YouTubeLink['link_type']
}

const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be']

/** 動画・配信（live）・Shorts・再生リストの URL を読み取る。YouTube 以外は null */
export function parseYouTubeUrl(input: string) {
  const text = input.trim()
  if (!text) return null

  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  if (!HOSTS.includes(url.hostname)) return null
  url.protocol = 'https:'

  const [first, second] = url.pathname.split('/').filter(Boolean)
  const candidate =
    url.hostname === 'youtu.be'
      ? first
      : ['embed', 'live', 'shorts'].includes(first)
        ? second
        : url.searchParams.get('v')
  const list = url.searchParams.get('list')

  const videoId = candidate && /^[\w-]{11}$/.test(candidate) ? candidate : null
  const playlistId = list && /^[\w-]+$/.test(list) ? list : null
  return videoId || playlistId ? { videoId, playlistId, url: url.toString() } : null
}

/** 入力済みの行に、YouTube の動画として読めない URL があるか */
export function hasInvalidYouTubeLink(links: YouTubeLinkInput[]) {
  return links.some((link) => link.youtube_url.trim() && !parseYouTubeUrl(link.youtube_url))
}

/** 記録の動画を入れ替える。新しい行を保存できてから古い行を消すので、失敗しても元の動画は残る */
export async function saveYouTubeLinks(supabase: SupabaseClient, reportId: string, links: YouTubeLinkInput[]) {
  const { data: existing, error: loadError } = await supabase
    .from('youtube_links')
    .select('id')
    .eq('play_report_id', reportId)
  if (loadError) throw loadError

  const rows = links.flatMap((link) => {
    const parsed = parseYouTubeUrl(link.youtube_url)
    return parsed ? [{ ...link, youtube_url: parsed.url }] : []
  })
  if (rows.length > 0) {
    const { error } = await supabase.from('youtube_links').insert(
      rows.map((link, index) => ({
        play_report_id: reportId,
        youtube_url: link.youtube_url,
        title: link.title.trim() || null,
        link_type: link.link_type,
        sort_order: index,
      })),
    )
    if (error) throw error
  }

  if (existing.length > 0) {
    const { error } = await supabase
      .from('youtube_links')
      .delete()
      .in('id', existing.map((row) => row.id))
    if (error) throw error
  }
}
