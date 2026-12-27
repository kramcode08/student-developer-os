import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  BookOpen,
  CheckSquare,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Flame,
  Folder,
  GraduationCap,
  LayoutGrid,
  Menu,
  PanelLeft,
  Plus,
  Search,
  Settings2,
  SquareCheckBig,
  CalendarRange,
  X,
  Target,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import { initialize, useWorkspace, mutate, isMac, request } from './database'
import { deadlines, key, weekOf, type Data, type Row, type Store, tables } from './model'
import {
  Confirm,
  Empty,
  Modal,
  Workspace,
  pages,
  routes,
  useApp,
  type Change,
  type Page,
  type Options,
} from './ui'
import { Editor } from './Editor'
import { Home, Deadlines } from './Home'
import { Tasks } from './Tasks'
import { Habits, Review, Sessions } from './Tracking'
const College = lazy(async () => ({ default: (await import('./Workspaces')).College }))
const Learning = lazy(async () => ({ default: (await import('./Workspaces')).Learning }))
const Projects = lazy(async () => ({ default: (await import('./Workspaces')).Projects }))
const Settings = lazy(async () => ({ default: (await import('./Settings')).Settings }))

const views = {
  home: Home,
  tasks: Tasks,
  college: College,
  learning: Learning,
  projects: Projects,
  habits: Habits,
  review: Review,
  settings: Settings,
}
const icons = [
  LayoutGrid,
  SquareCheckBig,
  GraduationCap,
  BookOpen,
  Folder,
  Flame,
  CalendarRange,
  Settings2,
]
function Palette({ quick = false }: { quick?: boolean }) {
  const { d, go, edit, close, open } = useApp()
  const [q, search] = useState('')
  const commands = [
    { name: 'Add task', icon: CheckSquare, run: () => edit('tasks') },
    { name: 'Log session', icon: Clock, run: () => edit('sessions') },
    { name: 'Add subject', icon: GraduationCap, run: () => edit('subjects') },
    { name: 'Add learning goal', icon: Target, run: () => edit('goals') },
    { name: 'Add project', icon: Folder, run: () => edit('projects') },
    { name: 'Add habit', icon: Flame, run: () => edit('habits') },
    ...(quick
      ? []
      : [
          { name: 'Activity log', icon: Clock, run: () => open(<Sessions />) },
          ...routes.map((r, i) => ({ name: pages[i], icon: icons[i], run: () => go(r) })),
        ]),
  ]
  const records: { name: string; icon: typeof Folder; run: () => void }[] = []
  if (!quick && q.trim())
    for (const t of tables)
      for (const r of d[t]) {
        if (!('title' in r)) continue
        const name = r.title + ' · ' + t
        if (name.toLowerCase().includes(q.toLowerCase()))
          records.push({
            name,
            icon: Search,
            run: () =>
              t === 'subjects'
                ? go('college', r.id)
                : t === 'projects'
                  ? go('projects', r.id)
                  : t === 'goals'
                    ? go('learning', r.id)
                    : edit<Store>(t, r),
          })
      }
  const results = [
    ...commands.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())),
    ...records,
  ]
  function choose(run: () => void) {
    close()
    run()
  }
  return (
    <Modal title={quick ? 'Quick add' : 'Search workspace'}>
      <div
        className="palette"
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input,button'))
            items[
              (items.indexOf(document.activeElement as HTMLElement) +
                (e.key === 'ArrowDown' ? 1 : -1) +
                items.length) %
                items.length
            ].focus()
          }
        }}
      >
        {!quick && (
          <label className="search">
            <Search />
            <input
              data-focus
              value={q}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results.length) {
                  e.preventDefault()
                  choose(results[0].run)
                }
              }}
              placeholder="Find a record, page or action…"
            />
          </label>
        )}
        {results.map(({ name, icon: Icon, run }, i) => (
          <button key={i} className="row fill" onClick={() => choose(run)}>
            <Icon />
            <span className="grow">{name}</span>
            <ChevronRight />
          </button>
        ))}
        {!results.length && <Empty>No matching records or actions.</Empty>}
      </div>
    </Modal>
  )
}
function Sidebar({ collapsed, hide }: { collapsed: boolean; hide: () => void }) {
  const { d, go, page, detail, edit } = useApp()
  const p = d.profiles[0]
  function nav(r: Page) {
    const i = routes.indexOf(r),
      Icon = icons[i]
    return (
      <button
        key={r}
        aria-label={pages[i]}
        title={pages[i]}
        aria-current={page === r ? 'page' : undefined}
        onClick={() => {
          go(r)
          hide()
        }}
      >
        <Icon />
        <span>{pages[i]}</span>
      </button>
    )
  }
  return (
    <aside className={collapsed ? 'collapsed' : ''}>
      <div className="brand">
        <img src="./logo.svg" alt="" />
        <span>
          Student Dev <b>OS</b>
        </span>
        <button aria-label="Close navigation" className="mobile icon" onClick={hide}>
          <X />
        </button>
      </div>
      <nav>
        <div className="navtitle">Workspace</div>
        {routes.slice(0, 7).map(nav)}
      </nav>
      <nav className="pinned">
        <div className="navtitle">
          Active projects
          <button
            className="icon"
            aria-label="Add project"
            onClick={() => {
              hide()
              edit('projects')
            }}
          >
            <Plus />
          </button>
        </div>
        {d.projects
          .filter((p) => p.status === 'In progress')
          .slice(0, 4)
          .map((p, i) => (
            <button
              key={p.id}
              aria-current={detail === p.id ? 'page' : undefined}
              onClick={() => {
                hide()
                go('projects', p.id)
              }}
            >
              <i className={'dot bar' + i} />
              <span>{p.title}</span>
            </button>
          ))}
        {!d.projects.some((p) => p.status === 'In progress') && <small>No active projects</small>}
      </nav>
      <nav className="bottom">{nav('settings')}</nav>
      <button
        className="profile"
        title="Profile settings"
        onClick={() => {
          hide()
          go('settings')
        }}
      >
        <b>
          {p.name
            .split(/\s+/)
            .map((s) => s[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </b>
        <span>
          {p.name}
          <small>{p.program}</small>
        </span>
        <ChevronsUpDown />
      </button>
    </aside>
  )
}
function Shell({ d }: { d: Data }) {
  const [hash, route] = useState(location.hash)
  const [drawer, show] = useState(false),
    [collapsed, collapse] = useState(false)
  useEffect(() => {
    if (!drawer) return
    const desktop = matchMedia('(min-width:901px)')
    const onResize = () => {
      if (desktop.matches) show(false)
    }
    document.querySelector<HTMLElement>('aside .mobile')?.focus()
    desktop.addEventListener('change', onResize)
    return () => desktop.removeEventListener('change', onResize)
  }, [drawer])
  const [dialogs, stack] = useState<ReactNode[]>([])
  const [toast, message] = useState('')
  const timer = useRef<number>(0)
  const [now, tick] = useState(new Date())
  const [system, theme] = useState(matchMedia('(prefers-color-scheme: light)').matches)
  const [path, id = ''] = hash.slice(1).split('/')
  const page: Page = routes.includes(path as Page) ? (path as Page) : 'home'
  const View = views[page]
  const today = key(now),
    p = d.profiles[0],
    week = weekOf(today, p.first)
  const open = (node: ReactNode) => stack((old) => [...old, node])
  const close = () => stack((old) => old.slice(0, -1))
  const edit = (table: Store, row?: Row, values?: Options) =>
    open(<Editor table={table} row={row} values={values} />)
  function go(r: Page, id = '') {
    location.hash = r + (id ? '/' + encodeURIComponent(id) : '')
    show(false)
  }
  function notify(msg: string) {
    message(msg)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => message(''), 2800)
  }
  async function write(change: Change, msg?: string) {
    try {
      await mutate(change)
      if (msg) notify(msg)
      return true
    } catch (e) {
      console.error(e)
      notify('Could not save. Check the entry and browser storage.')
      return false
    }
  }
  useEffect(() => {
    const change = () => {
      route(location.hash)
      stack([])
      window.scrollTo(0, 0)
      show(false)
    }
    const query = matchMedia('(prefers-color-scheme: light)')
    const update = () => theme(query.matches)
    const refresh = () => tick(new Date())
    const interval = setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    query.addEventListener('change', update)
    window.addEventListener('hashchange', change)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('hashchange', change)
      query.removeEventListener('change', update)
    }
  }, [])
  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if (e.key === 'Escape') show(false)
      if (dialogs.length) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show(false)
        open(<Palette />)
      }
      if (
        !e.altKey &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        e.key === 'n' &&
        !(e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')
      ) {
        e.preventDefault()
        show(false)
        edit('tasks')
      }
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  })
  const light = p.theme === 'Light' || (p.theme === 'System' && system)
  let detail = ''
  try {
    detail = decodeURIComponent(id)
  } catch {
    detail = ''
  }
  return (
    <Workspace.Provider
      value={{
        d,
        today,
        week,
        page,
        detail,
        go,
        edit,
        open,
        close,
        notify,
        write,
        confirm: (title, body, action, label = 'Delete') =>
          open(<Confirm title={title} body={body} action={action} label={label} />),
      }}
    >
      <div
        className={
          'app ' + (light ? 'light ' : '') + (collapsed ? 'narrow ' : '') + (drawer ? 'opened' : '')
        }
      >
        {drawer && (
          <button className="scrim" aria-label="Dismiss menu" onClick={() => show(false)} />
        )}
        <Sidebar collapsed={collapsed} hide={() => show(false)} />
        <div className="workspace" inert={drawer}>
          <header className="top">
            <button
              aria-label="Toggle sidebar"
              className="icon desktop"
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft />
            </button>
            <button className="mobile icon" aria-label="Open navigation" onClick={() => show(true)}>
              <Menu />
            </button>
            <span className="breadcrumb">{pages[routes.indexOf(page)]}</span>
            <button
              className="find"
              aria-label="Search workspace"
              onClick={() => open(<Palette />)}
            >
              <Search />
              <span>Search…</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="icon bell"
              aria-label="All deadlines"
              onClick={() => open(<Deadlines />)}
            >
              <Bell />
              {deadlines(d).some((x) => x.r.date <= today) && <i />}
            </button>
            <button
              className="btn primary quick"
              aria-label="Quick add"
              onClick={() => open(<Palette quick />)}
            >
              <Plus />
              <span>Quick add</span>
            </button>
          </header>
          <main>
            <Suspense
              fallback={
                <div className="empty" role="status">
                  Loading workspace…
                </div>
              }
            >
              <View key={hash + week} />
            </Suspense>
          </main>
        </div>
        {dialogs.map((node, i) => (
          <div key={i}>{node}</div>
        ))}
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </Workspace.Provider>
  )
}
function Startup({ failed = false }: { failed?: boolean }) {
  return (
    <div className="startup">
      {failed ? (
        <>
          <h2>Couldn’t open your workspace</h2>
          <p>
            {isMac
              ? 'Your existing data was left in place. Check the data folder and available disk space.'
              : 'Check that browser storage is enabled and space is available.'}
          </p>
          {isMac && (
            <button className="btn" onClick={() => void request('reveal')}>
              Show data folder
            </button>
          )}
          <button className="btn" onClick={() => location.reload()}>
            Try again
          </button>
        </>
      ) : (
        'Opening workspace…'
      )}
    </div>
  )
}
class Guard extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <Startup failed /> : this.props.children
  }
}
function App() {
  const d = useWorkspace()
  return d ? <Shell d={d} /> : <Startup />
}
const root = createRoot(document.getElementById('root')!)
root.render(<Startup />)
initialize()
  .then(() =>
    root.render(
      <Guard>
        <App />
      </Guard>,
    ),
  )
  .catch((e) => {
    console.error(e)
    root.render(<Startup failed />)
  })
