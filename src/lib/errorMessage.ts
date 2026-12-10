// Maps common Supabase errors to Spanish messages for the UI.
export function toSpanishError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (message.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (message.includes('Email not confirmed')) return 'Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.'
  if (message.includes('User already registered')) return 'Ya existe una cuenta con ese correo. Inicia sesión.'
  if (message.includes('Password should be')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (message.includes('rate limit')) return 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
  if (message.includes('exceeded the maximum allowed size')) return 'La imagen es demasiado grande (máximo 2 MB).'
  if (message.includes('mime type')) return 'Formato no permitido. Usa PNG, JPG o WebP.'
  return 'Algo salió mal. Inténtalo de nuevo.'
}
