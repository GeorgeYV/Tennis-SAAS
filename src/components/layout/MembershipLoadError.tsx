import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signOut } from '@/services/auth'

import { AuthLayout } from './AuthLayout'

// Shown when the user's academy could not be loaded (no internet, server
// down). Retrying is safe; nothing was changed.
export function MembershipLoadError({ message }: { message: string }) {
  const { retryMembership } = useSession()
  return (
    <AuthLayout>
      <Card role="alert">
        <CardHeader>
          <CardTitle className="text-2xl">No pudimos cargar tu academia</CardTitle>
          <CardDescription>Revisa tu conexión a internet y vuelve a intentarlo.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm break-words text-muted-foreground">{message}</p>
          <Button size="lg" onClick={retryMembership}>
            Reintentar
          </Button>
          <Button variant="ghost" onClick={() => void signOut()}>
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
