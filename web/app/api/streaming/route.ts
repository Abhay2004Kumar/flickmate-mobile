import { serialize } from '@/lib/library'
import { z } from 'zod'
import { territories } from '@/lib/catalog'
import { tmdbRequest } from '@/lib/tmdb'
import { day, normalize } from '@/lib/catalog-server'
import { viewer, fail, guarded, paging } from '@/lib/access'
import { prisma } from '@/lib/prisma'
import { MOVIE_GENRES, TV_GENRES } from '@/lib/genres'
const region = z.string().refine((r) => Object.hasOwn(territories, r))
const provider = z.coerce.number().positive().int().max(100000)
export async function GET(req: Request) {
  return guarded(async () => {
    const { mode, market, services, page, month } = z
      .object({
        mode: z.enum(['settings', 'popular', 'week', 'theatre', 'digital', 'tv', 'shows', 'ott']),
        market: region.default('IN'),
        services: z.string().max(200).optional(),
        page: paging,
        month: z
          .string()
          .regex(/^20\d\d-(0[1-9]|1[012])$/)
          .optional(),
      })
      .parse(Object.fromEntries(new URL(req.url).searchParams))
    if (mode === 'settings') {
      const userId = await viewer()
      const p = userId ? await prisma.userPreferences.findUnique({ where: { userId } }) : null
      return Response.json({
        region: p?.region && Object.hasOwn(territories, p.region) ? p.region : 'IN',
        subscriptions: p?.subscriptions || [],
        genres: p?.favoriteGenres || [],
        alerts:
          (p?.moodPreferences as { notificationSettings?: { newReleases?: boolean } } | null)
            ?.notificationSettings?.newReleases !== false,
      })
    }
    const ids = services ? z.array(provider).max(25).parse(services.split(',')) : []
    const calendar = mode === 'theatre' || mode === 'digital' || mode === 'tv'
    const tv = mode === 'tv' || mode === 'shows'
    const start = month ? month + '-01' : day(1)
    const end = month
      ? new Date(Date.UTC(+month.slice(0, 4), +month.slice(-2), 0)).toISOString().slice(0, 10)
      : day(120)
    if (mode === 'ott') {
      const where = {
        region: market,
        platform: {
          in: [
            'NETFLIX',
            'AMAZON_PRIME',
            'DISNEY_PLUS',
            'HULU',
            'HBO_MAX',
            'APPLE_TV',
            'PARAMOUNT_PLUS',
            'PEACOCK',
          ] as import('@prisma/client').StreamingPlatform[],
        },
        availableFrom: { gte: new Date(start), lte: new Date(end + 'T23:59:59Z') },
      }
      const [rows, total] = await Promise.all([
        prisma.streamingAvailability.findMany({
          where,
          include: { movie: true, tvShow: true },
          orderBy: { availableFrom: 'asc' },
          skip: (page - 1) * 20,
          take: 20,
        }),
        prisma.streamingAvailability.count({ where }),
      ])
      const items = rows.flatMap((row) => {
        const m = row.movie || row.tvShow
        if (!m?.tmdbId) return []
        return normalize([serialize(m)]).map((item) => ({
          ...item,
          releaseDate: row.availableFrom!.toISOString().slice(0, 10),
          provider: row.platform.replaceAll('_', ' '),
          scheduleId: row.id,
        }))
      })
      return Response.json({ items, pages: Math.ceil(total / 20) })
    }
    const params = calendar
      ? tv
        ? { 'first_air_date.gte': start, 'first_air_date.lte': end, sort_by: 'first_air_date.asc' }
        : {
            with_release_type: mode === 'theatre' ? '2|3' : '4',
            'release_date.gte': start,
            'release_date.lte': end,
            region: market,
            sort_by: 'primary_release_date.asc',
          }
      : {
          watch_region: market,
          with_watch_providers: ids.join('|') || undefined,
          with_watch_monetization_types: 'flatrate',
          ...(mode === 'week'
            ? {
                region: market,
                with_release_type: '4',
                'release_date.gte': day(-6),
                'release_date.lte': day(),
              }
            : {}),
        }
    const raw = await tmdbRequest('/discover/' + (tv ? 'tv' : 'movie'), { ...params, page })
    const items = normalize(raw.results, tv ? 'tv' : 'movie')
    return Response.json({
      items: calendar
        ? items
            .filter((m) => m.releaseDate && m.releaseDate >= start && m.releaseDate <= end)
            .sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate)))
        : items,
      pages: Math.min(500, raw.total_pages),
    })
  })
}
export async function POST(req: Request) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Sign in to save preferences', 401)
    const { market, subscriptions, genres } = z
      .object({
        market: region,
        subscriptions: z.array(provider).max(25),
        genres: z.array(z.string().max(40)).max(40).optional(),
      })
      .parse(await req.json())
    if (genres?.some((g) => !Object.values({ ...MOVIE_GENRES, ...TV_GENRES }).includes(g)))
      return fail('Invalid genre')
    const data = { region: market, subscriptions: [...new Set(subscriptions)], favoriteGenres: genres }
    await prisma.userPreferences.upsert({
      where: { userId },
      update: data,
      create: {
        ...data,
        userId,
        dislikedGenres: [],
        preferredLanguages: [],
        contentTypes: [],
        favoriteGenres: genres || [],
      },
    })
    return Response.json({ ok: true })
  })
}
