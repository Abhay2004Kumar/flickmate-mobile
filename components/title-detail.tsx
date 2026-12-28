'use client'
import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import Link from 'next/link'
import Image from 'next/image'
import { Share2, Sparkles, UserRound, Gauge, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { type Feature, request, territories, duration } from '@/lib/catalog'
import { useFeature } from '@/hooks/use-catalog'
import { Trailer, Facts, Retry, Save, Rail } from './cinema'
import { Verdict } from './verdict'
import { ReleaseDetails } from './releases'
import { useMarket } from '@/hooks/use-market'
import { LibraryActions } from './library'
import { Reviews } from './reviews'
import Loading from '@/app/loading'

function Insight({ item }: { item: Feature }) {
  const q = useMutation({
    mutationFn: () =>
      request<{ ai: boolean; text: string }>('/api/insight', { type: item.mediaType, id: item.id }),
  })
  return (
    <div>
      {q.data ? (
        <div className="panel">
          <p className="kicker mb-2">
            <Sparkles size={16} />
            {q.data.ai ? 'AI · Spoiler-free insight' : 'Catalog details · AI unavailable'}
          </p>
          {q.data.text}
        </div>
      ) : (
        <button className="act" onClick={() => q.mutate()} disabled={q.isPending}>
          <Sparkles />
          {q.isError
            ? 'Retry insight'
            : q.isPending
              ? 'Reading the overview…'
              : 'Get a spoiler-free AI insight'}
        </button>
      )}
    </div>
  )
}
export function Share({ url, title }: { url?: string; title: string }) {
  return (
    <button
      className="circle"
      aria-label="Share"
      onClick={async () => {
        try {
          const href = url ? new URL(url, location.origin).href : location.href
          if (navigator.share) await navigator.share({ title, url: href })
          else {
            await navigator.clipboard.writeText(href)
            toast.success('Link copied')
          }
        } catch (e) {
          if (!(e instanceof DOMException && e.name === 'AbortError'))
            toast.error('Could not share this link')
        }
      }}
    >
      <Share2 />
    </button>
  )
}
export default function TitleDetail({ type }: { type: 'movie' | 'tv' }) {
  const { id } = useParams<{ id: string }>()
  const { region, changeRegion } = useMarket()
  const q = useFeature(Number(id), type, region)
  useEffect(() => {
    if (!q.data?.id) return
    const anchor = location.hash.slice(1)
    if (['reviews', 'verdict', 'stream'].includes(anchor)) document.getElementById(anchor)?.scrollIntoView()
  }, [q.data?.id])
  if (!Number.isInteger(+id) || +id < 1) return <div className="frame pt-36!">Invalid title.</div>
  if (q.isError)
    return (
      <div className="frame pt-36!">
        <Retry retry={() => q.refetch()} />
      </div>
    )
  const m = q.data
  if (!m) return <Loading />
  const mediaKey = type + ':' + m.id
  const details = [
    ['Released', m.releaseDate],
    ['Status', m.status],
    ['Languages', m.languages.join(', ')],
    ['Origin', m.countries.join(', ')],
    ['Networks', m.networks?.join(', ')],
    ['Episode length', type === 'tv' ? duration(m.runtime) : null],
    ['Budget', m.budget ? '$' + m.budget.toLocaleString('en-US') : null],
    ['Box office', m.revenue ? '$' + m.revenue.toLocaleString('en-US') : null],
  ]
  return (
    <div className="detail">
      <div className="feature isolate min-h-[560px] pt-36! pb-12!">
        {m.backdropUrl && <Image priority fill sizes="100vw" className="scene" src={m.backdropUrl} alt="" />}
        <div className="copy">
          <p className="kicker">
            <i />
            {type === 'tv' ? 'TV Show' : 'Movie'}
          </p>
          <h1>{m.title}</h1>
          <Facts item={m} />
          {m.tagline && <p className="mt-5 italic text-white/80">{m.tagline}</p>}
          <p className="mt-3 mb-6 leading-relaxed text-zinc-200">{m.overview}</p>
          <div className="actions">
            <Trailer item={m} />
            <Save item={m} />
            <Share title={m.title} />
            <a className="act" href="#verdict">
              <Gauge />
              Verdict
            </a>
            <a className="act" href="#reviews">
              <MessageSquare />
              Reviews
            </a>
          </div>
        </div>
      </div>
      <section className="frame stacks pt-0!">
        <Verdict key={'verdict:' + mediaKey} mediaKey={mediaKey} />
        <div className="grid gap-5 md:grid-cols-2">
          <div id="stream" className="panel scroll-mt-24">
            <div className="actions">
              <h2 className="section-title">Where to watch</h2>
              <select
                aria-label="Watch region"
                className="field max-w-48"
                value={region}
                onChange={(e) => changeRegion(e.target.value)}
              >
                {Object.entries(territories).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            {[
              ['Stream', m.providers],
              ['Rent', m.rent],
            ].map(([label, rows]) =>
              typeof rows === 'string' || !rows.length ? null : (
                <div className="actions mt-4" key={String(label)}>
                  <span className="subtitle">{String(label)}</span>
                  {rows.map((p) => (
                    <span key={p.provider_id} className="flex items-center gap-2 text-sm">
                      <Image
                        width={30}
                        height={30}
                        src={'https://image.tmdb.org/t/p/w92' + p.logo_path}
                        alt=""
                        className="rounded-md"
                      />
                      {p.provider_name}
                    </span>
                  ))}
                </div>
              ),
            )}
            {!m.providers.length && !m.rent.length && (
              <p className="subtitle mt-4">No subscription or rental listings for this region.</p>
            )}
            {m.watchLink && (
              <a
                className="inline-block text-sm mt-4 text-rose-300"
                target="_blank"
                rel="noreferrer"
                href={m.watchLink}
              >
                View options on TMDB ↗
              </a>
            )}{' '}
            <small className="subtitle">via JustWatch</small>
          </div>
          <dl className="panel grid grid-cols-2 gap-4">
            {details.map(([key, value]) =>
              value ? (
                <div key={key}>
                  <dt className="subtitle text-sm">{key}</dt>
                  <dd>{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
        {m.warnings?.length ? (
          <p className="subtitle">
            Content advisory ({m.certificate}) · {m.warnings.join(', ')}
          </p>
        ) : null}
        <ReleaseDetails item={m} />
        <LibraryActions full item={m} />
        <Insight key={id} item={m} />
        {!!m.seasonList?.length && (
          <details>
            <summary className="section-title">Seasons · {m.episodes} episodes</summary>
            <div className="flex gap-5 overflow-x-auto py-4">
              {m.seasonList.map((s) => (
                <div key={s.id} className="w-32 shrink-0">
                  {s.poster_path && (
                    <Image
                      className="rounded-lg"
                      alt=""
                      width={128}
                      height={192}
                      src={'https://image.tmdb.org/t/p/w185' + s.poster_path}
                    />
                  )}
                  <strong>{s.name}</strong>
                  <p className="subtitle text-sm">
                    {s.episode_count} episodes · {s.air_date?.slice(0, 4)}
                  </p>
                </div>
              ))}
            </div>
          </details>
        )}
        {!!(m.cast.length + m.crew.length) && (
          <>
            <h2 className="section-title mt-4">Cast &amp; crew</h2>
            <div className="flex gap-6 overflow-x-auto pb-5">
              {[...m.crew, ...m.cast].map((p, i) => (
                <Link
                  key={p.id + '-' + i}
                  className="w-32 shrink-0 text-sm"
                  href={'/person/' + p.id}
                  prefetch={false}
                >
                  {p.profile_path ? (
                    <Image
                      className="rounded-lg object-cover h-44 mb-3"
                      alt=""
                      width={128}
                      height={176}
                      src={'https://image.tmdb.org/t/p/w185' + p.profile_path}
                    />
                  ) : (
                    <div className="panel grid place-items-center h-44 mb-3">
                      <UserRound />
                    </div>
                  )}
                  <strong>{p.name}</strong>
                  <p className="subtitle">{p.character || p.job}</p>
                </Link>
              ))}
            </div>
          </>
        )}
        <Reviews key={'reviews:' + mediaKey} mediaKey={mediaKey} contentTitle={m.title} />
        {!!m.similar.length && (
          <Rail title={type === 'tv' ? 'Similar TV Shows' : 'Related Movies'} items={m.similar} />
        )}
      </section>
    </div>
  )
}
