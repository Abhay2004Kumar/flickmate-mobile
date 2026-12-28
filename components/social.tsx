'use client'
import { Byline } from './review-list'
import { VerdictBadge } from './verdict'
import type { Choice } from '@/lib/verdict'
import { Heart, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { toast } from 'sonner'
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar'
import { useResource } from '@/hooks/use-catalog'
import { request } from '@/lib/catalog'
import { Collections, MemberList } from './library'
import { Retry } from './cinema'
type Member = {
  id: string
  name: string
  username: string
  image: string
  bio?: string
  _count?: { followers: number; following: number }
}
type Entry = {
  id: string
  user: Member
  movie?: { title: string; tmdbId: number }
  tvShow?: { name: string; tmdbId: number }
  title: string
  verdict?: Choice
  content: string
  isSpoiler?: boolean
  createdAt: string
  _count: { likes: number; comments: number; replies: number }
}
function Identity({ user }: { user: Member }) {
  return (
    <Link
      className="flex gap-2 items-center text-sm font-semibold hover:text-rose-300"
      href={'/members/' + user.id}
    >
      <Avatar>
        <AvatarImage src={user.image} />
        <AvatarFallback>{user.name?.[0] || 'F'}</AvatarFallback>
      </Avatar>
      {user.name || user.username}
    </Link>
  )
}
function FollowButton({ id, following }: { id: string; following: boolean }) {
  const client = useQueryClient()
  const follow = useMutation({
    mutationFn: () => request('/api/social', { followingId: id, follow: !following }),
    onSuccess: () =>
      client.invalidateQueries({
        predicate: ({ queryKey }) => String(queryKey[0]).startsWith('/api/social?'),
      }),
    onError: (e) => toast.error(e.message),
  })
  return (
    <button
      className={following ? 'act' : 'act hot'}
      disabled={follow.isPending}
      onClick={() => follow.mutate()}
    >
      {following ? 'Unfollow' : 'Follow'}
    </button>
  )
}
function Reviewers() {
  const { data } = useSession()
  const q = useResource<(Member & { reviews: number; following: boolean })[]>('/api/social?mode=reviewers')
  if (q.isError) return <Retry retry={() => q.refetch()} />
  if (!q.data) return <div className="h-24 bg-card animate-pulse" aria-label="Loading reviewers" />
  if (!q.data.length)
    return <p className="subtitle">Public reviewers will appear here as they share reviews.</p>
  return (
    <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Recent reviewers">
      {q.data.map((u) => (
        <article key={u.id} className="panel flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0 break-words">
            <Identity user={u} />
            <p className="subtitle text-sm mt-2">
              {u.reviews} {u.reviews === 1 ? 'review' : 'reviews'}
            </p>
          </div>
          {data ? (
            <FollowButton id={u.id} following={u.following} />
          ) : (
            <Link className="act" href={'/members/' + u.id}>
              View profile
            </Link>
          )}
        </article>
      ))}
    </section>
  )
}
function Reports() {
  const q =
    useResource<
      { id: string; reviewId: string; reason: string; review: { title: string; content: string } }[]
    >('/api/review-actions')
  return (
    <div className="stacks">
      {q.data?.map((r) => (
        <article className="panel stacks" key={r.id}>
          <strong>{r.reason}</strong>
          <details>
            <summary>Review text · possible spoilers</summary>
            {r.review.title} {r.review.content}
          </details>
          <div className="actions">
            {['hide', 'dismiss'].map((action) => (
              <button
                key={action}
                className="act capitalize"
                onClick={() =>
                  request('/api/review-actions', { reviewId: r.reviewId, action })
                    .then(() => q.refetch())
                    .catch(() => toast.error('Unable to moderate'))
                }
              >
                {action}
              </button>
            ))}
          </div>
        </article>
      ))}
      {q.isError ? 'Unable to load reports' : q.data?.length === 0 ? 'No open reports' : null}
    </div>
  )
}
export function Feed({ member }: { member?: string }) {
  const { data } = useSession(),
    [mode, set] = useState('reviews'),
    [page, go] = useState(1)
  const path = '/api/social?mode=' + mode + '&page=' + page + (member ? '&id=' + member : '')
  const reviews = useResource<Entry[]>(
    path + '&feed=1',
    !['reviewers', 'reports', 'followers', 'following'].includes(mode),
  )
  const people = useResource<Member[]>(path + '&people=1', ['followers', 'following'].includes(mode))
  const q = mode === 'following' || mode === 'followers' ? people : reviews
  const tabs: Record<string, string> = { reviews: member ? 'Reviews' : 'Recently reviewed' }
  if (member) {
    tabs.followers = 'Followers'
    tabs.following = 'Following'
  } else {
    tabs.discussions = 'Trending discussions'
    tabs.reviewers = 'Reviewers'
    if (data) tabs.friends = 'Friends’ activity'
    if (['ADMIN', 'MODERATOR'].includes(data?.user?.role || '')) tabs.reports = 'Moderation'
  }
  return (
    <div className="stacks mb-8">
      <div className="actions">
        {Object.entries(tabs).map(([id, title]) => (
          <button
            key={id}
            className="chip"
            aria-pressed={mode === id}
            onClick={() => {
              set(id)
              go(1)
            }}
          >
            {title}
          </button>
        ))}
      </div>
      {mode === 'reviewers' ? (
        <Reviewers />
      ) : mode === 'reports' ? (
        <Reports />
      ) : q.isError ? (
        <Retry retry={() => q.refetch()} />
      ) : q.isLoading ? (
        <div className="h-24 bg-card animate-pulse" />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {people.data?.map((u) => (
              <Identity key={u.id} user={u} />
            ))}
            {reviews.data?.map((r) => {
              const url =
                mode === 'discussions'
                  ? '/discussions/' + r.id
                  : r.movie
                    ? '/movies/' + r.movie.tmdbId
                    : '/tv/' + r.tvShow?.tmdbId
              const text = (
                <p className="subtitle text-sm line-clamp-4 break-words">
                  {r.title} {r.content}
                </p>
              )
              return (
                <article key={r.id} className="panel feed-card">
                  <header>
                    <Byline user={r.user} date={r.createdAt} />
                    {r.verdict && <VerdictBadge value={r.verdict} />}
                  </header>
                  <Link className="block text-lg font-semibold" href={url}>
                    {r.movie?.title || r.tvShow?.name || (mode === 'discussions' ? r.title : 'Review')}
                  </Link>
                  {mode !== 'discussions' &&
                    (r.isSpoiler ? (
                      <details>
                        <summary>Reveal spoiler</summary>
                        {text}
                      </details>
                    ) : (
                      text
                    ))}
                  <Link
                    className="block text-xs text-zinc-400"
                    href={mode === 'discussions' ? url : url + '#reviews'}
                  >
                    <Heart size={15} />
                    {r._count.likes} <MessageCircle size={15} />
                    {r._count.comments ?? r._count.replies}{' '}
                    <span className="ml-auto">
                      {mode === 'discussions' ? 'Open thread' : 'View reviews'} →
                    </span>
                  </Link>
                </article>
              )
            })}
          </div>
          {q.data?.length === 0 && (
            <p className="subtitle">
              {mode === 'friends'
                ? 'Follow a reviewer to see their next review here.'
                : 'No activity here yet.'}
            </p>
          )}
          {(page > 1 || q.data?.length === 12) && (
            <div className="actions">
              <button className="act" disabled={page === 1} onClick={() => go(page - 1)}>
                Previous
              </button>
              <button className="act" disabled={q.data?.length !== 12} onClick={() => go(page + 1)}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
export function Profile({ id }: { id: string }) {
  const { data } = useSession()
  const q = useResource<{
    user: Member
    private?: boolean
    following: boolean
    genres: string[]
    watchlist: boolean
    watched: boolean
  }>('/api/social?mode=member&id=' + id)
  if (!q.data) return q.isError ? <Retry retry={() => q.refetch()} /> : <p>Loading profile…</p>
  const { user, following, genres } = q.data
  return (
    <section className="stacks">
      <div className="actions">
        <Avatar className="w-20 h-20">
          <AvatarImage src={user.image} />
          <AvatarFallback>{user.name?.[0]}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="break-words">{user.name || user.username}</h1>
          {user.username && user.name !== user.username && <p className="subtitle">@{user.username}</p>}
        </div>
      </div>
      <div className="actions">
        {user._count && (
          <p>
            {user._count.followers} followers · {user._count.following} following
          </p>
        )}
        {data?.user.id === id ? (
          <Link href="/settings" className="chip">
            Privacy settings
          </Link>
        ) : data ? (
          <FollowButton id={id} following={following} />
        ) : (
          <Link href="/auth/signup">Sign in to follow</Link>
        )}
      </div>
      {q.data.private ? (
        <p>This profile is private.</p>
      ) : (
        <>
          <p>{user.bio}</p>
          <div className="actions">
            {genres.map((g) => (
              <span key={g} className="chip">
                {g}
              </span>
            ))}
          </div>
          <Feed member={id} />
          <Collections owner={id} />
          {q.data.watchlist && <MemberList id={id} list="watchlist" />}
          {q.data.watched && <MemberList id={id} list="watched" />}
        </>
      )}
    </section>
  )
}
