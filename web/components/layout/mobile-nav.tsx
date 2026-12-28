'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Bookmark,
  Film,
  Menu,
  Search,
  Star,
  Tv,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { Session } from 'next-auth'

const NAV_LINKS = [
  { href: '/movies', label: 'Movies', description: 'Discover amazing films', icon: Film },
  { href: '/tv-shows', label: 'TV Shows', description: 'Binge-worthy series', icon: Tv },
  { href: '/discover', label: 'Discover', description: 'AI-powered recommendations', icon: TrendingUp },
  { href: '/community', label: 'Community', description: 'Connect with movie lovers', icon: Users },
]

export function MobileNav({ session }: { session: Session | null }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const pathname = usePathname()
  const router = useRouter()

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`)
      setOpen(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden text-flickmate btn-touch"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="bg-flickmate border-flickmate w-full sm:max-w-sm p-0">
        <SheetHeader className="border-b border-flickmate px-4 py-4">
          <SheetTitle className="text-flickmate flex items-center gap-2">
            <div className="w-6 h-6 bg-flickmate-red rounded-lg flex items-center justify-center">
              <Menu className="w-3 h-3 text-white" />
            </div>
            Navigation
          </SheetTitle>
        </SheetHeader>

        <div className="px-4 py-4 overflow-y-auto">
          <form onSubmit={handleSearch} className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-flickmate-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movies, shows..."
              className="pl-9 bg-flickmate-secondary border-flickmate text-flickmate"
            />
          </form>

          <nav className="space-y-2 mb-6">
            {NAV_LINKS.map(({ href, label, description, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`group flex items-center gap-4 transition-all duration-200 py-3 px-4 rounded-lg btn-touch border ${
                  isActive(href)
                    ? 'bg-flickmate-tertiary border-flickmate-red/40 text-flickmate'
                    : 'text-flickmate-secondary border-transparent hover:bg-flickmate-tertiary hover:text-flickmate'
                }`}
              >
                <div className="w-10 h-10 bg-flickmate-tertiary rounded-lg flex items-center justify-center group-hover:bg-flickmate-red transition-colors duration-200">
                  <Icon className="w-5 h-5 text-flickmate-red group-hover:text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-base">{label}</div>
                  <div className="text-xs text-flickmate-muted">{description}</div>
                </div>
              </Link>
            ))}
          </nav>

          <div className="mb-6">
            <h4 className="text-flickmate-muted text-sm font-medium mb-3 px-2">Quick Actions</h4>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/watchlist"
                onClick={() => setOpen(false)}
                className="flex flex-col items-center gap-2 py-4 px-3 rounded-lg bg-flickmate-secondary border border-flickmate hover:border-flickmate-strong btn-touch transition-colors duration-200"
              >
                <div className="w-8 h-8 bg-flickmate-tertiary rounded-lg flex items-center justify-center">
                  <Bookmark className="w-4 h-4 text-flickmate-red" />
                </div>
                <span className="text-sm font-medium text-flickmate-secondary">Watchlist</span>
              </Link>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex flex-col items-center gap-2 py-4 px-3 rounded-lg bg-flickmate-secondary border border-flickmate hover:border-flickmate-strong btn-touch transition-colors duration-200"
              >
                <div className="w-8 h-8 bg-flickmate-tertiary rounded-lg flex items-center justify-center">
                  <Users className="w-4 h-4 text-flickmate-red" />
                </div>
                <span className="text-sm font-medium text-flickmate-secondary">Profile</span>
              </Link>
            </div>
          </div>

          {!session && (
            <div className="pt-4 border-t border-flickmate">
              <Link
                href="/auth/signup"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-3 bg-flickmate-red hover:bg-flickmate-red-hover text-white py-4 px-6 rounded-lg font-semibold btn-touch transition-colors duration-200"
              >
                <Star className="w-5 h-5" />
                Get Started Free
              </Link>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
