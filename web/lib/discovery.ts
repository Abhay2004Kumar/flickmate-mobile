import { z } from 'zod'
import { MOVIE_GENRES, TV_GENRES } from './genres'
import { territories } from './catalog'
export const moods = {
  Happy: [35, 10751],
  Sad: [18],
  Excited: [28, 10759],
  Relaxed: [35, 16],
  Adventurous: [12, 10759],
  Romantic: [10749, 18],
  Thrilled: [53, 80, 9648],
  Nostalgic: [18, 35],
  Curious: [99, 9648, 878],
}
export const genreList = { ...MOVIE_GENRES, ...TV_GENRES }
const code = z.string().regex(/^[A-Z]{2}$/)
export const criteria = z.object({
  type: z.enum(['movie', 'tv']).optional(),
  genre: z.coerce
    .number()
    .int()
    .refine((n) => n in genreList)
    .optional(),
  country: code.optional(),
  language: z
    .string()
    .regex(/^[a-z]{2}$/)
    .optional(),
  year: z.coerce.number().int().min(1880).max(2100).optional(),
  runtime: z.coerce.number().int().min(1).max(600).optional(),
  rating: z.coerce.number().min(0).max(10).optional(),
  provider: z.coerce.number().int().positive().optional(),
  certificate: z.string().max(15).optional(),
  similar: z.string().trim().min(1).max(100).optional(),
  hidden: z.boolean().optional(),
  gentler: z.boolean().optional(),
  psychological: z.boolean().optional(),
  beforeYear: z.number().int().min(1880).max(2100).optional(),
})
export type Criteria = z.infer<typeof criteria>
export const discoveryInput = z.object({
  history: z.array(z.string().max(400)).max(8).default([]),
  moods: z
    .array(z.enum(Object.keys(moods) as (keyof typeof moods)[]))
    .max(9)
    .default([]),
  filters: criteria.default({}),
  region: code.refine((v) => Object.hasOwn(territories, v)).default('IN'),
  page: z.number().int().min(1).max(500).default(1),
  currentMood: z.string().max(32).optional(),
  specificRequest: z.string().max(400).optional(),
  convertToSearchQuery: z.boolean().optional(),
  userPreferences: z
    .object({
      favoriteGenres: z.array(z.string().max(40)).max(30).optional(),
      favoriteActors: z.array(z.string().max(80)).max(6).optional(),
      favoriteDirectors: z.array(z.string().max(80)).max(6).optional(),
      preferredDecades: z.array(z.string().max(10)).max(10).optional(),
    })
    .optional(),
})
export function parseLocal(text: string): Criteria {
  const f: Criteria = {}
  for (const line of text.split('\n')) {
    const hit = Object.entries(genreList).find(([, name]) => line.toLowerCase().includes(name.toLowerCase()))
    if (hit) f.genre = +hit[0]
    if (/sci[- ]?fi/i.test(line)) f.genre = 878
    if (/family/i.test(line)) f.genre = 10751
    if (/india/i.test(line)) f.country = 'IN'
    if (/hindi/i.test(line)) f.language = 'hi'
    if (/psychological/i.test(line)) {
      f.psychological = true
      f.genre ??= 53
    }
    if (/less violent|gentler|no violence/i.test(line)) f.gentler = true
    if (/underrated|hidden gem/i.test(line)) f.hidden = true
    if (/\b(series|tv|show)\b/i.test(line)) f.type = 'tv'
    const runtime = line.match(/(under|less than|max|within) (\d+|two|one) (hours?|h|min)/i)
    if (runtime)
      f.runtime =
        (Number(runtime[2]) || (runtime[2] === 'two' ? 2 : 1)) * (runtime[3].startsWith('h') ? 60 : 1) -
        (/under|less/i.test(runtime[1]) ? 1 : 0)
    const similar = line.match(/(?:similar to|like) (.{1,100}?)[?.!]*$/i)
    if (similar) f.similar = similar[1]
  }
  return f
}
