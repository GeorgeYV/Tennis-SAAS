import { useEffect, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DEFAULT_BRAND_COLOR } from '@/lib/brandColor'
import { toSpanishError } from '@/lib/errorMessage'
import { MembershipCheckError } from '@/lib/membershipCheckError'

export type BrandingFormValues = {
  name: string
  primaryColor: string
  logoFile: File | null
}

type BrandingFormProps = {
  initialName?: string
  initialColor?: string
  currentLogoUrl?: string | null
  submitLabel: string
  successMessage?: string
  onSubmit: (values: BrandingFormValues) => Promise<void>
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024

export function BrandingForm({
  initialName = '',
  initialColor = DEFAULT_BRAND_COLOR,
  currentLogoUrl = null,
  submitLabel,
  successMessage,
  onSubmit,
}: BrandingFormProps) {
  const [name, setName] = useState(initialName)
  const [color, setColor] = useState(initialColor)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // The save may have worked but could not be confirmed: offer a reload
  // instead of letting the user submit again.
  const [needsReload, setNeedsReload] = useState(false)

  // Free the temporary preview URL when it is replaced or on unmount.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function handleLogoChange(file: File | null) {
    setError(null)
    if (file && file.size > MAX_LOGO_BYTES) {
      setError('La imagen es demasiado grande (máximo 2 MB).')
      return
    }
    setLogoFile(file)
    setPreviewUrl(file ? URL.createObjectURL(file) : null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (needsReload) return
    setError(null)
    setSaved(false)
    if (name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ name: name.trim(), primaryColor: color, logoFile })
      setLogoFile(null)
      setPreviewUrl(null)
      setSaved(true)
    } catch (err) {
      setError(toSpanishError(err))
      setNeedsReload(err instanceof MembershipCheckError)
    } finally {
      setSubmitting(false)
    }
  }

  const logoToShow = previewUrl ?? currentLogoUrl

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="academy-name">Nombre de la academia</Label>
        <Input
          id="academy-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Ej. Academia Tenis Lima"
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="academy-color">Color principal</Label>
        <div className="flex items-center gap-3">
          <input
            id="academy-color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-12 w-20 cursor-pointer rounded-md border-2 bg-background p-1"
          />
          <span className="font-mono text-base">{color.toUpperCase()}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="academy-logo">Logo (opcional)</Label>
        {logoToShow && (
          <img src={logoToShow} alt="Logo de la academia" className="size-20 rounded-lg border-2 object-contain" />
        )}
        <Input
          id="academy-logo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => handleLogoChange(e.target.files?.[0] ?? null)}
        />
        <p className="text-sm text-muted-foreground">PNG, JPG o WebP. Máximo 2 MB.</p>
      </div>

      {error && (
        <p role="alert" className="rounded-md border-2 border-destructive p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      {saved && successMessage && (
        <p role="status" className="rounded-md border-2 border-primary p-3 font-semibold">
          {successMessage}
        </p>
      )}

      {needsReload ? (
        <Button type="button" size="lg" onClick={() => window.location.reload()}>
          Recargar la página
        </Button>
      ) : (
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </Button>
      )}
    </form>
  )
}
