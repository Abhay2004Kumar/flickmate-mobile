import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from './prisma'
import { guarded, paging, publicUser, viewer, visible } from './access'
import { choices, type Choice } from './verdict'

export const reviewChoice = z.enum(choices).optional()

export function saveVerdict(db: Prisma.TransactionClient, userId: string, mediaKey: string, choice: Choice) {
  const id = userId + ':' + mediaKey
  return db.verdict.upsert({ where: { id }, create: { id, userId, mediaKey, choice }, update: { choice } })
}

// Keep reviews in sync with a later change to the author's single vote.
export async function authorVerdicts(ids: string[]) {
  if (!ids.length) return new Map<string, string>()
  const rows = await prisma.verdict.findMany({
    where: { id: { in: ids } },
    select: { id: true, choice: true },
  })
  return new Map(rows.map((v) => [v.id, v.choice]))
}

export function titleReviews(req: Request, type: 'movie' | 'tv', id: string) {
  return guarded(async () => {
    const params = new URL(req.url).searchParams
    const tmdbId = z.coerce.number().int().positive().max(999999999).parse(id)
    const page = paging.parse(params.get('page') ?? undefined)
    const limit = z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .parse(params.get('limit') ?? 10)
    const key = type + ':' + tmdbId
    const [me, record] = await Promise.all([
      viewer(),
      type === 'movie'
        ? prisma.movie.findFirst({ where: { tmdbId }, select: { id: true } })
        : prisma.tVShow.findFirst({ where: { tmdbId }, select: { id: true } }),
    ])
    if (!record)
      return Response.json({
        reviews: [],
        mine: null,
        pagination: { page, limit, total: 0, totalPages: 0 },
        stats: { averageRating: null, totalRatings: 0, totalReviews: 0, ratingDistribution: [] },
      })
    const target = type === 'movie' ? { movieId: record.id } : { tvShowId: record.id }
    const where = { ...visible, ...target }
    const [reviews, total, mine, groups] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: publicUser },
          _count: { select: { likes: true, helpfulVotes: true, comments: true } },
          likes: { where: { userId: { in: me ? [me] : [] } }, select: { id: true }, take: 1 },
          helpfulVotes: { where: { userId: { in: me ? [me] : [] } }, select: { id: true }, take: 1 },
        },
      }),
      prisma.review.count({ where }),
      me
        ? prisma.review.findFirst({
            where: { ...target, userId: me },
            select: { id: true, content: true, title: true, isSpoiler: true, hidden: true },
          })
        : null,
      // Keep the old API shape for older clients only.
      params.get('view') === 'verdicts'
        ? []
        : prisma.review.groupBy({
            by: ['rating'],
            where: { ...where, rating: { not: null } },
            _count: { rating: true },
          }),
    ])
    const votes = await authorVerdicts(reviews.map((r) => r.userId + ':' + key))
    const totalRatings = groups.reduce((sum, g) => sum + g._count.rating, 0)
    const sum = groups.reduce((s, g) => s + (g.rating || 0) * g._count.rating, 0)
    return Response.json({
      reviews: reviews.map(({ likes, helpfulVotes, _count, ...r }) => ({
        ...r,
        likesCount: _count.likes,
        commentsCount: _count.comments,
        isLiked: !!likes.length,
        helpful: !!helpfulVotes.length,
        helpfulCount: _count.helpfulVotes,
        verdict: votes.get(r.userId + ':' + key),
      })),
      mine: mine?.hidden ? { hidden: true } : mine,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      stats: {
        totalReviews: total,
        totalRatings,
        averageRating: totalRatings ? Number((sum / totalRatings).toFixed(1)) : null,
        ratingDistribution: Array.from({ length: 10 }, (_, i) => ({
          rating: i + 1,
          count: groups
            .filter((g) => Math.ceil(g.rating || 0) === i + 1)
            .reduce((n, g) => n + g._count.rating, 0),
        })),
      },
    })
  })
}
