'use client'
import { useState } from 'react'
import Link from 'next/link'
import { signIn, useSession } from 'next-auth/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { Flag, Heart, EyeOff, PenLine, ThumbsUp, Trash2, MessageCircle, Send, Eye } from 'lucide-react'
import { toast } from 'sonner'
import type { Choice } from '@/lib/verdict'
import { request } from '@/lib/catalog'
import { useResource } from '@/hooks/use-catalog'
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog'
import { EmojiPicker } from './ui/emoji-picker'
import { VerdictBadge, refreshCommunity } from './verdict'
import type { Draft } from './review-form'

type Author = { id: string; name?: string; username?: string; image?: string }
type Comment = { id: string; content: string; createdAt: string; user: Author }
export type Review = Draft &
  Comment & {
    verdict?: Choice
    likesCount: number
    commentsCount: number
    helpfulCount: number
    helpful: boolean
    isLiked: boolean
  }

export function Byline({ user, date }: { user: Author; date: string }) {
  const name = user.name || user.username || 'Member'
  return (
    <Link href={'/members/' + user.id} className="review-byline">
      <Avatar>
        <AvatarImage src={user.image || undefined} />
        <AvatarFallback>{name[0].toUpperCase()}</AvatarFallback>
      </Avatar>
      <span>
        <strong>{name}</strong>
        <time dateTime={date}>{formatDistanceToNow(new Date(date), { addSuffix: true })}</time>
      </span>
    </Link>
  )
}
function Comments({ id, refresh }: { id: string; refresh: () => Promise<void> }) {
  const { data } = useSession()
  const [text, set] = useState('')
  const path = '/api/reviews/' + id + '/comments'
  const q = useResource<{ comments: Comment[] }>(path)
  const send = useMutation({
    mutationFn: () => request(path, { content: text.trim() }),
    onSuccess: async () => {
      set('')
      await refresh()
    },
    onError: (e) => toast.error(e.message),
  })
  return (
    <div className="review-comments">
      {data ? (
        <div className="reply-box">
          <textarea
            className="field"
            aria-label="Comment"
            rows={2}
            value={text}
            placeholder="Add a comment…"
            disabled={send.isPending}
            maxLength={1000}
            onChange={(e) => set(e.target.value)}
          />
          <div className="actions justify-between">
            <EmojiPicker onEmojiSelect={(v) => set((text + v).slice(0, 1000))} />
            <button className="act" onClick={() => send.mutate()} disabled={!text.trim() || send.isPending}>
              <Send />
              Post comment
            </button>
          </div>
        </div>
      ) : (
        <button className="act" onClick={() => signIn('google', { callbackUrl: window.location.href })}>
          Sign in to comment
        </button>
      )}
      {q.isError ? (
        <button className="act" onClick={() => q.refetch()}>
          Retry comments
        </button>
      ) : q.isLoading ? (
        'Loading comments…'
      ) : q.data?.comments.length === 0 ? (
        <p className="subtitle">No comments yet.</p>
      ) : (
        q.data?.comments.map((c) => (
          <div key={c.id}>
            <Byline user={c.user} date={c.createdAt} />
            <p className="review-copy">{c.content}</p>
          </div>
        ))
      )}
    </div>
  )
}
export function ReviewCard({
  review: r,
  mediaKey,
  edit,
}: {
  review: Review
  mediaKey: string
  edit: () => void
}) {
  const { data } = useSession()
  const owner = data?.user.id === r.user.id
  const [shown, reveal] = useState(false)
  const [comments, toggle] = useState(false)
  const [modal, setModal] = useState<'delete' | 'report' | null>(null)
  const [reason, setReason] = useState('')
  const client = useQueryClient()
  const refresh = () => refreshCommunity(client, mediaKey)
  const path = '/api/reviews/' + r.id
  const action = useMutation({
    mutationFn: (kind: 'delete' | 'report' | 'heart' | 'helpful') => {
      if (kind === 'delete') return request(path, undefined, 'DELETE')
      if (kind === 'heart') return request(path + '/likes', undefined, r.isLiked ? 'DELETE' : 'POST')
      return request('/api/review-actions', {
        reviewId: r.id,
        action: kind === 'report' ? 'report' : r.helpful ? 'undo' : 'helpful',
        reason: kind === 'report' ? reason.trim() : undefined,
      })
    },
    onSuccess: async (_, kind) => {
      if (kind === 'report') {
        toast.success('Report sent to moderators')
        setReason('')
      } else await refresh()
      setModal(null)
    },
    onError: (e) => toast.error(e.message),
  })
  const hidden = r.isSpoiler && !shown
  function engage(kind: 'heart' | 'helpful') {
    if (!data) void signIn('google', { callbackUrl: window.location.href })
    else action.mutate(kind)
  }
  return (
    <article className="review-card" id={'review-' + r.id}>
      <header>
        <Byline user={r.user} date={r.createdAt} />
        {r.verdict && <VerdictBadge value={r.verdict} />}
      </header>
      {r.isSpoiler && (
        <button className="reveal" aria-expanded={shown} onClick={() => reveal(!shown)}>
          {hidden ? <EyeOff /> : <Eye />}
          {hidden ? 'Contains spoilers · Reveal review' : 'Hide spoilers'}
        </button>
      )}
      {!hidden && (
        <div>
          {r.title && <h3>{r.title}</h3>}
          <p className="review-copy">{r.content}</p>
        </div>
      )}
      <footer>
        <button
          disabled={action.isPending}
          aria-label={'Like · ' + r.likesCount}
          aria-pressed={r.isLiked}
          onClick={() => engage('heart')}
        >
          <Heart fill={r.isLiked ? 'currentColor' : 'none'} />
          {r.likesCount}
        </button>
        <button
          aria-label={'Comments · ' + r.commentsCount}
          aria-expanded={comments && !hidden}
          onClick={() => toggle(!comments)}
          disabled={hidden}
        >
          <MessageCircle />
          {r.commentsCount}
        </button>
        <button
          disabled={owner || action.isPending}
          aria-pressed={r.helpful}
          onClick={() => engage('helpful')}
        >
          <ThumbsUp /> Helpful {r.helpfulCount}
        </button>
        <span className="flex-1" />
        {owner ? (
          <>
            <button aria-label="Edit this review" title="Edit review" onClick={edit}>
              <PenLine />
            </button>
            <button aria-label="Delete review" title="Delete review" onClick={() => setModal('delete')}>
              <Trash2 />
            </button>
          </>
        ) : (
          data && (
            <button aria-label="Report review" title="Report review" onClick={() => setModal('report')}>
              <Flag />
            </button>
          )
        )}
      </footer>
      {!hidden && comments && <Comments id={r.id} refresh={refresh} />}
      <Dialog
        open={!!modal}
        onOpenChange={(v) => {
          if (!v && !action.isPending) setModal(null)
        }}
      >
        <DialogContent className="review-modal review-confirm">
          <DialogTitle>{modal === 'delete' ? 'Delete your review?' : 'Report review'}</DialogTitle>
          <DialogDescription className="subtitle">
            {modal === 'delete'
              ? 'This permanently removes your review and its comments. Your verdict will stay.'
              : 'Tell the moderators what they should look into.'}
          </DialogDescription>
          {modal === 'report' && (
            <textarea
              aria-label="Reason for reporting"
              className="field"
              maxLength={500}
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
          <div className="actions justify-end">
            <button className="act" disabled={action.isPending} onClick={() => setModal(null)}>
              Cancel
            </button>
            <button
              className="act hot"
              disabled={action.isPending || (modal === 'report' && reason.trim().length < 3)}
              onClick={() => modal && action.mutate(modal)}
            >
              {modal === 'delete' ? 'Delete permanently' : 'Send report'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  )
}
