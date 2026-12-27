import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, X, Check, Trash2 } from 'lucide-react'
import { remove, type Data, type Store, type Row } from './model'

export const pages = [
  'Command Center',
  'My Tasks',
  'College',
  'Learning Goals',
  'Projects',
  'Habits',
  'Weekly Review',
  'Settings',
] as const
export const routes = [
  'home',
  'tasks',
  'college',
  'learning',
  'projects',
  'habits',
  'review',
  'settings',
] as const
export type Page = (typeof routes)[number]
export type Change = (d: Data) => void
export type Options = {
  subjectId?: string
  goalId?: string
  projectId?: string
  owner?: 'goals' | 'subjects'
  ownerId?: string
  date?: string
  status?: string
  kind?: string
}
type Context = {
  d: Data
  today: string
  week: string
  page: Page
  detail: string
  go: (page: Page, id?: string) => void
  open: (node: ReactNode) => void
  close: () => void
  notify: (message: string) => void
  edit: <T extends Store>(table: T, row?: Row<T>, values?: Options) => void
  write: (change: Change, message?: string) => Promise<boolean>
  confirm: (title: string, body: string, action: () => Promise<boolean>, label?: string) => void
}
export const Workspace = createContext<Context | null>(null)
export function useApp() {
  return useContext(Workspace)!
}
export function Modal({
  children,
  title,
  wide = false,
}: {
  children: ReactNode
  title: string
  wide?: boolean
}) {
  const { close } = useApp(),
    ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal">
        <header>
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Confirm({
  title,
  body,
  action,
  label,
}: {
  title: string
  body: string
  action: () => Promise<boolean>
  label: string
}) {
  const { close } = useApp(),
    [busy, setBusy] = useState(false)
  return (
    <Modal title={title}>
      <p>{body}</p>
      <footer>
        <button className="btn" onClick={close}>
          Cancel
        </button>
        <button
          className="btn danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            if (await action()) close()
            setBusy(false)
          }}
        >
          {label}
        </button>
      </footer>
    </Modal>
  )
}
export function useDelete() {
  const { confirm, write, close, go, page, detail } = useApp()
  return (t: Store, r: Row, exit = false) => {
    const warning =
      t === 'subjects'
        ? 'Chapters, resources, assignments and exams will also be deleted.'
        : t === 'projects'
          ? 'Milestones will be deleted. Tasks will be unlinked.'
          : t === 'habits'
            ? 'This removes all its history.'
            : t === 'goals'
              ? 'Topics and resources will also be deleted.'
              : 'This cannot be undone.'
    confirm('Delete ' + ('title' in r ? r.title : 'entry') + '?', warning, async () => {
      const ok = await write((d) => remove(d, t, r.id), 'Deleted')
      if (ok && exit) close()
      if (ok && detail === r.id) go(page)
      return ok
    })
  }
}
export function Delete({ table, row, exit = false }: { table: Store; row: Row; exit?: boolean }) {
  const del = useDelete()
  return (
    <button
      type="button"
      className="icon red"
      aria-label="Delete"
      title="Delete"
      onClick={() => del(table, row, exit)}
    >
      <Trash2 />
    </button>
  )
}
export function Add({
  children,
  onClick,
  small = false,
}: {
  children: ReactNode
  onClick: () => void
  small?: boolean
}) {
  return (
    <button className={small ? 'link' : 'btn primary'} onClick={onClick}>
      <Plus />
      {children}
    </button>
  )
}
export function Heading({
  title,
  sub,
  children,
  back,
}: {
  title: string
  sub?: string
  children?: ReactNode
  back?: Page
}) {
  const { go } = useApp()
  return (
    <>
      {back && (
        <button className="link back" onClick={() => go(back)}>
          <ArrowLeft />
          Back to {pages[routes.indexOf(back)]}
        </button>
      )}
      <div className="heading">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        <div className="actions">{children}</div>
      </div>
    </>
  )
}
export function Panel({
  title,
  action,
  children,
  extra = '',
}: {
  title: ReactNode
  action?: ReactNode
  children: ReactNode
  extra?: string
}) {
  return (
    <section className={'panel ' + extra}>
      <header>
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function CheckButton({
  checked,
  onClick,
  label,
}: {
  checked: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      role="checkbox"
      aria-label={label}
      aria-checked={checked}
      onClick={onClick}
      className={'check ' + (checked ? 'checked' : '')}
    >
      {checked && <Check size={13} strokeWidth={3} />}
    </button>
  )
}
export function Progress({ n, total }: { n: number; total: number }) {
  return (
    <div className="progress" aria-label={n + ' of ' + total}>
      <div style={{ width: (total ? (n / total) * 100 : 0) + '%' }} />
    </div>
  )
}
export function Tabs<T extends string>({
  items,
  value,
  set,
}: {
  items: readonly T[]
  value: T
  set: (v: T) => void
}) {
  return (
    <div className="tabs">
      {items.map((item) => (
        <button key={item} aria-pressed={item === value} onClick={() => set(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}
export function Pager({
  label,
  move,
  next = true,
}: {
  label: string
  move: (n: number) => void
  next?: boolean
}) {
  return (
    <div className="pager">
      <button aria-label="Previous" className="icon" onClick={() => move(-1)}>
        <ChevronLeft />
      </button>
      {label}
      <button aria-label="Next" disabled={!next} className="icon" onClick={() => move(1)}>
        <ChevronRight />
      </button>
    </div>
  )
}
export function Board<T extends { status: string; id: string }>({
  items,
  columns,
  onMove,
  render,
}: {
  items: T[]
  columns: readonly string[]
  onMove: (item: T, status: string) => void
  render: (item: T) => ReactNode
}) {
  const [active, setActive] = useState('')
  return (
    <div
      className="board"
      style={{ gridTemplateColumns: 'repeat(' + columns.length + ',minmax(220px,1fr))' }}
    >
      {columns.map((c) => {
        const group = items.filter((i) => i.status === c)
        return (
          <div
            key={c}
            className={'lane ' + (active === c ? 'over' : '')}
            onDragOver={(e) => {
              e.preventDefault()
              setActive(c)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setActive('')
              const item = items.find((i) => i.id === e.dataTransfer.getData('text/plain'))
              if (item && item.status !== c) onMove(item, c)
            }}
          >
            <header>
              <h3>{c}</h3>
              <small>{group.length}</small>
            </header>
            {group.map((item) => (
              <div
                key={item.id}
                className="tile"
                draggable
                onDragEnd={() => setActive('')}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', item.id)}
              >
                {render(item)}
                <select
                  aria-label="Move to status"
                  value={c}
                  onChange={(e) => onMove(item, e.target.value)}
                >
                  {columns.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>
            ))}
            {!group.length && <Empty>Drop here</Empty>}
          </div>
        )
      })}
    </div>
  )
}
