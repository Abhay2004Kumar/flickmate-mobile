import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-flickmate-red focus-visible:ring-flickmate-red/20 focus-visible:ring-[3px] transition-all flat",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-flickmate-red text-white hover:bg-flickmate-red-hover",
        secondary:
          "border-flickmate bg-transparent text-flickmate-text-secondary hover:bg-flickmate-tertiary",
        destructive:
          "border-transparent bg-flickmate-red text-white hover:bg-flickmate-red-hover",
        outline:
          "text-flickmate border-flickmate hover:bg-flickmate-tertiary hover:border-flickmate-text-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span"

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
