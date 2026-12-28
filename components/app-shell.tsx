'use client'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import {
  Search,
  Menu,
  UserRound,
  ChevronDown,
  Bookmark,
  House,
  Compass,
  Clapperboard,
  Tv,
  Sparkles,
  Users,
  MonitorPlay,
  CalendarDays,
  Settings,
  LogOut,
  Heart,
  Ellipsis,
} from 'lucide-react'
import { Toaster } from 'sonner'
import { Dialog, DialogContent, DialogTitle } from './ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from './ui/dropdown-menu'
import { PaymentModal } from './payment'
import Footer from './footer'
import { Notifications } from './releases'
import { QuickSearch } from './quick-search'
const links = [
  ['Home', '/'],
  ['Discover', '/discover'],
  ['Movies', '/movies'],
  ['TV Shows', '/tv-shows'],
  ['Anime', '/anime'],
  ['Community', '/community'],
  ['Watchlist', '/watchlist'],
]
const icons: Record<string, typeof House> = {
  '/': House,
  '/discover': Compass,
  '/movies': Clapperboard,
  '/tv-shows': Tv,
  '/anime': Sparkles,
  '/community': Users,
  '/watchlist': Bookmark,
  '/streaming': MonitorPlay,
  '/upcoming': CalendarDays,
  '/profile': UserRound,
  '/settings': Settings,
}
export function AppShell({ children, canDonate }: { children: React.ReactNode; canDonate: boolean }) {
  const path = usePathname(),
    { data } = useSession(),
    [solid, setSolid] = useState(false),
    [open, set] = useState(false),
    [support, showSupport] = useState(false),
    [activeMenu, showMenu] = useState<string>()
  const feature = path === '/' || /^\/(movies|tv)\/\d+$/.test(path)
  useEffect(() => {
    function update() {
      setSolid(window.scrollY > 35)
    }
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        set(true)
      }
    }
    update()
    window.addEventListener('scroll', update)
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('keydown', keys)
    }
  }, [])
  useEffect(() => {
    set(false)
    showMenu(undefined)
  }, [path])
  useEffect(() => {
    const breakpoint = matchMedia('(max-width: 1060px)')
    const close = () => showMenu(undefined)
    breakpoint.addEventListener('change', close)
    return () => breakpoint.removeEventListener('change', close)
  }, [])
  function current(url: string) {
    return (
      path === url ||
      (url === '/tv-shows' && path.startsWith('/tv/')) ||
      (url !== '/' && path.startsWith(url + '/'))
    )
  }
  function menu(mobile = false) {
    const key = mobile ? 'mobile' : 'desktop'
    const label = data?.user.name || data?.user.username || 'My account'
    const destinations = (rows: string[][]) =>
      rows.map(([title, url]) => {
        const Icon = icons[url]
        return (
          <DropdownMenuItem asChild key={url}>
            <Link href={url} aria-current={current(url) ? 'page' : undefined}>
              <Icon />
              {title}
            </Link>
          </DropdownMenuItem>
        )
      })
    return (
      <DropdownMenu open={activeMenu === key} onOpenChange={(value) => showMenu(value ? key : undefined)}>
        <DropdownMenuTrigger
          aria-label={mobile ? 'Menu' : data ? 'Profile menu' : 'More options'}
          className={mobile ? 'mobile-toggle' : 'profile-toggle'}
        >
          {mobile ? (
            <Menu />
          ) : data ? (
            <>
              {data.user.image ? (
                <Image width={32} height={32} className="rounded-full" alt="" src={data.user.image} />
              ) : (
                <UserRound />
              )}
              <ChevronDown size={15} />
            </>
          ) : (
            <Ellipsis />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="mast-menu"
          aria-label="FlickMate navigation"
        >
          {data && (
            <>
              <DropdownMenuLabel className="nav-identity">
                <span>{label[0]?.toUpperCase()}</span>
                <strong>{label}</strong>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          {mobile && (
            <>
              {destinations(links)}
              <DropdownMenuSeparator />
            </>
          )}
          {destinations([
            ['Streaming', '/streaming'],
            ['Upcoming', '/upcoming'],
          ])}
          {(data || canDonate) && <DropdownMenuSeparator />}
          {data &&
            destinations([
              ['Profile', '/profile'],
              ['Settings', '/settings'],
            ])}
          {canDonate && (
            <DropdownMenuItem onSelect={() => showSupport(true)}>
              <Heart />
              Support Us
            </DropdownMenuItem>
          )}
          {data && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => void signOut({ callbackUrl: '/' })}>
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }
  return (
    <>
      <header className={'mast ' + (solid || !feature ? 'solid' : '')}>
        <Link className="brand" href="/">
          <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden>
            <path fill="#ff193b" d="M4 2h34l-6 8H13v9l13-7 8 5-21 12v4l-9 5z" />
          </svg>
          Flick<span>Mate</span>
        </Link>
        <nav>
          {links.map(([title, url]) => (
            <Link key={url} href={url} aria-current={current(url) ? 'page' : undefined}>
              {url === '/watchlist' && <Bookmark size={16} />}
              {title}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <button aria-label="Search" onClick={() => set(true)}>
            <Search />
          </button>
          <Notifications />
          {menu()}
          {!data && (
            <Link
              href={'/auth/signup?callbackUrl=' + encodeURIComponent(path.startsWith('/auth/') ? '/' : path)}
              className="act hot"
            >
              Sign In
            </Link>
          )}
          {menu(true)}
        </div>
      </header>
      <Dialog open={open} onOpenChange={set}>
        <DialogContent className="sm:max-w-2xl overflow-y-auto max-h-[85dvh]" aria-describedby={undefined}>
          <DialogTitle>Search FlickMate</DialogTitle>
          <QuickSearch close={() => set(false)} />
        </DialogContent>
      </Dialog>
      <main className={feature ? 'min-h-screen' : 'min-h-screen pt-[76px]'}>{children}</main>
      <Footer canDonate={canDonate} />
      {canDonate && <PaymentModal isOpen={support} onClose={() => showSupport(false)} />}
      <Toaster theme="dark" />
    </>
  )
}
