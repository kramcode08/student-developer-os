import { remove, type Data } from './model'
export function clearSamples(d: Data) {
  // Retain parents with personal dependent records.
  for (const t of ['subjects', 'projects', 'goals', 'habits'] as const) {
    for (const r of d[t]) {
      const own =
        (t === 'subjects' &&
          [...d.chapters, ...d.assignments, ...d.exams].some(
            (c) => !c.sample && c.subjectId === r.id,
          )) ||
        (t === 'projects' &&
          [...d.milestones, ...d.tasks].some((c) => !c.sample && c.projectId === r.id)) ||
        (t === 'goals' && d.topics.some((c) => !c.sample && c.goalId === r.id)) ||
        (t === 'habits' && d.logs.some((c) => !c.sample && c.habitId === r.id)) ||
        d.resources.some((c) => !c.sample && c.owner === t && c.ownerId === r.id)
      if (own) r.sample = false
    }
  }
  for (const t of Object.keys(d) as (keyof Data)[])
    for (const r of [...d[t]]) if (r.sample) remove(d, t, r.id)
}
