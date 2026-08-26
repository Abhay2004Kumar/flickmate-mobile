'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageShell } from '@/components/layout/page-shell'

const ERROR_MESSAGES: Record<string, string> = {
  Configuration: 'There is a problem with the server configuration. Please try again later.',
  AccessDenied: 'You do not have permission to sign in.',
  Verification: 'The sign-in link is no longer valid. It may have expired or already been used.',
  Default: 'Something went wrong while signing you in. Please try again.',
}

function AuthErrorContent() {
  const searchParams = useSearchParams()
  const code = searchParams?.get('error') || 'Default'
  const message = ERROR_MESSAGES[code] || ERROR_MESSAGES.Default

  return (
    <div className="bg-flickmate min-h-[70vh] flex items-center justify-center">
      <PageShell className="flex justify-center">
        <div className="auth-card-flickmate max-w-md w-full text-center p-8 rounded-xl border border-flickmate bg-flickmate-secondary">
          <div className="w-14 h-14 rounded-full bg-flickmate-red/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6 text-flickmate-red" />
          </div>
          <h1 className="text-xl font-bold text-flickmate mb-2">Sign-in Error</h1>
          <p className="text-flickmate-secondary text-sm mb-6">{message}</p>
          <Button asChild className="btn-flickmate-primary w-full">
            <Link href="/auth/signup">Back to Sign In</Link>
          </Button>
        </div>
      </PageShell>
    </div>
  )
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={null}>
      <AuthErrorContent />
    </Suspense>
  )
}
