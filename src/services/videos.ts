import { supabase } from '@/lib/supabase'

const BUCKET = 'student-videos'

export const MAX_VIDEO_BYTES = 50 * 1024 * 1024

// Formats the bucket accepts, with the file extension used for each.
const EXTENSIONS: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/3gpp': '3gp',
}

// Some systems leave file.type empty (e.g. .mov on Windows): fall back to
// the file name's extension.
function mimeTypeOf(file: File): string {
  if (file.type) return file.type
  const extension = file.name.split('.').pop()?.toLowerCase()
  return Object.keys(EXTENSIONS).find((type) => EXTENSIONS[type] === extension) ?? ''
}

export function isSupportedVideo(file: File): boolean {
  return mimeTypeOf(file) in EXTENSIONS
}

export type StudentVideo = {
  id: string
  studentId: string
  title: string
  recordedOn: string
  storagePath: string
  createdAt: string
}

export type VideoInput = {
  title: string
  recordedOn: string
  file: File
}

type VideoRow = {
  id: string
  student_id: string
  title: string
  recorded_on: string
  storage_path: string
  created_at: string
}

function toVideo(row: VideoRow): StudentVideo {
  return {
    id: row.id,
    studentId: row.student_id,
    title: row.title,
    recordedOn: row.recorded_on,
    storagePath: row.storage_path,
    createdAt: row.created_at,
  }
}

// Newest recording first. RLS returns rows to staff and to linked families.
export async function listStudentVideos(academyId: string, studentId: string): Promise<StudentVideo[]> {
  const { data, error } = await supabase
    .from('student_videos')
    .select('id, student_id, title, recorded_on, storage_path, created_at')
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as VideoRow[]).map(toVideo)
}

// Uploads the file, then records it. The caller picks one id per file,
// title and date (a new id when any of them changes), so a retry after a lost
// answer finds the file and row it already stored instead of making a copy.
export async function uploadVideo(academyId: string, studentId: string, videoId: string, input: VideoInput): Promise<void> {
  const contentType = mimeTypeOf(input.file)
  const extension = EXTENSIONS[contentType]
  if (!extension) throw new Error('Unsupported video format')
  if (input.file.size > MAX_VIDEO_BYTES) throw new Error('Video too large')
  const path = `${academyId}/${studentId}/${videoId}.${extension}`
  // A file with no type would be sent as application/octet-stream, which the
  // bucket refuses: give it the type found from its name.
  const body = input.file.type ? input.file : new Blob([input.file], { type: contentType })

  const upload = await supabase.storage.from(BUCKET).upload(path, body, { contentType, upsert: false })
  // "Already exists": an earlier attempt with this same id stored the file.
  if (upload.error && !/already exists|duplicate/i.test(upload.error.message)) throw upload.error

  const { error } = await supabase.from('student_videos').insert({
    id: videoId,
    academy_id: academyId,
    student_id: studentId,
    title: input.title,
    recorded_on: input.recordedOn,
    storage_path: path,
    size_bytes: input.file.size,
  })
  if (!error) return
  if (error.code === '23505' && error.message.includes('student_videos_pkey')) {
    const { data } = await supabase
      .from('student_videos')
      .select('storage_path, title, recorded_on, size_bytes')
      .eq('academy_id', academyId)
      .eq('id', videoId)
      .maybeSingle()
    const stored = data as { storage_path: string; title: string; recorded_on: string; size_bytes: number } | null
    if (
      stored &&
      stored.storage_path === path &&
      stored.title === input.title &&
      stored.recorded_on === input.recordedOn &&
      stored.size_bytes === input.file.size
    ) {
      return
    }
  }
  throw error
}

// Temporary links (15 minutes, so access ends soon after it is removed) to
// play private files; the players ask for a new one when it expires.
// Missing files get null.
export async function getVideoUrls(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>()
  if (paths.length === 0) return urls
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 900)
  if (error) throw error
  for (const item of data) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl)
  }
  return urls
}

// Owners only. The file goes first: if its removal fails nothing changes, and
// if the row then fails to go the list shows a video with no file, which the
// owner can delete again. The path comes from the row itself.
export async function deleteVideo(academyId: string, studentId: string, videoId: string): Promise<void> {
  const { data: found, error: findError } = await supabase
    .from('student_videos')
    .select('storage_path')
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', videoId)
    .maybeSingle()
  if (findError) throw findError
  const path = (found as { storage_path: string } | null)?.storage_path
  if (!path) throw new Error('Video not found')

  const removal = await supabase.storage.from(BUCKET).remove([path])
  if (removal.error) throw removal.error

  const { data, error } = await supabase
    .from('student_videos')
    .delete()
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', videoId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('permission denied: video not deleted')
}
