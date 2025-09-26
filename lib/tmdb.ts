// TMDB API Configuration and Helper Functions
const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p'

// Image size options
export const IMAGE_SIZES = {
  poster: {
    small: 'w200',
    medium: 'w300',
    large: 'w500',
    xlarge: 'w780',
    original: 'original'
  },
  backdrop: {
    small: 'w300',
    medium: 'w780',
    large: 'w1280',
    original: 'original'
  },
  profile: {
    small: 'w45',
    medium: 'w185',
    large: 'h632',
    original: 'original'
  }
}

// Helper function to build image URLs
export const getImageUrl = (path: string, type: 'poster' | 'backdrop' | 'profile' = 'poster', size: string = 'medium'): string => {
  if (!path) return ''
  const sizeConfig = IMAGE_SIZES[type]
  const imageSize = sizeConfig[size as keyof typeof sizeConfig] || sizeConfig.medium
  return `${TMDB_IMAGE_BASE_URL}/${imageSize}${path}`
}

// Type definitions for API parameters
type TMDBParams = Record<string, string | number | boolean | undefined>

// Generic API request function
export const tmdbRequest = async (endpoint: string, params?: TMDBParams) => {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB API key is not configured')
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`)
  
  // Add API key to all requests
  url.searchParams.append('api_key', TMDB_API_KEY)
  
  // Add additional parameters
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value))
      }
    })
  }

  // Retry logic for network errors
  const maxRetries = 3
  let lastError: Error | null = null
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url.toString(), {
        // Add timeout and other options for better reliability
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'FlickMate/1.0'
        },
        // 10 second timeout
        signal: AbortSignal.timeout(10000)
      })
      
      if (!response.ok) {
        throw new Error(`TMDB API error: ${response.status} ${response.statusText}`)
      }
      
      return await response.json()
    } catch (error) {
      lastError = error as Error
      console.error(`TMDB API request failed (attempt ${attempt}/${maxRetries}):`, error)
      
      // If it's not the last attempt and it's a network error, wait and retry
      if (attempt < maxRetries && (
        (error as Error).message.includes('fetch failed') ||
        (error as Error).message.includes('ECONNRESET') ||
        (error as Error).message.includes('ETIMEDOUT') ||
        (error as Error).message.includes('ENOTFOUND')
      )) {
        // Wait with exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000
        console.log(`Retrying in ${delay}ms...`)
        await new Promise(resolve => setTimeout(resolve, delay))
        continue
      }
      
      // For other errors or last attempt, throw immediately
      throw error
    }
  }
  
  throw lastError || new Error('All retry attempts failed')
}

// Movies API functions
export const tmdbMovies = {
  // Get popular movies
  getPopular: (page: number = 1) =>
    tmdbRequest('/movie/popular', { page }),
  
  // Get now playing movies
  getNowPlaying: (page: number = 1) =>
    tmdbRequest('/movie/now_playing', { page }),
  
  // Get top rated movies
  getTopRated: (page: number = 1) =>
    tmdbRequest('/movie/top_rated', { page }),
  
  // Get upcoming movies
  getUpcoming: (page: number = 1) =>
    tmdbRequest('/movie/upcoming', { page }),
  
  // Get movie details
  getDetails: (movieId: number, appendToResponse?: string[]) =>
    tmdbRequest(`/movie/${movieId}`, {
      append_to_response: appendToResponse?.join(',')
    }),
  
  // Search movies
  search: (query: string, page: number = 1) =>
    tmdbRequest('/search/movie', { query, page }),
  
  // Get movie credits
  getCredits: (movieId: number) =>
    tmdbRequest(`/movie/${movieId}/credits`),
  
  // Get movie videos (trailers, etc.)
  getVideos: (movieId: number) =>
    tmdbRequest(`/movie/${movieId}/videos`),
  
  // Get movie images
  getImages: (movieId: number) =>
    tmdbRequest(`/movie/${movieId}/images`),
  
  // Get similar movies
  getSimilar: (movieId: number, page: number = 1) =>
    tmdbRequest(`/movie/${movieId}/similar`, { page }),
  
  // Get movie recommendations
  getRecommendations: (movieId: number, page: number = 1) =>
    tmdbRequest(`/movie/${movieId}/recommendations`, { page }),
  
  // Discover movies with filters
  discover: (filters: {
    page?: number
    sortBy?: string
    year?: number
    genreIds?: number[]
    minRating?: number
    maxRating?: number
    minReleaseDate?: string
    maxReleaseDate?: string
    withPeople?: number[]
    withCompanies?: number[]
    withKeywords?: number[]
  } = {}) => {
    const params: TMDBParams = {
      page: filters.page || 1,
      sort_by: filters.sortBy || 'popularity.desc'
    }
    
    if (filters.year) params.year = filters.year
    if (filters.genreIds?.length) params.with_genres = filters.genreIds.join(',')
    if (filters.minRating) params['vote_average.gte'] = filters.minRating
    if (filters.maxRating) params['vote_average.lte'] = filters.maxRating
    if (filters.minReleaseDate) params['release_date.gte'] = filters.minReleaseDate
    if (filters.maxReleaseDate) params['release_date.lte'] = filters.maxReleaseDate
    if (filters.withPeople?.length) params.with_people = filters.withPeople.join(',')
    if (filters.withCompanies?.length) params.with_companies = filters.withCompanies.join(',')
    if (filters.withKeywords?.length) params.with_keywords = filters.withKeywords.join(',')
    
    return tmdbRequest('/discover/movie', params)
  }
}

// TV Shows API functions
export const tmdbTV = {
  // Get popular TV shows
  getPopular: (page: number = 1) =>
    tmdbRequest('/tv/popular', { page }),
  
  // Get airing today
  getAiringToday: (page: number = 1) =>
    tmdbRequest('/tv/airing_today', { page }),
  
  // Get on the air
  getOnTheAir: (page: number = 1) =>
    tmdbRequest('/tv/on_the_air', { page }),
  
  // Get top rated TV shows
  getTopRated: (page: number = 1) =>
    tmdbRequest('/tv/top_rated', { page }),
  
  // Get TV show details
  getDetails: (tvId: number, appendToResponse?: string[]) =>
    tmdbRequest(`/tv/${tvId}`, {
      append_to_response: appendToResponse?.join(',')
    }),
  
  // Search TV shows
  search: (query: string, page: number = 1) =>
    tmdbRequest('/search/tv', { query, page }),
  
  // Get TV show credits
  getCredits: (tvId: number) =>
    tmdbRequest(`/tv/${tvId}/credits`),
  
  // Get season details
  getSeason: (tvId: number, seasonNumber: number) =>
    tmdbRequest(`/tv/${tvId}/season/${seasonNumber}`),
  
  // Get episode details
  getEpisode: (tvId: number, seasonNumber: number, episodeNumber: number) =>
    tmdbRequest(`/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}`),
  
  // Get TV show videos
  getVideos: (tvId: number) =>
    tmdbRequest(`/tv/${tvId}/videos`),
  
  // Get TV show images
  getImages: (tvId: number) =>
    tmdbRequest(`/tv/${tvId}/images`),
  
  // Get similar TV shows
  getSimilar: (tvId: number, page: number = 1) =>
    tmdbRequest(`/tv/${tvId}/similar`, { page }),
  
  // Get TV show recommendations
  getRecommendations: (tvId: number, page: number = 1) =>
    tmdbRequest(`/tv/${tvId}/recommendations`, { page }),
  
  // Discover TV shows with filters
  discover: (filters: {
    page?: number
    sortBy?: string
    firstAirDateYear?: number
    genreIds?: number[]
    minRating?: number
    maxRating?: number
    minFirstAirDate?: string
    maxFirstAirDate?: string
    withNetworks?: number[]
    withCompanies?: number[]
  } = {}) => {
    const params: TMDBParams = {
      page: filters.page || 1,
      sort_by: filters.sortBy || 'popularity.desc'
    }
    
    if (filters.firstAirDateYear) params.first_air_date_year = filters.firstAirDateYear
    if (filters.genreIds?.length) params.with_genres = filters.genreIds.join(',')
    if (filters.minRating) params['vote_average.gte'] = filters.minRating
    if (filters.maxRating) params['vote_average.lte'] = filters.maxRating
    if (filters.minFirstAirDate) params['first_air_date.gte'] = filters.minFirstAirDate
    if (filters.maxFirstAirDate) params['first_air_date.lte'] = filters.maxFirstAirDate
    if (filters.withNetworks?.length) params.with_networks = filters.withNetworks.join(',')
    if (filters.withCompanies?.length) params.with_companies = filters.withCompanies.join(',')
    
    return tmdbRequest('/discover/tv', params)
  }
}

// People API functions
export const tmdbPeople = {
  // Get popular people
  getPopular: (page: number = 1) =>
    tmdbRequest('/person/popular', { page }),
  
  // Get person details
  getDetails: (personId: number, appendToResponse?: string[]) =>
    tmdbRequest(`/person/${personId}`, {
      append_to_response: appendToResponse?.join(',')
    }),
  
  // Search people
  search: (query: string, page: number = 1) =>
    tmdbRequest('/search/person', { query, page }),
  
  // Get person movie credits
  getMovieCredits: (personId: number) =>
    tmdbRequest(`/person/${personId}/movie_credits`),
  
  // Get person TV credits
  getTVCredits: (personId: number) =>
    tmdbRequest(`/person/${personId}/tv_credits`),
  
  // Get person combined credits
  getCombinedCredits: (personId: number) =>
    tmdbRequest(`/person/${personId}/combined_credits`),
  
  // Get person images
  getImages: (personId: number) =>
    tmdbRequest(`/person/${personId}/images`)
}

// General/Multi search
export const tmdbSearch = {
  // Multi search (movies, TV, people)
  multi: (query: string, page: number = 1) =>
    tmdbRequest('/search/multi', { query, page }),
  
  // Search collections
  collections: (query: string, page: number = 1) =>
    tmdbRequest('/search/collection', { query, page }),
  
  // Search companies
  companies: (query: string, page: number = 1) =>
    tmdbRequest('/search/company', { query, page }),
  
  // Search keywords
  keywords: (query: string, page: number = 1) =>
    tmdbRequest('/search/keyword', { query, page })
}

// Configuration and Genres
export const tmdbConfig = {
  // Get configuration
  getConfiguration: () =>
    tmdbRequest('/configuration'),
  
  // Get movie genres
  getMovieGenres: () =>
    tmdbRequest('/genre/movie/list'),
  
  // Get TV genres
  getTVGenres: () =>
    tmdbRequest('/genre/tv/list'),
  
  // Get countries
  getCountries: () =>
    tmdbRequest('/configuration/countries'),
  
  // Get languages
  getLanguages: () =>
    tmdbRequest('/configuration/languages'),
  
  // Get timezones
  getTimezones: () =>
    tmdbRequest('/configuration/timezones')
}

// Trending
export const tmdbTrending = {
  // Get trending (all, movie, tv, person)
  get: (mediaType: 'all' | 'movie' | 'tv' | 'person' = 'all', timeWindow: 'day' | 'week' = 'day') =>
    tmdbRequest(`/trending/${mediaType}/${timeWindow}`)
}

const tmdbApi = {
  movies: tmdbMovies,
  tv: tmdbTV,
  people: tmdbPeople,
  search: tmdbSearch,
  config: tmdbConfig,
  trending: tmdbTrending,
  getImageUrl,
  IMAGE_SIZES
}

export default tmdbApi