import { z } from 'zod'
import { structured } from '@/lib/gemini'
import { getFeature } from '@/lib/catalog-server'
import { duration } from '@/lib/catalog'
const tones = {
  reflective: 'Reflective',
  tense: 'Tense',
  playful: 'Playful',
  intense: 'Intense',
  gentle: 'Gentle',
  emotional: 'Emotional',
  adventurous: 'Adventurous',
  dark: 'Dark',
  uplifting: 'Uplifting',
  curious: 'Thought-provoking',
}
export async function POST(req: Request) {
  const input = z
    .object({ id: z.number().int().positive(), type: z.enum(['movie', 'tv']) })
    .safeParse(await req.json().catch(() => null))
  if (!input.success) return Response.json({ error: 'Invalid title' }, { status: 400 })
  try {
    const m = await getFeature(input.data.type, input.data.id, 'IN', false)
    const result = z
      .object({
        tone: z.enum(Object.keys(tones) as (keyof typeof tones)[]),
        pace: z.enum(['slow-burning', 'brisk', 'measured', 'fast-paced']),
        focus: z.enum([
          'character study',
          'visual storytelling',
          'world building',
          'suspense',
          'relationships',
          'humour',
          'ideas',
          'atmosphere',
        ]),
      })
      .safeParse(
        await structured(
          'Classify the tone, pace and main appeal of this overview without spoilers. Respond with JSON only. tone one of ' +
            Object.keys(tones).join(', ') +
            '. pace one of slow-burning, brisk, measured, fast-paced. focus one of character study, visual storytelling, world building, suspense, relationships, humour, ideas, atmosphere. ' +
            JSON.stringify({ overview: m.overview, genres: m.genres }),
        ),
      )
    const fallback = [m.genres.join(' · '), duration(m.runtime), m.languages.join(', ')]
      .filter(Boolean)
      .join(' · ')
    return Response.json(
      result.success
        ? {
            ai: true,
            text:
              tones[result.data.tone] +
              ' and ' +
              result.data.pace +
              ', with a focus on ' +
              result.data.focus +
              '.',
          }
        : { ai: false, text: fallback || 'No additional information yet.' },
    )
  } catch {
    return Response.json({ error: 'Insights unavailable' }, { status: 503 })
  }
}
