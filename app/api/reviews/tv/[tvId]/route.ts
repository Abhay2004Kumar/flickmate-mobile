import { titleReviews } from '@/lib/review-server'

export async function GET(request: Request, { params }: { params: Promise<{ tvId: string }> }) {
  return titleReviews(request, 'tv', (await params).tvId)
}
