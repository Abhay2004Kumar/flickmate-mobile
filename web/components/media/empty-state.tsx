import type { LucideIcon } from 'lucide-react'
import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: LucideIcon
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({ title, description, icon: Icon = SearchX, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <div className="w-14 h-14 rounded-full bg-flickmate-tertiary flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-flickmate-muted" />
      </div>
      <h3 className="text-flickmate font-semibold text-lg mb-1">{title}</h3>
      {description && <p className="text-flickmate-muted text-sm max-w-sm mb-4">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} className="btn-flickmate-primary">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
