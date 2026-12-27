import { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  CircleCheckBig,
  Clock3,
  CodeXml,
  Flame,
  Pencil,
  Target,
  ChartNoAxesColumn,
  Folder,
  GraduationCap,
  BookOpen,
  ChevronRight,
  Plus,
  ListChecks,
  CalendarClock,
} from 'lucide-react'
import {
  activity,
  deadlines,
  duration,
  fmt,
  gap,
  priorities,
  range,
  shift,
  streak,
  summary,
} from './model'
import { CheckButton, Empty, Modal, Panel, Progress, useApp } from './ui'
import { TaskLine, isToday } from './Tasks'
import { DayEditor, Sessions, useHabit } from './Tracking'
import { Landscape } from './Landscape'

function Sparkline({ values, id }: { values: number[]; id: string }) {
  const max = Math.max(...values, 1)
  const coords = values.map((n, i) => [i * 16, 32 - (28 * n) / max])
  let line = 'M' + coords[0].join(',')
  coords.slice(1).forEach(([x, y], i) => {
    line += ' C' + [x - 9, coords[i][1], x - 7, y, x, y].join(' ')
  })
  return (
    <svg viewBox="-2 0 100 40" className="spark" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".27" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + 'V40H0Z'} fill={'url(#' + id + ')'} />
      <path d={line} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}
