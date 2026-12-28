import { Dial, tones } from './dial'
import { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Button, Chips, styles as s } from './ui'
import {
  useApp,
  useData,
  useTask,
  Card,
  Row,
  Field,
  Link,
  Check,
  Load,
  Byline,
  SignIn,
  Pager,
  Confirm,
  media,
} from './core'
import { keyFor } from '../web/lib/catalog'
import type { Title } from './api'
import { choices, summarize, type Ballot } from '../web/lib/verdict'
export function Verdict({ item }: { item: Title }) {
  const key = keyFor(item),
    q = useData<Ballot>('verdict?key=' + key),
    { send, busy } = useTask()
  return (
    <Card>
      <Text style={s.eyebrow}>FLICKMATE VERDICT</Text>
      <Load q={q}>
        {({ counts, mine }: Ballot) => {
          const { total } = summarize(counts)
          return (
            <>
              <Dial counts={counts} />
              {choices.map((c) => (
                <Pressable
                  key={c}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: c === mine }}
                  disabled={busy}
                  onPress={() => void send('verdict', { key, choice: c })}
                  style={[
                    s.row,
                    {
                      borderRadius: 12,
                      backgroundColor: mine === c ? tones[c] + '20' : '#1c1d25',
                      borderWidth: 1,
                      borderColor: mine === c ? tones[c] : '#272832',
                      padding: 13,
                    },
                  ]}
                >
                  <View style={{ height: 10, width: 10, borderRadius: 6, backgroundColor: tones[c] }} />
                  <Text style={[s.label, { flex: 1 }]}>
                    {c}
                    {mine === c ? '  ✓' : ''}
                  </Text>
                  <Text style={s.note}>
                    {counts[c] || 0} · {total ? Math.round(((counts[c] || 0) * 100) / total) : 0}%
                  </Text>
                </Pressable>
              ))}
            </>
          )
        }}
      </Load>
    </Card>
  )
}
export function Reviews({ item }: { item: Title }) {
  const [page, set] = useState(1),
    [editing, E] = useState(false)
  const { user } = useApp(),
    { send } = useTask()
  const q = useData('reviews/' + item.mediaType + '/' + item.id + '?view=verdicts&page=' + page)
  return (
    <>
      <Text style={s.section}>Reviews {q.data ? '· ' + q.data.pagination.total : ''}</Text>
      <Load q={q}>
        {({ reviews, mine, pagination }) => (
          <>
            {!user ? (
              <SignIn />
            ) : mine?.hidden ? (
              <Text style={s.note}>Your review is under moderation.</Text>
            ) : editing ? (
              <Editor item={item} mine={mine} close={() => E(false)} />
            ) : (
              <Row>
                <Button
                  label={mine ? 'Edit my review' : 'Write a review'}
                  icon="edit-3"
                  hot
                  press={() => E(true)}
                />
                {mine && (
                  <Confirm
                    label="Delete review"
                    press={async () => {
                      if (await send('reviews/' + mine.id, undefined, 'DELETE')) set(1)
                    }}
                  />
                )}
              </Row>
            )}
            {!reviews.length && <Text style={s.body}>No reviews yet. Share what stood out to you.</Text>}
            {reviews.map((r: any) => (
              <Review key={r.id} review={r} />
            ))}
            <Pager page={page} set={set} more={pagination.totalPages > page} />
          </>
        )}
      </Load>
    </>
  )
}
function Editor({ item, mine, close }: { item: Title; mine: any; close: () => void }) {
  const [title, T] = useState(mine?.title || ''),
    [content, C] = useState(mine?.content || ''),
    [isSpoiler, S] = useState(!!mine?.isSpoiler),
    [verdict, V] = useState('')
  const { send, busy } = useTask()
  return (
    <Card>
      <Field label="Headline (optional)" value={title} change={T} maxLength={220} />
      <Field label="Your review" value={content} change={C} multi maxLength={4000} />
      <Check label="Contains spoilers" value={isSpoiler} set={S} />
      <Text style={s.note}>Update verdict with this review (optional)</Text>
      <Chips options={choices} selected={[verdict]} pick={(v) => V(v === verdict ? '' : v)} />
      <Row>
        <Button
          label={mine ? 'Save review' : 'Publish review'}
          hot
          disabled={!content.trim() || busy}
          press={async () => {
            const r = await send(
              mine ? 'reviews/' + mine.id : 'reviews',
              {
                [item.mediaType === 'movie' ? 'movieId' : 'tvShowId']: item.id,
                title,
                content,
                isSpoiler,
                verdict: verdict || undefined,
              },
              mine ? 'PUT' : 'POST',
            )
            if (r) close()
          }}
        />
        <Link label="Cancel" press={close} />
      </Row>
    </Card>
  )
}
export function Review({ review: r, feed = false }: { review: any; feed?: boolean }) {
  const { open, user } = useApp(),
    { send } = useTask()
  const [visible, V] = useState(!r.isSpoiler),
    [show, S] = useState(false),
    [report, R] = useState(false),
    [reason, F] = useState(''),
    [content, C] = useState('')
  const path = 'reviews/' + r.id,
    comments = useData(show ? path + '/comments' : null)
  const work = r.movie || r.tvShow,
    own = user?.id === r.user?.id
  return (
    <Card>
      <Byline user={r.user} when={r.createdAt} />
      {work?.tmdbId && (
        <Link
          active
          label={work.title || work.name}
          press={() =>
            open(
              media({
                media_type: r.movie ? 'movie' : 'tv',
                title: work.title || work.name,
                id: work.tmdbId,
              }),
            )
          }
        />
      )}
      {!!r.verdict && <Text style={s.eyebrow}>{r.verdict.toUpperCase()}</Text>}
      {visible ? (
        <>
          {!!r.title && <Text style={s.label}>{r.title}</Text>}
          <Text style={s.body}>{r.content}</Text>
        </>
      ) : (
        <Button label="Reveal spoiler" icon="eye" press={() => V(true)} />
      )}
      <Row>
        {!feed && !own ? (
          <>
            <Link
              active={r.isLiked}
              label={(r.isLiked ? 'Liked ' : 'Like ') + r.likesCount}
              press={() => void send(path + '/likes', undefined, r.isLiked ? 'DELETE' : 'POST')}
            />
            <Link
              active={r.helpful}
              label={'Helpful ' + r.helpfulCount}
              press={() =>
                void send('review-actions', { reviewId: r.id, action: r.helpful ? 'undo' : 'helpful' })
              }
            />
          </>
        ) : (
          <Text style={s.note}>{r.likesCount ?? r._count?.likes} likes</Text>
        )}
        <Link label={'Comments ' + (r.commentsCount ?? r._count?.comments ?? 0)} press={() => S(!show)} />
        {!own && <Link label="Report" press={() => R(!report)} />}
      </Row>
      {report && (
        <>
          <Field label="Why are you reporting this?" value={reason} change={F} maxLength={500} />
          <Button
            label="Submit report"
            disabled={reason.trim().length < 3}
            press={async () => {
              if (
                await send(
                  'review-actions',
                  { reviewId: r.id, action: 'report', reason },
                  'POST',
                  'Report sent for review.',
                )
              )
                R(false)
            }}
          />
        </>
      )}
      {show && (
        <>
          <Load q={comments}>
            {(d) =>
              d.comments.map((c: any) => (
                <View key={c.id} style={{ gap: 6, paddingLeft: 12 }}>
                  <Byline user={c.user} when={c.createdAt} />
                  <Text style={s.body}>{c.content}</Text>
                </View>
              ))
            }
          </Load>
          <Field label="Add a comment" value={content} change={C} maxLength={1000} />
          <Button
            label="Post comment"
            disabled={!content.trim()}
            press={async () => {
              if (await send(path + '/comments', { content })) C('')
            }}
          />
        </>
      )}
    </Card>
  )
}
