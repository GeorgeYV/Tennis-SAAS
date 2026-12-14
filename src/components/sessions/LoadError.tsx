import { Button } from '@/components/ui/button'

// Error box with a retry button, used while loading session screens.
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-md border-2 border-destructive p-3">
      <p className="font-semibold text-destructive">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  )
}
