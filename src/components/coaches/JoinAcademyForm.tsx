import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toSpanishError } from '@/lib/errorMessage'

export type JoinAcademyValues = {
  code: string
  displayName: string
}

type JoinAcademyFormProps = {
  onSubmit: (values: JoinAcademyValues) => Promise<void>
}

// 12 letters/digits once dashes and spaces are removed.
const CODE_LENGTH = 12

export function JoinAcademyForm({ onSubmit }: JoinAcademyFormProps) {
  const [code, setCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const name = displayName.trim()
    if (name.length < 2) {
      setError('Escribe tu nombre (al menos 2 caracteres).')
      return
    }
    if (code.replace(/[^0-9a-z]/gi, '').length !== CODE_LENGTH) {
      setError('El código tiene 12 letras y números, por ejemplo 1A2B-3C4D-5E6F.')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ code, displayName: name })
    } catch (err) {
      setError(toSpanishError(err))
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
        <p className="text-sm text-muted-foreground">Así te verá el director de la academia.</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="join-code">Código de invitación</Label>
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

      <Button type="submit" size="lg" disabled={submitting}>
        {submitting ? 'Uniéndote…' : 'Unirme a la academia'}
      </Button>
    </form>
  )
}
