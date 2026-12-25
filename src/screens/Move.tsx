import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Detail, MORPH } from '../components/Detail'
import { Figure } from '../components/Figure'
import { PlayIcon } from '../components/Icons'
import { MinutesDial } from '../components/MinutesDial'
import { ACTIVITIES, KIND_LABEL, PATHS, sessionMinutes, timesDone, usualLevel, usualMinutes, type Path, type Session } from '../data/sessions'
import { logSession } from '../lib/actions'
import type { DayKey } from '../lib/dates'
import { weekEnding } from '../lib/stats'
import { favouritesFirst, readDay, readProfile, useEntries } from '../lib/store'
import type { SessionKind } from '../lib/types'
import { TONES } from './details'
import { Player } from './Player'

/** She picks an activity first. Everything else about it is asked in the pop-up. */
export function Move({ today, onLogged }: { today: DayKey; onLogged: () => void }) {
  const entries = useEntries()
  const { goals, favourites } = readProfile(entries)
  const [open, setOpen] = useState<SessionKind | null>(null)
  const [playing, setPlaying] = useState<Session | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const week = weekEnding(entries, today, goals)
  const { sessions } = readDay(entries, today)
  const minutesToday = (kind: SessionKind) => sessions.filter((s) => s.kind === kind).reduce((sum, s) => sum + s.minutes, 0)

  const close = () => {
    const kind = open
    setOpen(null)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-open="${kind}"]`)?.focus({ preventScroll: true }))
  }

  return (
    <div ref={root}>
      <div inert={open !== null || playing !== null}>
        <h1 className="text-[34px]">Let’s move a little</h1>
        <p className="mt-1 text-[19px]">
          {week.sessions >= goals.moves ? `${week.sessions} sessions this week. Anything more is a bonus.` : `${week.sessions} of ${goals.moves} sessions this week.`}
        </p>

        <h2 className="mt-5 text-[22px]">Pick an activity</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {favouritesFirst(ACTIVITIES, ({ kind }) => favourites?.moves.includes(kind) ?? false).map(({ kind, pose }) => {
            const done = minutesToday(kind)
            return (
              <li key={kind} className="relative h-44 first:col-span-2 md:h-56">
                {open !== kind && (
                  <motion.div layoutId={`card-move-${kind}`} transition={MORPH} style={{ borderRadius: 28 }} className="absolute inset-0 flex flex-col bg-[#fbdf9f] p-4">
                    <div className="min-h-0 flex-1 [&>svg]:h-full [&>svg]:w-full"><Figure pose={pose} /></div>
                    <h3 className="mt-2 text-[19px]">{KIND_LABEL[kind]}</h3>
                    {done > 0 && <p className="text-[16px] leading-snug">{done} min today</p>}
                    <button type="button" data-open={kind} onClick={() => setOpen(kind)} aria-label={done > 0 ? `${KIND_LABEL[kind]}, ${done} minutes today` : KIND_LABEL[kind]} className="absolute inset-0 rounded-card focus-visible:-outline-offset-8" />
                  </motion.div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <AnimatePresence>
        {open && (
          <ActivityDetail key={open} kind={open} today={today} usual={usualMinutes(entries, open)} guided={PATHS.find((path) => path.kind === open)}
            onClose={close} onStart={(session) => { setOpen(null); setPlaying(session) }} />
        )}
      </AnimatePresence>
      {playing && <Player session={playing} today={today} onClose={() => setPlaying(null)} onLogged={onLogged} />}
    </div>
  )
}

interface DetailProps {
  kind: SessionKind
  today: DayKey
  usual: number
  /** Left out for activities that have no guided sessions, such as walking. */
  guided?: Path
  onClose: () => void
  onStart: (session: Session) => void
}

/** The second step: how long it was, or a session to follow along with. */
function ActivityDetail({ kind, today, usual, guided, onClose, onStart }: DetailProps) {
  const [minutes, setMinutes] = useState(usual)
  const [following, setFollowing] = useState(false)
  const add = () => logSession(today, { kind, title: KIND_LABEL[kind], minutes })

  return (
    <Detail id={`move-${kind}`} title={KIND_LABEL[kind]} tone={TONES.move} onClose={onClose} action={following ? undefined : { label: `Add ${minutes} minutes`, onClick: add, thenClose: true }}>
      {guided && (
        <div className="mt-2 grid grid-cols-2 rounded-full bg-white/14 p-1" role="group" aria-label="What would you like to do?">
          {[false, true].map((value) => (
            <button key={String(value)} type="button" aria-pressed={following === value} onClick={() => setFollowing(value)} className={`min-h-12 rounded-full font-display text-[17px] font-bold ${following === value ? 'bg-milk text-ink' : ''}`}>
              {value ? 'Guide me' : 'I did it'}
            </button>
          ))}
        </div>
      )}
      {following && guided ? <GuidedSessions path={guided} onStart={onStart} /> : (
        <>
          <h3 className="mt-5 text-center text-[22px]">How long did you do it?</h3>
          <div className="mx-auto mt-5 mb-2 aspect-square w-full max-w-72"><MinutesDial kind={kind} minutes={minutes} onChange={setMinutes} /></div>
        </>
      )}
    </Detail>
  )
}

/** Every session is always open, in any order. */
function GuidedSessions({ path, onStart }: { path: Path; onStart: (session: Session) => void }) {
  const entries = useEntries()
  const [level, setLevel] = useState(() => usualLevel(entries, path))
  const levels = [...new Set(path.sessions.flatMap((session) => session.level ?? []))]
  return (
    <>
      <p className="mt-4 px-1">{path.blurb}</p>
      {levels.length > 0 && (
        <div className="mt-4 grid grid-cols-4 gap-1.5 max-[360px]:grid-cols-2" role="group" aria-label="Level">
          {levels.map((name) => (
            <button key={name} type="button" aria-pressed={level === name} onClick={() => setLevel(name)} className={`min-h-12 rounded-full font-display text-[15px] font-bold ${level === name ? 'bg-marigold text-ink' : 'bg-white/14'}`}>{name}</button>
          ))}
        </div>
      )}
      <ul className="mt-3">
        {path.sessions.filter((session) => session.level === level).map((session) => {
          const times = timesDone(entries, session)
          return (
            <li key={session.id} className="border-t-2 border-white/20">
              <button type="button" onClick={() => onStart(session)} className="flex min-h-[76px] w-full items-center gap-4 py-2 text-left">
                <span className="grid size-12 flex-none place-items-center rounded-full bg-marigold text-ink"><PlayIcon /></span>
                <span>
                  <span className="block font-display text-[19px] leading-tight font-bold">{session.title}</span>
                  <span className="text-[16px]">{sessionMinutes(session)} min{session.level && `, ${session.steps.length} exercises`}{times > 0 && `, done ${times} ${times === 1 ? 'time' : 'times'}`}</span>
                  {session.level && <span className="block text-[16px] leading-snug">{session.blurb}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
