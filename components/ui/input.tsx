import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-flickmate placeholder:text-flickmate-text-muted selection:bg-flickmate-red selection:text-white bg-flickmate-tertiary border-flickmate h-9 w-full min-w-0 rounded-md border px-3 py-1 text-base transition-all outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm text-flickmate flat",
        "focus-visible:border-flickmate-red focus-visible:ring-flickmate-red/20 focus-visible:ring-[3px]",
        "aria-invalid:ring-flickmate-red/20 aria-invalid:border-flickmate-red",
        className
      )}
      {...props}
    />
  )
}

export { Input }
