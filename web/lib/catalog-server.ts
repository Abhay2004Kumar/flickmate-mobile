import { tmdbRequest } from './tmdb'
import { normalizeTrendingItem, type TrendingApiItem, type MediaType, type NormalizedMedia } from './media'
import { animeGenres, type Feature, type Credit, type Provider } from './catalog'

type Result = TrendingApiItem & { adult?: boolean }
export function normalize(items: Result[], type?: MediaType) {
  return items
    .filter((item) => !item.adult)
    .map((item) => normalizeTrendingItem({ ...item, media_type: type || item.media_type }))
    .filter((item): item is NormalizedMedia => !!item)
}
type Release = { certification: string; descriptors?: string[]; release_date: string; type: number }
type Details = Result & {
  genres: { id: number; name: string }[]
  runtime?: number
  episode_run_time?: number[]
  tagline: string
  seasons?: Feature['seasonList']
  networks?: { name: string }[]
  budget?: number
  revenue?: number
  number_of_seasons?: number
  number_of_episodes?: number
  status: string
  spoken_languages: { english_name: string }[]
  production_countries: { name: string }[]
  'watch/providers'?: { results: Record<string, { flatrate?: Provider[]; rent?: Provider[]; link?: string }> }
  videos?: { results: { key: string; site: string; type: string; official: boolean }[] }
  credits?: { cast: Credit[]; crew: Credit[] }
  created_by?: Credit[]
  images?: { logos: { file_path: string; iso_639_1: string }[]; backdrops: { file_path: string }[] }
  recommendations?: { results: Result[] }
  similar?: { results: Result[] }
  release_dates?: { results: { iso_3166_1: string; release_dates: Release[] }[] }
  content_ratings?: { results: { iso_3166_1: string; rating: string; descriptors?: string[] }[] }
}
export async function getFeature(type: MediaType, id: number, region = 'IN', full = true): Promise<Feature> {
  const fields = type === 'movie' ? 'release_dates' : 'content_ratings'
  const data: Details = await tmdbRequest('/' + type + '/' + id, {
    append_to_response:
      fields + ',watch/providers' + (full ? ',images,videos,credits,recommendations,similar' : ''),
    include_image_language: 'en,null',
  })
  const media = normalizeTrendingItem({ ...data, genre_ids: data.genres.map((g) => g.id), media_type: type })
  if (!media || data.adult) throw Error('Title unavailable')
  const availability = data['watch/providers']?.results[region]
  const releases = (code: string) =>
    data.release_dates?.results.find((r) => r.iso_3166_1 === code)?.release_dates || []
  const rating = (code: string) => data.content_ratings?.results.find((r) => r.iso_3166_1 === code)
  const classification = (code: string) =>
    releases(code).find((r) => r.certification)?.certification || rating(code)?.rating
  const certRegion = classification(region) ? region : 'US'
  const cert = classification(certRegion)
  const trailers =
    data.videos?.results.filter(
      (v) => v.site === 'YouTube' && v.type === 'Trailer' && /^[\w-]{11}$/.test(v.key),
    ) || []
  const crew = [
    ...(data.created_by || []).map((c) => ({ ...c, job: 'Creator' })),
    ...(data.credits?.crew || []).filter((c) =>
      ['Director', 'Screenplay', 'Original Music Composer', 'Director of Photography', 'Writer'].includes(
        c.job || '',
      ),
    ),
  ]
  const related = normalize(
    [...(data.recommendations?.results || []), ...(data.similar?.results || [])],
    type,
  )
  const alt = '/87IVlclAfWL6mdicU1DDuxdwXwe.jpg'
  const art =
    id === 693134 && type === 'movie' && data.images?.backdrops.some((p) => p.file_path === alt)
      ? 'https://image.tmdb.org/t/p/original' + alt
      : media.backdropUrl
  return {
    ...media,
    backdropUrl: art,
    region,
    tagline: data.tagline,
    runtime: data.runtime || data.episode_run_time?.[0],
    genres: data.genres.map((g) => g.name),
    certificate: cert ? (certRegion === region ? cert : cert + ' · ' + certRegion) : undefined,
    warnings: [
      ...new Set([
        ...releases(certRegion).flatMap((r) => r.descriptors || []),
        ...(rating(certRegion)?.descriptors || []),
      ]),
    ],
    trailer: (trailers.find((v) => v.official) || trailers[0])?.key,
    providers: availability?.flatrate || [],
    rent: availability?.rent || [],
    watchLink: availability?.link,
    logo: data.images?.logos.find((l) => l.iso_639_1 === 'en')?.file_path,
    cast: data.credits?.cast.slice(0, 14) || [],
    crew: crew.slice(0, 8),
    similar: [...new Map(related.filter((m) => m.id !== id).map((m) => [m.id, m])).values()].slice(0, 18),
    seasonList: data.seasons,
    networks: data.networks?.map((n) => n.name),
    budget: data.budget,
    revenue: data.revenue,
    seasons: data.number_of_seasons,
    episodes: data.number_of_episodes,
    status: data.status,
    languages: data.spoken_languages.map((l) => l.english_name),
    countries: data.production_countries.map((c) => c.name),
    digitalDate: releases(region)
      .find((r) => r.type === 4)
      ?.release_date.slice(0, 10),
    theatricalDate: releases(region)
      .find((r) => r.type === 3 || r.type === 2)
      ?.release_date.slice(0, 10),
  }
}
export function day(offset = 0) {
  return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
}
type AnimeFilters = { page: number; type?: MediaType; q?: string; genre?: string; year?: number }
export async function animeShelf({ page, type, q, genre, year }: AnimeFilters) {
  const selected = animeGenres.find((g) => g.name === genre)
  const types: MediaType[] = type ? [type] : ['tv', 'movie']
  // Search results can include live action. Scan two source pages per format for each search page.
  const span = q ? 2 : 1
  const first = (page - 1) * span + 1
  const groups = await Promise.all(
    types.map(async (kind) => {
      const genreId = selected?.[kind]
      const params = {
        include_adult: false,
        [kind === 'movie' ? 'primary_release_year' : 'first_air_date_year']: year,
        ...(q
          ? { query: q }
          : { with_genres: genreId ? '16,' + genreId : '16', with_original_language: 'ja' }),
      }
      const path = (q ? '/search/' : '/discover/') + kind
      const data = await tmdbRequest(path, { ...params, page: first })
      const last = Math.min(500, data.total_pages)
      const rows: (Result & { original_language?: string })[] = data.results
      if (span === 2 && first < last) {
        const next = await tmdbRequest(path, { ...params, page: first + 1 })
        rows.push(...next.results)
      }
      const items = normalize(
        rows.filter((r) => r.original_language === 'ja' && r.genre_ids?.includes(16)),
        kind,
      ).filter((m) => (!genreId || m.genreIds.includes(genreId)) && (!year || m.year === year))
      return { items, pages: Math.ceil(last / span) }
    }),
  )
  // Interleave the source rankings while keeping movie and series IDs distinct.
  const unique = new Map<string, NormalizedMedia>()
  const size = Math.max(...groups.map((g) => g.items.length))
  for (let i = 0; i < size; i++)
    for (const group of groups) {
      const item = group.items[i]
      if (item) unique.set(item.mediaType + ':' + item.id, item)
    }
  return { items: [...unique.values()], pages: Math.max(1, ...groups.map((g) => g.pages)) }
}
export async function shelf(name: string, page = 1, type?: MediaType, region = 'IN') {
  const movie = '/discover/movie'
  const routes: Record<string, [string, Record<string, string | number>, MediaType?]> = {
    week: ['/trending/' + (type || 'all') + '/week', {}, type],
    india: [movie, { with_origin_country: 'IN', 'primary_release_date.lte': day() }, 'movie'],
    top: ['/movie/top_rated', {}, 'movie'],
    new: [movie, { 'primary_release_date.gte': day(-40), 'primary_release_date.lte': day() }, 'movie'],
    gems: [movie, { 'vote_count.gte': 100, 'vote_count.lte': 850, 'vote_average.gte': 7.3 }, 'movie'],
    tv: ['/tv/popular', {}, 'tv'],
    soon: [
      movie,
      { region, with_release_type: '2|3', 'release_date.gte': day(1), 'release_date.lte': day(120) },
      'movie',
    ],
    picks: [
      movie,
      {
        'vote_count.gte': 1200,
        'vote_average.gte': 7.6,
        sort_by: 'vote_average.desc',
        'primary_release_date.gte': day(-1825),
      },
      'movie',
    ],
  }
  const [path, params, kind] = routes[name]
  const data = await tmdbRequest(path, { page, ...params })
  return { items: normalize(data.results, kind), pages: Math.min(data.total_pages, 500) }
}
