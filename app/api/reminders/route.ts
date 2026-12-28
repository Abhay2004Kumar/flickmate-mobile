import { z } from 'zod'
import { viewer, guarded, fail, mediaKey } from '@/lib/access'
import { territories } from '@/lib/catalog'
import { getFeature, day } from '@/lib/catalog-server'
import { prisma } from '@/lib/prisma'
export async function GET() {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Sign in to view reminders', 401)
    const rows = await prisma.releaseReminder.findMany({
      where: { userId },
      select: { mediaKey: true, title: true, region: true, kind: true, due: true },
      orderBy: { due: 'asc' },
    })
    return Response.json(rows)
  })
}
export async function POST(req: Request) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Sign in to follow releases', 401)
    const { key, kind, region, remove } = z
      .object({
        key: mediaKey,
        kind: z.union([
          z.enum(['theatre', 'digital', 'tv', 'premiere']),
          z.string().regex(/^ott-[a-f0-9]{24}$/),
        ]),
        region: z.string().refine((s) => Object.hasOwn(territories, s)),
        remove: z.boolean(),
      })
      .parse(await req.json())
    const [t, n] = key.split(':'),
      id = [userId, key, kind, region].join(':')
    if (remove) {
      await prisma.releaseReminder.deleteMany({ where: { id, userId } })
      return Response.json({ ok: true })
    }
    const m = await getFeature(t === 'tv' ? 'tv' : 'movie', +n, region, false)
    if (kind === 'tv' && t !== 'tv') return fail('Select a TV premiere.')
    const listing = kind.startsWith('ott-')
      ? await prisma.streamingAvailability.findFirst({
          where: {
            id: kind.slice(4),
            region,
            ...(t === 'movie' ? { movie: { tmdbId: +n } } : { tvShow: { tmdbId: +n } }),
          },
        })
      : null
    const date = kind.startsWith('ott-')
      ? listing?.availableFrom?.toISOString().slice(0, 10)
      : kind === 'digital'
        ? m.digitalDate
        : kind === 'theatre'
          ? m.theatricalDate
          : m.releaseDate
    if (!date || date < day()) return fail('No upcoming date confirmed for this release.')
    const data = { userId, mediaKey: key, region, kind, title: m.title, due: new Date(date) }
    await prisma.releaseReminder.upsert({ where: { id }, create: { id, ...data }, update: data })
    return Response.json({ ok: true })
  })
}
