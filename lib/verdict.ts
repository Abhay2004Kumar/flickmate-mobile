export const choices = ['Masterpiece', 'Worth Watching', 'Casual Watch', 'Skip'] as const
export type Choice = (typeof choices)[number]
export type Counts = Partial<Record<Choice, number>>
export type Ballot = { counts: Counts; mine?: Choice }

export function summarize(counts: Counts) {
  const total = choices.reduce((sum, value) => sum + (counts[value] || 0), 0)
  const max = Math.max(...choices.map((value) => counts[value] || 0))
  const leaders = choices.filter((value) => counts[value] === max)
  return { total, leader: total && leaders.length === 1 ? leaders[0] : undefined }
}
