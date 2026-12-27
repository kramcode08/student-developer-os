import { useSyncExternalStore } from 'react'
import { blank, profile, validate, type Data } from './model'
import { decode, encode, request } from './database'

// Application Support is authoritative. Publish edits only after native storage acknowledges them.
let snapshot: Data
let pending = Promise.resolve()
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function useWorkspace() {
  return useSyncExternalStore(subscribe, () => snapshot)
}
export async function initialize() {
  const source = await request('load')
  if (source !== null) {
    snapshot = decode(source)
    return
  }
  const first = blank()
  first.profiles = [profile]
  await request('save', encode(first))
  snapshot = first
}
export function mutate(change: (draft: Data) => void) {
  const operation = pending.then(async () => {
    const draft = structuredClone(snapshot)
    change(draft)
    const next = validate(draft)
    await request('save', encode(next))
    snapshot = next
    listeners.forEach((listener) => listener())
  })
  pending = operation.catch(() => {})
  return operation
}
