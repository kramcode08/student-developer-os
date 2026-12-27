import { key, validate, type Data } from './model'
import { clearSamples } from './legacy'
export { initialize, mutate, useWorkspace } from '@storage'

export const isMac = import.meta.env.MODE === 'mac'
type Command = 'load' | 'save' | 'export' | 'import' | 'reveal' | 'list' | 'recovery'
type Bridge = {
  webkit?: {
    messageHandlers?: {
      workspace?: {
        postMessage: (message: { command: Command; value?: string }) => Promise<string | null>
      }
    }
  }
}
export function request(command: Command, value?: string) {
  const channel = (window as Bridge).webkit?.messageHandlers?.workspace
  if (!isMac || !channel) throw Error('The Mac storage service is unavailable.')
  return channel.postMessage(value === undefined ? { command } : { command, value })
}
export const encode = (data: Data) => JSON.stringify({ version: 1, data }, null, 2)
export function decode(text: string) {
  const json = JSON.parse(text)
  if (json?.version !== 1) throw Error('Unsupported backup version')
  return validate(json.data)
}
export async function download(d: Data) {
  if (isMac) return (await request('export', encode(d))) === 'saved'
  const url = URL.createObjectURL(new Blob([encode(d)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'student-os-' + key() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
  return true
}
export async function parseBackup(file?: File | string) {
  const raw =
    typeof file === 'string'
      ? await request('recovery', file)
      : file
        ? await file.text()
        : await request('import')
  if (raw === null) return null
  const backup = decode(raw)
  clearSamples(backup)
  return validate(backup)
}
