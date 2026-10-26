'use client'

import React, { useState, Suspense } from 'react'
import { signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { Icons } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

function SignUpContent() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const searchParams = useSearchParams()
  const callbackUrl = searchParams?.get('callbackUrl') || '/'

  React.useEffect(() => {
    const errorParam = searchParams?.get('error')
    if (errorParam) {
      if (errorParam === 'OAuthAccountNotLinked') {
        setError('This email is already associated with another account.')
      } else if (errorParam === 'OAuthCallback') {
        setError('Error during OAuth callback. Please try again.')
      } else {
        setError('Authentication error: ' + errorParam)
      }
    }
  }, [searchParams])

  const handleSocialSignIn = async (provider: string) => {
    try {
      setIsLoading(true)
      setError('')
      await signIn(provider, { callbackUrl })
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-flickmate p-4">
      <Card className="auth-card-flickmate w-full max-w-md mx-auto">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center text-white">Join FlickMate</CardTitle>
          <CardDescription className="text-center text-flickmate-secondary">
            Sign up with your preferred social account to get started
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-4">
            <Button
              variant="outline"
              onClick={() => handleSocialSignIn('google')}
              disabled={isLoading}
              className="w-full h-12 border-flickmate text-white hover:bg-flickmate-tertiary"
            >
              {isLoading ? (
                <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Icons.google className="mr-2 h-5 w-5" />
              )}
              Continue with Google
            </Button>
          </div>

          <div className="text-center text-sm text-flickmate-secondary mt-6">
            <p>By signing up, you agree to our Terms of Service and Privacy Policy</p>
          </div>

          {/* <div className="text-center pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/auth/signin" className="text-primary hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div> */}
        </CardContent>
      </Card>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-flickmate p-4">
        <Card className="auth-card-flickmate w-full max-w-md mx-auto">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center text-white">Join FlickMate</CardTitle>
            <CardDescription className="text-center text-flickmate-secondary">
              Loading...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    }>
      <SignUpContent />
    </Suspense>
  )
}