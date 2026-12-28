import { z } from 'zod'
import { objectId, viewer, guarded, fail, visible, moderator } from '@/lib/access'
import { prisma } from '@/lib/prisma'
export async function GET(req: Request) {
  return guarded(async () => {
    const me = await viewer(),
      key = new URL(req.url).searchParams.get('id')
    if (key) {
      const reviewId = objectId.parse(key)
      const [total, vote] = await Promise.all([
        prisma.helpfulVote.count({ where: { reviewId } }),
        me ? prisma.helpfulVote.findUnique({ where: { id: me + ':' + reviewId } }) : null,
      ])
      return Response.json({ total, helpful: !!vote })
    }
    if (!(await moderator(me))) return fail('Forbidden', 403)
    return Response.json(
      await prisma.reviewReport.findMany({
        orderBy: { createdAt: 'asc' },
        take: 30,
        select: {
          id: true,
          reviewId: true,
          reason: true,
          review: { select: { content: true, title: true } },
        },
      }),
    )
  })
}
export async function POST(req: Request) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Please sign in', 401)
    const { reviewId, action, reason } = z
      .object({
        reviewId: objectId,
        action: z.enum(['report', 'helpful', 'undo', 'hide', 'dismiss']),
        reason: z.string().trim().min(3).max(500).optional(),
      })
      .parse(await req.json())
    const id = userId + ':' + reviewId
    if (action === 'hide' || action === 'dismiss') {
      if (!(await moderator(userId))) return fail('Forbidden', 403)
      await prisma.$transaction(async (tx) => {
        if (!(await tx.reviewReport.findFirst({ where: { reviewId } }))) return
        if (action === 'hide') await tx.review.update({ where: { id: reviewId }, data: { hidden: true } })
        await tx.reviewReport.deleteMany({ where: { reviewId } })
      })
    } else {
      const review = await prisma.review.findFirst({ where: { id: reviewId, ...visible } })
      if (!review) return fail('Review not found', 404)
      if (action === 'report' && reason)
        await prisma.reviewReport.upsert({
          where: { id },
          create: { id, reviewId, userId, reason },
          update: { reason },
        })
      else if (action === 'helpful' && userId !== review.userId)
        await prisma.helpfulVote.upsert({ where: { id }, create: { id, reviewId, userId }, update: {} })
      else if (action === 'undo') await prisma.helpfulVote.deleteMany({ where: { id } })
      else return fail('Invalid action')
    }
    return Response.json({ ok: true })
  })
}
