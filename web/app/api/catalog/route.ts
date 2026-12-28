import { z } from 'zod'
import { animeShelf, shelf, getFeature } from '@/lib/catalog-server'
import { animeGenres, shelves, territories } from '@/lib/catalog'
import { tmdbRequest } from '@/lib/tmdb'
const params = z.object({
  name: z.string(),
  type: z.enum(['movie', 'tv']).optional(),
  id: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  region: z
    .string()
    .refine((x) => Object.hasOwn(territories, x))
    .default('IN'),
})
const animeParams = params
  .extend({
    q: z.string().trim().max(120).optional(),
    genre: z
      .string()
      .refine((value) => animeGenres.some((g) => g.name === value))
      .optional(),
    year: z.coerce
      .number()
      .int()
      .min(1900)
      .max(new Date().getUTCFullYear() + 1)
      .optional(),
  })
  .refine((value) => !value.q || value.page <= 250)
export async function GET(req: Request) {
  const filters = Object.fromEntries(new URL(req.url).searchParams)
  const query = (filters.name === 'anime' ? animeParams : params).safeParse(filters)
  if (!query.success) return Response.json({ error: 'Invalid filters' }, { status: 400 })
  const { name, type, id, region, page } = query.data
  try {
    if (name === 'anime') return Response.json(await animeShelf(query.data))
    if (name === 'title' && type && id) return Response.json(await getFeature(type, id, region))
    if (name === 'providers')
      return Response.json(
        (await tmdbRequest('/watch/providers/' + (type || 'movie'), { watch_region: region })).results,
      )
    if (Object.hasOwn(shelves, name)) return Response.json(await shelf(name, page, type, region))
    return Response.json({ error: 'Unknown section' }, { status: 400 })
  } catch {
    return Response.json({ error: 'The catalog is temporarily unavailable.' }, { status: 503 })
  }
}
