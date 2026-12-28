import { prisma } from './prisma'
import { tmdbRequest } from './tmdb'
import { normalize } from './catalog-server'
import { keyFor } from './catalog'
import { viewer, mediaKey, guarded, fail } from './access'
import { z } from 'zod'
import type { Movie, TVShow } from '@prisma/client'
type Ids = { movieIds: string[]; tvShowIds: string[] }
export async function titleRecord(key: string) {
  const [kind, n] = mediaKey.parse(key).split(':'),
    tmdbId = Number(n)
  const where = { tmdbId }
  const found =
    kind === 'movie' ? await prisma.movie.findUnique({ where }) : await prisma.tVShow.findUnique({ where })
  if (found) return found
  const m = await tmdbRequest('/' + kind + '/' + n, { append_to_response: 'external_ids' })
  if (m.adult || m.id !== tmdbId) throw Error('Title unavailable')
  const common = {
    tmdbId,
    imdbId: m.imdb_id || m.external_ids?.imdb_id || undefined,
    overview: m.overview,
    posterPath: m.poster_path,
    backdropPath: m.backdrop_path,
    averageRating: m.vote_average,
    totalRatings: m.vote_count,
    popularity: m.popularity,
    tagline: m.tagline,
    genreIds: [],
    languages: [m.original_language],
    countries: m.origin_country || [],
  }
  if (kind === 'movie')
    return prisma.movie.upsert({
      where,
      update: {},
      create: {
        ...common,
        title: m.title,
        runtime: m.runtime,
        releaseDate: m.release_date ? new Date(m.release_date) : null,
      },
    })
  return prisma.tVShow.upsert({
    where,
    update: {},
    create: {
      ...common,
      name: m.name,
      firstAirDate: m.first_air_date ? new Date(m.first_air_date) : null,
      numberOfEpisodes: m.number_of_episodes,
      numberOfSeasons: m.number_of_seasons,
      episodeRunTime: m.episode_run_time || [],
    },
  })
}
export function serialize(m: Movie | TVShow) {
  const movie = 'title' in m
  return {
    id: m.tmdbId || 0,
    databaseId: m.id,
    title: movie ? m.title : m.name,
    ...(movie
      ? { runtime: m.runtime, release_date: m.releaseDate?.toISOString().slice(0, 10) }
      : {
          name: m.name,
          first_air_date: m.firstAirDate?.toISOString().slice(0, 10),
          number_of_seasons: m.numberOfSeasons,
          number_of_episodes: m.numberOfEpisodes,
        }),
    poster_path: m.posterPath,
    backdrop_path: m.backdropPath,
    overview: m.overview || '',
    media_type: movie ? 'movie' : 'tv',
    vote_average: m.averageRating || 0,
    genre_ids: [],
    status: m.status,
  }
}
export async function loadRecords(ids: Ids) {
  const [movies, tv] = await Promise.all([
    ids.movieIds.length ? prisma.movie.findMany({ where: { id: { in: ids.movieIds } } }) : [],
    ids.tvShowIds.length ? prisma.tVShow.findMany({ where: { id: { in: ids.tvShowIds } } }) : [],
  ])
  return [...movies, ...tv].filter((m) => m.tmdbId).map(serialize)
}
export async function collectionItems(keys: string[]) {
  const find = (kind: string) =>
    keys.filter((k) => k.startsWith(kind + ':')).map((k) => Number(k.split(':')[1]))
  const [movies, tv] = await Promise.all([
    prisma.movie.findMany({ where: { tmdbId: { in: find('movie') } } }),
    prisma.tVShow.findMany({ where: { tmdbId: { in: find('tv') } } }),
  ])
  const byKey = new Map(normalize([...movies, ...tv].map(serialize)).map((m) => [keyFor(m), m]))
  return keys.flatMap((k) => byKey.get(k) || [])
}
export const states = [
  'want',
  'watching',
  'watched',
  'dropped',
  'favorite',
  'unfavorite',
  'remove',
  'save',
  'unwatch',
] as const
type State = (typeof states)[number]
function update(row: Ids | null, key: string, id: string, include: boolean) {
  const data = { movieIds: row?.movieIds || [], tvShowIds: row?.tvShowIds || [] }
  const field = key.startsWith('movie:') ? 'movieIds' : 'tvShowIds'
  data[field] = data[field].filter((i) => i !== id)
  if (include) data[field].push(id)
  return data
}
export async function setStatus(userId: string, key: string, state: State) {
  const record = await titleRecord(key),
    where = { userId }
  return prisma.$transaction(async (tx) => {
    if (state === 'favorite' || state === 'unfavorite') {
      const data = update(await tx.favoriteEntry.findUnique({ where }), key, record.id, state === 'favorite')
      return tx.favoriteEntry.upsert({ where, update: data, create: { userId, ...data } })
    }
    const list = await tx.watchlistEntry.findUnique({ where })
    const saved = (key.startsWith('movie') ? list?.movieIds : list?.tvShowIds)?.includes(record.id) || false
    if (state === 'save' && saved) return null
    const inList = state === 'remove' ? false : ['watched', 'unwatch'].includes(state) ? saved : true
    const data = update(list, key, record.id, inList)
    const change = (items: string[] = [], active: boolean) => [
      ...items.filter((x) => x !== key),
      ...(active ? [key] : []),
    ]
    const dates = { ...((list?.addedDates as Record<string, string>) || {}) }
    if (!saved && inList) dates[key] = new Date().toISOString()
    if (!inList) delete dates[key]
    const changes = {
      ...data,
      addedDates: dates,
      watching: change(list?.watching, state === 'watching'),
      dropped: change(list?.dropped, state === 'dropped'),
    }
    const entry = await tx.watchlistEntry.upsert({ where, update: changes, create: { userId, ...changes } })
    if (state === 'remove' || state === 'save') return entry
    const watched = update(await tx.watchedEntry.findUnique({ where }), key, record.id, state === 'watched')
    return tx.watchedEntry.upsert({ where, update: watched, create: { userId, ...watched } })
  })
}
export function listHandlers(kind: 'watchlist' | 'watched' | 'favorites') {
  async function GET() {
    return guarded(async () => {
      const userId = await viewer()
      if (!userId) return fail('Unauthorized', 401)
      const where = { userId }
      const row =
        kind === 'watchlist'
          ? await prisma.watchlistEntry.findUnique({ where })
          : kind === 'watched'
            ? await prisma.watchedEntry.findUnique({ where })
            : await prisma.favoriteEntry.findUnique({ where })
      if (!row) return Response.json({ success: true, data: [] })
      const seen = kind === 'watchlist' ? await prisma.watchedEntry.findUnique({ where }) : null
      const items = await loadRecords(row)
      const data = items.map((m) => {
        const key = m.media_type + ':' + m.id
        const watched =
          (m.media_type === 'movie' ? seen?.movieIds : seen?.tvShowIds)?.includes(m.databaseId) ||
          kind === 'watched'
        const list =
          kind === 'watchlist'
            ? (row as typeof row & {
                addedDates: Record<string, string>
                watching: string[]
                dropped: string[]
              })
            : null
        return {
          ...m,
          addedAt: list?.addedDates?.[key] || row.createdAt,
          watchedAt: kind === 'watched' ? row.updatedAt : undefined,
          watched,
          priority: 'medium',
          state: watched
            ? 'watched'
            : list?.watching.includes(key)
              ? 'watching'
              : list?.dropped.includes(key)
                ? 'dropped'
                : 'want',
        }
      })
      return Response.json({ success: true, data })
    })
  }
  function mutate(req: Request, add: boolean) {
    return guarded(async () => {
      const userId = await viewer()
      if (!userId) return fail('Unauthorized', 401)
      const { movieId, tvShowId } = z
        .object({
          movieId: z.coerce.number().positive().int().nullish(),
          tvShowId: z.coerce.number().positive().int().nullish(),
        })
        .parse(add ? await req.json() : Object.fromEntries(new URL(req.url).searchParams))
      if (!!movieId === !!tvShowId) return fail('Choose one title')
      const key = mediaKey.parse(movieId ? 'movie:' + movieId : 'tv:' + tvShowId)
      const row = await setStatus(
        userId,
        key,
        kind === 'watchlist'
          ? add
            ? 'save'
            : 'remove'
          : kind === 'watched'
            ? add
              ? 'watched'
              : 'unwatch'
            : add
              ? 'favorite'
              : 'unfavorite',
      )
      if (!row)
        return Response.json({ success: false, alreadyExists: true, error: 'Already saved' }, { status: 409 })
      return Response.json({
        success: true,
        message: 'Library updated',
        data: {
          id: row.id,
          [add ? (kind === 'watched' ? 'watchedAt' : 'addedAt') : 'removedAt']: row.updatedAt,
        },
      })
    })
  }
  return { GET, POST: (req: Request) => mutate(req, true), DELETE: (req: Request) => mutate(req, false) }
}
