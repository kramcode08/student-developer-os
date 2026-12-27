import { useState } from 'react'
import { addMonths, parseISO, startOfMonth } from 'date-fns'
import { Clock3, Repeat2, Search, Flag, CalendarDays } from 'lucide-react'
import {
  categories,
  duration,
  fmt,
  key,
  priorities,
  range,
  saveRow,
  stages,
  weekOf,
  type Task,
} from './model'
import { Add, Board, CheckButton, Empty, Heading, Pager, Tabs, useApp } from './ui'

export function useTask() {
  const { today, write } = useApp()
  return (task: Task, status: string) =>
    write(
      (d) => saveRow(d, 'tasks', { ...task, status: status as Task['status'] }, today),
      status === 'Done'
        ? task.repeat !== 'None' && !task.generated
          ? 'Completed · Next task scheduled'
          : 'Task completed'
        : 'Task updated',
    )
}
export function Priority({ task }: { task: Task }) {
  return (
    <span className={'priority ' + task.priority}>
      <Flag size={12} fill="currentColor" />
      {task.priority}
    </span>
  )
}
export function TaskLine({ task: t, compact = false }: { task: Task; compact?: boolean }) {
  const { today, edit } = useApp(),
    move = useTask()
  return (
    <div className={'taskline row ' + (t.completed ? 'done ' : '') + (compact ? 'compact' : '')}>
      <CheckButton
        label={t.title}
        checked={!!t.completed}
        onClick={() => move(t, t.completed ? 'To do' : 'Done')}
      />
      <button className="grow taskname" onClick={() => edit('tasks', t)}>
        <span>{t.title}</span>
        {t.repeat !== 'None' && <Repeat2 size={13} />}
        {!compact && (
          <small>
            {t.category} · {t.status}
            {t.tags && ' · ' + t.tags}
          </small>
        )}
      </button>
      <Priority task={t} />
      {(!compact || t.date !== today) && (
        <span className={'date ' + (t.date < today && !t.completed ? 'red' : '')} title={t.date}>
          <CalendarDays />
          {t.date === today ? 'Today' : fmt(t.date)}
        </span>
      )}
      <span className="time">
        <Clock3 />
        {t.estimate ? duration(t.estimate) : '—'}
      </span>
    </div>
  )
}
export const isToday = (t: Task, day: string) =>
  t.start <= day && (!t.completed || t.completed === day)
export function Calendar({ tasks }: { tasks: Task[] }) {
  const { today, d, edit } = useApp(),
    [month, setMonth] = useState(() => key(startOfMonth(parseISO(today))))
  const first = weekOf(month, d.profiles[0].first)
  return (
    <div className="calendar panel">
      <header>
        <Pager
          label={fmt(month, 'MMMM yyyy')}
          move={(n) => setMonth(key(addMonths(parseISO(month), n)))}
        />
        <button className="link" onClick={() => setMonth(key(startOfMonth(parseISO(today))))}>
          This month
        </button>
      </header>
      <div className="scroll">
        <div className="calgrid">
          {range(first).map((day) => (
            <small key={day}>{fmt(day, 'EEE')}</small>
          ))}
          {range(first, 42).map((day) => (
            <div
              className={
                (day === today ? 'current ' : '') +
                (day.slice(0, 7) !== month.slice(0, 7) ? 'off' : '')
              }
              key={day}
            >
              <button
                className="day"
                aria-label={'Add task on ' + day}
                onClick={() => edit('tasks', undefined, { date: day })}
              >
                {fmt(day, 'd')}
              </button>
              {tasks
                .filter((t) => t.date === day)
                .map((t) => (
                  <button
                    key={t.id}
                    className={'event ' + (t.completed ? 'done' : '')}
                    onClick={() => edit('tasks', t)}
                  >
                    {t.title}
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
const views = [
  'All tasks',
  'Today',
  'Upcoming',
  'Overdue',
  'Completed',
  'Kanban',
  'Calendar',
] as const
export function Tasks() {
  const { d, today, edit } = useApp(),
    move = useTask()
  const [view, set] = useState<(typeof views)[number]>('All tasks'),
    [query, search] = useState(''),
    [cat, category] = useState(''),
    [priority, filter] = useState(''),
    [sort, order] = useState('Due date')
  const filtered = d.tasks
    .filter((t) => {
      if (
        (cat && t.category !== cat) ||
        (priority && t.priority !== priority) ||
        ![t.title, t.tags, t.description, t.notes]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase())
      )
        return false
      switch (view) {
        case 'Today':
          return isToday(t, today)
        case 'Upcoming':
          return !t.completed && t.date > today
        case 'Overdue':
          return !t.completed && t.date < today
        case 'Completed':
          return !!t.completed
        default:
          return true
      }
    })
    .sort(
      (a, b) =>
        Number(!!a.completed) - Number(!!b.completed) ||
        (sort === 'Priority'
          ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
          : sort === 'Title'
            ? a.title.localeCompare(b.title)
            : sort === 'Duration'
              ? a.estimate - b.estimate
              : view === 'Completed'
                ? b.completed.localeCompare(a.completed)
                : a.date.localeCompare(b.date)),
    )
  return (
    <>
      <Heading title="My Tasks" sub={d.tasks.filter((t) => !t.completed).length + ' open tasks'}>
        <Add onClick={() => edit('tasks')}>Add task</Add>
      </Heading>
      <Tabs items={views} value={view} set={set} />
      <div className="tools">
        <label className="search">
          <Search />
          <input
            aria-label="Search tasks"
            placeholder="Search tasks or tags…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select aria-label="Category filter" value={cat} onChange={(e) => category(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Priority filter"
          value={priority}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All priorities</option>
          {priorities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Sort tasks" value={sort} onChange={(e) => order(e.target.value)}>
          {['Due date', 'Priority', 'Title', 'Duration'].map((c) => (
            <option value={c} key={c}>
              Sort by {c.toLowerCase()}
            </option>
          ))}
        </select>
      </div>
      {view === 'Kanban' ? (
        <Board
          items={filtered}
          columns={stages}
          onMove={move}
          render={(t) => (
            <button onClick={() => edit('tasks', t)}>
              <Priority task={t} />
              <h3>{t.title}</h3>
              <small>
                {t.category} · {fmt(t.date)}
              </small>
            </button>
          )}
        />
      ) : view === 'Calendar' ? (
        <Calendar tasks={filtered} />
      ) : (
        <section className="panel list">
          {filtered.map((t) => (
            <TaskLine key={t.id} task={t} />
          ))}
          {!filtered.length && <Empty>No matching tasks. Change your filters or add a task.</Empty>}
        </section>
      )}
    </>
  )
}
