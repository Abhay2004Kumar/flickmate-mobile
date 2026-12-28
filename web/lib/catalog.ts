import type { MediaType, NormalizedMedia } from './media'
import { MOVIE_GENRES, TV_GENRES } from './genres'

export type Provider = { provider_id: number; provider_name: string; logo_path: string }
export type Credit = {
  id: number
  name: string
  profile_path: string | null
  character?: string
  job?: string
}
export type SeasonInfo = {
  id: number
  name: string
  episode_count: number
  poster_path: string | null
  air_date: string
}
export type Feature = NormalizedMedia & {
  runtime?: number
  tagline?: string
  certificate?: string
  warnings?: string[]
  trailer?: string
  providers: Provider[]
  watchLink?: string
  rent: Provider[]
  genres: string[]
  logo?: string
  cast: Credit[]
  crew: Credit[]
  similar: NormalizedMedia[]
  seasons?: number
  episodes?: number
  seasonList?: SeasonInfo[]
  networks?: string[]
  budget?: number
  revenue?: number
  languages: string[]
  countries: string[]
  status?: string
  region: string
  digitalDate?: string
  theatricalDate?: string
}
export const linkFor = (m: Pick<NormalizedMedia, 'id' | 'mediaType'>) =>
  '/' + (m.mediaType === 'movie' ? 'movies' : 'tv') + '/' + m.id
export const keyFor = (m: { mediaType: MediaType; id: number }) => m.mediaType + ':' + m.id
export const genresFor = (m: NormalizedMedia) =>
  m.genreIds.map((i) => (m.mediaType === 'movie' ? MOVIE_GENRES : TV_GENRES)[i]).filter(Boolean)
export const duration = (n?: number) =>
  n
    ? [Math.floor(n / 60) ? Math.floor(n / 60) + 'h' : '', n % 60 ? (n % 60) + 'm' : '']
        .filter(Boolean)
        .join(' ')
    : ''
export const territories: Record<string, string> = {
  IN: 'India',
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
  FR: 'France',
  ES: 'Spain',
  IT: 'Italy',
  JP: 'Japan',
  BR: 'Brazil',
}
// TMDB groups action/adventure and sci-fi/fantasy together for series.
export const animeGenres = [
  { name: 'Action', movie: 28, tv: 10759 },
  { name: 'Adventure', movie: 12, tv: 10759 },
  { name: 'Comedy', movie: 35, tv: 35 },
  { name: 'Crime', movie: 80, tv: 80 },
  { name: 'Drama', movie: 18, tv: 18 },
  { name: 'Family', movie: 10751, tv: 10751 },
  { name: 'Fantasy', movie: 14, tv: 10765 },
  { name: 'Mystery', movie: 9648, tv: 9648 },
  { name: 'Sci-Fi', movie: 878, tv: 10765 },
]
export const shelves: Record<string, string> = {
  week: 'Trending This Week',
  india: 'Popular in India',
  top: 'Top Rated Movies',
  new: 'New Releases',
  gems: 'Hidden Gems',
  tv: 'Popular TV Shows',
  anime: 'Anime',
  soon: 'Upcoming Releases',
  picks: 'FlickMate Recommends',
}
export async function request<T>(url: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const res = await fetch(url, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  const json = await res.json()
  if (!res.ok) throw Error(json.error || 'Please try again')
  return json
}
