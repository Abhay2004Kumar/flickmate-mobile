import { Calendar } from '@/components/releases'
export default async function Upcoming({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams
  return <Calendar initial={mode === 'ott' || mode === 'digital' || mode === 'tv' ? mode : 'theatre'} />
}
