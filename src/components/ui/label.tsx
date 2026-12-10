import * as React from 'react'

import { cn } from '@/lib/utils'

// shadcn/ui label (native <label>, no extra dependency).
function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn('flex items-center gap-2 text-base font-semibold select-none', className)}
      {...props}
    />
  )
}

export { Label }
