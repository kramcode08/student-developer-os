import Dexie from 'dexie'
import { blank, profile, tables, validate, type Data, type Row } from './model'
import { useLiveQuery } from 'dexie-react-hooks'

const db = new Dexie('student-developer-os')
db.version(1).stores(Object.fromEntries(tables.map((t) => [t, 'id'])))
async function read() {
  const d = blank()
  await Promise.all(
    tables.map(async (t) => {
      ;(d[t] as Row[]) = await db.table(t).orderBy(':id').toArray()
    }),
  )
  return d
}
export const load = () => db.transaction('r', db.tables, read)
export async function mutate(change: (d: Data) => void) {
  await db.transaction('rw', db.tables, async () => {
    const before = await read(),
      draft = structuredClone(before)
    change(draft)
    const after = validate(draft)
    for (const t of tables) {
      const prev = new Map(before[t].map((r) => [r.id, JSON.stringify(r)]))
      const changed = after[t].filter((r) => prev.get(r.id) !== JSON.stringify(r))
      const keep = new Set(after[t].map((r) => r.id))
      const drop = Array.from(prev.keys()).filter((id) => !keep.has(id))
      if (drop.length) await db.table(t).bulkDelete(drop)
      if (changed.length) await db.table(t).bulkPut(changed)
    }
  })
}
export const initialize = () =>
  mutate((d) => {
    if (!d.profiles.length) d.profiles = [profile]
  })
export function useWorkspace() {
  return useLiveQuery(load, [])
}
