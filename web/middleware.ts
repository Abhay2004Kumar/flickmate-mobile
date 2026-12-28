import { getToken } from 'next-auth/jwt'
import { type NextRequest, NextResponse } from 'next/server'
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (
    process.env.NODE_ENV === 'production' &&
    !path.startsWith('/api/admin/') &&
    path !== '/api/badges/seed'
  ) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  const token = await getToken({ req: request })
  if (token?.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return NextResponse.next()
}
export const config = {
  matcher: [
    '/api/admin/:path*',
    '/api/test-:slug',
    '/api/debug/:path*',
    '/api/webhook-debug',
    '/api/webhook-logs',
    '/api/community/seed',
    '/api/badges/seed',
    '/api/trigger-donation-email',
  ],
}
