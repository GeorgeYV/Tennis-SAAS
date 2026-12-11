import * as React from 'react'

import { cn } from '@/lib/utils'

// shadcn/ui input, taller for touch use on court.
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-12 w-full min-w-0 rounded-md border-2 border-input bg-background px-3 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground file:mr-3 file:border-0 file:bg-transparent file:font-semibold focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
