import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { signOut } from '@/services/auth'

const ROLE_LABELS = { owner: 'Director', coach: 'Entrenador', player: 'Alumno / Padre' } as const

// Signed-in user's email and role, and the sign-out button.
export function AccountCard() {
  const { session, membership } = useSession()
  if (!membership) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tu cuenta</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p>
          <span className="font-semibold">Correo:</span> {session?.user.email}
        </p>
        <p>
          <span className="font-semibold">Rol:</span> {ROLE_LABELS[membership.role]} en {membership.academy.name}
        </p>
        <Button variant="outline" onClick={() => signOut()}>
          Cerrar sesión
        </Button>
      </CardContent>
    </Card>
  )
}
