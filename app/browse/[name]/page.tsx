'use client'
import { redirect, useParams, useSearchParams } from 'next/navigation'
import { useState, Suspense } from 'react'
import { useShelf } from '@/hooks/use-catalog'
import { shelves } from '@/lib/catalog'
import { Grid, Retry } from '@/components/cinema'
function Results() {
  const params = useParams<{ name: string }>(),
    search = useSearchParams()
  if (params.name === 'anime') redirect('/anime' + (search.size ? '?' + search.toString() : ''))
  const name = params.name,
    [page, setPage] = useState(1),
    q = useShelf(name, page, search.get('type') || '')
  return (
    <section className="frame stacks">
      <h1>{shelves[name]}</h1>
      {q.isError ? (
        <Retry retry={() => q.refetch()} />
      ) : q.data ? (
        <>
          <Grid items={q.data.items} />
          <div className="actions">
            <button className="act" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            {page} / {q.data.pages}
            <button
              className="act"
              disabled={page >= q.data.pages}
              onClick={() => {
                setPage(page + 1)
                scrollTo(0, 0)
              }}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <p>Loading titles…</p>
      )}
    </section>
  )
}
export default function Browse() {
  return (
    <Suspense>
      <Results />
    </Suspense>
  )
}
