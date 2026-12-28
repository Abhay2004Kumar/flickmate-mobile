import { z } from 'zod'
import { states, setStatus } from '@/lib/library'
import { viewer, guarded, mediaKey, fail } from '@/lib/access'
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return guarded(async () => {
    const userId = await viewer()
    if (!userId) return fail('Unauthorized', 401)
    const { id } = await params,
      query = new URL(req.url).searchParams
    const { watched, state, type } = z
      .object({
        watched: z.boolean().optional(),
        state: z.enum(states).optional(),
        type: z.enum(['movie', 'tv']).optional(),
      })
      .parse(await req.json())
    if (!state && watched === undefined) return fail('Choose a status')
    const key = mediaKey.parse(
      (type || (query.has('tvShowId') ? 'tv' : 'movie')) +
        ':' +
        (query.get('movieId') || query.get('tvShowId') || id),
    )
    await setStatus(userId, key, state || (watched ? 'watched' : 'want'))
    return Response.json({ success: true })
  })
}
