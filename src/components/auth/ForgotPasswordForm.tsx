import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import { requestPasswordReset } from '@/services/auth'

type ForgotPasswordFormProps = {
  initialEmail: string
  onBack: () => void
}

// Sends the password reset email. The same message is shown whether or not
// the account exists, so the form can't be used to discover emails.
export function ForgotPasswordForm({ initialEmail, onBack }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
    } catch (err) {
      setError(toSpanishError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Recuperar contraseña</CardTitle>
        <CardDescription>Te enviaremos un enlace para crear una contraseña nueva.</CardDescription>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="flex flex-col gap-5">
            <p role="status" className="rounded-md border-2 border-primary p-3 font-semibold">
              Si hay una cuenta con ese correo, te llegará un enlace en unos minutos. Revisa también la carpeta de spam.
            </p>
            <Button type="button" size="lg" onClick={onBack}>
              Volver a iniciar sesión
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="reset-email">Correo electrónico</Label>
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {error && (
              <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? 'Enviando…' : 'Enviar enlace'}
            </Button>
            <Button type="button" variant="ghost" onClick={onBack}>
              Volver a iniciar sesión
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
