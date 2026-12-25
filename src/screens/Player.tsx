import { useEffect, useRef, useState } from 'react'
import { useBackToClose, useEscape } from '../components/Detail'
import { Figure } from '../components/Figure'
import { BackIcon, CheckIcon, PauseIcon, PlayIcon } from '../components/Icons'
import { Marigold } from '../components/Marigold'
import { sessionMinutes, type Session } from '../data/sessions'
import { logSession } from '../lib/actions'
import type { DayKey } from '../lib/dates'
import { weekEnding } from '../lib/stats'
import { readProfile, useEntries } from '../lib/store'

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Keeps the phone awake while a session is running, where the browser allows it. */
function useAwake(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let stopped = false
    const ask = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then((l) => (stopped ? void l.release() : (lock = l)), () => {})
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', ask)
      void lock?.release()
    }
  }, [active])
}

interface Props {
  session: Session
  today: DayKey
  onClose: () => void
  onLogged: () => void
}

export function Player({ session, today, onClose, onLogged }: Props) {
  const entries = useEntries()
  const { goals } = readProfile(entries)
  const sessionsAfter = weekEnding(entries, today, goals).sessions + 1
  const [index, setIndex] = useState(0)
  const [running, setRunning] = useState(!session.steps[0].setup)
  const [left, setLeft] = useState(session.steps[0].seconds)
  const heading = useRef<HTMLHeadingElement>(null)
  const close = useBackToClose(onClose)
  useEscape(close)
  const finished = index >= session.steps.length
  const step = session.steps[index]
  useAwake(running && !finished)

  const goTo = (next: number) => {
    // Gives her time to change the springs or straps.
    if (session.steps[next]?.setup) setRunning(false)
    setIndex(next)
    setLeft(session.steps[next]?.seconds ?? 0)
  }
  useEffect(() => heading.current?.focus({ preventScroll: true }), [index])

  // Counts to a fixed end time, so it stays right even if the phone pauses the page for a moment.
  useEffect(() => {
    if (!running || finished) return
    const end = Date.now() + left * 1000
    const timer = setInterval(() => {
      const remaining = Math.ceil((end - Date.now()) / 1000)
      if (remaining <= 0) goTo(index + 1)
      else setLeft(remaining)
    }, 250)
    return () => clearInterval(timer)
    // `left` is only the starting point for this run of the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, index, finished])

  const save = () => {
    logSession(today, { kind: session.kind, title: session.title, minutes: sessionMinutes(session), planId: session.id })
    close()
    onLogged()
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={session.title} className="fixed inset-0 z-40 overflow-y-auto bg-cream">
      <div className="mx-auto flex min-h-full max-w-[560px] flex-col px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <div className="flex items-center justify-between">
          <button type="button" onClick={close} className="-ml-2 flex min-h-12 items-center gap-1 pr-3 font-bold"><BackIcon />Leave</button>
          {!finished && <span className="text-soft">{index + 1} of {session.steps.length}</span>}
        </div>

        {finished ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Marigold bloom={5} size={180} />
            <h1 ref={heading} tabIndex={-1} className="mt-6 text-[36px] outline-none">Well done!</h1>
            <p className="mt-1 text-[20px]">{sessionMinutes(session)} minutes just for you.</p>
            <p className="mt-4 text-[18px] text-soft">{sessionsAfter > goals.moves ? `This makes ${sessionsAfter} sessions this week, past your goal.` : `This makes ${sessionsAfter} of ${goals.moves} sessions this week.`}</p>
            <button type="button" onClick={save} className="btn mt-8 min-h-16 w-full bg-marigold text-[21px]"><CheckIcon />Log {sessionMinutes(session)} minutes</button>
          </div>
        ) : (
          <>
            <div className="mt-3 aspect-[10/7] w-full rounded-card bg-[#fbdf9f] p-5"><Figure key={step.pose} pose={step.pose} /></div>
            <h1 ref={heading} tabIndex={-1} className="mt-5 text-[32px] outline-none">{step.title}</h1>
            {step.setup && <p className="mt-2 rounded-2xl bg-wheat px-4 py-2.5 text-[18px]"><span className="font-bold">Set up:</span> {step.setup}</p>}
            <p className="mt-2 min-h-[84px] text-[20px]">{step.cue}</p>
            <p className="text-center font-display text-[64px] leading-none font-bold tabular-nums" role="timer">{clock(left)}</p>
            <div className="mx-auto mt-3 h-3 w-full overflow-hidden rounded-full bg-wheat"><div className="h-full rounded-full bg-marigold" style={{ width: `${100 - (left / step.seconds) * 100}%` }} /></div>
            <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
              <button type="button" onClick={() => setRunning(!running)} className="btn min-h-16 bg-ink text-milk">{running ? <><PauseIcon />Pause</> : <><PlayIcon />{left === step.seconds ? 'Start' : 'Carry on'}</>}</button>
              <button type="button" onClick={() => goTo(index + 1)} className="btn min-h-16 bg-marigold">Next</button>
              <button type="button" onClick={() => goTo(session.steps.length)} className="col-span-2 min-h-12 font-bold underline underline-offset-4">I’ve finished</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