function Metrics() {
  const { d, today, week, go, open } = useApp()
  const totals = summary(d, week, today)
  const recent = range(shift(today, -6)).map((day) => activity(d, day))
  const items = [
    {
      name: 'Tasks completed',
      value: totals.tasks,
      icon: CircleCheckBig,
      color: 'purple',
      data: 'tasks',
      click: () => go('tasks'),
    },
    {
      name: 'Study time',
      value: duration(totals.minutes),
      icon: Clock3,
      color: 'blue',
      data: 'minutes',
      click: () => open(<Sessions />),
    },
    {
      name: 'Coding sessions',
      value: totals.coding,
      icon: CodeXml,
      color: 'green',
      data: 'coding',
      click: () => open(<Sessions />),
    },
    {
      name: 'Habit completion',
      value: totals.rate + '%',
      icon: Flame,
      color: 'orange',
      data: 'rate',
      click: () => go('habits'),
    },
  ] as const
  return (
    <div className="metrics">
      {items.map(({ name, value, icon: Icon, color, data, click }) => (
        <button
          key={name}
          className={'metric panel ' + color}
          onClick={click}
          title={name + ' this week · Trend over the last 7 days'}
        >
          <div>
            <span className="badge">
              <Icon />
            </span>
            <span>{name}</span>
          </div>
          <strong>{value}</strong>
          <Sparkline id={color} values={recent.map((day) => day[data])} />
        </button>
      ))}
    </div>
  )
}
export function DeadlineList({ full = false }: { full?: boolean }) {
  const { d, today, edit } = useApp()
  const list = deadlines(d).filter(({ r, table }) => full || table !== 'tasks' || r.date > today)
  return (
    <>
      {list.slice(0, full ? undefined : 4).map(({ r, parent, table, type }) => {
        const delta = gap(today, r.date)
        return (
          <button className="row deadline fill" key={r.id} onClick={() => edit(table, r)}>
            <span
              className={
                'datebox ' +
                (delta <= 1 ? 'red' : delta <= 3 ? 'orange' : delta <= 5 ? 'purple' : 'blue')
              }
            >
              {fmt(r.date, 'MMM')}
              <b>{fmt(r.date, 'dd')}</b>
            </span>
            <span className="grow">
              {r.title}
              <small>{parent || type}</small>
            </span>
            <span className={'due ' + (delta <= 1 ? 'red' : '')}>
              {delta < 0
                ? -delta + 'd late'
                : delta === 0
                  ? 'Today'
                  : delta === 1
                    ? 'Tomorrow'
                    : delta < 8
                      ? 'In ' + delta + ' days'
                      : fmt(r.date)}
            </span>
          </button>
        )
      })}
      {!list.length && <Empty>No approaching deadlines.</Empty>}
    </>
  )
}
export function Deadlines() {
  return (
    <Modal title="All deadlines">
      <DeadlineList full />
    </Modal>
  )
}
function ActivityChart() {
  const { d, today, open } = useApp()
  const days = range(shift(today, -6)).map((day) => activity(d, day))
  const fields = ['tasks', 'study', 'coding'] as const
  const max = Math.max(4, ...days.flatMap((day) => fields.map((f) => day[f])))
  const step = Math.ceil(max / 4)
  return (
    <Panel
      title={
        <>
          <ChartNoAxesColumn />
          Weekly activity
        </>
      }
      action={
        <button className="link" onClick={() => open(<Sessions />)}>
          Activity log <ArrowRight />
        </button>
      }
    >
      <div className="legend">
        {['Tasks', 'Study sessions', 'Coding sessions'].map((label, i) => (
          <span key={label}>
            <i className={'bar' + i} />
            {label}
          </span>
        ))}
      </div>
      <div className="chart">
        {[4, 3, 2, 1, 0].map((i) => (
          <div className="gridline" style={{ top: 100 - 25 * i + '%' }} key={i}>
            <span>{i * step}</span>
          </div>
        ))}
        {days.map((day) => (
          <div key={day.day} tabIndex={0} className="bars">
            {fields.map((f, i) => (
              <div
                key={f}
                className={'bar' + i}
                style={{ height: (day[f] / (4 * step)) * 100 + '%' }}
              />
            ))}
            <small>{fmt(day.day, 'EEE')}</small>
            <span className="tooltip">
              {fmt(day.day)} · {day.tasks} tasks · {day.study} study · {day.coding} coding
            </span>
          </div>
        ))}
      </div>
    </Panel>
  )
}
function DailyHabits() {
  const { d, today, go } = useApp(),
    toggle = useHabit()
  const list = d.habits.filter((h) => h.start <= today)
  return (
    <Panel
      title={
        <>
          <Flame />
          Daily habits
        </>
      }
      action={
        <button className="link" onClick={() => go('habits')}>
          View all <ArrowRight />
        </button>
      }
    >
      {list.slice(0, 5).map((h) => (
        <div className="row" key={h.id}>
          <CheckButton
            label={h.title}
            checked={d.logs.some((l) => l.habitId === h.id && l.date === today)}
            onClick={() => toggle(h.id, today)}
          />
          <span className="grow">{h.title}</span>
          <small>
            <Flame size={14} className="orange" /> {streak(d, h.id, today)}d
          </small>
        </div>
      ))}
      {!list.length && <Empty>Set up a daily habit in Habits.</Empty>}
    </Panel>
  )
}
function ProgressSummary({ learning = false }: { learning?: boolean }) {
  const { d, go, edit } = useApp()
  const route = learning ? 'learning' : 'projects'
  const list = learning ? d.goals : d.projects.filter((p) => !p.completed)
  return (
    <Panel
      title={
        learning ? (
          <>
            <GraduationCap />
            Learning goals
          </>
        ) : (
          <>
            <Folder />
            Active projects
          </>
        )
      }
      action={
        <button className="link" onClick={() => go(route)}>
          View all <ArrowRight />
        </button>
      }
    >
      {list.slice(0, 3).map((item) => {
        const topics = d.topics.filter((t) => t.goalId === item.id)
        const work = [...d.tasks, ...d.milestones].filter((t) => t.projectId === item.id)
        const done = learning
          ? topics.filter((t) => t.status === 'Completed').length
          : work.filter((t) => t.completed).length
        const total = learning ? topics.length : work.length
        return (
          <button key={item.id} className="timeline" onClick={() => go(route, item.id)}>
            <span className="summaryrow">
              <span>{item.title}</span>
              <small>
                {done}/{total} {learning ? 'topics' : 'items'}
              </small>
            </span>
            <Progress n={done} total={total} />
          </button>
        )
      })}
      {!list.length && (
        <button className="addline" onClick={() => edit(learning ? 'goals' : 'projects')}>
          <Plus />
          Add {learning ? 'learning goal' : 'project'}
        </button>
      )}
    </Panel>
  )
}
export function Home() {
  const { d, today, open, go, edit } = useApp()
  const [expanded, expand] = useState(false)
  const day = d.days.find((r) => r.id === today)
  const hour = new Date().getHours()
  const tasks = d.tasks
    .filter((t) => isToday(t, today))
    .sort(
      (a, b) =>
        Number(!!a.completed) - Number(!!b.completed) ||
        priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
    )
  const completed = tasks.filter((t) => t.completed).length
  return (
    <div className="home">
      <section className="hero">
        <Landscape />
        <div className="heroContent">
          <div className="heroDate">
            <CalendarDays />
            {fmt(today, 'EEEE, MMMM d, yyyy')}
          </div>
          <h1>
            Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'},{' '}
            {d.profiles[0].name.split(' ')[0]}
            <span className="accent">.</span>
          </h1>
          <button className="focus" onClick={() => open(<DayEditor day={today} focus />)}>
            <Target />
            <span>{day?.focus || 'Set your focus for today'}</span>
            <Pencil />
          </button>
        </div>
      </section>
      <div className="weeklabel">
        <h2>This week</h2>
        <button className="link" onClick={() => edit('sessions')}>
          <Plus /> Log session
        </button>
      </div>
      <Metrics />
      <div className="columns">
        <Panel
          extra="priorities"
          title={
            <>
              <ListChecks />
              Today’s priorities{' '}
              <span className="counter">
                {completed}/{tasks.length}
              </span>
            </>
          }
          action={
            <button className="link" onClick={() => go('tasks')}>
              View all <ArrowRight />
            </button>
          }
        >
          {tasks.slice(0, expanded ? undefined : 5).map((t) => (
            <TaskLine key={t.id} task={t} compact />
          ))}
          {!tasks.length && <Empty>Nothing planned for today. Add a task to get started.</Empty>}
          {tasks.length > 5 && (
            <button className="link" onClick={() => expand(!expanded)}>
              {expanded ? 'Show less' : 'Show ' + (tasks.length - 5) + ' more'}
            </button>
          )}
          <button className="addline" onClick={() => edit('tasks')}>
            <Plus />
            Add task
          </button>
        </Panel>
        <Panel
          title={
            <>
              <CalendarClock />
              Upcoming deadlines
            </>
          }
          action={
            <button className="link" onClick={() => open(<Deadlines />)}>
              View all <ArrowRight />
            </button>
          }
        >
          <DeadlineList />
        </Panel>
      </div>
      <div className="columns">
        <ActivityChart />
        <DailyHabits />
      </div>
      <button className="panel reflection" onClick={() => open(<DayEditor day={today} />)}>
        <BookOpen />
        <span className="grow">
          Daily reflection
          <small>
            {day?.well ||
              day?.improve ||
              day?.struggle ||
              'What went well? What would you change tomorrow?'}
          </small>
        </span>
        <ChevronRight />
      </button>
      <div className="columns">
        <ProgressSummary learning />
        <ProgressSummary />
      </div>
    </div>
  )
}
