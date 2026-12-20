'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, BookOpen, Contact, Home, LogOut, Menu, Plus, Search, Settings, User, Users, Wallet } from 'lucide-react'
import { Clasp } from '@/components/icons'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { isActivePath, profileHref } from '@/lib/sidebar'
import type { Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

interface MobileNavProps {
  profile: Profile | null
  unreadCount: number
  onSignOut: () => void
}

const tabClass = 'relative flex h-14 flex-col items-center justify-center gap-0.5 text-2xs'

export function MobileNav({ profile, unreadCount, onSignOut }: MobileNavProps) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  const menuItems = [
    { label: '通知', href: '/notifications', icon: Bell, badge: unreadCount },
    { label: '探索者', href: '/investigators', icon: Contact },
    { label: 'シナリオDB', href: '/scenarios', icon: BookOpen },
    { label: 'ソーシャル', href: '/social', icon: Users },
    { label: 'プロフィール', href: profileHref(profile?.username), icon: User },
    ...(!profile?.tier || profile.tier === 'free'
      ? [{ label: 'ウォレットを取得', href: '/pricing', icon: Clasp }]
      : []),
    { label: '設定', href: '/settings', icon: Settings },
  ]
  const menuActive = menuItems.some((item) => isActivePath(pathname, item.href))

  function renderTab(label: string, href: string, Icon: typeof Home) {
    const active = isActivePath(pathname, href)
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(tabClass, active ? 'font-bold text-foreground' : 'text-muted-foreground')}
      >
        <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
        {label}
      </Link>
    )
  }

  return (
    <nav
      aria-label="メインメニュー"
      className="sm:hidden fixed inset-x-0 bottom-0 z-40 glass-strong border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5">
        {renderTab('ホーム', '/dashboard', Home)}
        {renderTab('検索', '/search', Search)}
        <Link href="/reports/new" aria-label="記録を投稿" className="flex h-14 items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Plus className="h-5 w-5" />
          </span>
        </Link>
        {renderTab('ウォレット', '/wallet', Wallet)}

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger className={cn(tabClass, menuActive ? 'font-bold text-foreground' : 'text-muted-foreground')}>
            <span className="relative">
              <Menu className="h-5 w-5" strokeWidth={menuActive ? 2.5 : 2} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-destructive">
                  <span className="sr-only">未読の通知があります</span>
                </span>
              )}
            </span>
            メニュー
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <SheetHeader>
              <SheetTitle>メニュー</SheetTitle>
              <SheetDescription className="truncate">
                {profile?.display_name || profile?.username || 'ユーザー'}
                {profile?.username && ` @${profile.username}`}
              </SheetDescription>
            </SheetHeader>
            <div className="px-2">
              {menuItems.map(({ label, href, icon: Icon, badge }) => (
                <Link
                  key={href + label}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'flex min-h-12 items-center gap-3 rounded-xl px-3 hover:bg-accent',
                    isActivePath(pathname, href) && 'bg-accent font-bold',
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="flex-1">{label}</span>
                  {!!badge && (
                    <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </Link>
              ))}
              <button
                type="button"
                onClick={onSignOut}
                className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl border-t border-border/40 px-3 text-destructive hover:bg-accent"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                ログアウト
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  )
}
