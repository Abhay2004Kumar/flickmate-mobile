'use client'
import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Plus, Heart, Shuffle, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog'
import { Poster, Rail, Retry } from './cinema'
import { useResource } from '@/hooks/use-catalog'
import { useWatchlist } from '@/hooks/use-watchlist'
import { normalizeWatchlistItem, type WatchlistApiItem, type NormalizedMedia } from '@/lib/media'
import { request, keyFor } from '@/lib/catalog'
import { useHydratedWatchedIds, setWatched } from '@/hooks/use-watched-store'
import { useRouter } from 'next/navigation'
type Collection = {
  name: string
  userId: string
  isPublic: boolean
  id: string
  mediaKeys: string[]
  user: { name: string }
  items: NormalizedMedia[]
}
const statuses: Record<string, string> = {
  want: 'Want to Watch',
  watching: 'Currently Watching',
  watched: 'Watched',
  dropped: 'Dropped',
  favorite: 'Favorites',
}
function useChange() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ path, body, method }: { path: string; body: unknown; method?: string }) =>
      request(path, body, method),
    onError: (e) => toast.error(e.message),
    onSuccess: () => {
      toast.success('Library updated')
      client.invalidateQueries({
        predicate: (q) => /watchlist|collections|favorites|watched|personal/.test(String(q.queryKey[0])),
      })
    },
  })
}
function useList(name: string) {
  const { data } = useSession()
  const q = useResource<{ data: WatchlistApiItem[] }>('/api/' + name, !!data)
  return { ...q, items: q.data?.data.map(normalizeWatchlistItem) || [] }
}
function EditCollection({ item, row }: { item?: NormalizedMedia; row?: Collection }) {
  const { data } = useSession(),
    [open, set] = useState(false)
  const collections = useResource<Collection[]>(
    '/api/collections?owner=' + data?.user.id,
    !!item && open && !!data,
  )
  const change = useChange(),
    key = item && keyFor(item)
  function submit(body: unknown) {
    change.mutate({ path: '/api/collections', body }, { onSuccess: () => set(false) })
  }
  return (
    <Dialog open={open} onOpenChange={set}>
      <DialogTrigger className="act">
        {!row && <Plus />}
        {row ? 'Edit collection' : item ? 'Collection' : 'Create collection'}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{row ? 'Edit collection' : item ? item.title : 'Create collection'}</DialogTitle>
        {item &&
          collections.data?.map((c) => (
            <button
              className="act"
              key={c.id}
              disabled={c.mediaKeys.includes(key!) || change.isPending}
              onClick={() => submit({ action: 'add', id: c.id, key })}
            >
              {c.name} {c.mediaKeys.includes(key!) ? '✓' : ''}
            </button>
          ))}
        <form
          className="stacks"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            submit({
              action: row ? 'update' : 'create',
              id: row?.id,
              key,
              name: form.get('name'),
              isPublic: form.has('public'),
            })
          }}
        >
          <input
            name="name"
            required
            maxLength={90}
            className="field"
            aria-label="Collection name"
            placeholder="New collection name"
            defaultValue={row?.name}
          />
          <label>
            <input type="checkbox" name="public" defaultChecked={row?.isPublic} /> Public and searchable
          </label>
          <button className="act hot" disabled={change.isPending}>
            {row ? 'Save changes' : item ? 'Create and add' : 'Create collection'}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
