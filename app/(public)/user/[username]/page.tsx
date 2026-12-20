import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { UserProfilePageClient } from '@/components/user-profile-page'
import { profileMetadata } from '@/lib/profile-metadata'

interface PageProps {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single()

  return profile ? profileMetadata(profile) : {}
}

export default function UserProfilePage() {
  return <UserProfilePageClient />
}
