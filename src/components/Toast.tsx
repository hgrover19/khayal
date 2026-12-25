import { useEffect, useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'

interface Message {
  id: number
  text: string
  undo?: () => void
  /** Spoken by VoiceOver without showing a bar, for changes she can already see. */
  quiet?: boolean
}
let current: Message | null = null
let nextId = 1
const listeners = new Set<() => void>()
const set = (message: Message | null) => {
  current = message
  listeners.forEach((l) => l())
}

export const say = (text: string, undo?: () => void) => set({ id: nextId++, text, undo })
export const announce = (text: string) => set({ id: nextId++, text, quiet: true })

export function Toast() {
  const message = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => current)
  useEffect(() => {
    if (!message || message.quiet) return
    const timer = setTimeout(() => current?.id === message.id && set(null), 6000)
    return () => clearTimeout(timer)
  }, [message])
  const shown = message && !message.quiet ? message : null
  return (
    <>
      <p role="status" className="sr-only">{message?.text}</p>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-50 flex justify-center px-4 md:bottom-8">
        {/* One bar at a time: the old one leaves before the next appears. */}
        <AnimatePresence mode="wait">
          {shown && (
            <motion.div key={shown.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.2 }}
              className={`on-dark pointer-events-auto flex min-h-13 items-center rounded-full bg-ink pl-6 text-milk ${shown.undo ? 'pr-1' : 'pr-6'}`}>
              <span aria-hidden="true">{shown.text}</span>
              {shown.undo && (
                <button type="button" className="min-h-11 rounded-full px-5 font-display font-bold text-marigold" onClick={() => { shown.undo?.(); say('Undone') }}>Undo</button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
