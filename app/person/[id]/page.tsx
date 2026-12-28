import Image from 'next/image'
import { notFound } from 'next/navigation'
import { Grid } from '@/components/cinema'
import { normalize } from '@/lib/catalog-server'
import { tmdbRequest } from '@/lib/tmdb'
export default async function Person({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d+$/.test(id)) notFound()
  const data = await tmdbRequest('/person/' + id, { append_to_response: 'combined_credits' })
  const credits = data.combined_credits
  const items = normalize([...credits.cast, ...credits.crew].sort((a, b) => b.popularity - a.popularity))
  return (
    <section className="frame stacks">
      <div className="actions">
        {data.profile_path && (
          <Image
            src={'https://image.tmdb.org/t/p/w185' + data.profile_path}
            width={100}
            height={150}
            alt=""
            className="rounded-lg"
          />
        )}
        <div>
          <p className="kicker">{data.known_for_department}</p>
          <h1>{data.name}</h1>
        </div>
      </div>
      <h2 className="section-title">Filmography</h2>
      <Grid items={[...new Map(items.map((m) => [m.mediaType + m.id, m])).values()]} />
    </section>
  )
}
