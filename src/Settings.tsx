import { useRef, useState, type FormEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { categories, type Row } from './model'
import { download, parseBackup, isMac, request } from './database'
import { Heading, Panel, useApp } from './ui'

export function Settings() {
  const { d, write, notify, confirm } = useApp()
  const p = d.profiles[0]
  const file = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [copies, setCopies] = useState<string[] | null>(null)
  async function showImport() {
    if (!isMac) return file.current?.click()
    if (copies) return setCopies(null)
    setError('')
    try {
      setCopies(JSON.parse((await request('list')) ?? '[]'))
    } catch {
      setCopies([])
      setError('Could not list recovery files. You can still choose a backup.')
    }
  }
  async function restore(source?: File | string) {
    try {
      setError('')
      const backup = await parseBackup(source)
      if (!backup) return
      confirm(
        'Restore backup?',
        'Replace all local records with this backup for ' +
          backup.profiles[0].name +
          ' (' +
          backup.tasks.length +
          ' tasks and ' +
          backup.projects.length +
          ' projects). Legacy examples are excluded. Export first to keep your current records.',
        async () => {
          const ok = await write((data) => Object.assign(data, backup), 'Backup restored')
          if (ok) setCopies(null)
          return ok
        },
        'Restore',
      )
    } catch {
      setError(
        'Invalid backup. Choose a version 1 Student Developer OS JSON file. No data was changed.',
      )
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (!String(fields.name).trim()) return notify('Enter a name')
    void write((data) => {
      data.profiles = [{ ...p, ...fields, first: Number(fields.first) } as Row<'profiles'>]
    }, 'Preferences saved')
  }
  return (
    <>
      <Heading title="Settings" sub="Preferences and local data" />
      <div className="columns">
        <Panel title="Your workspace">
          <form onSubmit={save} key={JSON.stringify(p)}>
            <label>
              Name
              <input name="name" defaultValue={p.name} maxLength={60} required />
            </label>
            <label>
              Program
              <input name="program" defaultValue={p.program} />
            </label>
            <div className="fields">
              <label>
                Theme
                <select name="theme" defaultValue={p.theme}>
                  <option>Dark</option>
                  <option>Light</option>
                  <option>System</option>
                </select>
              </label>
              <label>
                Week starts on
                <select name="first" defaultValue={p.first}>
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </select>
              </label>
            </div>
            <label>
              Default task category
              <select name="category" defaultValue={p.category}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <footer>
              <button className="btn primary">Save preferences</button>
            </footer>
          </form>
        </Panel>
        <div className="stack">
          <Panel title="Backup & restore">
            <p>
              {isMac
                ? 'Saved automatically on this Mac after each change. Export JSON saves a copy and shows it in Finder. Move the copy to a separate location for safekeeping.'
                : 'Records live in this browser. Export a backup before changing devices or clearing site data.'}
            </p>
            <div className="actions">
              <button
                className="btn"
                onClick={async () => {
                  setError('')
                  try {
                    if (await download(d)) {
                      setCopies(null)
                      notify(isMac ? 'Backup saved' : 'Backup download started')
                    }
                  } catch {
                    setError('Could not export the backup. Check the destination and try again.')
                  }
                }}
              >
                <Download />
                Export JSON
              </button>
              <button className="btn" onClick={showImport}>
                <Upload />
                Import JSON
              </button>
            </div>
            {copies && (
              <div className="restore">
                <button className="btn" onClick={() => void restore()}>
                  Choose JSON file…
                </button>
                {!!copies.length && (
                  <>
                    <p>Or select a recovery copy to review</p>
                    <div className="copies">
                      {copies.map((name) => (
                        <button key={name} className="row fill" onClick={() => void restore(name)}>
                          {name === 'Previous.json'
                            ? 'Before the last change'
                            : name
                                .replace('Exports/', '')
                                .replace('Before-', 'Before the first edit on ')
                                .replace('.json', '')}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            {isMac && (
              <p
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const file = e.dataTransfer.files[0]
                  if (file) void restore(file)
                }}
              >
                Or drop a JSON backup here to restore it.
              </p>
            )}
            <input
              ref={file}
              type="file"
              hidden
              accept=".json,application/json"
              onChange={(e) => {
                const source = e.target.files?.[0]
                if (source) void restore(source)
                e.target.value = ''
              }}
            />
            {error && <p role="alert">{error}</p>}
          </Panel>
          {isMac && (
            <Panel title="Storage on this Mac">
              <p>
                Tasks, habit history and reviews stay saved across days and restarts. The data
                folder contains your workspace and recovery copies.
              </p>
              <button className="btn" onClick={() => void request('reveal')}>
                Show data folder
              </button>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
