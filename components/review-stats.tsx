import { choices, summarize, type Counts } from '@/lib/verdict'
import { Gauge, ChartNoAxesColumn } from 'lucide-react'

// Arc lengths encode the four actual shares. No weighted score or implied consensus.
export function VerdictMeter({ counts }: { counts: Counts }) {
  const { total, leader } = summarize(counts)
  const order = [...choices].reverse()
  const arc = 'M 10 110 A 100 100 0 0 1 210 110'
  return (
    <div className="verdict-dial" aria-live="polite">
      <svg viewBox="0 0 220 117" aria-hidden="true" fill="none" strokeWidth="13">
        <path d={arc} stroke="#33353f" pathLength="100" strokeDasharray={total ? undefined : '24 1'} />
        {total > 0 &&
          order.map((choice, i) => {
            const n = counts[choice] || 0
            if (!n) return null
            const start = (order.slice(0, i).reduce((s, c) => s + (counts[c] || 0), 0) * 100) / total
            return (
              <path
                key={choice}
                d={arc}
                data-vote={choice}
                stroke="var(--tone)"
                pathLength="100"
                strokeDasharray={(100 * n) / total + ' 101'}
                strokeDashoffset={-start}
              />
            )
          })}
      </svg>
      <div data-vote={leader}>
        {total ? <ChartNoAxesColumn size={22} /> : <Gauge size={22} />}
        <strong>{leader || (total ? 'Mixed' : 'No votes yet')}</strong>
        <span>
          {total.toLocaleString()} {total === 1 ? 'vote' : 'votes'}
        </span>
      </div>
    </div>
  )
}
