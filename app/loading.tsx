export default function Loading() {
  return (
    <div className="frame animate-pulse stacks" aria-label="Loading" role="status">
      <div className="h-64 bg-muted rounded-lg" />
      <div className="poster-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-[2/3] bg-muted rounded-lg" />
        ))}
      </div>
    </div>
  )
}
