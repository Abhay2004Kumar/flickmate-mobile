import { authorVerdicts } from '@/lib/review-server'
import { z } from 'zod'
import {
  objectId,
  viewer,
  guarded,
  fail,
  visible,
  publicUser,
  privacySettings,
  access,
  paging,
} from '@/lib/access'
import { prisma } from '@/lib/prisma'
export async function GET(req: Request) {
  return guarded(async () => {
    const { mode, page, id } = z
      .object({
        mode: z.enum(['reviews', 'reviewers', 'friends', 'discussions', 'member', 'followers', 'following']),
        page: paging,
        id: objectId.optional(),
      })
      .parse(Object.fromEntries(new URL(req.url).searchParams))
    const me = await viewer(),
      skip = (page - 1) * 12,
      take = 12
    if (mode === 'reviewers') {
      const recent = await prisma.review.groupBy({
        by: ['userId'],
        where: { ...visible, ...(me && { userId: { not: me } }) },
        _max: { createdAt: true },
        _count: { _all: true },
        orderBy: { _max: { createdAt: 'desc' } },
        take: 48,
      })
      const members = await prisma.user.findMany({
        where: { id: { in: recent.map((r) => r.userId) } },
        select: {
          ...publicUser,
          preferences: { select: { moodPreferences: true } },
          followers: me ? { where: { followerId: me }, select: { id: true }, take: 1 } : false,
        },
      })
      const byId = new Map(members.map((u) => [u.id, u]))
      return Response.json(
        recent
          .flatMap((r) => {
            const member = byId.get(r.userId)
            if (!member) return []
            const { preferences, followers, ...user } = member
            if ((privacySettings(preferences?.moodPreferences)?.profileVisibility ?? 'public') !== 'public')
              return []
            return [{ ...user, reviews: r._count._all, following: !!followers?.length }]
          })
          .slice(0, take),
      )
    }
    if (mode === 'member' || mode === 'followers' || mode === 'following') {
      if (!id) return fail('Missing member')
      const a = await access(id, me)
      const user = await prisma.user.findUnique({
        where: { id },
        select: { ...publicUser, bio: true, _count: { select: { followers: true, following: true } } },
      })
      if (!user) return fail('Member not found', 404)
      if (!a.profile)
        return Response.json({
          private: true,
          user: { id, name: user.name, username: user.username, image: user.image },
          following: a.following,
        })
      if (mode === 'followers')
        return Response.json(
          (
            await prisma.follow.findMany({
              where: { followingId: id },
              select: { follower: { select: publicUser } },
              skip,
              take,
              orderBy: { createdAt: 'desc' },
            })
          ).map((x) => x.follower),
        )
      if (mode === 'following')
        return Response.json(
          (
            await prisma.follow.findMany({
              where: { followerId: id },
              select: { following: { select: publicUser } },
              skip,
              take,
              orderBy: { createdAt: 'desc' },
            })
          ).map((x) => x.following),
        )
      return Response.json({
        user,
        following: a.following,
        genres: a.genres,
        watched: a.watched,
        watchlist: a.watchlist,
      })
    }
    if (mode === 'discussions') {
      const rows = await prisma.discussion.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 30 * 86400000) } },
        select: {
          id: true,
          title: true,
          createdAt: true,
          user: { select: publicUser },
          _count: { select: { likes: true, replies: true } },
        },
        take: 100,
        orderBy: { createdAt: 'desc' },
      })
      return Response.json(
        rows
          .sort((a, b) => b._count.likes + b._count.replies - a._count.likes - a._count.replies)
          .slice(skip, skip + take),
      )
    }
    if (id && !(await access(id, me)).profile) return fail('Private profile', 403)
    if (mode === 'friends' && !me) return fail('Please sign in', 401)
    const rows = await prisma.review.findMany({
      where: {
        ...visible,
        userId: id,
        ...(mode === 'friends' ? { user: { followers: { some: { followerId: me } } } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true,
        user: { select: publicUser },
        title: true,
        content: true,
        isSpoiler: true,
        rating: true,
        createdAt: true,
        movie: { select: { tmdbId: true, title: true } },
        tvShow: { select: { tmdbId: true, name: true } },
        _count: { select: { likes: true, comments: true } },
      },
    })
    const ids = rows.map(
      (r) => r.user.id + ':' + (r.movie ? 'movie:' + r.movie.tmdbId : 'tv:' + r.tvShow?.tmdbId),
    )
    const votes = await authorVerdicts(ids)
    return Response.json(rows.map((r, i) => ({ ...r, verdict: votes.get(ids[i]) })))
  })
}
export async function POST(req: Request) {
  return guarded(async () => {
    const followerId = await viewer()
    if (!followerId) return fail('Sign in to follow', 401)
    const { followingId, follow } = z
      .object({ followingId: objectId, follow: z.boolean() })
      .parse(await req.json())
    if (followerId === followingId) return fail('Cannot follow yourself')
    const data = { followerId, followingId }
    if (follow) {
      if (!(await prisma.user.findUnique({ where: { id: followingId }, select: { id: true } })))
        return fail('Member not found', 404)
      await prisma.follow.upsert({ where: { followerId_followingId: data }, update: {}, create: data })
    } else await prisma.follow.deleteMany({ where: data })
    return Response.json({ ok: true })
  })
}
