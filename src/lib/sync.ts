import type { SupabaseClient } from '@supabase/supabase-js'
import { getEntries, mergeEntries, replaceEntries, setWelcomed, subscribe, type Entries } from './store'

// Vercel's Supabase integration fills in the NEXT_PUBLIC_ names by itself.
const url = (import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL) as string | undefined
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) as string | undefined

/** Without Supabase details the app still works fully, saving on this device only. */
export const syncEnabled = Boolean(url && key)

let client: Promise<SupabaseClient> | undefined
export function supabase() {
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!))
  return client
}

const PAGE = 500
interface Row {
  key: string
  value: unknown
  updated_at: string
}

async function pull(db: SupabaseClient): Promise<Entries> {
  const remote: Entries = {}
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from('entries')
      .select('key, value, updated_at')
      .order('key')
      .range(from, from + PAGE - 1)
    if (error) throw error
    for (const row of data as Row[]) remote[row.key] = { value: row.value, at: Date.parse(row.updated_at) }
    if (data.length < PAGE) return remote
  }
}

async function push(db: SupabaseClient) {
  const sent = Object.entries(getEntries()).filter(([, entry]) => entry.dirty)
  if (sent.length === 0) return
  const { error } = await db
    .from('entries')
    .upsert(sent.map(([k, e]) => ({ key: k, value: e.value, updated_at: new Date(e.at).toISOString() })))
  if (error) throw error
  // Anything edited while this was uploading keeps its flag and goes next time.
  const next = { ...getEntries() }
  for (const [k, e] of sent) if (next[k]?.at === e.at) next[k] = { value: e.value, at: e.at }
  replaceEntries(next)
}

let running: Promise<boolean> | undefined
/** Resolves to false on failure. The data is safe on the device and is retried on the next change or open. */
export function syncNow() {
  running ??= (async () => {
    try {
      const db = await supabase()
      replaceEntries(mergeEntries(getEntries(), await pull(db)))
      await push(db)
      return true
    } catch (error) {
      console.warn('Sync will retry later', error)
      return false
    } finally {
      running = undefined
    }
  })()
  return running
}

const OWNER_KEY = 'khayal:owner'
export const deviceOwner = () => localStorage.getItem(OWNER_KEY)

/** Entries stay put when a session merely expires. They are cleared only if a different person signs in. */
export function claimDevice(userId: string) {
  const owner = deviceOwner()
  if (owner && owner !== userId) {
    replaceEntries({})
    setWelcomed(false)
  }
  localStorage.setItem(OWNER_KEY, userId)
}

export function startSync() {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = subscribe(() => {
    if (!Object.values(getEntries()).some((entry) => entry.dirty)) return
    clearTimeout(timer)
    timer = setTimeout(syncNow, 1500)
  })
  const wake = () => document.visibilityState === 'visible' && void syncNow()
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', wake)
  void syncNow()
  return () => {
    stop()
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('online', wake)
  }
}
