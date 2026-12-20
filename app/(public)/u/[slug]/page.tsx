import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { UserProfilePageClient } from '@/components/user-profile-page'
import { profileMetadata } from '@/lib/profile-metadata'
import { isActiveStreamer, isValidSlug } from '@/lib/streamer-page'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/lib/types'

interface PageProps {
  params: Promise<{ slug: string }>
}

/** カスタムURLの持ち主。配信者プランが有効な間だけ開ける */
const getStreamer = cache(async (rawSlug: string): Promise<Profile | null> => {
  const slug = rawSlug.toLowerCase()
  if (!isValidSlug(slug)) return null

  const supabase = await createClient()
  const { data } = await supabase.from('profiles').select('*').eq('custom_url_slug', slug).maybeSingle()
  return isActiveStreamer(data) ? data : null
})

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const profile = await getStreamer((await params).slug)
  return profile ? profileMetadata(profile) : {}
}

export default async function StreamerPage({ params }: PageProps) {
  const profile = await getStreamer((await params).slug)
  if (!profile) notFound()

  return <UserProfilePageClient username={profile.username} />
}
