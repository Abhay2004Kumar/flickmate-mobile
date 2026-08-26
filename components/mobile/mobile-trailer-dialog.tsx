'use client'

import { Loader2, X } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface MobileTrailerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  loading: boolean
  trailerKey: string | null
  title: string
}

export function MobileTrailerDialog({ open, onOpenChange, loading, trailerKey, title }: MobileTrailerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-none w-screen h-[100dvh] p-0 gap-0 rounded-none border-0 bg-black inset-0 translate-x-0 translate-y-0 top-0 left-0"
      >
        <DialogTitle className="sr-only">{title} trailer</DialogTitle>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(false)}
          className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 z-10 bg-black/60 text-white rounded-full h-10 w-10"
          aria-label="Close trailer"
        >
          <X className="w-5 h-5" />
        </Button>

        <div className="w-full h-full flex items-center justify-center">
          {loading ? (
            <Loader2 className="w-8 h-8 text-flickmate-muted animate-spin" />
          ) : trailerKey ? (
            <iframe
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&playsinline=1`}
              title={`${title} trailer`}
              className="w-full aspect-video max-h-full"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
            />
          ) : (
            <p className="text-flickmate-muted text-sm px-6 text-center">No trailer is available for {title} yet.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
