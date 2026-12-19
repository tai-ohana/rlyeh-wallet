import React from "react"
import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { SIDEBAR_COOKIE } from '@/lib/sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Create profile if it doesn't exist
  if (!profile) {
    const username = user.user_metadata?.username || `user_${user.id.slice(0, 8)}`
    const { error: upsertError } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        username,
        display_name: user.user_metadata?.display_name || username,
      },
      { onConflict: 'id' }
    )
    if (upsertError) {
      console.error('[dashboard/layout] Profile upsert failed:', upsertError.message)
    }
  }

  const initialCollapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === 'true'

  return (
    <AppShell user={user} profile={profile} initialCollapsed={initialCollapsed}>
      {children}
    </AppShell>
  )
}
