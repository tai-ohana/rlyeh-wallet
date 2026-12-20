'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutGroup, motion } from 'framer-motion'
import {
  Bell,
  BookOpen,
  Contact,
  Home,
  LogOut,
  MoreHorizontal,
  PanelLeft,
  PanelLeftClose,
  PenSquare,
  Search,
  Settings,
  User,
  Users,
  Wallet,
} from 'lucide-react'
import { Clasp } from '@/components/icons'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { springSoft } from '@/lib/motion'
import { isActivePath, profileHref } from '@/lib/sidebar'
import type { Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

interface SidebarNavProps {
  profile: Profile | null
  unreadCount: number
  collapsed: boolean
  onToggle: () => void
  onSignOut: () => void
}

/** 幅は AppShell が決める。lg 未満では常にアイコンのみ。 */
export function SidebarNav({ profile, unreadCount, collapsed, onToggle, onSignOut }: SidebarNavProps) {
  const pathname = usePathname()
  const displayName = profile?.display_name || profile?.username || 'User'
  // 開いているとき（lg 以上）だけ出す要素
  const label = cn('hidden', !collapsed && 'lg:block')
  const rowAlign = cn('justify-center', !collapsed && 'lg:justify-start')

  const navItems = [
    { label: 'ホーム', href: '/dashboard', icon: Home },
    { label: '通知', href: '/notifications', icon: Bell, badge: unreadCount },
    { label: '検索', href: '/search', icon: Search },
    { label: 'ウォレット', href: '/wallet', icon: Wallet },
    { label: '探索者', href: '/investigators', icon: Contact },
    { label: 'シナリオDB', href: '/scenarios', icon: BookOpen },
    { label: 'ソーシャル', href: '/social', icon: Users },
    { label: 'プロフィール', href: profileHref(profile?.username), icon: User },
  ]

  return (
    <nav aria-label="メインメニュー" className="flex h-full flex-col overflow-hidden px-2.5 py-3">
      {/* Logo + toggle */}
      <div className={cn('mb-3 flex shrink-0 flex-col items-center gap-2', !collapsed && 'lg:flex-row lg:justify-between lg:pl-1.5')}>
        <Link href="/dashboard" aria-label="ホームへ" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={32} height={32} className="shrink-0 rounded-lg" />
          <span className={cn('text-lg font-bold whitespace-nowrap', label)}>R&apos;lyeh</span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'サイドバーを開く' : 'サイドバーを閉じる'}
          title={collapsed ? '開く' : '閉じる'}
          className="hidden h-9 w-9 shrink-0 text-muted-foreground lg:inline-flex"
        >
          {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>

      {/* Nav items — 画面が低いときはここだけスクロールする */}
      <LayoutGroup id="sidebar-nav">
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden [scrollbar-width:none]">
          {navItems.map(({ label: text, href, icon: Icon, badge }) => {
            const active = isActivePath(pathname, href)
            return (
              <Link
                key={text}
                href={href}
                title={text}
                aria-label={badge ? `${text}（未読${badge}件）` : text}
                aria-current={active ? 'page' : undefined}
                onClick={active && href === '/dashboard' ? () => window.scrollTo({ top: 0, behavior: 'smooth' }) : undefined}
                className={cn(
                  'relative isolate flex h-11 items-center gap-3.5 rounded-full px-3 transition-colors hover:bg-accent/60',
                  rowAlign,
                  active && 'font-bold',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-accent ring-1 ring-inset ring-primary/15"
                    transition={springSoft}
                  />
                )}
                <span className="relative shrink-0">
                  <Icon className="h-[22px] w-[22px]" />
                  {!!badge && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </span>
                <span className={cn('whitespace-nowrap text-base', label)}>{text}</span>
              </Link>
            )
          })}
        </div>
      </LayoutGroup>

      {/* New post */}
      <div className="flex shrink-0 justify-center py-3">
        <Button
          asChild
          className={cn('h-11 w-11 rounded-full p-0 font-bold', !collapsed && 'lg:w-full')}
        >
          <Link href="/reports/new" title="投稿" aria-label="記録を投稿">
            <PenSquare className="h-5 w-5 shrink-0" />
            <span className={label}>投稿</span>
          </Link>
        </Button>
      </div>

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="アカウントメニュー"
            className={cn('flex w-full shrink-0 items-center gap-2.5 rounded-full p-1 transition-colors hover:bg-accent', rowAlign)}
          >
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarImage src={profile?.avatar_url || undefined} alt="" />
              <AvatarFallback className="bg-muted text-muted-foreground">
                {displayName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className={cn('min-w-0 flex-1 text-left text-sm', label)}>
              <span className="block truncate font-bold">{displayName}</span>
              {profile?.username && (
                <span className="block truncate text-muted-foreground">@{profile.username}</span>
              )}
            </span>
            <MoreHorizontal className={cn('mr-2 h-5 w-5 shrink-0 text-muted-foreground', label)} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="mb-2 w-56">
          {(!profile?.tier || profile.tier === 'free') && (
            <DropdownMenuItem asChild>
              <Link href="/pricing" className="cursor-pointer">
                <Clasp className="mr-2 h-4 w-4" />
                ウォレットを取得
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href="/settings" className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              設定
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onSignOut} className="cursor-pointer text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            ログアウト
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  )
}
