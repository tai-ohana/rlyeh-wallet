import type { Metadata } from 'next'
import { isActiveStreamer } from '@/lib/streamer-page'
import type { Profile } from '@/lib/types'

export function profileMetadata(profile: Profile): Metadata {
  const displayName = profile.display_name || profile.username
  const title = `${displayName} (@${profile.username}) — R'lyeh Wallet`
  const description = profile.bio
    ? profile.bio.slice(0, 120)
    : `${displayName}のTRPGプロフィール | R'lyeh Wallet`
  const header = isActiveStreamer(profile) ? profile.header_image_url : null
  const image = header || profile.avatar_url

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: image
        ? [{ url: image, alt: displayName }]
        : [{ url: '/og-image.png', width: 1200, height: 630 }],
      type: 'profile',
    },
    twitter: {
      card: header || !image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: [image || '/og-image.png'],
    },
  }
}
