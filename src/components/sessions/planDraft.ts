import type { SessionBlock } from '@/services/sessions'

// A block while it is being edited. `key` keeps React rows stable while
// blocks move; minutes stay text so the field can be empty while typing.
export type DraftBlock = {
  key: string
  drillId: string | null
  title: string
  minutes: string
  objective: string
}

export function toDraft(blocks: SessionBlock[]): DraftBlock[] {
  return blocks.map((b) => ({
    key: crypto.randomUUID(),
    drillId: b.drillId,
    title: b.title,
    minutes: String(b.durationMinutes),
    objective: b.objective ?? '',
  }))
}

// Returns the blocks to save, or a message explaining what to fix.
export function fromDraft(draft: DraftBlock[]): SessionBlock[] | string {
  const blocks: SessionBlock[] = []
  for (const [index, block] of draft.entries()) {
    const minutes = Number(block.minutes)
    if (block.title.trim() === '') return `Escribe el nombre del bloque ${index + 1}.`
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
      return `El bloque ${index + 1} debe durar de 1 a 180 minutos.`
    }
    const objective = block.objective.trim()
    blocks.push({ drillId: block.drillId, title: block.title.trim(), durationMinutes: minutes, objective: objective || null })
  }
  return blocks
}

// Minutes of the draft, ignoring fields that are not numbers yet.
export function draftMinutes(draft: DraftBlock[]): number {
  return draft.reduce((sum, b) => sum + (Number.isFinite(Number(b.minutes)) ? Number(b.minutes) : 0), 0)
}

// Same content and order (keys ignored), to show "cambios sin guardar".
export function sameBlocks(draft: DraftBlock[], saved: SessionBlock[]): boolean {
  const current = fromDraft(draft)
  return typeof current !== 'string' && JSON.stringify(current) === JSON.stringify(saved)
}

export function moveBlock(draft: DraftBlock[], index: number, offset: -1 | 1): DraftBlock[] {
  const target = index + offset
  if (target < 0 || target >= draft.length) return draft
  const next = [...draft]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
