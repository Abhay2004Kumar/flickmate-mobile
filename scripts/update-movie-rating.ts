// Script to update the averageRating for a movie in the database using TMDB data
// Usage: Run with `npx tsx scripts/update-movie-rating.ts <tmdbId>`

import { prisma } from '../lib/prisma'
import { tmdbMovies } from '../lib/tmdb'

async function main() {
  const tmdbId = parseInt(process.argv[2])
  if (!tmdbId) {
    console.error('Usage: npx tsx scripts/update-movie-rating.ts <tmdbId>')
    process.exit(1)
  }

  // Fetch movie details from TMDB
  const tmdbMovie = await tmdbMovies.getDetails(tmdbId)
  if (!tmdbMovie || typeof tmdbMovie.vote_average !== 'number') {
    console.error('Could not fetch movie details or rating from TMDB')
    process.exit(1)
  }

  // Update the movie in the database
  const updated = await prisma.movie.updateMany({
    where: { tmdbId },
    data: { averageRating: tmdbMovie.vote_average }
  })

  if (updated.count > 0) {
    console.log(`Successfully updated movie (tmdbId: ${tmdbId}) with rating: ${tmdbMovie.vote_average}`)
  } else {
    console.error('No movie found with that tmdbId in the database.')
  }

  await prisma.$disconnect()
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
