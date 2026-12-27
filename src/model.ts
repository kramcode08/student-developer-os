import { z } from 'zod'
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
} from 'date-fns'

export const categories = [
  'College',
  'Coding',
  'Projects',
  'Content Creation',
  'Personal',
  'Startup',
] as const
export const stages = ['To do', 'In progress', 'Done'] as const
export const projectStages = ['Planned', 'In progress', 'Paused', 'Completed'] as const
export const levels = ['Not Started', 'Learning', 'Practicing', 'Completed'] as const
export const priorities = ['High', 'Medium', 'Low'] as const
export const repeats = ['None', 'Daily', 'Weekly', 'Monthly'] as const
export const key = (date = new Date()) => format(date, 'yyyy-MM-dd')
export const shift = (day: string, n: number) => key(addDays(parseISO(day), n))
export const fmt = (day: string, pattern = 'MMM d') => format(parseISO(day), pattern)
export const gap = (from: string, to: string) =>
  differenceInCalendarDays(parseISO(to), parseISO(from))
export const weekOf = (day: string, first: 0 | 1) =>
  key(startOfWeek(parseISO(day), { weekStartsOn: first }))
export const range = (first: string, n = 7) => Array.from({ length: n }, (_, i) => shift(first, i))
export const duration = (n: number) =>
  (n >= 60 ? Math.floor(n / 60) + 'h ' : '') + (n % 60 || n === 0 ? (n % 60) + 'm' : '')
export const percent = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
let sequence = 0
export const uid = () =>
  Date.now() +
  '-' +
  String(sequence++).padStart(6, '0') +
  '-' +
  crypto.getRandomValues(new Uint32Array(4)).join('-')
const str = z.string(),
  title = str.trim().min(1, 'Enter a name or title')
const day = z.iso.date(),
  optionalDay = z.union([day, z.literal('')])
const url = z.url({ protocol: /^https?$/i })
const minutes = z.number().int().nonnegative()
const base = z.object({ id: title, sample: z.boolean().optional() })
const item = base.extend({ title })
const finish = { completed: optionalDay }
const dates = { start: day, date: day }
const assessment = item.extend({ subjectId: title, date: day, notes: str, marks: str, ...finish })
const collection = <T extends z.ZodType>(schema: T) => z.array(schema)
export const schema = z
  .object({
    profiles: collection(
      base.extend({
        id: z.literal('me'),
        name: title,
        program: str,
        theme: z.enum(['Dark', 'Light', 'System']),
        first: z.union([z.literal(0), z.literal(1)]),
        category: z.enum(categories),
      }),
    ).length(1),
    tasks: collection(
      item.extend({
        ...dates,
        ...finish,
        description: str,
        category: z.enum(categories),
        priority: z.enum(priorities),
        status: z.enum(stages),
        estimate: minutes,
        actual: minutes,
        tags: str,
        repeat: z.enum(repeats),
        notes: str,
        projectId: str,
        generated: z.boolean(),
      }),
    ),
    subjects: collection(item.extend({ semester: str, instructor: str, description: str })),
    chapters: collection(
      item.extend({
        subjectId: title,
        notes: str,
        done: z.boolean(),
        revised: z.boolean(),
        confidence: z.enum(['Low', 'Medium', 'High']),
      }),
    ),
    assignments: collection(assessment),
    exams: collection(assessment),
    goals: collection(item.extend({ ...dates, current: str, target: str })),
    topics: collection(item.extend({ goalId: title, subtopics: str, status: z.enum(levels) })),
    resources: collection(
      item.extend({ owner: z.enum(['goals', 'subjects']), ownerId: title, url }),
    ),
    projects: collection(
      item.extend({
        ...dates,
        ...finish,
        description: str,
        status: z.enum(projectStages),
        category: str,
        tech: str,
        github: url.or(z.literal('')),
        live: url.or(z.literal('')),
      }),
    ),
    milestones: collection(item.extend({ projectId: title, date: day, ...finish })),
    habits: collection(item.extend({ start: day })),
    logs: collection(base.extend({ habitId: title, date: day })),
    sessions: collection(
      item.extend({ kind: z.enum(['Study', 'Coding']), date: day, minutes: minutes.positive() }),
    ),
    days: collection(base.extend({ id: day, focus: str, well: str, struggle: str, improve: str })),
    reviews: collection(
      base.extend({ id: day, accomplish: str, avoid: str, waste: str, change: str }),
    ),
  })
  .strict()
