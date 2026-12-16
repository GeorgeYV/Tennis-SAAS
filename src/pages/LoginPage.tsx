import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { FullScreenLoader } from '@/components/layout/FullScreenLoader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import { signIn, signUp } from '@/services/auth'

type Mode = 'login' | 'signup' | 'forgot'

export function LoginPage() {
  const { loading, session } = useSession()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <FullScreenLoader />
  // Once signed in, the app guard decides between home and "create academy".
  if (session) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password)
      } else {
        const { hasSession } = await signUp(email.trim(), password)
        if (!hasSession) {
          setNotice('Te enviamos un correo de confirmación. Ábrelo y luego inicia sesión aquí.')
          setMode('login')
        }
      }
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  function switchMode() {
    setMode(mode === 'login' ? 'signup' : 'login')
    setError(null)
    setNotice(null)
  }

  const isLogin = mode === 'login'

  if (mode === 'forgot') {
    return (
      <AuthLayout>
        <ForgotPasswordForm initialEmail={email} onBack={() => setMode('login')} />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{isLogin ? 'Iniciar sesión' : 'Crear cuenta'}</CardTitle>
          <CardDescription>
            {isLogin ? 'Entra con tu correo y contraseña.' : 'Regístrate para crear tu academia.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {!isLogin && <p className="text-sm text-muted-foreground">Mínimo 6 caracteres.</p>}
              {isLogin && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setNotice(null)
                    setMode('forgot')
                  }}
                  className="min-h-11 self-start font-semibold text-primary underline underline-offset-4"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="rounded-md border-2 border-primary p-3 font-semibold">
                {notice}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? 'Un momento…' : isLogin ? 'Entrar' : 'Crear cuenta'}
            </Button>
            <Button type="button" variant="ghost" onClick={switchMode}>
              {isLogin ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
