import { useState, type FormEvent } from 'react'

import { useSession } from '@/app/useSession'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'
import { joinWithCode } from '@/services/family'

// Codes are 12 characters, digits 0-9 and letters A-F, once dashes and
// spaces are removed.
const CODE_PATTERN = /^[0-9A-F]{12}$/

type AddStudentCodeFormProps = {
  onLinked: () => Promise<void>
}

// Lets a family account that is already in the academy link one more student.
export function AddStudentCodeForm({ onLinked }: AddStudentCodeFormProps) {
  const { refreshMembership } = useSession()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSuccess(false)
    if (!CODE_PATTERN.test(code.replace(/[\s-]/g, '').toUpperCase())) {
      setError('Revisa el código: tiene 12 caracteres, solo números y letras de la A a la F (por ejemplo 1A2B-3C4D-5E6F).')
      return
    }
    setSubmitting(true)
    try {
      await joinWithCode(code, null)
      setCode('')
      setSuccess(true)
    } catch (err) {
      setError(toSpanishError(err))
      // The account may have left the academy meanwhile (its last student was
      // unlinked). Reloading the membership lets the route guard send it to
      // "Tengo un código", which asks for the name a new membership needs.
      try {
        await refreshMembership()
      } catch (refreshErr) {
        console.error('Could not refresh membership after a failed code', refreshErr)
        setError('No pudimos comprobar tu cuenta. Recarga la página e inténtalo de nuevo.')
      }
    }
    // Reload even after an error: the link may have been saved anyway.
    await onLinked()
    setSubmitting(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="family-code">Código del alumno</Label>
        <Input
          id="family-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={20}
          autoCapitalize="characters"
          autoComplete="off"
          placeholder="XXXX-XXXX-XXXX"
          className="font-mono text-lg tracking-wider"
          disabled={submitting}
          required
        />
      </div>
      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-md border-2 border-primary p-3 font-semibold">
          Alumno agregado.
        </p>
      )}
      <Button type="submit" size="lg" disabled={submitting}>
        {submitting ? 'Agregando…' : 'Agregar alumno'}
      </Button>
    </form>
  )
}
