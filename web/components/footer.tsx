'use client'
import Link from 'next/link'
import { DonationButton } from './payment'
export default function Footer({ canDonate }: { canDonate: boolean }) {
  return (
    <footer className="frame text-sm text-zinc-400 border-t border-white/10">
      <div className="actions mb-5">
        {['discover', 'streaming', 'upcoming', 'community', 'help', 'contact', 'privacy', 'terms'].map(
          (p) => (
            <Link className="capitalize hover:text-white" key={p} href={'/' + p}>
              {p}
            </Link>
          ),
        )}
        {canDonate && <DonationButton />}
      </div>
    </footer>
  )
}
