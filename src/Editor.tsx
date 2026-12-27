import { useState, type FormEvent } from 'react'
import {
  categories,
  priorities,
  projectStages,
  repeats,
  stages,
  levels,
  saveRow,
  schema,
  shift,
  uid,
  type Store,
  type Row,
} from './model'
import { Delete, Modal, useApp, type Options } from './ui'

const labels = {
  tasks: 'task',
  projects: 'project',
  goals: 'learning goal',
  subjects: 'subject',
  chapters: 'chapter',
  assignments: 'assignment',
  exams: 'exam',
  milestones: 'milestone',
  resources: 'resource',
  topics: 'topic',
  habits: 'habit',
  sessions: 'session',
  days: 'entry',
  reviews: 'review',
  profiles: 'profile',
  logs: 'check',
}
type Value = string | number | boolean
type Choice = string | { id: string; title: string }
type Field = {
  name: string
  label: string
  initial: Value
  type?: string
  options?: readonly Choice[]
  full?: boolean
  required?: boolean
}
function field(
  name: string,
  label: string,
  initial: Value = '',
  type = 'text',
  full = false,
  required = false,
): Field {
  return { name, label, initial, type, full, required }
}
function select(name: string, label: string, options: readonly Choice[], initial: string): Field {
  return { name, label, initial, options }
}
const notes = field('notes', 'Notes', '', 'textarea', true)
const description = field('description', 'Description', '', 'textarea', true)
export function Editor({
  table: t,
  row,
  values = {},
}: {
  table: Store
  row?: Row
  values?: Options
}) {
  const { d, today, close, write } = useApp()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const when = values.date || today
  const start = field('start', 'Start date', when, 'date', false, true)
  const due = field('date', 'Due date', when, 'date', false, true)
  const target = field('date', 'Target date', shift(when, 30), 'date', false, true)
  const common: Record<string, Value> = { ...values, ...row }
  const fields: Field[] = [
    field(
      'title',
      t === 'subjects'
        ? 'Subject name'
        : t === 'projects'
          ? 'Project name'
          : t === 'habits'
            ? 'Habit name'
            : t === 'goals'
              ? 'Learning goal'
              : t === 'topics'
                ? 'Topic'
                : 'Title',
      '',
      'text',
      true,
      true,
    ),
  ]
  const add = (...items: Field[]) => fields.push(...items)
  switch (t) {
    case 'tasks':
      add(
        select(
          'category',
          'Category',
          categories,
          values.projectId ? 'Projects' : d.profiles[0].category,
        ),
        select('priority', 'Priority', priorities, 'Medium'),
        start,
        due,
        select('status', 'Status', stages, 'To do'),
        field('estimate', 'Estimated minutes', 30, 'number'),
        select('projectId', 'Project', [{ id: '', title: 'No project' }, ...d.projects], ''),
        select('repeat', 'Repeat', repeats, 'None'),
        field('actual', 'Actual minutes', 0, 'number'),
        field('tags', 'Tags (comma-separated)'),
        description,
        notes,
      )
      break
    case 'projects':
      add(
        select('status', 'Status', projectStages, 'Planned'),
        field('category', 'Category'),
        start,
        target,
        field('tech', 'Technologies (comma-separated)', '', 'text', true),
        field('github', 'GitHub URL', '', 'url'),
        field('live', 'Live URL', '', 'url'),
        description,
      )
      break
    case 'subjects':
      add(field('semester', 'Semester', '1'), field('instructor', 'Instructor'), description)
      break
    case 'chapters':
      add(
        select('confidence', 'Confidence', ['Low', 'Medium', 'High'], 'Low'),
        field('done', 'Completed', false, 'checkbox'),
        field('revised', 'Revised', false, 'checkbox'),
        notes,
      )
      break
    case 'exams':
    case 'assignments':
      add(
        { ...due, label: t === 'exams' ? 'Exam date' : 'Due date' },
        field('marks', 'Marks / result'),
        field(
          'finished',
          t === 'exams' ? 'Exam taken' : 'Submitted',
          !!common.completed,
          'checkbox',
        ),
        notes,
      )
      break
    case 'milestones':
      add(due, field('finished', 'Completed', !!common.completed, 'checkbox'))
      break
    case 'goals':
      add(field('current', 'Current level'), field('target', 'Target level'), start, target)
      break
    case 'topics':
      add(
        select('status', 'Status', levels, levels[0]),
        field('subtopics', 'Subtopics', '', 'textarea', true),
      )
      break
    case 'resources':
      add(field('url', 'Resource URL', '', 'url', true, true))
      break
    case 'habits':
      add(start)
      break
    case 'sessions':
      add(
        select('kind', 'Activity', ['Study', 'Coding'], 'Study'),
        field('minutes', 'Minutes', 30, 'number', false, true),
        { ...due, label: 'Date' },
      )
      break
    default:
      throw Error('This entry has its own editor.')
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result: Record<string, Value> = { id: uid(), ...common }
    for (const f of fields) {
      const v = String(form.get(f.name) ?? '').trim()
      result[f.name] =
        f.type === 'checkbox' ? form.has(f.name) : f.type === 'number' ? Number(v) : v
    }
    if (!result.title) return setError('Enter a title.')
    if (result.start && result.date && result.start > result.date)
      return setError('Choose a deadline on or after the start date.')
    if (t === 'habits' && d.logs.some((l) => l.habitId === result.id && l.date < result.start))
      return setError('The start date must include existing checks.')
    if (t === 'tasks' || t === 'projects') result.completed ??= ''
    if (t === 'tasks') result.generated ??= false
    if ('finished' in result) result.completed = result.finished ? common.completed || today : ''
    const parsed = schema.shape[t].element.safeParse(result)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      const field = fields.find((f) => f.name === issue.path[0])
      return setError((field?.label || 'Entry') + ' · ' + issue.message)
    }
    setBusy(true)
    const ok = await write(
      (data) => saveRow(data, t, parsed.data, today),
      row ? 'Changes saved' : t === 'sessions' ? 'Session logged' : 'Added ' + labels[t],
    )
    if (ok) close()
    else setError('Could not save. Check dates, links and related records.')
    setBusy(false)
  }
  const inputs = fields.map((f, i) => renderField(f, i))
  function renderField(f: Field, i: number) {
    const v = common[f.name] ?? f.initial
    const attrs = {
      name: f.name,
      required: f.required,
      defaultValue: String(v),
      'data-focus': i === 0 ? '' : undefined,
    }
    return (
      <label
        key={f.name}
        className={(f.full ? 'full ' : '') + (f.type === 'checkbox' ? 'tick' : '')}
      >
        {f.label}
        {f.options ? (
          <select {...attrs}>
            {f.options.map((o) =>
              typeof o === 'string' ? (
                <option key={o}>{o}</option>
              ) : (
                <option value={o.id} key={o.id}>
                  {o.title}
                </option>
              ),
            )}
          </select>
        ) : f.type === 'textarea' ? (
          <textarea {...attrs} rows={2} />
        ) : f.type === 'checkbox' ? (
          <input name={f.name} type="checkbox" defaultChecked={Boolean(v)} />
        ) : (
          <input
            {...attrs}
            type={f.type}
            min={f.type === 'number' ? (t === 'sessions' ? 1 : 0) : undefined}
            max={f.type === 'date' && (t === 'sessions' || t === 'habits') ? today : undefined}
            pattern={f.type === 'url' ? 'https?://.+' : undefined}
          />
        )}
      </label>
    )
  }
  return (
    <Modal
      title={(row ? 'Edit ' : t === 'sessions' ? 'Log ' : 'Add ') + labels[t]}
      wide={fields.length > 7}
    >
      <form onSubmit={submit}>
        <div className="fields">
          {t === 'tasks' ? (
            <>
              {inputs.slice(0, 9)}
              <details className="full" open={!!row}>
                <summary>Time, tags, description & notes</summary>
                <div className="fields">{inputs.slice(9)}</div>
              </details>
            </>
          ) : (
            inputs
          )}
        </div>
        {row?.sample && (
          <p className="hint">
            Legacy example · Copy your edits into a new entry to keep them on import.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          {row && <Delete table={t} row={row} exit />}
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            {busy
              ? 'Saving…'
              : row
                ? 'Save changes'
                : t === 'sessions'
                  ? 'Log session'
                  : 'Add ' + labels[t]}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
