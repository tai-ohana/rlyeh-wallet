export const SIDEBAR_COOKIE = 'sidebar-collapsed'

export function profileHref(username?: string | null) {
  return username ? `/user/${username}` : '/settings'
}

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
