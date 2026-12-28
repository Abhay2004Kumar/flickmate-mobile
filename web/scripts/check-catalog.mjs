// Run against a local FlickMate server. No account or database writes are needed.
import assert from 'node:assert/strict'
import { test } from 'node:test'

const base = new URL(process.env.FLICKMATE_TEST_URL || 'http://127.0.0.1:3000')
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw new Error('Use a local test server.')

async function api(path, body, status = 200) {
  const result = await fetch(new URL('/api/' + path, base), {
    method: body ? 'POST' : 'GET',
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(45000),
  })
  assert.equal(result.status, status, path)
  return result.json()
}

test('watchlist and social actions require sign-in', async () => {
  for (const name of ['watchlist', 'watched', 'favorites', 'reminders']) await api(name, undefined, 401)
  for (const name of ['collections', 'verdict', 'social', 'review-actions', 'random'])
    await api(name, {}, 401)
})
test('invalid filters fail before requesting metadata', async () => {
  await api('catalog?name=week&page=0', undefined, 400)
  await api('catalog?name=title&id=1&type=tv&region=ZZ', undefined, 400)
  await api('recommendations', { filters: { runtime: -1 } }, 400)
  await api('recommendations', { history: Array(9).fill('comedy') }, 400)
})
test('anime discovery and title search combine format, year and genre', async () => {
  await api('catalog?name=anime&genre=invalid', undefined, 400)
  await api('catalog?name=anime&year=1800', undefined, 400)
  const { items } = await api('catalog?name=anime')
  assert.ok(items.some((m) => m.mediaType === 'movie') && items.some((m) => m.mediaType === 'tv'))
  assert.ok(items.every((m) => m.genreIds.includes(16)))
  for (const [query, format, year, genre, genreId, title] of [
    ['Naruto', 'tv', 2002, 'Action', 10759, 'Naruto'],
    ['Spirited Away', 'movie', 2001, 'Fantasy', 14, 'Spirited Away'],
  ]) {
    const filters = new URLSearchParams({ name: 'anime', type: format, year: String(year), genre })
    for (const q of ['', query]) {
      filters.set('q', q)
      const results = await api('catalog?' + filters)
      assert.ok(results.items.length, filters.toString())
      assert.ok(
        results.items.every(
          (m) =>
            m.genreIds.includes(16) &&
            m.genreIds.includes(genreId) &&
            m.mediaType === format &&
            m.year === year,
        ),
      )
      if (q) assert.ok(results.items.some((m) => m.title === title))
    }
  }
  const liveAction = await api('catalog?name=anime&q=Breaking+Bad')
  assert.ok(!liveAction.items.some((m) => m.mediaType === 'tv' && m.id === 1396))
})

test('trending results link to matching detail metadata', async () => {
  const { items } = await api('catalog?name=week')
  assert.ok(items.length)
  for (const m of items.slice(0, 3)) {
    assert.ok(m.id > 0 && ['movie', 'tv'].includes(m.mediaType))
    const detail = await api('catalog?name=title&type=' + m.mediaType + '&id=' + m.id + '&region=IN')
    assert.equal(m.id, detail.id)
    assert.equal(detail.region, 'IN')
    assert.ok(Array.isArray(detail.providers))
  }
})
test('discovery only displays verified comedy films under two hours', async () => {
  const { data } = await api('recommendations', { filters: { type: 'movie', genre: 35, runtime: 119 } })
  assert.ok(data.recommendations.length)
  for (const title of data.recommendations) {
    assert.ok(title.runtime > 0 && title.runtime < 120 && title.genreIds.includes(35))
    assert.equal(title.tmdbData.id, title.id)
    assert.equal(title.tmdbData.title, title.title)
    assert.ok(!('confidence' in title))
  }
})

test('FlickMate Meter batches only actual votes across distinct movie and TV keys', async () => {
  const keys = ['movie:693134', 'tv:1399']
  const batch = await api('verdict?keys=' + keys.join(','))
  const choices = ['Masterpiece', 'Worth Watching', 'Casual Watch', 'Skip']
  for (const key of keys) {
    const ballot = await api('verdict?key=' + key)
    assert.equal(ballot.mine, undefined)
    assert.deepEqual(batch[key] || {}, ballot.counts)
    for (const [choice, votes] of Object.entries(ballot.counts)) {
      assert.ok(choices.includes(choice))
      assert.ok(Number.isInteger(votes) && votes > 0)
    }
    const [type, id] = key.split(':')
    const page = await api('reviews/' + type + '/' + id + '?view=verdicts')
    assert.equal(page.mine, null)
    for (const review of page.reviews) {
      assert.ok(!review.verdict || choices.includes(review.verdict))
      assert.equal(review.isLiked, false)
      assert.equal(review.helpful, false)
      assert.ok(!review.hidden)
    }
  }
  await api('verdict?keys=movie:0,tv:1399', undefined, 400)
})

test('public reviewer discovery only exposes public fields and no example feed', async () => {
  const retired = await fetch(new URL('/api/community/samples', base))
  assert.equal(retired.status, 404)
  const reviewers = await api('social?mode=reviewers')
  assert.ok(Array.isArray(reviewers))
  for (const member of reviewers) {
    assert.ok(member.reviews > 0)
    assert.equal(member.following, false)
    assert.deepEqual(Object.keys(member).sort(), ['following', 'id', 'image', 'name', 'reviews', 'username'])
  }
})

test('checkout rejects invalid donations', async () => {
  for (const route of ['payments/checkout', 'payments/create-intent']) {
    await api(route, { amount: 4900, donorEmail: 'example@example.invalid' }, 400)
    await api(route, { amount: 5000, donorEmail: 'invalid' }, 400)
    await api(route, { amount: 5000, currency: 'usd', donorEmail: 'example@example.invalid' }, 400)
  }
})
