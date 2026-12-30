export type MediaType = 'movie' | 'tv'

export interface NormalizedMedia {
  id: number
  mediaType: MediaType
  title: string
  overview: string
  posterPath: string | null
  backdropPath: string | null
  posterUrl: string | null
  backdropUrl: string | null
  releaseDate: string | null
  year: number | null
  voteAverage: number
  genreIds: number[]
}
