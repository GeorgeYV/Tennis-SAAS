import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { Group } from '@/services/groups'

import { NO_GROUP } from './filterStudents'

type StudentFiltersProps = {
  groups: Group[]
  levels: string[]
  groupId: string
  level: string
  onGroupChange: (groupId: string) => void
  onLevelChange: (level: string) => void
}

// Group and level pickers above the student list.
export function StudentFilters({ groups, levels, groupId, level, onGroupChange, onLevelChange }: StudentFiltersProps) {
  const activeGroups = groups.filter((g) => g.isActive)
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <Label htmlFor="filter-group">Grupo</Label>
        <NativeSelect id="filter-group" value={groupId} onChange={(e) => onGroupChange(e.target.value)}>
          <option value="">Todos</option>
          {activeGroups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
          <option value={NO_GROUP}>Sin grupo</option>
        </NativeSelect>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <Label htmlFor="filter-level">Nivel</Label>
        <NativeSelect id="filter-level" value={level} onChange={(e) => onLevelChange(e.target.value)} disabled={levels.length === 0}>
          <option value="">Todos</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  )
}
