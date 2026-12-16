// Maps common Supabase errors to Spanish messages for the UI.
export function toSpanishError(error: unknown): string {
  const message = readMessage(error)
  if (message.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (message.includes('Email not confirmed')) return 'Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.'
  if (message.includes('User already registered')) return 'Ya existe una cuenta con ese correo. Inicia sesión.'
  if (message.includes('Password should be')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (message.includes('Failed to fetch') || message.includes('NetworkError') || message.includes('Load failed'))
    return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.'
  if (message.includes('should be different from the old password'))
    return 'La nueva contraseña debe ser distinta de la anterior.'
  if (message.includes('Auth session missing')) return 'El enlace caducó. Pide uno nuevo desde «¿Olvidaste tu contraseña?».'
  if (message.includes('rate limit')) return 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
  if (message.includes('exceeded the maximum allowed size')) return 'El archivo es demasiado grande (imágenes: máximo 2 MB; videos: máximo 50 MB).'
  if (message.includes('mime type')) return 'Formato no permitido. Imágenes: PNG, JPG o WebP. Videos: MP4, MOV, WebM o 3GP.'
  if (message.includes('courts_academy_name_idx')) return 'Ya existe una cancha con ese nombre.'
  if (message.includes('Invalid or expired invitation')) return 'El código no es válido, ya se usó o caducó. Pide uno nuevo a la academia.'
  if (message.includes('Student already linked')) return 'Tu cuenta ya está vinculada a ese alumno.'
  if (message.includes('Already a member')) return 'Ya perteneces a esa academia.'
  if (message.includes('Already in an academy')) return 'Tu cuenta ya pertenece a una academia.'
  if (message.includes('membership check failed'))
    return 'No pudimos confirmar si se guardó. Recarga la página antes de volver a intentarlo.'
  if (message.includes('Invalid display name')) return 'Escribe tu nombre (al menos 2 caracteres).'
  if (message.includes('academies_opening_hours_check'))
    return 'La hora de cierre debe ser posterior a la de apertura, en horas exactas o medias horas.'
  if (message.includes('Opening hours not saved')) return 'No se pudo guardar el horario. Solo el director puede cambiarlo.'
  if (message.includes('Subscription expired'))
    return 'La suscripción de la academia venció: no se pueden crear alumnos ni sesiones nuevas. El director puede renovarla desde Ajustes.'
  if (message.includes('Only owners can see the dashboard')) return 'El panel es solo para el director.'
  if (message.includes('Invalid time zone') || message.includes('Invalid date'))
    return 'La fecha u hora de tu dispositivo no es correcta. Revísala y vuelve a intentarlo.'
  if (message.includes('Only owners can change student status')) return 'Solo el director puede dar de baja o reactivar alumnos.'
  if (message.includes('groups_academy_name_idx')) return 'Ya existe un grupo con ese nombre.'
  if (message.includes('group_schedules_group_id_weekday_start_time_key')) return 'Ese horario ya está en el grupo.'
  if (message.includes('Group coach must be academy staff')) return 'El entrenador elegido ya no está en la academia.'
  if (message.includes('group_schedules_no_overlap')) return 'Ese horario se cruza con otro del mismo día.'
  if (message.includes('Court is not active')) return 'Esa cancha está desactivada. Elige otra.'
  if (message.includes('Student is not active')) return 'Ese alumno está de baja y no se puede añadir.'
  if (message.includes('Only owners can change group status')) return 'Solo el director puede archivar o reactivar grupos.'
  if (message.includes('drills_academy_name_idx')) return 'Ya existe un ejercicio con ese nombre.'
  if (message.includes('Only owners can change drill status')) return 'Solo el director puede archivar o reactivar ejercicios.'
  if (message.includes('training_sessions_group_id_session_date_start_time_key'))
    return 'Ese grupo ya tiene una sesión ese día a esa hora.'
  if (message.includes('Group is not active')) return 'Ese grupo está archivado. Elige otro.'
  if (message.includes('Session coach must be academy staff')) return 'El entrenador elegido ya no está en la academia.'
  if (message.includes('Session not found')) return 'No encontramos esta sesión. Puede que se haya eliminado.'
  if (message.includes('attendance_academy_id_session_id_fkey'))
    return 'Esta sesión ya tiene asistencia registrada y no se puede eliminar.'
  if (message.includes('Session has attendance'))
    return 'Esta sesión ya tiene asistencia: no se puede cambiar su fecha ni su hora de inicio.'
  if (message.includes('Student is not in this group')) return 'Ese alumno ya no está en el grupo.'
  if (message.includes('Alert not found')) return 'Esta alerta ya fue revisada.'
  if (message.includes('Evaluation is published')) return 'Esta evaluación ya está publicada y no se puede editar.'
  if (message.includes('evaluation not deleted')) return 'Solo el director puede eliminar una evaluación publicada.'
  if (message.includes('Note already saved with other sharing'))
    return 'La nota ya se había guardado, pero con otra opción de «Compartir con la familia». Recarga para verla y cámbiala desde la lista si hace falta.'
  if (message.includes('Note already saved with other text'))
    return 'La nota ya se había guardado con el texto anterior. Recarga para verla y borra o escribe otra si hace falta.'
  if (message.includes('note not deleted')) return 'Solo quien escribió la nota o el director pueden borrarla.'
  if (message.includes('Match not found')) return 'No encontramos este partido. Puede que se haya eliminado.'
  if (message.includes('match not deleted')) return 'Solo quien registró el partido o el director pueden eliminarlo.'
  if (message.includes('matches_sets_check') || message.includes('matches_ending_sets_check'))
    return 'Revisa el marcador: hasta 5 sets, y sin sets solo si fue W.O.'
  if (message.includes('Unsupported video format')) return 'Formato no permitido. Usa un video MP4, MOV, WebM o 3GP.'
  if (message.includes('Video too large')) return 'El video pesa más de 50 MB. Recórtalo o grábalo más corto.'
  if (message.includes('Video not found')) return 'No encontramos este video. Puede que ya se haya eliminado.'
  if (message.includes('video not deleted')) return 'Solo el director puede eliminar videos.'
  if (message.includes('row-level security')) return `Sin permiso para este cambio. (Detalle: ${message})`
  if (message.includes('permission denied')) return `Sin permiso en la base de datos. (Detalle: ${message})`
  // Show the original text so problems can be diagnosed.
  return `Algo salió mal. Inténtalo de nuevo. (Detalle: ${message})`
}

// Supabase errors are not always Error instances; they carry a "message" field.
function readMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return String(error)
}
