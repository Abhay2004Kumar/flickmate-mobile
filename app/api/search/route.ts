import { NextRequest, NextResponse } from 'next/server'
import { tmdbSearch } from '@/lib/tmdb'
import { getImageUrl } from '@/lib/tmdb'

// Search result interfaces
interface SearchItem {
  id: number
  media_type?: string
  genre_ids?: number[]
  release_date?: string
  first_air_date?: string
  title?: string
  name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  vote_average?: number
  vote_count?: number
  profile_path?: string | null
  known_for_department?: string
  popularity?: number
  known_for?: SearchItem[]
  adult?: boolean
  original_title?: string
  original_name?: string
  origin_country?: string[]
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || searchParams.get('query')
    const page = parseInt(searchParams.get('page') || '1')
    const type = searchParams.get('type') || 'multi' // multi, movie, tv, person
    
    // Advanced filters
    const genre = searchParams.get('genre')
    const yearMin = searchParams.get('year_min')
    const yearMax = searchParams.get('year_max')
    const ratingMin = searchParams.get('rating_min')
    const ratingMax = searchParams.get('rating_max')
    const sortBy = searchParams.get('sort_by') || 'popularity.desc'

    if (!query || query.length>160 || !Number.isInteger(page) || page<1 || page>500 || query.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Query parameter is required' },
        { status: 400 }
      )
    }

    let data
    
    switch (type) {
      case 'movie':
        const { tmdbMovies } = await import('@/lib/tmdb')
        data = await tmdbMovies.search(query, page)
        break
      case 'tv':
        const { tmdbTV } = await import('@/lib/tmdb')
        data = await tmdbTV.search(query, page)
        break
      case 'person':
        const { tmdbPeople } = await import('@/lib/tmdb')
        data = await tmdbPeople.search(query, page)
        break
      case 'multi':
      default:
        data = await tmdbSearch.multi(query, page)
    }

    // Apply filters to results
    let filteredResults = data.results || []
    
    if (filteredResults.length > 0) {
      // Filter by genre
      if (genre && type !== 'person') {
        filteredResults = filteredResults.filter((item: SearchItem) => 
          item.genre_ids && item.genre_ids.includes(parseInt(genre))
        )
      }
      
      // Filter by year range
      if ((yearMin || yearMax) && type !== 'person') {
        filteredResults = filteredResults.filter((item: SearchItem) => {
          const releaseYear = item.release_date 
            ? new Date(item.release_date).getFullYear()
            : item.first_air_date 
            ? new Date(item.first_air_date).getFullYear()
            : null
          
          if (!releaseYear) return false
          
          const minYear = yearMin ? parseInt(yearMin) : 1900
          const maxYear = yearMax ? parseInt(yearMax) : new Date().getFullYear()
          
          return releaseYear >= minYear && releaseYear <= maxYear
        })
      }
      
      // Filter by rating range
      if ((ratingMin || ratingMax) && type !== 'person') {
        filteredResults = filteredResults.filter((item: SearchItem) => {
          const rating = item.vote_average || 0
          const minRating = ratingMin ? parseFloat(ratingMin) : 0
          const maxRating = ratingMax ? parseFloat(ratingMax) : 10
          
          return rating >= minRating && rating <= maxRating
        })
      }
      
      // Sort results
      if (sortBy && type !== 'person') {
        filteredResults.sort((a: SearchItem, b: SearchItem) => {
          const [field, order] = sortBy.split('.')
            if(field==='popularity' && order==='desc'){
              const term=query.trim().toLowerCase()
              const relevance=(item:SearchItem)=>{const title=(item.title||item.name||'').toLowerCase();return title===term?2:title.startsWith(term)?1:0}
              const delta=relevance(b)-relevance(a)
              if(delta)return delta
            }
          
          let aValue, bValue
          
          switch (field) {
            case 'popularity':
              aValue = a.popularity || 0
              bValue = b.popularity || 0
              break
            case 'vote_average':
              aValue = a.vote_average || 0
              bValue = b.vote_average || 0
              break
            case 'release_date':
              aValue = new Date(a.release_date || a.first_air_date || '1900-01-01').getTime()
              bValue = new Date(b.release_date || b.first_air_date || '1900-01-01').getTime()
              break
            default:
              return 0
          }
          
          return order === 'desc' ? bValue - aValue : aValue - bValue
        })
      }
    }

    // Transform results based on media type
    const transformedResults = filteredResults?.map((item: SearchItem) => {
      const baseItem = {
        id: item.id,
        tmdbId: item.id,
        media_type: item.media_type || type,
        popularity: item.popularity || 0,
        adult: item.adult || false
      }

      // Handle different media types
      switch (item.media_type || type) {
        case 'movie':
          return {
            ...baseItem,
            title: item.title,
            originalTitle: item.original_title,
            overview: item.overview,
            release_date: item.release_date,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            posterUrl: item.poster_path ? getImageUrl(item.poster_path, 'poster', 'medium') : null,
            backdropUrl: item.backdrop_path ? getImageUrl(item.backdrop_path, 'backdrop', 'medium') : null,
            vote_average: item.vote_average || 0,
            vote_count: item.vote_count || 0,
            genre_ids: item.genre_ids || []
          }
        
        case 'tv':
          return {
            ...baseItem,
            name: item.name,
            originalName: item.original_name,
            overview: item.overview,
            first_air_date: item.first_air_date,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            posterUrl: item.poster_path ? getImageUrl(item.poster_path, 'poster', 'medium') : null,
            backdropUrl: item.backdrop_path ? getImageUrl(item.backdrop_path, 'backdrop', 'medium') : null,
            vote_average: item.vote_average || 0,
            vote_count: item.vote_count || 0,
            genre_ids: item.genre_ids || [],
            origin_country: item.origin_country || []
          }
        
        case 'person':
          return {
            ...baseItem,
            name: item.name,
            profile_path: item.profile_path,
            profileUrl: item.profile_path ? getImageUrl(item.profile_path, 'profile', 'medium') : null,
            known_for_department: item.known_for_department,
            known_for: item.known_for?.slice(0, 3)?.map((knownItem: SearchItem) => ({
              id: knownItem.id,
              media_type: knownItem.media_type,
              title: knownItem.title || knownItem.name,
              poster_path: knownItem.poster_path,
              posterUrl: knownItem.poster_path ? getImageUrl(knownItem.poster_path, 'poster', 'small') : null,
              release_date: knownItem.release_date || knownItem.first_air_date
            })) || []
          }
        
        default:
          return baseItem
      }
    }) || []

    return NextResponse.json({
      success: true,
      data: {
        results: transformedResults,
        query,
        page: data.page,
        total_pages: data.total_pages,
        total_results: filteredResults.length,
        original_total: data.total_results
      }
    })

  } catch (error) {
    console.error('Search API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Search failed',
        message: 'Catalog unavailable'
      },
      { status: 500 }
    )
  }
}