'use client'
import { useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { signIn, useSession } from 'next-auth/react'
import { MessageSquareText, PenLine, ChevronDown } from 'lucide-react'
import { request } from '@/lib/catalog'
import { ReviewForm, type Draft } from './review-form'
import { ReviewCard, type Review } from './review-list'
import { useBallot } from './verdict'
import { Retry } from './cinema'

type ReviewPage = {
  reviews: Review[]
  mine?: Draft | null
  pagination: { page: number; totalPages: number; total: number }
}
export function Reviews({ mediaKey, contentTitle }: { mediaKey: string; contentTitle: string }) {
  const { data, status } = useSession()
  const [open, setOpen] = useState(false)
  const [type, id] = mediaKey.split(':')
  const path = '/api/reviews/' + type + '/' + id + '?view=verdicts'
  const ballot = useBallot(mediaKey)
  const q = useInfiniteQuery({
    queryKey: [path, data?.user.id || 'guest'],
    enabled: status !== 'loading',
    initialPageParam: 1,
    queryFn: ({ pageParam }) => request<ReviewPage>(path + '&page=' + pageParam),
    getNextPageParam: ({ pagination: p }) => (p.page < p.totalPages ? p.page + 1 : undefined),
    retry: false,
  })
  const first = q.data?.pages[0]
  const mine = first?.mine
  const reviews = q.data?.pages.flatMap((page) => page.reviews) || []
  const start = () => (data ? setOpen(true) : void signIn('google', { callbackUrl: window.location.href }))
  return (
    <section className="reviews" id="reviews" aria-label="Community reviews">
      <header className="review-heading">
        <h2 className="section-title">Reviews {first && <span>{first.pagination.total}</span>}</h2>
        {first && !mine?.hidden && (
          <button className="act hot" disabled={status === 'loading'} onClick={start}>
            <PenLine />
            {mine ? 'Edit review' : data ? 'Write a review' : 'Sign in to review'}
          </button>
        )}
      </header>
      {open && data && (
        <ReviewForm
          title={contentTitle}
          mediaKey={mediaKey}
          existing={mine || undefined}
          vote={ballot.data?.mine}
          close={() => setOpen(false)}
        />
      )}
      {mine?.hidden && <p className="subtitle">Your review was hidden by a moderator.</p>}
      {q.isPending ? (
        <div className="panel h-32 animate-pulse" />
      ) : q.isError && !first ? (
        <Retry retry={() => q.refetch()} />
      ) : !reviews.length ? (
        <div className="review-empty">
          <MessageSquareText size={29} />
          <div>
            <strong>No reviews yet</strong>
            <p>What stayed with you after watching {contentTitle}?</p>
          </div>
        </div>
      ) : (
        <div className="review-grid">
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} mediaKey={mediaKey} edit={start} />
          ))}
        </div>
      )}
      {q.hasNextPage && (
        <button className="act mt-5" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          <ChevronDown />
          {q.isFetchNextPageError ? 'Retry' : q.isFetchingNextPage ? 'Loading…' : 'More reviews'}
        </button>
      )}
    </section>
  )
}