export type Data = z.infer<typeof schema>
export type Store = keyof Data
export type Row<K extends Store = Store> = Data[K][number]
export type Task = Row<'tasks'>
export type Project = Row<'projects'>
export const tables = Object.keys(schema.shape) as Store[]
export const blank = () => Object.fromEntries(tables.map((t) => [t, []])) as unknown as Data
export const profile: Row<'profiles'> = {
  id: 'me',
  name: 'Student',
  program: 'AI Engineering',
  theme: 'Dark',
  first: 1,
  category: 'College',
}
export function validate(value: unknown) {
  const d = schema.parse(value)
  const ids = new Map<Store, Set<string>>()
  for (const t of tables) {
    const keys = new Set(d[t].map((r) => r.id))
    if (keys.size !== d[t].length) throw Error('Duplicate record in ' + t)
    ids.set(t, keys)
  }
  function link(t: Store, id: string) {
    if (!ids.get(t)?.has(id)) throw Error('Missing related record in ' + t)
  }
  for (const r of [...d.tasks, ...d.projects, ...d.goals])
    if (r.start > r.date) throw Error('Start must be on or before the deadline.')
  for (const r of [...d.tasks, ...d.projects]) {
    if (!!r.completed !== (r.status === 'Done' || r.status === 'Completed'))
      throw Error('Inconsistent completion date')
  }
  for (const r of d.tasks) if (r.projectId) link('projects', r.projectId)
  for (const r of d.milestones) link('projects', r.projectId)
  for (const r of [...d.assignments, ...d.exams, ...d.chapters]) link('subjects', r.subjectId)
  for (const r of d.topics) link('goals', r.goalId)
  for (const r of d.resources) link(r.owner, r.ownerId)
  const pairs = new Set<string>()
  for (const r of d.logs) {
    link('habits', r.habitId)
    if (d.habits.find((h) => h.id === r.habitId)!.start > r.date)
      throw Error('Habit start must precede its history.')
    const pair = r.habitId + r.date
    if (pairs.has(pair)) throw Error('Duplicate habit check')
    pairs.add(pair)
  }
  return d
}
export function saveRow(d: Data, table: Store, record: Row, today: string) {
  const rows: Row[] = d[table]
  const i = rows.findIndex((r) => r.id === record.id)
  const previous = rows[i]
  const row = { ...record }
  if ('status' in row && 'completed' in row) {
    row.completed =
      row.status === 'Done' || row.status === 'Completed'
        ? (previous && 'completed' in previous && previous.completed) || today
        : ''
    if ('generated' in row && previous && 'generated' in previous && previous.generated)
      row.generated = true
    if ('repeat' in row && row.completed && row.repeat !== 'None' && !row.generated) {
      const next = (date: string) =>
        row.repeat === 'Monthly'
          ? key(addMonths(parseISO(date), 1))
          : shift(date, row.repeat === 'Weekly' ? 7 : 1)
      d.tasks.push({
        ...row,
        id: uid(),
        start: next(row.start),
        date: next(row.date),
        actual: 0,
        status: 'To do',
        completed: '',
        generated: false,
      })
      row.generated = true
    }
  }
  if (i >= 0) rows[i] = row
  else rows.push(row)
}
export function remove(d: Data, t: Store, id: string) {
  const list: Row[] = d[t]
  const i = list.findIndex((r) => r.id === id)
  if (i < 0) return
  list.splice(i, 1)
  if (t === 'subjects') {
    d.chapters = d.chapters.filter((r) => r.subjectId !== id)
    d.exams = d.exams.filter((r) => r.subjectId !== id)
    d.assignments = d.assignments.filter((r) => r.subjectId !== id)
  }
  if (t === 'projects') {
    d.milestones = d.milestones.filter((r) => r.projectId !== id)
    d.tasks.forEach((r) => {
      if (r.projectId === id) r.projectId = ''
    })
  }
  if (t === 'habits') d.logs = d.logs.filter((r) => r.habitId !== id)
  if (t === 'goals') d.topics = d.topics.filter((r) => r.goalId !== id)
  d.resources = d.resources.filter((r) => r.owner !== t || r.ownerId !== id)
}
export function streak(d: Data, id: string, today: string) {
  const checks = new Set(d.logs.filter((l) => l.habitId === id).map((l) => l.date))
  let day = checks.has(today) ? today : shift(today, -1),
    total = 0
  while (checks.has(day)) {
    total++
    day = shift(day, -1)
  }
  return total
}
export function activity(d: Data, day: string) {
  const sessions = d.sessions.filter((s) => s.date === day)
  const study = sessions.filter((s) => s.kind === 'Study')
  const eligible = d.habits.filter((h) => h.start <= day).length
  const checks = d.logs.filter((l) => l.date === day).length
  return {
    day,
    tasks: d.tasks.filter((t) => t.completed === day).length,
    study: study.length,
    minutes: study.reduce((n, s) => n + s.minutes, 0),
    coding: sessions.length - study.length,
    checks,
    eligible,
    rate: percent(checks, eligible),
  }
}
export function summary(d: Data, start: string, today: string) {
  const days = range(start)
    .filter((day) => day <= today)
    .map((day) => activity(d, day))
  const sum = (field: Exclude<keyof ReturnType<typeof activity>, 'day'>) =>
    days.reduce((n, a) => n + a[field], 0)
  return {
    days,
    tasks: sum('tasks'),
    minutes: sum('minutes'),
    coding: sum('coding'),
    rate: percent(sum('checks'), sum('eligible')),
  }
}
export function deadlines(d: Data) {
  const subject = (id: string) => d.subjects.find((s) => s.id === id)?.title
  const project = (id: string) => d.projects.find((s) => s.id === id)?.title
  return [
    ...d.assignments.map(
      (r) =>
        ({ r, type: 'Assignment', table: 'assignments', parent: subject(r.subjectId) }) as const,
    ),
    ...d.exams.map(
      (r) => ({ r, type: 'Exam', table: 'exams', parent: subject(r.subjectId) }) as const,
    ),
    ...d.milestones.map(
      (r) => ({ r, type: 'Milestone', table: 'milestones', parent: project(r.projectId) }) as const,
    ),
    ...d.projects.map(
      (r) => ({ r, type: 'Project', table: 'projects', parent: r.category }) as const,
    ),
    ...d.tasks.map((r) => ({ r, type: 'Task', table: 'tasks', parent: r.category }) as const),
  ]
    .filter((x) => !x.r.completed)
    .sort((a, b) => a.r.date.localeCompare(b.r.date))
}
