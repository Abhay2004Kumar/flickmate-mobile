import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none border-0 flat",
  {
    variants: {
      variant: {
        default: "bg-flickmate-red text-white hover:bg-flickmate-red-hover",
        destructive: "bg-flickmate-red text-white hover:bg-flickmate-red-hover",
        outline: "border border-flickmate bg-transparent text-flickmate hover:bg-flickmate-tertiary hover:border-flickmate-text-muted",
        secondary: "bg-flickmate-tertiary text-flickmate hover:bg-flickmate-border",
        ghost: "hover:bg-flickmate-tertiary text-flickmate",
        link: "text-flickmate-red underline-offset-4 hover:underline bg-transparent",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3 rounded-md",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5 rounded-md",
        lg: "h-12 px-6 has-[>svg]:px-4 rounded-lg text-base",
        icon: "size-9 rounded-md",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
