import { getEffectiveTier } from '@/lib/tier-limits'
import type { Profile } from '@/lib/types'

/** 配信者プランが有効か（期限切れは含まない） */
export function isActiveStreamer(profile: Profile | null | undefined) {
  return getEffectiveTier(profile) === 'streamer'
}

export const SLUG_HELP = '3〜30文字。半角の英小文字・数字・ハイフンを使えます（ハイフンは先頭・末尾・連続では使えません）'

export function isValidSlug(slug: string) {
  return slug.length >= 3 && slug.length <= 30 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
}
