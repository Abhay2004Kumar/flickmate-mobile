'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icons } from '@/components/ui/icons'
import { MobileNav } from '@/components/layout/mobile-nav'
import { Film, Search, Bookmark, Settings, TrendingUp, Users, LogOut, X } from 'lucide-react'

const NAV_LINKS = [
  { href: '/movies', label: 'Movies' },
  { href: '/tv-shows', label: 'TV Shows' },
  { href: '/discover', label: 'Discover' },
  { href: '/community', label: 'Community' },
]

export function Navbar() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`)
      setSearchOpen(false)
      setQuery('')
    }
  }

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-flickmate/95 backdrop-blur-md border-b border-flickmate shadow-lg shadow-black/20'
          : 'bg-flickmate/80 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="container-mobile mx-auto py-3 sm:py-4 flex items-center gap-3 sm:gap-6">
        <Link href="/" className="flex items-center space-x-2 sm:space-x-3 group shrink-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 bg-flickmate-red rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
            <Film className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span className="text-lg sm:text-xl font-bold text-flickmate">FlickMate</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Primary">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`relative text-sm font-medium transition-colors duration-200 py-1 ${
                isActive(href) ? 'text-flickmate' : 'text-flickmate-secondary hover:text-flickmate'
              }`}
              aria-current={isActive(href) ? 'page' : undefined}
            >
              {label}
              <span
                className={`absolute -bottom-1 left-0 h-0.5 bg-flickmate-red transition-all duration-200 ${
                  isActive(href) ? 'w-full' : 'w-0'
                }`}
              />
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Desktop search */}
        <form
          onSubmit={handleSearch}
          className="hidden lg:flex items-center relative w-56 xl:w-72"
        >
          <Search className="absolute left-3 w-4 h-4 text-flickmate-muted pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, shows..."
            className="pl-9 h-9 bg-flickmate-secondary border-flickmate text-flickmate text-sm"
            aria-label="Search"
          />
        </form>

        {/* Compact mobile/tablet search trigger */}
        <div className="lg:hidden">
          {searchOpen ? (
            <form onSubmit={handleSearch} className="flex items-center gap-1">
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="h-9 w-36 sm:w-48 bg-flickmate-secondary border-flickmate text-flickmate text-sm"
                aria-label="Search"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="btn-touch text-flickmate-muted"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </Button>
            </form>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="btn-touch text-flickmate"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
            >
              <Search className="w-5 h-5" />
            </Button>
          )}
        </div>

        <MobileNav session={session} />

        <div className="hidden md:block">
          {status === 'loading' ? (
            <Icons.spinner className="h-6 w-6 animate-spin text-flickmate-muted" />
          ) : session ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full btn-touch">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={session.user?.image || ''} alt={session.user?.name || ''} />
                    <AvatarFallback className="bg-flickmate-red text-white text-sm">
                      {session.user?.name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64 bg-flickmate-elevated border-flickmate" align="end" forceMount>
                <DropdownMenuLabel className="font-normal px-3 py-2">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none text-flickmate">{session.user?.name}</p>
                    <p className="text-xs leading-none text-flickmate-secondary truncate">
                      {session.user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="flex items-center w-full cursor-pointer">
                    <Users className="w-4 h-4 mr-3 text-flickmate-red" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/watchlist" className="flex items-center w-full cursor-pointer">
                    <Bookmark className="w-4 h-4 mr-3 text-flickmate-red" />
                    <span>My Watchlist</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/discover" className="flex items-center w-full cursor-pointer">
                    <TrendingUp className="w-4 h-4 mr-3 text-flickmate-red" />
                    <span>Discover</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center w-full cursor-pointer">
                    <Settings className="w-4 h-4 mr-3 text-flickmate-red" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut()}
                  className="text-flickmate-red cursor-pointer focus:text-flickmate-red"
                >
                  <LogOut className="w-4 h-4 mr-3" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild className="btn-flickmate-primary px-5 py-2 font-semibold">
              <Link href="/auth/signup">Get Started</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
