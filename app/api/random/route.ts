import { z } from 'zod'
import { guarded, viewer, mediaKey, fail } from '@/lib/access'
import { prisma } from '@/lib/prisma'
import { normalize, getFeature } from '@/lib/catalog-server'
import { loadRecords } from '@/lib/library'
import { keyFor, linkFor } from '@/lib/catalog'
export async function POST(req: Request) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Please sign in', 401)
    const { keys } = z.object({ keys: z.array(mediaKey).min(1).max(2000) }).parse(await req.json())
    const [prefs, list, watched] = await Promise.all([
      prisma.userPreferences.findUnique({ where: { userId } }),
      prisma.watchlistEntry.findUnique({ where: { userId } }),
      prisma.watchedEntry.findUnique({ where: { userId } }),
    ])
    if (!list) return fail('Your watchlist is empty.')
    const candidates = normalize(await loadRecords(list)).filter(
      (m) => keys.includes(keyFor(m)) && !list.dropped.includes(keyFor(m)),
    )
    const seen = new Set(watched ? normalize(await loadRecords(watched)).map(keyFor) : [])
    const pool = candidates.filter((m) => !seen.has(keyFor(m)))
    if (!pool.length) return fail('No unwatched titles.')
    const sample = Array.from(
      { length: Math.min(8, pool.length) },
      () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
    )
    const ranked = await Promise.all(
      sample.map(async (m) => {
        const full = await getFeature(m.mediaType, m.id, prefs?.region || 'IN', false).catch(() => null)
        const score =
          (full?.genres.some((g) => prefs?.favoriteGenres.includes(g)) ? 1 : 0) +
          (full?.providers.some((p) => prefs?.subscriptions.includes(p.provider_id)) ? 1 : 0)
        return { url: linkFor(m), score }
      }),
    )
    return Response.json({ url: ranked.sort((a, b) => b.score - a.score)[0].url })
  })
}
