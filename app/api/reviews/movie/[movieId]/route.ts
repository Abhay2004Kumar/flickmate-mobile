import { titleReviews } from '@/lib/review-server'

export async function GET(request: Request, { params }: { params: Promise<{ movieId: string }> }) {
  return titleReviews(request, 'movie', (await params).movieId)
}
