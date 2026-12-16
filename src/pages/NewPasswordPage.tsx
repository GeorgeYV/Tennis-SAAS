import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { FullScreenLoader } from '@/components/layout/FullScreenLoader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import { updatePassword } from '@/services/auth'

// Opened from the password reset email: Supabase signs the user in from the
// link, then they choose a new password here.
export function NewPasswordPage() {
  const { loading, session } = useSession()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <FullScreenLoader />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError('Las dos contraseñas no coinciden.')
      return
    }
    setSubmitting(true)
    try {
      await updatePassword(password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(toSpanishError(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Nueva contraseña</CardTitle>
          <CardDescription>
            {session ? 'Escribe la contraseña que usarás desde ahora.' : 'Este enlace no es válido o ya caducó.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {session ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="new-password">Contraseña nueva</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <p className="text-sm text-muted-foreground">Mínimo 6 caracteres.</p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="confirm-password">Repite la contraseña</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              {error && (
                <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" disabled={submitting}>
                {submitting ? 'Guardando…' : 'Guardar contraseña'}
              </Button>
            </form>
          ) : (
            <Button asChild size="lg" className="w-full">
              <Link to="/login">Pedir un enlace nuevo</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
