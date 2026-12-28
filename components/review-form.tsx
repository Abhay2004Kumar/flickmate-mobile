'use client'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { EyeOff, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog'
import { Switch } from './ui/switch'
import { request } from '@/lib/catalog'
import type { Choice } from '@/lib/verdict'
import { Choices, refreshCommunity } from './verdict'

export type Draft = {
  id: string
  title?: string | null
  content: string
  isSpoiler: boolean
  hidden?: boolean
}

export function ReviewForm({
  title,
  mediaKey,
  existing,
  vote,
  close,
}: {
  title: string
  mediaKey: string
  existing?: Draft
  vote?: Choice
  close: () => void
}) {
  const client = useQueryClient()
  const [headline, setHeadline] = useState(existing?.title || '')
  const [text, setText] = useState(existing?.content || '')
  const [spoiler, mark] = useState(existing?.isSpoiler || false)
  const [selected, set] = useState<Choice>()
  const [type, id] = mediaKey.split(':')
  const save = useMutation({
    mutationFn: () =>
      request(
        '/api/reviews' + (existing ? '/' + existing.id : ''),
        {
          [type === 'movie' ? 'movieId' : 'tvShowId']: id,
          content: text.trim(),
          title: headline.trim(),
          isSpoiler: spoiler,
          verdict: selected,
        },
        existing ? 'PUT' : 'POST',
      ),
    onSuccess: async () => {
      await refreshCommunity(client, mediaKey)
      toast.success(existing ? 'Review updated' : 'Review published')
      close()
    },
  })
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close()
      }}
    >
      <DialogContent className="review-modal" onInteractOutside={(e) => e.preventDefault()}>
        <header>
          <DialogTitle className="section-title">{existing ? 'Edit review' : 'Write a review'}</DialogTitle>
          <DialogDescription className="subtitle mt-1">{title}</DialogDescription>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim() && !save.isPending) save.mutate()
          }}
        >
          <fieldset disabled={save.isPending} className="grid gap-4 min-w-0">
            <div>
              <p className="review-label">
                Your verdict <small>Optional</small>
              </p>
              <Choices
                selected={selected || vote}
                choose={(v) => set(v === selected || v === vote ? undefined : v)}
              />
            </div>
            <label>
              <span className="review-label">
                Headline <small>Optional</small>
              </span>
              <input
                className="field"
                value={headline}
                maxLength={220}
                placeholder="Sum it up in a few words"
                onChange={(e) => setHeadline(e.target.value)}
              />
            </label>
            <label>
              <span className="review-label">
                Your review <small>{text.length.toLocaleString()} / 8,000</small>
              </span>
              <textarea
                className="field"
                rows={5}
                placeholder="What worked for you? What didn’t?"
                required
                maxLength={8000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <label className="spoiler-switch">
              <EyeOff size={18} />
              <span>Contains spoilers</span>
              <Switch checked={spoiler} onCheckedChange={mark} aria-label="Contains spoilers" />
            </label>
            <p className="subtitle text-xs">
              Reviews are public. Your verdict appears alongside your review.
            </p>
            {save.isError && (
              <p role="alert" className="text-rose-300">
                {save.error.message}
              </p>
            )}
            <div className="actions justify-end">
              <button type="button" className="act" onClick={close}>
                Cancel
              </button>
              <button type="submit" className="act hot" disabled={!text.trim() || save.isPending}>
                <Send />
                {save.isPending ? 'Saving…' : existing ? 'Save changes' : 'Publish review'}
              </button>
            </div>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  )
}