export function LibraryActions({ item, full = false }: { item: NormalizedMedia; full?: boolean }) {
  const { data } = useSession(),
    list = useWatchlist(),
    watched = useList('watched'),
    favorites = useList('favorites'),
    change = useChange()
  const match = (m: NormalizedMedia) => keyFor(m) === keyFor(item),
    favorite = favorites.items.some(match),
    saved = list.data?.find(match)
  const legacy = useHydratedWatchedIds()
  if (!data) return null
  const status = watched.items.some(match) ? 'watched' : saved?.state || ''
  function update(state: string) {
    change.mutate(
      { path: '/api/watchlist/' + item.id, body: { type: item.mediaType, state }, method: 'PUT' },
      {
        onSuccess: () => {
          if (legacy.ids.has(keyFor(item)) && !state.includes('favorite'))
            setWatched(item.mediaType, item.id, false)
        },
      },
    )
  }
  return (
    <div className="actions">
      <select
        className="field text-sm min-w-0! w-auto! max-w-full"
        aria-label={'Status for ' + item.title}
        disabled={change.isPending}
        value={status}
        onChange={(e) => update(e.target.value)}
      >
        <option value="" disabled>
          Set status
        </option>
        {Object.entries(statuses)
          .slice(0, 4)
          .map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        {status === 'watched' && <option value="unwatch">Mark unwatched</option>}
      </select>
      {legacy.ids.has(keyFor(item)) && status !== 'watched' && (
        <button className="chip" onClick={() => update('watched')}>
          Import watched flag
        </button>
      )}
      {full && (
        <>
          <button
            className="circle"
            aria-label={favorite ? 'Remove favorite' : 'Add favorite'}
            disabled={change.isPending}
            onClick={() => update(favorite ? 'unfavorite' : 'favorite')}
          >
            <Heart fill={favorite ? '#ec1939' : 'none'} />
          </button>
          <EditCollection item={item} />
        </>
      )}
    </div>
  )
}
export function Collections({ owner }: { owner?: string }) {
  const { data } = useSession(),
    [page, set] = useState(1)
  const q = useResource<Collection[]>('/api/collections?page=' + page + (owner ? '&owner=' + owner : ''))
  return (
    <section className="stacks mb-8">
      <div className="actions">
        <h2 className="section-title">{owner ? 'Collections' : 'Public collections'}</h2>
        {owner && data?.user.id === owner && <EditCollection />}
      </div>
      {q.isError ? (
        <Retry retry={() => q.refetch()} />
      ) : q.data?.length ? (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {q.data.map((c) => (
            <Link
              key={c.id}
              className="panel hover:border-rose-500! break-words"
              href={'/collections/' + c.id}
            >
              <strong>{c.name}</strong>
              <p className="subtitle text-sm">
                {c.user.name} · {c.mediaKeys.length} {c.mediaKeys.length === 1 ? 'title' : 'titles'} ·{' '}
                {c.isPublic ? 'Public' : 'Private'}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="subtitle">{q.isLoading ? 'Loading…' : 'No collections yet.'}</p>
      )}
      {(page > 1 || q.data?.length === 24) && (
        <div className="actions">
          <button className="act" disabled={page === 1} onClick={() => set(page - 1)}>
            Previous
          </button>
          <button className="act" disabled={q.data?.length !== 24} onClick={() => set(page + 1)}>
            Next
          </button>
        </div>
      )}
    </section>
  )
}
export function MemberList({ id, list }: { id: string; list: string }) {
  const q = useResource<NormalizedMedia[]>('/api/collections?owner=' + id + '&list=' + list)
  return (
    <Rail
      title={list === 'watched' ? 'Watched' : 'Watchlist'}
      items={q.data}
      loading={q.isLoading}
      retry={q.isError ? () => q.refetch() : undefined}
    />
  )
}
export function CollectionDetail({ id }: { id: string }) {
  const { data } = useSession(),
    router = useRouter(),
    change = useChange()
  const q = useResource<Collection>('/api/collections?id=' + id)
  if (!q.data) return q.isError ? <p>This collection is private or unavailable.</p> : <p>Loading…</p>
  const c = q.data,
    owner = c.userId === data?.user.id
  function submit(action: string, extra: object = {}) {
    change.mutate(
      { path: '/api/collections', body: { action, id, ...extra } },
      {
        onSuccess: () => {
          if (action === 'delete') router.push('/watchlist')
        },
      },
    )
  }
  function move(i: number, j: number) {
    const keys = c.mediaKeys.slice()
    ;[keys[i], keys[j]] = [keys[j], keys[i]]
    submit('order', { keys })
  }
  return (
    <div className="stacks">
      <Link href={'/members/' + c.userId}>{c.user.name}</Link>
      <h1 className="break-words">{c.name}</h1>
      <div className="actions">
        {owner && (
          <>
            <EditCollection row={c} />
            <button
              className="act"
              onClick={() => {
                if (confirm('Delete this collection?')) submit('delete')
              }}
            >
              Delete
            </button>
          </>
        )}
        {c.isPublic ? (
          <button
            className="act"
            onClick={() =>
              navigator.clipboard
                .writeText(location.href)
                .then(() => toast.success('Share link copied'))
                .catch(() => toast.error('Copy the address from your browser'))
            }
          >
            Copy share link
          </button>
        ) : (
          'Private'
        )}
      </div>
      {!c.items.length && (
        <Link href="/discover">Find titles and use Collection on their detail page to add them →</Link>
      )}
      <div className="poster-grid">
        {c.items.map((m, i) => (
          <div key={keyFor(m)}>
            <Poster item={m} />
            {owner && (
              <div className="actions mt-3">
                <button
                  aria-label="Move earlier"
                  disabled={!i || change.isPending}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowLeft />
                </button>
                <button
                  aria-label="Move later"
                  disabled={i === c.items.length - 1 || change.isPending}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowRight />
                </button>
                <button aria-label="Remove title" onClick={() => submit('remove', { key: keyFor(m) })}>
                  <Trash2 size={18} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
export default function Library() {
  const { data, status } = useSession(),
    list = useWatchlist(),
    watched = useList('watched'),
    favorites = useList('favorites')
  const [tab, set] = useState('all'),
    [query, search] = useState(''),
    [type, filter] = useState(''),
    [order, sort] = useState('added'),
    [compact, toggle] = useState(false)
  const router = useRouter()
  const pick = useMutation({
    mutationFn: (keys: string[]) => request<{ url: string }>('/api/random', { keys }),
    onSuccess: (result) => router.push(result.url),
    onError: (e) => toast.error(e.message),
  })
  if (status === 'loading') return <p>Loading…</p>
  if (!data)
    return (
      <div className="frame stacks">
        <h1>Your watchlist</h1>
        <p className="subtitle">Sign in to save titles, track your progress and build collections.</p>
        <div>
          <Link href="/auth/signup?callbackUrl=/watchlist" className="act hot">
            Sign in with Google
          </Link>
        </div>
      </div>
    )
  const source =
    tab === 'favorite'
      ? favorites.items
      : tab === 'watched'
        ? watched.items
        : list.data?.filter((m) => tab === 'all' || m.state === tab) || []
  const items = source
    .filter((m) => (!type || type === m.mediaType) && m.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) =>
      order === 'title'
        ? a.title.localeCompare(b.title)
        : 'addedAt' in a && 'addedAt' in b
          ? String(a.addedAt).localeCompare(String(b.addedAt)) * (order === 'newest' ? -1 : 1)
          : 0,
    )
  const eligible = items.filter(
    (m) =>
      !watched.items.some((w) => keyFor(m) === keyFor(w)) &&
      !list.data?.some((w) => keyFor(m) === keyFor(w) && w.state === 'dropped'),
  )
  return (
    <section className="frame stacks">
      <div className="flex justify-between flex-wrap gap-2 items-center">
        <h1>My Watchlist</h1>
        <button
          className="act hot"
          disabled={!eligible.length || pick.isPending}
          onClick={() => pick.mutate(eligible.map(keyFor).slice(0, 2000))}
        >
          <Shuffle />
          {pick.isPending ? 'Picking…' : 'Random Pick'}
        </button>
      </div>
      <div className="actions">
        {Object.entries({ all: 'All saved', ...statuses }).map(([id, name]) => (
          <button className="chip" key={id} aria-pressed={tab === id} onClick={() => set(id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="flex gap-3 flex-wrap">
        <input
          aria-label="Search watchlist"
          className="field max-w-sm"
          placeholder="Search watchlist"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select className="field max-w-40" aria-label="Type" onChange={(e) => filter(e.target.value)}>
          <option value="">All types</option>
          <option value="movie">Movies</option>
          <option value="tv">TV shows</option>
        </select>
        <select className="field max-w-44" aria-label="Sort" onChange={(e) => sort(e.target.value)}>
          <option value="added">Oldest saved</option>
          <option value="newest">Newest saved</option>
          <option value="title">Title</option>
        </select>
        <button className="chip" onClick={() => toggle(!compact)}>
          {compact ? 'Grid' : 'List'}
        </button>
      </div>
      {list.isError || watched.isError || favorites.isError ? (
        <Retry
          retry={() => {
            list.refetch()
            watched.refetch()
            favorites.refetch()
          }}
        />
      ) : list.isLoading || watched.isLoading || favorites.isLoading ? (
        <p>Loading titles…</p>
      ) : items.length ? (
        <div className={compact ? 'stacks' : 'poster-grid'}>
          {items.map((m) => (
            <div
              className={compact ? 'grid grid-cols-[110px_1fr] items-center gap-5' : 'space-y-3'}
              key={keyFor(m)}
            >
              <Poster item={m} />
              <LibraryActions item={m} />
            </div>
          ))}
        </div>
      ) : (
        <p className="subtitle">
          No titles here.{' '}
          <Link className="text-white" href="/discover">
            Discover something to save →
          </Link>
        </p>
      )}
      <Collections owner={data.user.id} />
    </section>
  )
}
