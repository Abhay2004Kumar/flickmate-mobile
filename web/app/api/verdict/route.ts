import { saveVerdict } from '@/lib/review-server'
import { z } from 'zod'
import { viewer, guarded, mediaKey, fail } from '@/lib/access'
import { prisma } from '@/lib/prisma'
import { getFeature } from '@/lib/catalog-server'
import { choices } from '@/lib/verdict'
export async function GET(req: Request) {
  return guarded(async () => {
    const params = new URL(req.url).searchParams
    if (params.has('keys')) {
      const keys = z.array(mediaKey).min(1).max(60).parse(params.get('keys')?.split(','))
      const rows = await prisma.verdict.groupBy({
        by: ['mediaKey', 'choice'],
        where: { mediaKey: { in: keys } },
        _count: true,
      })
      const result: Record<string, Record<string, number>> = {}
      for (const r of rows) (result[r.mediaKey] ??= {})[r.choice] = r._count
      return Response.json(result)
    }
    const key = mediaKey.parse(params.get('key')),
      me = await viewer()
    const [rows, my] = await Promise.all([
      prisma.verdict.groupBy({ by: ['choice'], where: { mediaKey: key }, _count: true }),
      me ? prisma.verdict.findUnique({ where: { id: me + ':' + key } }) : null,
    ])
    return Response.json({
      counts: Object.fromEntries(rows.map((r) => [r.choice, r._count])),
      mine: my?.choice,
    })
  })
}
export async function POST(req: Request) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Sign in to vote', 401)
    const { key, choice } = z.object({ key: mediaKey, choice: z.enum(choices) }).parse(await req.json())
    const [type, n] = key.split(':')
    await getFeature(type === 'movie' ? 'movie' : 'tv', +n, 'IN', false)
    await saveVerdict(prisma, userId, key, choice)
    return Response.json({ ok: true })
  })
}
