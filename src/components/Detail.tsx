import { useEffect, useRef, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { BackIcon, CloseIcon } from './Icons'

/** Timings read from the reference clip: the card grows in about 0.3s, then its details fade in. */
export const MORPH = { type: 'spring', visualDuration: 0.3, bounce: 0.12 } as const

/**
 * Lets the phone's back swipe close a full-screen view instead of leaving the app.
 * `onClose` can return false to stay open, for example when it only went back one step.
 */
export function useBackToClose(onClose: () => void | false) {
  const latest = useRef(onClose)
  latest.current = onClose
  const pushed = useRef(false)
  useEffect(() => {
    try {
      if (!pushed.current) history.pushState({ khayal: 'open' }, '')
      pushed.current = true
    } catch {
      return
    }
    const onPop = () => {
      pushed.current = false
      if (latest.current() === false) {
        history.pushState({ khayal: 'open' }, '')
        pushed.current = true
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return () => {
    if (pushed.current) {
      pushed.current = false
      history.back()
    } else latest.current()
  }
}

export function useEscape(action: () => void) {
  const latest = useRef(action)
  latest.current = action
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && latest.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

interface Props {
  id: string
  title: string
  /** Background and text classes, matching the card it grew from. */
  tone: string
  /** Leave out for a step that needs the room, such as a form. */
  hero?: ReactNode
  onClose: () => void | false
  heroSize?: string
  /** Slides up from below, for a pop-up that didn't grow out of a card. */
  slide?: boolean
  /** Shows a back arrow, for a second step inside the pop-up. */
  backLabel?: string
  /** The large button at the bottom. Closes the card when left out. */
  action?: { label: string; onClick: () => void; disabled?: boolean; thenClose?: boolean }
  children: ReactNode
}

/**
 * A Today card, opened as a pop-up over the blurred Today screen. The container and the hero drawing share a layoutId with the card,
 * so the drawing stays the anchor while everything else changes around it.
 */
export function Detail({ id, title, tone, hero, heroSize = 'max-w-52', slide = false, onClose, backLabel, action, children }: Props) {
  const first = useRef<HTMLButtonElement>(null)
  const close = useBackToClose(onClose)
  useEscape(close)
  useEffect(() => first.current?.focus({ preventScroll: true }), [backLabel])

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center px-3 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+12px)] md:p-6">
      <motion.div className="absolute inset-0 bg-ink/30 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={close} />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        {...(slide
          ? { initial: { y: '115%' }, animate: { y: 0, transition: { type: 'spring', visualDuration: 0.42, bounce: 0.16 } }, exit: { y: '115%', transition: { duration: 0.24, ease: 'easeIn' } } }
          : { layoutId: `card-${id}`, transition: MORPH })}
        // Only opening and closing should move the box. Content changing inside it shouldn't stretch it.
        layoutDependency={id}
        style={{ borderRadius: 28 }}
        className={`relative flex max-h-[min(780px,100%)] w-full max-w-[460px] flex-col overflow-hidden ${tone}`}
      >
        <motion.div className="flex items-center gap-1 px-4 pt-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ delay: 0.12, duration: 0.2 }}>
          {backLabel && (
            <button ref={first} type="button" onClick={close} aria-label={backLabel} className="-ml-2 grid size-12 place-items-center rounded-full"><BackIcon size={30} /></button>
          )}
          <h2 className={`flex-1 text-[26px] ${backLabel ? '' : 'pl-1'}`}>{title}</h2>
          {!backLabel && (
            <button ref={first} type="button" onClick={close} aria-label="Close" className="-mr-1 grid size-12 place-items-center rounded-full"><CloseIcon size={28} /></button>
          )}
        </motion.div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {hero && (
            <motion.div layoutId={`hero-${id}`} transition={MORPH} className={`mx-auto mt-2 aspect-square w-full ${heroSize}`}>
              {hero}
            </motion.div>
          )}
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ delay: 0.2, duration: 0.25, ease: 'easeOut' }}>
            {children}
          </motion.div>
        </div>
        <motion.div className="px-4 pt-2 pb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ delay: 0.2 }}>
          {action ? (
            <button type="button" data-action onClick={() => { action.onClick(); if (action.thenClose) close() }} disabled={action.disabled} className="btn min-h-16 w-full bg-milk text-[21px] text-ink disabled:opacity-50">{action.label}</button>
          ) : (
            <button type="button" onClick={close} className={`btn min-h-16 w-full text-[21px] text-ink ${slide ? 'bg-marigold' : 'bg-milk'}`}>Done</button>
          )}
        </motion.div>
      </motion.section>
    </div>
  )
}
