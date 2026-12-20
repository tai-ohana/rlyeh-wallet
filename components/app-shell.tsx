'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { toast } from 'sonner'
import { CosmicBackdrop } from '@/components/cosmic-backdrop'
import { MobileNav } from '@/components/mobile-nav'
import { SidebarNav } from '@/components/sidebar-nav'
import { createClient } from '@/lib/supabase/client'
import { SIDEBAR_COOKIE } from '@/lib/sidebar'
import type { Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

interface AppShellProps {
  user: SupabaseUser
  profile: Profile | null
  /** Cookie から読んだ開閉状態。サーバー側で確定させ、読み込み時のガタつきを防ぐ */
  initialCollapsed: boolean
  children: React.ReactNode
}

/**
 * ログイン後の共通レイアウト。
 * - 〜639px: 下部ナビのみ
 * - 640〜1023px: アイコンだけの細いサイドバー
 * - 1024px〜: 開閉できるサイドバー（本文は重ならず横にずれる）
 */
export function AppShell({ user, profile, initialCollapsed, children }: AppShellProps) {
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const unreadCount = useUnreadCount(user.id)

  function toggleSidebar() {
    const next = !collapsed
    setCollapsed(next)
    document.cookie = `${SIDEBAR_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success('ログアウトしました')
    router.push('/')
    router.refresh()
  }

  // スペーサーとサイドバー本体は必ず同じ幅にする
  const widthClass = cn(
    'w-[68px] transition-[width] duration-300 ease-out motion-reduce:transition-none',
    !collapsed && 'lg:w-[240px]',
  )

  return (
    <div className="relative isolate min-h-screen bg-background flex">
      <CosmicBackdrop />
      <div className={cn('hidden sm:block shrink-0', widthClass)} aria-hidden />
      <aside className={cn('hidden sm:block fixed left-0 top-0 h-dvh z-40 leather border-r', widthClass)}>
        <SidebarNav
          profile={profile}
          unreadCount={unreadCount}
          collapsed={collapsed}
          onToggle={toggleSidebar}
          onSignOut={handleSignOut}
        />
      </aside>

      <main className="flex-1 min-w-0 min-h-screen">
        <div className="px-4 sm:px-6 py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-6">
          {children}
        </div>
      </main>

      <MobileNav profile={profile} unreadCount={unreadCount} onSignOut={handleSignOut} />
    </div>
  )
}

function useUnreadCount(userId: string) {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const supabase = createClient()

    async function fetchUnreadCount() {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false)

      setUnreadCount(count || 0)
    }

    fetchUnreadCount()

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        fetchUnreadCount,
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  return unreadCount
}
