import { getServerSession } from 'next-auth'
import { authOptions } from './auth'
import { prisma } from './prisma'
import { z } from 'zod'
export const objectId = z.string().regex(/^[a-f0-9]{24}$/)
export const mediaKey = z.string().regex(/^(movie|tv):[1-9]\d{0,8}$/)
export const paging = z.coerce.number().int().positive().max(1000).default(1)
export const visible = { OR: [{ hidden: false }, { hidden: null }, { hidden: { isSet: false } }] }
export const publicUser = { id: true, name: true, username: true, image: true }
export const fail = (error: string, status = 400) => Response.json({ success: false, error }, { status })
export const viewer = async () => (await getServerSession(authOptions))?.user.id
export async function moderator(userId?: string) {
  if (!userId) return false
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } })
  return u?.role === 'ADMIN' || u?.role === 'MODERATOR'
}
export async function guarded(fn: () => Promise<Response>) {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError) return fail('Check your input.')
    return fail('Service unavailable. Please retry.', 503)
  }
}
export function privacySettings(value: unknown) {
  return (
    value as {
      privacy?: { profileVisibility: string; watchlistVisibility: string; showWatchHistory: boolean }
    } | null
  )?.privacy
}
export async function access(id: string, me?: string) {
  const settings = await prisma.userPreferences.findUnique({
    where: { userId: id },
    select: { moodPreferences: true, favoriteGenres: true },
  })
  const privacy = privacySettings(settings?.moodPreferences)
  const rel =
    me && me !== id
      ? await prisma.follow.findMany({
          where: {
            OR: [
              { followerId: me, followingId: id },
              { followerId: id, followingId: me },
            ],
          },
        })
      : []
  const friends = rel.length === 2,
    owner = id === me
  const can = (level?: string) => owner || level === 'public' || (level === 'friends' && friends)
  const profile = can(privacy?.profileVisibility ?? 'public')
  return {
    owner,
    profile,
    following: rel.some((r) => r.followerId === me),
    watchlist: profile && can(privacy?.watchlistVisibility),
    watched: profile && (owner || privacy?.showWatchHistory === true),
    genres: settings?.favoriteGenres || [],
  }
}
