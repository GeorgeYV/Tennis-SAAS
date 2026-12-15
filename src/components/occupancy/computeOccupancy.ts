import type { Court } from '@/services/courts'
import type { GroupSlots } from '@/services/groups'
import type { OpeningHours } from '@/services/academies'

export type CourtOccupancy = {
  courtId: string
  name: string
  // Weekly minutes with a class inside opening hours, and the percentage of
  // the opening hours that represents.
  busyMinutes: number
  percent: number
}

export type HourCell = {
  // Courts with any class during this hour.
  busyCourts: number
  // Share of court time used in this hour (0 to 1), for the colour.
  share: number
}

export type Occupancy = {
  courts: CourtOccupancy[]
  // Average over all active courts.
  overallPercent: number
  // Start minute of each row, e.g. 420 = 07:00.
  hours: number[]
  // grid[weekdayIndex][hourIndex], Monday first.
  grid: HourCell[][]
  // Active groups with classes but no court: not counted.
  groupsWithoutCourt: number
}

type Interval = [number, number] // minutes from midnight, [start, end)

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// Sorted, non-overlapping intervals (two groups can share a court at once).
function merge(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0])
  const result: Interval[] = []
  for (const [start, end] of sorted) {
    const last = result[result.length - 1]
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else result.push([start, end])
  }
  return result
}

function overlap([start, end]: Interval, from: number, to: number): number {
  return Math.max(0, Math.min(end, to) - Math.max(start, from))
}

// Weekly occupancy from the groups' regular schedules (not one-off sessions).
export function computeOccupancy(courts: Court[], groups: GroupSlots[], hours: OpeningHours): Occupancy {
  const opens = toMinutes(hours.opensAt)
  const closes = toMinutes(hours.closesAt)
  const activeCourts = courts.filter((c) => c.isActive)
  const activeGroups = groups.filter((g) => g.isActive && g.schedules.length > 0)

  // busy[courtId][weekday 0-6] = merged intervals.
  const busy = new Map<string, Interval[][]>()
  for (const court of activeCourts) busy.set(court.id, Array.from({ length: 7 }, () => []))
  for (const group of activeGroups) {
    const days = group.courtId ? busy.get(group.courtId) : undefined
    if (!days) continue
    for (const s of group.schedules) days[s.weekday - 1].push([toMinutes(s.startTime), toMinutes(s.endTime)])
  }
  for (const days of busy.values()) days.forEach((list, i) => (days[i] = merge(list)))

  const weeklyOpen = (closes - opens) * 7
  const courtRows = activeCourts.map((court) => {
    const busyMinutes = busy
      .get(court.id)!
      .flat()
      .reduce((sum, interval) => sum + overlap(interval, opens, closes), 0)
    return { courtId: court.id, name: court.name, busyMinutes, percent: Math.round((busyMinutes / weeklyOpen) * 100) }
  })
  const totalBusy = courtRows.reduce((sum, c) => sum + c.busyMinutes, 0)

  const hourStarts: number[] = []
  for (let h = Math.floor(opens / 60) * 60; h < closes; h += 60) hourStarts.push(h)
  const grid = Array.from({ length: 7 }, (_, day) =>
    hourStarts.map((start) => {
      const from = Math.max(start, opens)
      const to = Math.min(start + 60, closes)
      let busyCourts = 0
      let usedMinutes = 0
      for (const days of busy.values()) {
        const minutes = days[day].reduce((sum, interval) => sum + overlap(interval, from, to), 0)
        if (minutes > 0) busyCourts += 1
        usedMinutes += minutes
      }
      const capacity = (to - from) * activeCourts.length
      return { busyCourts, share: capacity > 0 ? usedMinutes / capacity : 0 }
    }),
  )

  return {
    courts: courtRows,
    overallPercent: activeCourts.length > 0 ? Math.round((totalBusy / (weeklyOpen * activeCourts.length)) * 100) : 0,
    hours: hourStarts,
    grid,
    groupsWithoutCourt: activeGroups.filter((g) => !g.courtId || !busy.has(g.courtId)).length,
  }
}
