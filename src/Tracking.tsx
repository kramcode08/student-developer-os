import { useState, type FormEvent } from 'react'
import { Check, Flame, Pencil, Plus } from 'lucide-react'
import {
  fmt,
  gap,
  percent,
  range,
  saveRow,
  shift,
  streak,
  summary,
  uid,
  duration,
  type Data,
  type Row,
} from './model'
import { Add, Empty, Heading, Modal, Pager, Panel, useApp } from './ui'

export function useHabit() {
  const { write } = useApp()
  return (habitId: string, date: string) =>
    write((d) => {
      const log = d.logs.find((l) => l.habitId === habitId && l.date === date)
      if (log) d.logs = d.logs.filter((l) => l.id !== log.id)
      else
        d.logs.push({
          id: uid(),
          date,
          habitId,
          sample: d.habits.find((h) => h.id === habitId)?.sample,
        })
    })
}
export function Habits() {
  const { d, today, week, edit } = useApp(),
    toggle = useHabit()
  const [offset, set] = useState(0),
    [selected, select] = useState('')
  const first = shift(week, offset * 7),
    days = range(first)
  const habit = d.habits.find((h) => h.id === selected) ?? d.habits[0]
  const history = range(shift(first, -7 * 15), 112)
  const checked = (id: string, date: string) =>
    d.logs.some((l) => l.habitId === id && l.date === date)
  return (
    <>
      <Heading title="Habits" sub="Check off a day or revisit your history.">
        <Add onClick={() => edit('habits')}>Add habit</Add>
      </Heading>
      {!habit ? (
        <Empty>Create a habit to start your weekly log.</Empty>
      ) : (
        <div className="stack">
          <Panel
            title="Weekly check-in"
            action={
              <Pager
                label={fmt(first) + ' – ' + fmt(days[6])}
                move={(n) => set(offset + n)}
                next={offset < 0}
              />
            }
          >
            <div className="scroll">
              <div className="habitgrid">
                <span>Habit</span>
                {days.map((day) => (
                  <span key={day} className={day === today ? 'accent' : ''}>
                    {fmt(day, 'EEE')}
                    <br />
                    {fmt(day, 'd')}
                  </span>
                ))}
                <span>Week</span>
                <span>Streak</span>
              </div>
              {d.habits.map((h) => {
                const eligible = days.filter((day) => day >= h.start && day <= today)
                const count = eligible.filter((day) => checked(h.id, day)).length
                return (
                  <div key={h.id} className="habitgrid">
                    <button className="grow" onClick={() => edit('habits', h)}>
                      {h.title} <Pencil size={12} />
                    </button>
                    {days.map((day) => (
                      <button
                        key={day}
                        className="daycheck"
                        aria-label={h.title + ' ' + day}
                        aria-pressed={checked(h.id, day)}
                        disabled={!eligible.includes(day)}
                        onClick={() => toggle(h.id, day)}
                      >
                        {checked(h.id, day) && <Check />}
                      </button>
                    ))}
                    <span className="rate">
                      {eligible.length ? percent(count, eligible.length) + '%' : '—'}
                    </span>
                    <span className="streak" title="Current streak">
                      <Flame size={15} className="orange" /> {streak(d, h.id, today)}
                    </span>
                  </div>
                )
              })}
            </div>
          </Panel>
          <Panel
            title="Habit history"
            action={
              <select
                aria-label="Habit history"
                value={habit.id}
                onChange={(e) => select(e.target.value)}
              >
                {d.habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.title}
                  </option>
                ))}
              </select>
            }
          >
            <p>
              {fmt(history[0], 'MMM d, yyyy')} – {fmt(history.at(-1)!, 'MMM d, yyyy')} ·{' '}
              {d.logs.filter((l) => l.habitId === habit.id && l.date <= today).length} checks since{' '}
              {fmt(habit.start, 'MMM d, yyyy')}
            </p>
            <div className="heatmap">
              {history.map((day) => (
                <button
                  key={day}
                  className="daycheck"
                  title={fmt(day, 'EEE, MMM d, yyyy')}
                  aria-label={'History ' + day}
                  aria-pressed={checked(habit.id, day)}
                  disabled={day > today || day < habit.start}
                  onClick={() => toggle(habit.id, day)}
                />
              ))}
            </div>
            <small>Each column is a week. Select a square to update a check.</small>
          </Panel>
        </div>
      )}
    </>
  )
}
export function Sessions() {
  const { d, edit } = useApp()
  const rows = [...d.sessions].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Modal title="Activity log">
      <div className="actions">
        <Add onClick={() => edit('sessions')}>Log session</Add>
      </div>
      {rows.map((r) => (
        <button key={r.id} className="row fill" onClick={() => edit('sessions', r)}>
          <div className="grow">
            {r.title}
            <small>
              {r.kind} · {fmt(r.date, 'MMM d, yyyy')}
            </small>
          </div>
          {duration(r.minutes)}
          <Pencil size={14} />
        </button>
      ))}
      {!rows.length && <Empty>Log study time or coding practice.</Empty>}
    </Modal>
  )
}
export function DayEditor({ focus = false, day }: { focus?: boolean; day: string }) {
  const { d, write, today, close } = useApp()
  const record = d.days.find((r) => r.id === day)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (
      await write(
        (data) => {
          const entry = data.days.find((r) => r.id === day)
          const r = {
            id: day,
            focus: '',
            well: '',
            struggle: '',
            improve: '',
            ...entry,
            ...fields,
            sample: false,
          }
          saveRow(data, 'days', r, today)
        },
        focus ? 'Focus saved' : 'Reflection saved',
      )
    )
      close()
  }
  return (
    <Modal title={focus ? 'Daily focus' : 'Daily reflection · ' + fmt(day)}>
      <form onSubmit={submit}>
        {focus ? (
          <label>
            What matters most today?
            <input name="focus" data-focus maxLength={130} defaultValue={record?.focus} />
          </label>
        ) : (
          <>
            <label>
              What went well?
              <textarea name="well" data-focus defaultValue={record?.well} />
            </label>
            <label>
              What did I struggle with?
              <textarea name="struggle" defaultValue={record?.struggle} />
            </label>
            <label>
              What should I improve tomorrow?
              <textarea name="improve" defaultValue={record?.improve} />
            </label>
          </>
        )}
        <footer>
          <button className="btn primary">Save {focus ? 'focus' : 'reflection'}</button>
        </footer>
      </form>
    </Modal>
  )
}
function ReviewForm({ first }: { first: string }) {
  const { d, today, write } = useApp()
  const previous = d.reviews.find((r) => r.id === first)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const r = { id: first, ...Object.fromEntries(new FormData(e.currentTarget)) } as Row<'reviews'>
    await write((data) => saveRow(data, 'reviews', r, today), 'Weekly review saved')
  }
  return (
    <form onSubmit={submit}>
      <label>
        What did I accomplish?
        <textarea name="accomplish" defaultValue={previous?.accomplish} />
      </label>
      <label>
        What did I avoid?
        <textarea name="avoid" defaultValue={previous?.avoid} />
      </label>
      <label>
        What wasted my time?
        <textarea name="waste" defaultValue={previous?.waste} />
      </label>
      <label>
        What should I change next week?
        <textarea name="change" defaultValue={previous?.change} />
      </label>
      <footer>
        <button className="btn primary">Save review</button>
      </footer>
    </form>
  )
}
export function reviewStats(d: Data, first: string, today: string) {
  const end = shift(first, 6),
    until = end < today ? end : today
  const during = (date: string) => date >= first && date <= end
  const planned = d.tasks.filter((t) => during(t.date))
  const progressed = d.projects.filter(
    (p) =>
      during(p.completed) ||
      [...d.tasks, ...d.milestones].some((t) => t.projectId === p.id && during(t.completed)),
  )
  const overdue = d.tasks.filter(
    (t) =>
      (t.date < until || (end < today && t.date === until)) &&
      (!t.completed || t.completed > until),
  )
  const stats = summary(d, first, today)
  return { planned, progressed, overdue, stats }
}
export function Review() {
  const { d, today, week, open, edit } = useApp()
  const [first, set] = useState(week)
  const { planned, progressed, overdue, stats } = reviewStats(d, first, today)
  const [date, pick] = useState(today)
  const selected = d.days.find((r) => r.id === date)
  const reviews = [...d.reviews].sort((a, b) => b.id.localeCompare(a.id))
  return (
    <>
      <Heading
        title="Weekly Review"
        sub={fmt(first, 'MMM d, yyyy') + ' – ' + fmt(shift(first, 6), 'MMM d, yyyy')}
      >
        <Pager
          label={first === week ? 'This week' : fmt(first)}
          move={(n) => set(shift(first, 7 * n))}
          next={gap(first, today) >= 7}
        />
        <button className="btn" onClick={() => open(<Sessions />)}>
          Activity log
        </button>
      </Heading>
      <div className="columns">
        <Panel
          title="Weekly reflection"
          action={
            d.reviews.some((r) => r.id === first) ? <small className="green">Saved</small> : null
          }
        >
          <ReviewForm key={first} first={first} />
        </Panel>
        <div className="stack">
          <Panel
            title="Week in numbers"
            action={
              <button
                className="link"
                onClick={() =>
                  edit('sessions', undefined, { date: first === week ? today : first })
                }
              >
                <Plus />
                Log session
              </button>
            }
          >
            {Object.entries({
              'Tasks planned (due)': planned.length,
              'Tasks completed': stats.tasks,
              'Study time': duration(stats.minutes),
              'Coding sessions': stats.coding,
              'Habit completion': stats.rate + '%',
              'Projects progressed': progressed.length,
              'Overdue tasks': overdue.length,
            }).map(([label, value]) => (
              <div className="row" key={label}>
                <span className="grow">{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
            {!!progressed.length && <p>Progress · {progressed.map((p) => p.title).join(', ')}</p>}
            {overdue.map((t) => (
              <button className="row fill" key={t.id} onClick={() => edit('tasks', t)}>
                {t.title}
                <small>{fmt(t.date)}</small>
              </button>
            ))}
          </Panel>
          <Panel title="Review history">
            {reviews.map((r) => (
              <button className="row fill" key={r.id} onClick={() => set(r.id)}>
                Week of {fmt(r.id, 'MMM d, yyyy')}
              </button>
            ))}
            {!reviews.length && <Empty>Saved reviews will appear here.</Empty>}
          </Panel>
          <Panel title="Daily reflections">
            <input
              type="date"
              aria-label="Reflection date"
              value={date}
              max={today}
              onChange={(e) => {
                if (e.target.value && e.target.value <= today) pick(e.target.value)
              }}
            />
            {selected?.focus && <p>Daily focus · {selected.focus}</p>}
            <p>
              {[selected?.well, selected?.struggle, selected?.improve]
                .filter(Boolean)
                .join(' · ') || 'No reflection yet.'}
            </p>
            <button className="link" onClick={() => open(<DayEditor day={date} />)}>
              Open reflection
            </button>
          </Panel>
        </div>
      </div>
    </>
  )
}
