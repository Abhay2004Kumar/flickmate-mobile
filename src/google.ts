export const signInLink = 'flickmate://sign-in'

// Hosted Google sign-in returns to FlickMate's registered scheme. Preview
// clients cannot receive it, so never start a ticket in those clients.
export function googleDestination(api: string, runtime: 'native' | 'expo' | 'web', host?: string) {
  if (runtime === 'native') return 'flickmate://auth/google'
  if (!api.startsWith('http://')) return null
  if (runtime === 'web') {
    return host && /^http:\/\/(localhost|127\.0\.0\.1):808[12]$/.test(host) ? host + '/' : null
  }
  const port = host?.match(/:(\d+)$/)?.[1] ?? '8082'
  if (port !== '8081' && port !== '8082') return null
  return 'exp://127.0.0.1:' + port + '/--/auth/google'
}

// Native Google sign-in can only finish if the browser returns to the API that issued the ticket.
export function validateGoogleStart(value: unknown, api: string) {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    if (url.origin !== 'https://accounts.google.com' || url.pathname !== '/o/oauth2/v2/auth') return false
    const redirect = url.searchParams.get('redirect_uri')
    return redirect === api + '/api/auth/google/callback' ||
      (api.startsWith('http://') && redirect === 'http://localhost:3000/api/auth/callback/google')
  } catch {
    return false
  }
}
