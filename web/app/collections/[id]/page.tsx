import { CollectionDetail } from '@/components/library'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <section className="frame">
      <CollectionDetail id={(await params).id} />
    </section>
  )
}
