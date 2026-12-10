import { Link } from 'react-router'

import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="text-muted-foreground">La página que buscas no existe.</p>
      <Button asChild size="lg">
        <Link to="/">Volver a Hoy</Link>
      </Button>
    </div>
  )
}
