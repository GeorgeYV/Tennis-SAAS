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

// Newest recording first. RLS only returns rows to owners and coaches.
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

// Uploads the file, then records it. The caller picks the id once per form
// and reuses it on every retry, so a retry after a lost answer finds the
// file (and row) it already stored instead of making a copy.
export async function uploadVideo(academyId: string, studentId: string, videoId: string, input: VideoInput): Promise<void> {
  const contentType = mimeTypeOf(input.file)
  const extension = EXTENSIONS[contentType]
  if (!extension) throw new Error('Unsupported video format')
  if (input.file.size > MAX_VIDEO_BYTES) throw new Error('Video too large')
  const path = `${academyId}/${studentId}/${videoId}.${extension}`

  const upload = await supabase.storage.from(BUCKET).upload(path, input.file, { contentType, upsert: false })
  // "Already exists": an earlier attempt of this same form stored the file.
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
      .select('storage_path')
      .eq('academy_id', academyId)
      .eq('id', videoId)
      .maybeSingle()
    if ((data as { storage_path: string } | null)?.storage_path === path) return
  }
  throw error
}

// Temporary links (1 hour) to play private files. Missing files get null.
export async function getVideoUrls(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>()
  if (paths.length === 0) return urls
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600)
  if (error) throw error
  for (const item of data) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl)
  }
  return urls
}

// Owners only. The row goes first so the list never shows a video without
// its file; a file left behind by a failed removal is only wasted space.
export async function deleteVideo(academyId: string, studentId: string, videoId: string): Promise<void> {
  const { data, error } = await supabase
    .from('student_videos')
    .delete()
    .eq('academy_id', academyId)
    .eq('student_id', studentId)
    .eq('id', videoId)
    .select('storage_path')
  if (error) throw error
  const rows = (data ?? []) as { storage_path: string }[]
  if (rows.length === 0) throw new Error('permission denied: video not deleted')
  await supabase.storage.from(BUCKET).remove(rows.map((row) => row.storage_path))
}
