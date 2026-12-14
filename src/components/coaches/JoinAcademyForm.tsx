import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'

import { MembershipCheckError } from '@/lib/membershipCheckError'

export type JoinAcademyValues = {
  code: string
  displayName: string
}

type JoinAcademyFormProps = {
  onSubmit: (values: JoinAcademyValues) => Promise<void>
}

// Codes are 12 characters, digits 0-9 and letters A-F, once dashes and
// spaces are removed.
const CODE_PATTERN = /^[0-9A-F]{12}$/

export function JoinAcademyForm({ onSubmit }: JoinAcademyFormProps) {
  const [code, setCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (needsReload) return
    setError(null)
    const name = displayName.trim()
    if (name.length < 2) {
      setError('Escribe tu nombre (al menos 2 caracteres).')
      return
    }
    if (!CODE_PATTERN.test(code.replace(/[\s-]/g, '').toUpperCase())) {
      setError('Revisa el código: tiene 12 caracteres, solo números y letras de la A a la F (por ejemplo 1A2B-3C4D-5E6F).')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ code, displayName: name })
    } catch (err) {
      setError(toSpanishError(err))
      setNeedsReload(err instanceof MembershipCheckError)
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="join-name">Tu nombre</Label>
        <Input
          id="join-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={80}
          autoComplete="name"
          placeholder="Ej. Ana Torres"
          disabled={submitting}
          required
        />
        <p className="text-sm text-muted-foreground">Así te verán en la academia. Si eres padre o madre, escribe tu nombre, no el del alumno.</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="join-code">Código de la academia</Label>
        <Input
          id="join-code"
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

      {needsReload ? (
        <Button type="button" size="lg" onClick={() => window.location.reload()}>
          Recargar la página
        </Button>
      ) : (
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Uniéndote…' : 'Unirme a la academia'}
        </Button>
      )}
    </form>
  )
}
