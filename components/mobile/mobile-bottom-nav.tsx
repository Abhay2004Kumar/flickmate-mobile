'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Home, Users, Bookmark, User } from 'lucide-react'

const BASE_TABS = [
  { href: '/', label: 'Home', icon: Home, exact: true },
  { href: '/community', label: 'Community', icon: Users, exact: false },
  { href: '/watchlist', label: 'Watchlist', icon: Bookmark, exact: false },
]

export function MobileBottomNav() {
  const pathname = usePathname()
  const { status } = useSession()

  const accountHref = status === 'authenticated' ? '/profile' : '/auth/signup'
  const tabs = [
    ...BASE_TABS,
    { href: accountHref, label: 'Account', icon: User, exact: false },
  ]

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-flickmate bg-flickmate-elevated/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      aria-label="Primary"
    >
      {tabs.map((tab) => {
        const active = isActive(tab.href, tab.exact)
        const Icon = tab.icon
        return (
          <Link
            key={tab.label}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 h-16 text-xs"
          >
            <Icon
              className={`w-5 h-5 transition-colors duration-200 ${active ? 'text-flickmate-red' : 'text-flickmate-muted'}`}
              strokeWidth={active ? 2.5 : 2}
            />
            <span className={active ? 'text-flickmate font-medium' : 'text-flickmate-muted'}>{tab.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
