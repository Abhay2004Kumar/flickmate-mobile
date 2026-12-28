'use client'
export default function PageError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="frame stacks">
      <h1>We could not load this page.</h1>
      <div>
        <button className="act hot" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  )
}
