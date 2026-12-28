'use client'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { signIn, useSession } from 'next-auth/react'
import { toast } from 'sonner'
import { Check, Crown, Gauge, Popcorn, ThumbsUp, SkipForward, ChartNoAxesColumn } from 'lucide-react'
import { useResource } from '@/hooks/use-catalog'
import { request } from '@/lib/catalog'
import { choices, summarize, type Choice, type Counts, type Ballot } from '@/lib/verdict'
import { VerdictMeter } from './review-stats'

const icons = { Masterpiece: Crown, 'Worth Watching': ThumbsUp, 'Casual Watch': Popcorn, Skip: SkipForward }
export function VerdictBadge({ value }: { value: Choice | 'Mixed' }) {
  const Icon = value === 'Mixed' ? ChartNoAxesColumn : icons[value]
  return (
    <span className="verdict-badge" data-vote={value}>
      <Icon size={15} />
      {value}
    </span>
  )
}

export function Choices({
  selected,
  choose,
  disabled,
}: {
  selected?: Choice
  choose: (v: Choice) => void
  disabled?: boolean
}) {
  return (
    <div className="vote-options" role="group" aria-label="Your verdict">
      {choices.map((value) => {
        const Icon = icons[value]
        return (
          <button
            type="button"
            key={value}
            data-vote={value}
            disabled={disabled}
            aria-pressed={selected === value}
            onClick={() => choose(value)}
          >
            <Icon size={21} />
            {value}
            {selected === value && <Check size={15} className="vote-check" />}
          </button>
        )
      })}
    </div>
  )
}

// Poster grids share one aggregate request per render batch, without user-specific data.
type Pending = { key: string; resolve: (value: Counts) => void; reject: (reason: unknown) => void }
let queue: Pending[] = []
async function flush() {
  const entries = queue
  queue = []
  for (let i = 0; i < entries.length; i += 60) {
    const batch = entries.slice(i, i + 60)
    try {
      const data = await request<Record<string, Counts>>(
        '/api/verdict?keys=' + batch.map((r) => r.key).join(','),
      )
      for (const r of batch) r.resolve(data[r.key] || {})
    } catch (e) {
      for (const r of batch) r.reject(e)
    }
  }
}
function getCounts(key: string) {
  return new Promise<Counts>((resolve, reject) => {
    queue.push({ key, resolve, reject })
    if (queue.length === 1) setTimeout(flush, 12)
  })
}
export function PosterVerdict({ mediaKey }: { mediaKey: string }) {
  const q = useQuery({
    queryKey: ['verdict-counts', mediaKey],
    queryFn: () => getCounts(mediaKey),
    staleTime: 120000,
    retry: false,
  })
  const { total, leader } = summarize(q.data || {})
  return total ? (
    <span className="poster-vote" title={total + (total === 1 ? ' vote' : ' votes')}>
      <VerdictBadge value={leader || 'Mixed'} />
    </span>
  ) : null
}

export function useBallot(mediaKey: string) {
  return useResource<Ballot>('/api/verdict?key=' + mediaKey)
}
export function refreshCommunity(client: QueryClient, mediaKey: string) {
  return client.invalidateQueries({
    predicate: ({ queryKey: [path, key] }) =>
      path === 'verdict-counts'
        ? key === mediaKey
        : path === '/api/verdict?key=' + mediaKey ||
          /^\/api\/(personal|social|reviews|profile)\b/.test(String(path)),
  })
}
export function Verdict({ mediaKey, compact = false }: { mediaKey: string; compact?: boolean }) {
  const { data, status } = useSession()
  const q = useBallot(mediaKey)
  const client = useQueryClient()
  const vote = useMutation({
    mutationFn: (choice: Choice) => request('/api/verdict', { key: mediaKey, choice }),
    onSuccess: () => refreshCommunity(client, mediaKey),
    onError: (e) => toast.error(e.message),
  })
  if (!q.data)
    return compact ? null : q.isError ? (
      <button className="act scroll-mt-24" id="verdict" onClick={() => q.refetch()}>
        Retry verdicts
      </button>
    ) : (
      <div id="verdict" className="panel h-52 animate-pulse scroll-mt-24" aria-label="Loading verdicts" />
    )
  const { counts, mine } = q.data
  const { total, leader } = summarize(counts)
  if (compact)
    return total ? (
      <span className="vote-mini">
        <VerdictBadge value={leader || 'Mixed'} />
        {total} {total === 1 ? 'vote' : 'votes'}
      </span>
    ) : null
  return (
    <section className="verdict-panel" id="verdict" aria-label="FlickMate verdict">
      <div className="verdict-results">
        <div className="meter-block">
          <h2>
            <Gauge size={18} /> FlickMate Meter
          </h2>
          <VerdictMeter counts={counts} />
        </div>
        <div className="vote-legend">
          {choices.map((c) => {
            const n = counts[c] || 0,
              share = total ? (100 * n) / total : 0
            return (
              <div key={c} data-vote={c}>
                <div>
                  <i />
                  {c} <span>{n}</span>
                  <strong>
                    {total
                      ? n && share < 1
                        ? '<1%'
                        : share > 99 && n < total
                          ? '>99%'
                          : Math.round(share) + '%'
                      : '—'}
                  </strong>
                </div>
                <div className="vote-track">
                  <div style={{ width: share + '%' }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="vote-prompt">
        <h3>What’s your verdict?</h3>
        <Choices
          selected={mine}
          choose={(c) => {
            if (!data) void signIn('google', { callbackUrl: window.location.href })
            else if (c !== mine) vote.mutate(c)
          }}
          disabled={vote.isPending || status === 'loading'}
        />
        <p aria-live="polite">
          {vote.isPending
            ? 'Saving your vote…'
            : !data
              ? 'Sign in with Google to vote.'
              : mine
                ? 'You chose ' + mine + '. Select another to change it.'
                : total
                  ? 'Choose one. You can change it anytime.'
                  : 'Be the first to vote.'}
        </p>
      </div>
    </section>
  )
}
