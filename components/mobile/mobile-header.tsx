'use client'

import Link from 'next/link'
import { Film, Search } from 'lucide-react'

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 bg-flickmate/90 backdrop-blur-md border-b border-flickmate">
      <div className="flex items-center justify-between px-4 h-14">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-flickmate-red rounded-lg flex items-center justify-center">
            <Film className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-bold text-flickmate">FlickMate</span>
        </Link>

        <Link
          href="/search"
          aria-label="Search"
          className="flex items-center justify-center w-10 h-10 -mr-2 text-flickmate-secondary"
        >
          <Search className="w-5 h-5" />
        </Link>
      </div>
    </header>
  )
}
