import { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Button, Chips, Gallery, styles as s } from './ui'
import {
  useApp,
  useData,
  useTask,
  Card,
  Row,
  Field,
  Link,
  Check,
  Page,
  Load,
  Byline,
  SignIn,
  Pager,
  Confirm,
  format,
} from './core'

import type { Title } from './api'
import { Review } from './reviews'
import { Collections } from './library'
const base = [
  'Reviews',
  'Following',
  'Discussions',
  'Polls',
  'Quizzes',
  'Reviewers',
  'Collections',
  'Leaderboard',
  'Badges',
]
export function Community({ initial }: { initial?: string }) {
  const { user } = useApp(),
    [tab, T] = useState(initial || 'Reviews'),
    q = useData('community/stats')
  const tabs = user && ['MODERATOR', 'ADMIN'].includes(user.role) ? [...base, 'Reports'] : base
  return (
    <Page title="Community">
      {q.data && (
        <Text style={s.note}>
          {q.data.data.members} {q.data.data.members === 1 ? 'member' : 'members'} · {q.data.data.discussions}{' '}
          discussions · {q.data.data.activePolls} active polls
        </Text>
      )}
      <Chips options={tabs} selected={[tab]} pick={T} />
      {tab === 'Collections' ? (
        <Collections />
      ) : tab === 'Following' ? (
        user ? (
          <FollowingFeed userId={user.id} />
        ) : (
          <SignIn />
        )
      ) : (
        <Feed key={tab} tab={tab} />
      )}
    </Page>
  )
}
function FollowingFeed({ userId }: { userId: string }) {
  const [page, set] = useState(1)
  const { send, busy } = useTask()
  const profiles = useData('social?mode=following&id=' + userId + '&page=' + page)
  return (
    <>
      <Text style={s.section}>People you follow</Text>
      <Load q={profiles}>
        {(rows: any[]) => (
          <>
            {!rows.length ? (
              <Text style={s.note}>You are not following anyone yet.</Text>
            ) : (
              rows.map((member) => (
                <Card key={member.id}>
                  <Row>
                    <View style={{ flex: 1 }}>
                      <Byline user={member} />
                    </View>
                    <Button
                      label="Unfollow"
                      icon="user-check"
                      disabled={busy}
                      press={() => void send('social', { followingId: member.id, follow: false })}
                    />
                  </Row>
                </Card>
              ))
            )}
            <Pager page={page} more={rows.length === 12} set={set} />
          </>
        )}
      </Load>
      <Text style={s.section}>Reviews from following</Text>
      <Feed tab="Following" />
    </>
  )
}
export function Member({ id }: { id: string }) {
  const { user } = useApp(),
    q = useData('social?mode=member&id=' + id),
    [tab, T] = useState('Reviews')
  const { send } = useTask()
  return (
    <Page title="Member">
      <Load q={q}>
        {(p) => (
          <>
            <Card>
              <Byline user={p.user} />
              {!!p.user.bio && <Text style={s.body}>{p.user.bio}</Text>}
              {!!p.genres?.length && <Text style={s.note}>{p.genres.join(' · ')}</Text>}
              {p.user._count && (
                <Row>
                  <Link label={p.user._count.followers + ' followers'} press={() => T('Followers')} />
                  <Link label={p.user._count.following + ' following'} press={() => T('Following')} />
                </Row>
              )}
              {user?.id !== id && (
                <Button
                  label={p.following ? 'Unfollow' : 'Follow'}
                  icon={p.following ? 'user-check' : 'user-plus'}
                  hot={!p.following}
                  press={() => void send('social', { followingId: id, follow: !p.following })}
                />
              )}
            </Card>
            {p.private ? (
              <Text style={s.body}>This profile is private.</Text>
            ) : (
              <>
                <Chips
                  options={[
                    'Reviews',
                    'Collections',
                    'Followers',
                    'Following',
                    ...(p.watchlist ? ['Watchlist'] : []),
                    ...(p.watched ? ['Watched'] : []),
                  ]}
                  selected={[tab]}
                  pick={T}
                />
                {tab === 'Collections' ? <Collections owner={id} /> : <Feed key={tab} tab={tab} id={id} />}
              </>
            )}
          </>
        )}
      </Load>
    </Page>
  )
}
function Feed({ tab, id }: { tab: string; id?: string }) {
  const { open, go } = useApp(),
    [page, set] = useState(1),
    [term, Q] = useState(''),
    [filter, F] = useState(tab === 'Leaderboard' ? 'All time' : 'All')
  const social =
    'social?mode=' + (tab === 'Following' && !id ? 'friends' : tab.toLowerCase()) + (id ? '&id=' + id : '')
  const paths: Record<string, string> = {
    Discussions:
      filter === 'Trending' ? 'social?mode=discussions' : 'discussions?search=' + encodeURIComponent(term),
    Polls: 'polls?active=' + (filter === 'Active'),
    Quizzes: 'quiz',
    Leaderboard:
      'leaderboard?timeframe=' + ({ 'All time': 'all', Week: 'week', Month: 'month' } as any)[filter],
    Badges: 'badges',
    Reports: 'review-actions',
    Watchlist: 'collections?list=watchlist&owner=' + id,
    Watched: 'collections?list=watched&owner=' + id,
  }
  const path = paths[tab] || social,
    q = useData(path + (path.includes('?') ? '&' : '?') + 'page=' + page)
  const opts =
    tab === 'Leaderboard'
      ? ['All time', 'Week', 'Month']
      : tab === 'Polls'
        ? ['All', 'Active']
        : tab === 'Discussions'
          ? ['All', 'Trending']
          : []
  return (
    <>
      {opts.length > 0 && (
        <Chips
          options={opts}
          selected={[filter]}
          pick={(v) => {
            F(v)
            set(1)
          }}
        />
      )}
      {tab === 'Discussions' && filter !== 'Trending' && (
        <Field
          label="Find a discussion"
          value={term}
          change={(v) => {
            Q(v)
            set(1)
          }}
        />
      )}
      {['Polls', 'Discussions', 'Quizzes'].includes(tab) && <Compose tab={tab} />}
      <Load q={q}>
        {(d) => {
          const rows: any[] = d.data || d.quizzes || d
          const more = d.pagination
            ? (d.pagination.pages ||
                d.pagination.totalPages ||
                Math.ceil(d.pagination.total / d.pagination.limit)) > page
            : path.startsWith('social') && rows.length === 12
          return (
            <>
              {!rows.length && (
                <Text style={s.body}>
                  {tab === 'Following' && !id
                    ? 'No reviews from people you follow yet.'
                    : 'Nothing to show here yet.'}
                </Text>
              )}
              {['Watched', 'Watchlist'].includes(tab) ? (
                <Gallery items={rows} open={open} />
              ) : (
                rows.map((r, i) => {
                  if (tab === 'Reviews' || (tab === 'Following' && !id))
                    return <Review feed key={r.id} review={r} />
                  if (tab === 'Discussions')
                    return (
                      <Card key={r.id}>
                        <Byline user={r.user} when={r.createdAt} />
                        <Pressable onPress={() => go('Discussion', r.id)}>
                          <Text style={s.section}>{r.title}</Text>
                          <Text numberOfLines={3} style={s.body}>
                            {r.content}
                          </Text>
                        </Pressable>
                        <Link
                          active
                          label={r._count.replies + ' replies   ·   ' + r._count.likes + ' likes   →'}
                          press={() => go('Discussion', r.id)}
                        />
                      </Card>
                    )
                  if (tab === 'Polls') return <Poll key={r.id} poll={r} />
                  if (tab === 'Quizzes')
                    return (
                      <Card key={r.id}>
                        <Text style={s.section}>{r.title}</Text>
                        <Text style={s.note}>{r._count.attempts} attempts</Text>
                        <Button label="Play quiz" hot press={() => go('Quiz', r.id)} />
                      </Card>
                    )
                  if (tab === 'Badges')
                    return (
                      <Card key={r.id}>
                        <Text style={s.eyebrow}>{r.category}</Text>
                        <Text style={s.section}>{r.name}</Text>
                        <Text style={s.body}>{r.description}</Text>
                        <Text style={s.note}>{r._count.userBadges} earned</Text>
                      </Card>
                    )
                  if (tab === 'Reports') return <Report key={r.id} row={r} />
                  return (
                    <Card key={r.id}>
                      <Byline user={r} />
                      {tab === 'Leaderboard' && (
                        <Text style={s.label}>
                          #{r.rank || (page - 1) * 20 + i + 1} · {r.points} points · Level {r.level}
                        </Text>
                      )}
                      {tab === 'Reviewers' && <Text style={s.note}>{r.reviews} reviews</Text>}
                    </Card>
                  )
                })
              )}
              <Pager page={page} more={more} set={set} />
            </>
          )
        }}
      </Load>
    </>
  )
}
function Report({ row }: { row: any }) {
  const { send } = useTask()
  return (
    <Card>
      <Text style={s.label}>{row.reason}</Text>
      <Text style={s.body}>{row.review.content}</Text>
      <Row>
        {['hide', 'dismiss'].map((action) => (
          <Confirm
            key={action}
            label={format(action)}
            press={() => void send('review-actions', { reviewId: row.reviewId, action })}
          />
        ))}
      </Row>
    </Card>
  )
}
function Compose({ tab }: { tab: string }) {
  const [show, S] = useState(false),
    [title, T] = useState(''),
    [content, C] = useState(''),
    [multi, M] = useState(false),
    [type, Y] = useState('Movie'),
    [end, E] = useState('No deadline')
  const { go, user } = useApp(),
    { send, busy } = useTask(),
    quiz = tab === 'Quizzes',
    poll = tab === 'Polls'
  const label = quiz ? 'Generate quiz' : poll ? 'Create poll' : 'Start discussion'
  const options = content
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
  async function submit() {
    const data = quiz
      ? await send('quiz', { topic: title, type: type.toLowerCase() })
      : poll
        ? await send('polls', {
            question: title,
            options,
            multipleChoice: multi,
            endsAt:
              end === 'No deadline'
                ? undefined
                : new Date(Date.now() + parseInt(end) * 86400000).toISOString(),
          })
        : await send('discussions', { title, content })
    if (data) {
      S(false)
      T('')
      C('')
      if (quiz) go('Quiz', data.quiz.id)
      else if (!poll) go('Discussion', data.data.id)
    }
  }
  return !show ? (
    <Button label={label} hot icon="plus" press={() => (user ? S(true) : go('Sign in'))} />
  ) : (
    <Card>
      {quiz && <Chips options={['Movie', 'Actor']} selected={[type]} pick={Y} />}
      <Field
        label={quiz ? type + ' name' : poll ? 'Question' : 'Discussion title'}
        value={title}
        change={T}
        maxLength={120}
      />
      {!quiz && (
        <Field
          label={poll ? 'Options (one per line)' : 'Start the conversation'}
          value={content}
          change={C}
          multi
          maxLength={4000}
        />
      )}
      {poll && (
        <>
          <Check label="Allow multiple choices" value={multi} set={M} />
          <Chips options={['No deadline', '1 day', '7 days', '30 days']} selected={[end]} pick={E} />
        </>
      )}
      <Row>
        <Button
          label={busy ? 'Working…' : label}
          hot
          disabled={busy || !title.trim() || (!quiz && !content.trim()) || (poll && options.length < 2)}
          press={submit}
        />
        <Link label="Cancel" press={() => S(false)} />
      </Row>
    </Card>
  )
}
function Poll({ poll: p }: { poll: any }) {
  const [editing, edit] = useState(false),
    [question, Q] = useState(p.question),
    [choices, C] = useState(p.options.join('\n'))
  const { user } = useApp(),
    { send, busy } = useTask()
  const closed = p.endsAt && Date.parse(p.endsAt) < Date.now(),
    mine = p.votes.filter((v: any) => v.mine || (v.userId === user?.id && user))
  return (
    <Card>
      <Byline user={p.user} when={p.createdAt} />
      <Text style={s.section}>{p.question}</Text>
      <Text style={s.note}>
        {closed ? 'Closed' : p.multipleChoice ? 'Choose one or more' : 'Choose one'} · {p.votes.length} votes
      </Text>
      {p.options.map((option: string, i: number) => {
        const n = p.votes.filter((v: any) => v.optionIndex === i).length,
          voted = mine.some((v: any) => v.optionIndex === i)
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: voted }}
            onPress={() => void send('polls/vote', { pollId: p.id, optionIndex: i })}
            disabled={busy || closed || voted || (!p.multipleChoice && !!mine.length)}
            style={{ backgroundColor: '#20202b', borderRadius: 12, padding: 14, overflow: 'hidden' }}
          >
            <View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                backgroundColor: voted ? '#9e1a36' : '#34364a',
                width: ((n * 100) / (p.votes.length || 1) + '%') as any,
              }}
            />
            <View style={s.row}>
              <Text style={[s.label, { flex: 1 }]}>
                {voted ? '✓ ' : ''}
                {option}
              </Text>
              <Text style={s.label}>{n}</Text>
            </View>
          </Pressable>
        )
      })}
      {user?.id === p.userId && (
        <>
          {!p.votes.length && <Link label={editing ? 'Cancel' : 'Edit poll'} press={() => edit(!editing)} />}
          {editing && (
            <>
              <Field label="Poll question" value={question} change={Q} />
              <Field label="Options (one per line)" multi value={choices} change={C} />
              <Button
                label="Save poll"
                press={async () => {
                  if (
                    await send(
                      'polls/' + p.id,
                      {
                        question,
                        options: choices
                          .split('\n')
                          .map((v: string) => v.trim())
                          .filter(Boolean),
                      },
                      'PATCH',
                    )
                  )
                    edit(false)
                }}
              />
            </>
          )}
          <Confirm label="Delete poll" press={() => void send('polls/' + p.id, undefined, 'DELETE')} />
        </>
      )}
    </Card>
  )
}
export function Discussion({ id }: { id: string }) {
  const path = 'discussions/' + id,
    q = useData(path),
    replies = useData(path + '/replies')
  return (
    <Page title="Discussion">
      <Load q={q}>
        {(d) => (
          <>
            <Post row={d.data} path={path} root={path} locked={d.data.isLocked} />
            <Text style={s.section}>Replies</Text>
            <Load q={replies}>
              {(r) =>
                r.data.map((post: any) => (
                  <Post
                    key={post.id}
                    row={post}
                    path={'replies/' + post.id}
                    root={path}
                    locked={d.data.isLocked}
                  />
                ))
              }
            </Load>
          </>
        )}
      </Load>
    </Page>
  )
}
function Post({
  row: r,
  path,
  root,
  locked,
  child = false,
}: {
  row: any
  path: string
  root: string
  locked: boolean
  child?: boolean
}) {
  const { user, back } = useApp(),
    { send, busy } = useTask()
  const topic = root === path,
    [edit, E] = useState(false),
    [reply, R] = useState(topic),
    [message, M] = useState(''),
    [content, C] = useState(r.content),
    [title, T] = useState(r.title || '')
  return (
    <Card>
      <Byline user={r.user} when={r.createdAt} />
      {edit ? (
        <>
          {topic && <Field label="Title" value={title} change={T} />}
          <Field multi label="Edit message" value={content} change={C} />
          <Button
            label="Save changes"
            hot
            disabled={!content.trim()}
            press={async () => {
              if (await send(path, { content, ...(topic ? { title } : {}) }, 'PATCH')) E(false)
            }}
          />
        </>
      ) : (
        <>
          {!!r.title && <Text style={s.section}>{r.title}</Text>}
          <Text style={s.body}>{r.content}</Text>
        </>
      )}
      <Row>
        <Link
          active={r.isLikedByUser}
          label={(r.isLikedByUser ? 'Liked ' : 'Like ') + r._count.likes}
          press={() => void send(path + '/like', {})}
        />
        {!topic && !child && !locked && <Link label="Reply" press={() => R(!reply)} />}
        {r.userId === user?.id && (
          <>
            <Link label={edit ? 'Cancel' : 'Edit'} press={() => E(!edit)} />
            <Confirm
              label="Delete"
              press={async () => {
                if ((await send(path, undefined, 'DELETE')) && topic) back()
              }}
            />
          </>
        )}
      </Row>
      {!locked && reply && (
        <>
          <Field label="Your reply" value={message} change={M} multi />
          <Button
            label="Post reply"
            hot
            disabled={busy || !message.trim()}
            press={async () => {
              if (await send(root + '/replies', { content: message, parentId: topic ? undefined : r.id })) {
                M('')
                R(topic)
              }
            }}
          />
        </>
      )}
      {r.children?.map((c: any) => (
        <Post key={c.id} row={c} path={'replies/' + c.id} root={root} locked={locked} child />
      ))}
    </Card>
  )
}
export function Quiz({ id }: { id: string }) {
  const path = 'quiz/' + id,
    q = useData(path),
    { send, busy } = useTask(),
    [answers, A] = useState<number[]>([]),
    [start] = useState(Date.now),
    [result, R] = useState<any>()
  return (
    <Page title={q.data?.quiz.title || 'Quiz'}>
      <Load q={q}>
        {({ quiz }) => (
          <>
            {result && (
              <Card>
                <Text style={s.title}>
                  {result.attempt.score} / {result.attempt.maxScore}
                </Text>
                <Text style={s.body}>{result.attempt.pointsEarned} points earned</Text>
              </Card>
            )}
            {quiz.questions.map((item: any, i: number) => (
              <Card key={i}>
                <Text style={s.eyebrow}>QUESTION {i + 1} OF {quiz.questions.length}</Text>
                <Text style={s.label}>{item.question}</Text>
                {item.options.map((v: string, j: number) => (
                  <Pressable
                    key={j}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: answers[i] === j }}
                    disabled={busy || !!result}
                    style={{
                      borderRadius: 10,
                      padding: 12,
                      backgroundColor:
                        result?.results[i]?.correctAnswer === j
                          ? '#14664d'
                          : answers[i] === j
                            ? '#b91a3e'
                            : '#20212a',
                    }}
                    onPress={() => {
                      const a = [...answers]
                      a[i] = j
                      A(a)
                    }}
                  >
                    <Text style={s.label}>{v}</Text>
                  </Pressable>
                ))}
                {result && <Text style={s.body}>{result.results[i].explanation}</Text>}
              </Card>
            ))}
            {!result && (
              <Button
                label="Submit answers"
                hot
                disabled={busy || answers.filter(Number.isInteger).length !== quiz.questions.length}
                press={async () =>
                  R(await send(path, { answers, timeSpent: Math.floor((Date.now() - start) / 1000) }))
                }
              />
            )}
          </>
        )}
      </Load>
    </Page>
  )
}
