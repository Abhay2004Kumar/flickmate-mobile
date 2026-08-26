'use client'

import { motion, useReducedMotion } from 'framer-motion'

// Wraps any element (typically a Button/Link CTA) with a tactile hover-lift
// + tap-press animation. Respects prefers-reduced-motion by rendering the
// child inert (no scale/translate) when the user has that preference set.
export function MotionPress({
  children,
  className,
  hoverScale = 1.04,
  tapScale = 0.96,
}: {
  children: React.ReactNode
  className?: string
  hoverScale?: number
  tapScale?: number
}) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      whileHover={{ scale: hoverScale }}
      whileTap={{ scale: tapScale }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
    >
      {children}
    </motion.div>
  )
}
