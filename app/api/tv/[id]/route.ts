import {visible} from '@/lib/access'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Interface for TMDB season data
interface TMDBSeason {
  id: number
  name: string
  season_number: number
  episode_count: number
  air_date: string | null
  poster_path: string | null
  overview: string
}

// Interface for TMDB spoken language data
interface SpokenLanguage {
  name: string
}

// Interface for TMDB network data
interface Network {
  name: string
}

const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_BASE_URL = 'https://api.tmdb.org/3'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: tvId } = await params

    if (!TMDB_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'TMDB API key not configured' },
        { status: 500 }
      )
    }

    // Fetch TV show details from TMDB with individual error handling
    const fetchWithRetry = async (url: string) => {
      const maxRetries = 3
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const response = await fetch(url, {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'FlickMate/1.0'
            },
            signal: AbortSignal.timeout(6000)
          })
          return response
        } catch (error) {
          console.error(`Fetch attempt ${attempt} failed for ${url}:`, error)
          if (attempt === maxRetries) throw error
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000))
        }
      }
      throw new Error('All retry attempts failed')
    }

    const [detailsResponse, creditsResponse, imagesResponse, videosResponse, externalIdsResponse] = await Promise.allSettled([
      fetchWithRetry(`${TMDB_BASE_URL}/tv/${tvId}?api_key=${TMDB_API_KEY}&language=en-US`),
      fetchWithRetry(`${TMDB_BASE_URL}/tv/${tvId}/credits?api_key=${TMDB_API_KEY}&language=en-US`),
      fetchWithRetry(`${TMDB_BASE_URL}/tv/${tvId}/images?api_key=${TMDB_API_KEY}`),
      fetchWithRetry(`${TMDB_BASE_URL}/tv/${tvId}/videos?api_key=${TMDB_API_KEY}&language=en-US`),
      fetchWithRetry(`${TMDB_BASE_URL}/tv/${tvId}/external_ids?api_key=${TMDB_API_KEY}`)
    ])

    // Handle the settled promises
    if (detailsResponse.status === 'rejected' || (detailsResponse.status === 'fulfilled' && !detailsResponse.value.ok)) {
      return NextResponse.json(
        { success: false, error: 'TV show not found' },
        { status: 404 }
      )
    }

    const details = detailsResponse.status === 'fulfilled' ? await detailsResponse.value.json() : null
    const credits = (creditsResponse.status === 'fulfilled' && creditsResponse.value.ok) 
      ? await creditsResponse.value.json() 
      : { cast: [], crew: [] }
    const images = (imagesResponse.status === 'fulfilled' && imagesResponse.value.ok) 
      ? await imagesResponse.value.json() 
      : { backdrops: [], posters: [] }
    const videos = (videosResponse.status === 'fulfilled' && videosResponse.value.ok) 
      ? await videosResponse.value.json() 
      : { results: [] }
    const externalIds = (externalIdsResponse.status === 'fulfilled' && externalIdsResponse.value.ok) 
      ? await externalIdsResponse.value.json() 
      : { imdb_id: null }

    // Fetch season details if available
    const seasonPromises = details.seasons?.slice(0, 5).map((season: TMDBSeason) =>
      fetch(`${TMDB_BASE_URL}/tv/${tvId}/season/${season.season_number}?api_key=${TMDB_API_KEY}&language=en-US`)
        .then(res => res.ok ? res.json() : null)
        .catch(() => null)
    ) || []

    const seasonsDetails = await Promise.all(seasonPromises)

    // Check if TV show exists in our database and get user ratings/reviews
    let dbTVShow = null
    try {
      dbTVShow = await prisma.tVShow.findUnique({
        where: { tmdbId: parseInt(tvId) },
        include: {
          ratings: {
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, username: true } } }
          },
          reviews: {where:visible,
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, username: true } } }
          }
        }
      })

      // Auto-save TV show to database if it doesn't exist
      if (!dbTVShow) {
        try {
          dbTVShow = await prisma.tVShow.upsert({
            where: { tmdbId: parseInt(tvId) },
            create: {
              tmdbId: parseInt(tvId),
              name: details.name,
              originalName: details.original_name,
              overview: details.overview || '',
              tagline: details.tagline,
              firstAirDate: details.first_air_date ? new Date(details.first_air_date) : null,
              lastAirDate: details.last_air_date ? new Date(details.last_air_date) : null,
              numberOfSeasons: details.number_of_seasons || 0,
              numberOfEpisodes: details.number_of_episodes || 0,
              episodeRunTime: details.episode_run_time || [],
              posterPath: details.poster_path,
              backdropPath: details.backdrop_path,
              type: details.type,
              languages: details.spoken_languages?.map((lang: SpokenLanguage) => lang.name) || [],
              countries: details.origin_country || [],
              networks: details.networks?.map((network: Network) => network.name) || [],
              popularity: details.popularity,
              ...(externalIds.imdb_id && { imdbId: externalIds.imdb_id })
            },
            update: {
              name: details.name,
              originalName: details.original_name,
              overview: details.overview || '',
              tagline: details.tagline,
              firstAirDate: details.first_air_date ? new Date(details.first_air_date) : null,
              lastAirDate: details.last_air_date ? new Date(details.last_air_date) : null,
              numberOfSeasons: details.number_of_seasons || 0,
              numberOfEpisodes: details.number_of_episodes || 0,
              episodeRunTime: details.episode_run_time || [],
              posterPath: details.poster_path,
              backdropPath: details.backdrop_path,
              type: details.type,
              languages: details.spoken_languages?.map((lang: SpokenLanguage) => lang.name) || [],
              countries: details.origin_country || [],
              networks: details.networks?.map((network: Network) => network.name) || [],
              popularity: details.popularity,
              ...(externalIds.imdb_id && { imdbId: externalIds.imdb_id })
            },
            include: {
              ratings: {
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: { user: { select: { name: true, username: true } } }
              },
              reviews: {where:visible,
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: { user: { select: { name: true, username: true } } }
              }
            }
          })
          console.log(`Auto-saved TV show "${details.name}" to database with TMDB ID: ${tvId}`)
        } catch (saveError) {
          console.log('Failed to auto-save TV show to database:', saveError)
          // Continue without database TV show if save fails
        }
      }
    } catch (error) {
      console.log('Database operation failed:', error)
    }

    // Transform the data to match our interface
    const tvShowData = {
      ...details,
      credits: credits,
      images: images,
      videos: videos,
      seasonsDetails: seasonsDetails.filter(Boolean),
      // Add image URLs
      posterUrl: details.poster_path 
        ? `https://image.tmdb.org/t/p/w500${details.poster_path}` 
        : null,
      backdropUrl: details.backdrop_path 
        ? `https://image.tmdb.org/t/p/w1280${details.backdrop_path}` 
        : null,
      logoUrl: images.logos?.[0]?.file_path
        ? `https://image.tmdb.org/t/p/w500${images.logos[0].file_path}`
        : null,
      
      // Database data
      userRatings: dbTVShow?.ratings || [],
      userReviews: dbTVShow?.reviews || [],
      inDatabase: !!dbTVShow
    }

    return NextResponse.json({
      success: true,
      data: tvShowData
    })

  } catch (error) {
    console.error('TV show details API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch TV show details',
        message:'Unable to load title details'
      },
      { status: 500 }
    )
  }
}