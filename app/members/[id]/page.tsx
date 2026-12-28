import { Profile } from '@/components/social'
export default async function Member({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="frame">
      <Profile id={(await params).id} />
    </div>
  )
}
