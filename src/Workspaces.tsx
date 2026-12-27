import { useState } from 'react'
import {
  BookOpen,
  Folder,
  ExternalLink,
  Pencil,
  GraduationCap,
  ChevronRight,
  CircleCheck,
  CalendarDays,
} from 'lucide-react'
import { fmt, gap, levels, percent, projectStages, saveRow, type Project, type Row } from './model'
import { Add, Board, CheckButton, Empty, Heading, Panel, Progress, Tabs, useApp } from './ui'
import { TaskLine } from './Tasks'

function Resources({ owner, ownerId }: { owner: 'subjects' | 'goals'; ownerId: string }) {
  const { d, edit } = useApp()
  const items = d.resources.filter((r) => r.owner === owner && r.ownerId === ownerId)
  return (
    <Panel
      title="Resources"
      action={
        <Add small onClick={() => edit('resources', undefined, { owner, ownerId })}>
          Resource
        </Add>
      }
    >
      {items.map((r) => (
        <div className="row" key={r.id}>
          <a className="grow" href={r.url} target="_blank" rel="noreferrer">
            {r.title} <ExternalLink size={14} />
          </a>
          <button
            aria-label={'Edit ' + r.title}
            className="icon"
            onClick={() => edit('resources', r)}
          >
            <Pencil />
          </button>
        </div>
      ))}
      {!items.length && <Empty>Save links to books, courses or notes.</Empty>}
    </Panel>
  )
}
function countdown(day: string, today: string) {
  const n = gap(today, day)
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? -n + 'd overdue' : n + ' days left'
}
function DatedList({ table, id }: { table: 'assignments' | 'exams' | 'milestones'; id: string }) {
  const { d, today, edit, write } = useApp()
  const name = table.slice(0, -1)
  const items = [...d[table]]
    .filter((r) => ('projectId' in r ? r.projectId : r.subjectId) === id)
    .sort((a, b) => a.date.localeCompare(b.date))
  return (
    <Panel
      title={
        table === 'exams'
          ? 'Exams & results'
          : table === 'assignments'
            ? 'Assignments'
            : 'Milestones'
      }
      action={
        <Add
          small
          onClick={() =>
            edit(table, undefined, table === 'milestones' ? { projectId: id } : { subjectId: id })
          }
        >
          {name}
        </Add>
      }
    >
      {items.map((r) => (
        <div className="row" key={r.id}>
          <CheckButton
            checked={!!r.completed}
            label={r.title}
            onClick={() =>
              write((data) =>
                saveRow(data, table, { ...r, completed: r.completed ? '' : today }, today),
              )
            }
          />
          <button className="grow" onClick={() => edit(table, r)}>
            {r.title}
            <small>
              {fmt(r.date, 'MMM d, yyyy')}
              {'marks' in r && r.marks ? ' · Result ' + r.marks : ''}
            </small>
          </button>
          <small className={!r.completed && today > r.date ? 'red' : ''}>
            {r.completed
              ? table === 'assignments'
                ? 'Submitted'
                : 'Done'
              : countdown(r.date, today)}
          </small>
        </div>
      ))}
      {!items.length && <Empty>No {table} scheduled.</Empty>}
    </Panel>
  )
}
export function College() {
  const { d, edit, go, detail, write, today } = useApp()
  const subject = d.subjects.find((s) => s.id === detail)
  const chapters = (id: string) => d.chapters.filter((c) => c.subjectId === id)
  if (!subject)
    return (
      <>
        <Heading title="College" sub="Subjects, assessments and exam preparation">
          <Add onClick={() => edit('subjects')}>Add subject</Add>
        </Heading>
        <div className="cards">
          {d.subjects.map((s) => {
            const list = chapters(s.id),
              completed = list.filter((c) => c.done).length
            const exam = d.exams
              .filter((e) => e.subjectId === s.id && !e.completed)
              .sort((a, b) => a.date.localeCompare(b.date))[0]
            return (
              <button key={s.id} className="panel card" onClick={() => go('college', s.id)}>
                <header>
                  <GraduationCap />
                  <ChevronRight />
                </header>
                <h2>{s.title}</h2>
                <p>
                  {[s.semester && 'Semester ' + s.semester, s.instructor]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <small>
                  {completed} / {list.length} chapters
                </small>
                <Progress n={completed} total={list.length} />
                <small>
                  {exam ? exam.title + ' · ' + countdown(exam.date, today) : 'No upcoming exams'}
                </small>
              </button>
            )
          })}
        </div>
        {!d.subjects.length && (
          <Empty>Add a subject to start tracking chapters and deadlines.</Empty>
        )}
      </>
    )
  const list = chapters(subject.id),
    done = list.filter((c) => c.done).length
  return (
    <>
      <Heading
        back="college"
        title={subject.title}
        sub={[
          subject.semester && 'Semester ' + subject.semester,
          subject.instructor,
          subject.description,
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <button className="btn" onClick={() => edit('subjects', subject)}>
          <Pencil />
          Edit subject
        </button>
      </Heading>
      <div className="columns">
        <div className="stack">
          <Panel
            title="Exam preparation"
            action={
              <Add small onClick={() => edit('chapters', undefined, { subjectId: detail })}>
                Chapter
              </Add>
            }
          >
            <p>
              {done} completed · {list.length - done} remaining ·{' '}
              {list.filter((c) => c.revised).length} revised
            </p>
            <Progress n={done} total={list.length} />
            {list.map((c) => (
              <div key={c.id} className="row">
                <CheckButton
                  checked={c.done}
                  label={c.title}
                  onClick={() =>
                    write((data) => saveRow(data, 'chapters', { ...c, done: !c.done }, today))
                  }
                />
                <button className="grow" onClick={() => edit('chapters', c)}>
                  {c.title}
                  <small>
                    {c.confidence} confidence · {c.revised ? 'Revised' : 'Not revised'}
                  </small>
                  {c.notes && <p>{c.notes}</p>}
                </button>
                <button
                  aria-label={'Edit ' + c.title}
                  className="icon"
                  onClick={() => edit('chapters', c)}
                >
                  <Pencil />
                </button>
              </div>
            ))}
            {!list.length && <Empty>Add your first chapter and set your confidence level.</Empty>}
          </Panel>
          <Resources owner="subjects" ownerId={detail} />
        </div>
        <div className="stack">
          <DatedList table="assignments" id={detail} />
          <DatedList table="exams" id={detail} />
        </div>
      </div>
    </>
  )
}
export function Learning() {
  const { d, edit, go, detail, write, today } = useApp()
  const goal = d.goals.find((g) => g.id === detail)
  const topics = (g: Row<'goals'>) => d.topics.filter((t) => t.goalId === g.id)
  if (!goal)
    return (
      <>
        <Heading title="Learning Goals" sub="Build a roadmap for each skill">
          <Add onClick={() => edit('goals')}>Add learning goal</Add>
        </Heading>
        <div className="cards">
          {d.goals.map((g) => {
            const list = topics(g),
              done = list.filter((t) => t.status === 'Completed').length
            return (
              <button className="panel card" key={g.id} onClick={() => go('learning', g.id)}>
                <header>
                  <BookOpen />
                  <ChevronRight />
                </header>
                <h2>{g.title}</h2>
                <p>{[g.current, g.target].filter(Boolean).join(' → ')}</p>
                <small>
                  {done} / {list.length} topics · {percent(done, list.length)}%
                </small>
                <Progress n={done} total={list.length} />
                <small>Target {fmt(g.date, 'MMM d, yyyy')}</small>
              </button>
            )
          })}
        </div>
        {!d.goals.length && <Empty>Create a goal, then add topics to your roadmap.</Empty>}
      </>
    )
  const list = topics(goal)
  return (
    <>
      <Heading
        back="learning"
        title={goal.title}
        sub={
          [goal.current, goal.target].filter(Boolean).join(' → ') +
          ' · ' +
          fmt(goal.start) +
          ' – ' +
          fmt(goal.date, 'MMM d, yyyy')
        }
      >
        <button className="btn" onClick={() => edit('goals', goal)}>
          <Pencil />
          Edit goal
        </button>
      </Heading>
      <div className="columns">
        <Panel
          title="Learning roadmap"
          action={
            <Add small onClick={() => edit('topics', undefined, { goalId: detail })}>
              Topic
            </Add>
          }
        >
          {list.map((t, i) => (
            <div key={t.id} className="row topic">
              <span className={'step s' + levels.indexOf(t.status)}>
                {t.status === 'Completed' ? <CircleCheck /> : i + 1}
              </span>
              <button className="grow" onClick={() => edit('topics', t)}>
                {t.title}
                <small>{t.subtopics}</small>
              </button>
              <select
                aria-label={t.title + ' status'}
                value={t.status}
                onChange={(e) => {
                  const status = e.target.value as typeof t.status
                  void write((data) => saveRow(data, 'topics', { ...t, status }, today))
                }}
              >
                {levels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </div>
          ))}
          {!list.length && <Empty>Add a topic to begin.</Empty>}
        </Panel>
        <Resources owner="goals" ownerId={detail} />
      </div>
    </>
  )
}
function ProjectCard({ p, board = false }: { p: Project; board?: boolean }) {
  const { d, go } = useApp()
  const items = [...d.tasks, ...d.milestones].filter((t) => t.projectId === p.id)
  const done = items.filter((t) => t.completed).length
  return (
    <button className={board ? 'card' : 'card panel'} onClick={() => go('projects', p.id)}>
      {!board && (
        <header>
          <Folder />
          <small>{p.status}</small>
        </header>
      )}
      <h2>{p.title}</h2>
      <p>{p.tech || p.category}</p>
      <small>
        {done} / {items.length} items complete
      </small>
      <Progress n={done} total={items.length} />
      <small>
        <CalendarDays size={13} /> {fmt(p.date, 'MMM d, yyyy')}
      </small>
    </button>
  )
}
export function Projects() {
  const { d, go, edit, detail, today, write } = useApp()
  const [view, set] = useState('Cards')
  const project = d.projects.find((p) => p.id === detail)
  const items = d.projects.filter((p) => view !== 'Completed' || p.completed)
  const start = items.map((p) => p.start).sort()[0],
    end = items
      .map((p) => p.date)
      .sort()
      .at(-1)
  if (!project)
    return (
      <>
        <Heading title="Projects" sub="Track software from idea to release">
          <Add onClick={() => edit('projects')}>Add project</Add>
        </Heading>
        <Tabs items={['Cards', 'Kanban', 'Timeline', 'Completed']} value={view} set={set} />
        {!items.length ? (
          <Empty>
            {view === 'Completed'
              ? 'Completed projects appear here.'
              : 'Add a project to get started.'}
          </Empty>
        ) : view === 'Kanban' ? (
          <Board
            items={items}
            columns={projectStages}
            onMove={(p, status) =>
              write((data) =>
                saveRow(data, 'projects', { ...p, status: status as Project['status'] }, today),
              )
            }
            render={(p) => <ProjectCard p={p} board />}
          />
        ) : view === 'Timeline' ? (
          <section className="panel">
            {items
              .sort((a, b) => a.start.localeCompare(b.start))
              .map((p) => (
                <button key={p.id} className="timeline" onClick={() => go('projects', p.id)}>
                  {p.title}
                  <small>
                    {fmt(p.start, 'MMM d, yyyy')} – {fmt(p.date, 'MMM d, yyyy')}
                  </small>
                  <div className="progress">
                    <div
                      style={{
                        marginLeft: (gap(start, p.start) / (gap(start, end!) + 1)) * 100 + '%',
                        width: ((gap(p.start, p.date) + 1) / (gap(start, end!) + 1)) * 100 + '%',
                      }}
                    />
                  </div>
                </button>
              ))}
          </section>
        ) : (
          <div className="cards">
            {items.map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </>
    )
  const tasks = d.tasks.filter((t) => t.projectId === detail)
  const all = [...tasks, ...d.milestones.filter((m) => m.projectId === detail)]
  const done = all.filter((a) => a.completed).length
  return (
    <>
      <Heading
        back="projects"
        title={project.title}
        sub={[project.status, project.category, project.tech].filter(Boolean).join(' · ')}
      >
        <button className="btn" onClick={() => edit('projects', project)}>
          <Pencil />
          Edit project
        </button>
      </Heading>
      <div className="stack">
        <Panel
          title="Project progress"
          action={
            <small>
              {done} / {all.length} complete
            </small>
          }
        >
          <Progress n={done} total={all.length} />
          <p>{project.description}</p>
          <div className="actions">
            <small>
              {fmt(project.start)} – {fmt(project.date, 'MMM d, yyyy')}
            </small>
            {project.github && (
              <a target="_blank" rel="noreferrer" href={project.github}>
                GitHub ↗
              </a>
            )}
            {project.live && (
              <a target="_blank" rel="noreferrer" href={project.live}>
                Live site ↗
              </a>
            )}
          </div>
        </Panel>
        <div className="columns">
          <Panel
            title="Related tasks"
            action={
              <Add small onClick={() => edit('tasks', undefined, { projectId: detail })}>
                Task
              </Add>
            }
          >
            {tasks.map((t) => (
              <TaskLine task={t} key={t.id} />
            ))}
            {!tasks.length && <Empty>Link a task or create one here.</Empty>}
          </Panel>
          <DatedList table="milestones" id={detail} />
        </div>
      </div>
    </>
  )
}
