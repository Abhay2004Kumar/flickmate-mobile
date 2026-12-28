export function PageShell({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`container-mobile mx-auto py-8 sm:py-10 ${className}`}>{children}</div>
}
