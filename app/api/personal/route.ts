import { viewer, guarded, fail } from '@/lib/access'
import { prisma } from '@/lib/prisma'
import { collectionItems, loadRecords } from '@/lib/library'
import { keyFor } from '@/lib/catalog'
import { MOVIE_GENRES } from '@/lib/genres'
import { normalize, day } from '@/lib/catalog-server'
import { tmdbRequest } from '@/lib/tmdb'
import type { NormalizedMedia } from '@/lib/media'
import { z } from 'zod'
export async function GET(req: Request) {
  return guarded(async () => {
    const userId = await viewer(),
      where = { userId }
    const discovery = z
      .array(z.coerce.number().int().positive())
      .max(16)
      .parse(new URL(req.url).searchParams.getAll('genre'))
    if (!userId && !discovery.length) return fail('No preferences')
    const [preferences, watched, history, verdicts, list, favorites] = userId
      ? await Promise.all([
          prisma.userPreferences.findUnique({ where: { userId } }),
          prisma.watchedEntry.findUnique({ where: { userId } }),
          prisma.watchHistoryEntry.findFirst({
            where: { userId },
            orderBy: { watchedAt: 'desc' },
            include: { movie: true, tvShow: true },
          }),
          prisma.verdict.findMany({ where, take: 50, orderBy: { updatedAt: 'desc' } }),
          prisma.watchlistEntry.findUnique({ where: { userId } }),
          prisma.favoriteEntry.findUnique({ where: { userId } }),
        ])
      : [null, null, null, [], null, null]
    const privacy = (preferences?.moodPreferences as { privacy?: { allowRecommendations?: boolean } } | null)
      ?.privacy
    if (privacy?.allowRecommendations === false) return Response.json({ picks: [], related: [] })
    const stored = watched ? await loadRecords(watched) : []
    const watchedItems = normalize(stored)
    const excluded = new Set([
      ...watchedItems.map(keyFor),
      ...verdicts.map((v) => v.mediaKey),
      ...(list?.dropped || []),
    ])
    const historyPick = history?.movie?.tmdbId
      ? 'movie:' + history.movie.tmdbId
      : history?.tvShow?.tmdbId
        ? 'tv:' + history.tvShow.tmdbId
        : null
    const recentId = watched?.movieIds.at(-1) || watched?.tvShowIds.at(-1)
    const recent = stored.find((r) => r.databaseId === recentId)
    const last = watchedItems.find((m) => m.id === recent?.id && m.mediaType === recent.media_type)
    const seed =
      historyPick && (!watched || history!.watchedAt > watched.updatedAt)
        ? (await collectionItems([historyPick]))[0]
        : last || watchedItems.at(-1)
    if (seed) excluded.add(keyFor(seed))
    const liked = verdicts.find((v) => ['Masterpiece', 'Worth Watching'].includes(v.choice))?.mediaKey
    const favorite = favorites ? normalize(await loadRecords(favorites)).at(-1) : null
    const saved = list ? normalize(await loadRecords(list)).filter((m) => !excluded.has(keyFor(m))) : []
    saved.forEach((m) => excluded.add(keyFor(m)))
    const base = liked || (favorite && keyFor(favorite)) || (saved.length ? keyFor(saved[0]) : null)
    const genres = Object.keys(MOVIE_GENRES)
      .map(Number)
      .filter((id) => preferences?.favoriteGenres.includes(MOVIE_GENRES[id]) || discovery.includes(id))
    const platforms = preferences?.subscriptions || []
    async function similar(key: string) {
      const [type, id] = key.split(':')
      const data = await tmdbRequest('/' + type + '/' + id + '/recommendations')
      return normalize(data.results, type === 'movie' ? 'movie' : 'tv')
    }
    const wanted = genres.length || platforms.length
    const [related, also, discover] = await Promise.all([
      seed ? similar(keyFor(seed)).catch(() => []) : [],
      base ? similar(base).catch(() => []) : [],
      wanted
        ? tmdbRequest('/discover/movie', {
            'primary_release_date.lte': day(),
            'vote_count.gte': 50,
            with_genres: genres.join('|') || undefined,
            watch_region: preferences?.region || 'IN',
            with_watch_providers: platforms.join('|') || undefined,
            with_watch_monetization_types: platforms.length ? 'flatrate' : undefined,
          })
            .then((d) => normalize(d.results, 'movie'))
            .catch(() => [])
        : [],
    ])
    function distinct(items: NormalizedMedia[]) {
      return items.filter((m) => {
        if (excluded.has(keyFor(m))) return false
        excluded.add(keyFor(m))
        return true
      })
    }
    const because = distinct(related)
    const picks = distinct([...discover, ...also])
    return Response.json({ seed: seed?.title, related: because, picks })
  })
}
