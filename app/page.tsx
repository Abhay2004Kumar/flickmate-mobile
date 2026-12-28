import { Shelf, Spotlight } from '@/components/cinema'
import { Personal } from '@/components/personal'
import { shelves } from '@/lib/catalog'
export default function Home() {
  return (
    <>
      <Spotlight />
      <div className="home-rails">
        <Shelf name="week" />
        <Personal />
        {Object.keys(shelves)
          .filter((n) => !['week', 'picks'].includes(n))
          .map((name) => (
            <Shelf key={name} name={name} />
          ))}
      </div>
    </>
  )
}
