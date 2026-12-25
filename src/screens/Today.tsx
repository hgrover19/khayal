import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MORPH } from '../components/Detail'
import { GOAL_ICONS, GoalRings } from '../components/GoalRings'
import { MoveTrack, ProteinRing, SleepMoon, useSettledLevel, WaterGlass } from '../components/Heroes'
import { TargetIcon } from '../components/Icons'
import { Marigold } from '../components/Marigold'
import { addDays, daysEnding, formatDay, greetingAt, type DayKey } from '../lib/dates'
import { bloom, hoursText, portions, weekEnding } from '../lib/stats'
import { readDay, readProfile, useEntries } from '../lib/store'
import { MoveDetail, ProteinDetail, SleepDetail, TONES, WaterDetail } from './details'
import type { Tab } from '../App'

type CardId = 'protein' | 'move' | 'water' | 'sleep'

interface CardProps {
  id: CardId
  title: string
  value: string
  /** Said by VoiceOver when the short value needs more words. */
  spoken?: string
  hero: ReactNode
  open: boolean
  onOpen: () => void
}

function Card({ id, title, value, spoken, hero, open, onOpen }: CardProps) {
  return (
    <div className="relative h-[84px] md:h-28" data-card={id}>
      {!open && (
        <motion.div layoutId={`card-${id}`} transition={MORPH} style={{ borderRadius: 24 }} className={`absolute inset-0 flex items-center gap-2 px-3 max-[360px]:px-2.5 md:gap-3 md:px-4 ${TONES[id]}`}>
          <motion.div layoutId={`hero-${id}`} transition={MORPH} className="size-10 flex-none max-[360px]:size-9 md:size-14">{hero}</motion.div>
          <motion.div className="min-w-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <h2 className="text-[18px] max-[360px]:text-[15px] md:text-[20px]">{title}</h2>
            <p className="text-[15px] leading-tight md:text-[17px]">{value}</p>
          </motion.div>
          {/* The whole card is one button. */}
          <button type="button" data-open={id} onClick={onOpen} aria-label={`${title}, ${spoken ?? value}`} className="absolute inset-0 rounded-3xl focus-visible:-outline-offset-8" />
        </motion.div>
      )}
    </div>
  )
}

export function Today({ today, go, openGoals }: { today: DayKey; go: (tab: Tab) => void; openGoals: () => void }) {
  const entries = useEntries()
  const profile = readProfile(entries)
  const { goals } = profile
  const [ago, setAgo] = useState(0)
  const day = addDays(today, -ago)
  const log = readDay(entries, day)
  const [open, setOpen] = useState<CardId | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const hour = new Date().getHours()
  const total = portions(log)
  const week = weekEnding(entries, day, goals)
  const waterLevel = useSettledLevel(log.water / goals.water)

  const rings = [
    { id: 'protein', label: `Protein, ${total} of ${goals.protein} portions`, progress: total / goals.protein, colour: '#f6a821', icon: GOAL_ICONS.protein },
    { id: 'move', label: `Movement, ${week.sessions} of ${goals.moves} this week`, progress: week.sessions / goals.moves, colour: '#1d5a41', icon: GOAL_ICONS.move },
    { id: 'water', label: `Water, ${log.water} of ${goals.water} glasses`, progress: log.water / goals.water, colour: '#12707f', icon: GOAL_ICONS.water },
    { id: 'sleep', label: `Sleep, ${hoursText(log.sleep ?? 0)} of ${goals.sleep}`, progress: (log.sleep ?? 0) / goals.sleep, colour: '#5a3560', icon: GOAL_ICONS.sleep },
  ]

  const close = () => {
    const id = open
    setOpen(null)
    // The card is back in the page on the next frame, ready to take focus again.
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-open="${id}"]`)?.focus({ preventScroll: true }))
  }
  const detail = { day, log, goals, onClose: close }
  const card = (id: CardId) => ({ id, open: open === id, onOpen: () => setOpen(id) })

  return (
    <div ref={root}>
      {/* Sized to the space above the tab bar, so nothing scrolls. The rings take whatever the rest leaves. */}
      <div inert={open !== null} className="-mb-6 flex h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-106px)] min-h-[480px] flex-col md:mb-0 md:h-[calc(100dvh-100px)] md:max-h-[860px] md:min-h-[560px]">
        <header>
          <div className="flex min-h-12 items-center justify-between gap-3">
            <p className="text-soft">{formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <div className="-mr-2 flex flex-none">
              <button type="button" data-open="goals" onClick={openGoals} aria-label="Goals" className="grid size-12 place-items-center rounded-full"><TargetIcon size={30} /></button>
            </div>
          </div>
          <h1 className="-mt-1.5 text-[29px] sm:text-[34px]">{greetingAt(hour)}{profile.name && `, ${profile.name}`}</h1>
        </header>

        <div className="relative mt-3 min-h-32 flex-1">
          <div className="absolute inset-0">
            <GoalRings goals={rings} hold={open !== null}>
              <div className="grid h-[27%] place-items-center [&>svg]:h-full [&>svg]:w-auto"><Marigold bloom={bloom(log, goals)} /></div>
            </GoalRings>
          </div>
        </div>

        <Garland today={today} selected={day} onSelect={(d) => setAgo(daysEnding(today, 7).reverse().indexOf(d))} blooms={(d) => bloom(readDay(entries, d), goals)} />

        <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
          <Card {...card('protein')} title="Protein" spoken={`${total} of ${goals.protein} portions`} value={`${total} of ${goals.protein}`} hero={<ProteinRing count={total} goal={goals.protein} />} />
          <Card {...card('move')} title="Movement" spoken={`${week.sessions} of ${goals.moves} this week`} value={`${week.sessions} of ${goals.moves} weekly`} hero={<MoveTrack count={week.sessions} goal={goals.moves} />} />
          <Card {...card('water')} title="Water" spoken={`${log.water} of ${goals.water} glasses`} value={`${log.water} of ${goals.water}`} hero={<WaterGlass level={waterLevel} />} />
          <Card {...card('sleep')} title="Sleep" spoken={log.sleep === null ? 'How was last night?' : undefined} value={log.sleep === null ? 'Tap to add' : hoursText(log.sleep)} hero={<SleepMoon hours={log.sleep} goal={goals.sleep} />} />
        </div>
      </div>

      <AnimatePresence>
        {open === 'protein' && <ProteinDetail key="protein" {...detail} />}
        {open === 'move' && <MoveDetail key="move" {...detail} weekCount={week.sessions} onPlan={() => { setOpen(null); go('move') }} />}
        {open === 'water' && <WaterDetail key="water" {...detail} />}
        {open === 'sleep' && <SleepDetail key="sleep" {...detail} />}
      </AnimatePresence>
    </div>
  )
}

/** The last seven days as a string of flowers. Tapping one lets her fill in a day she forgot. */
function Garland({ today, selected, onSelect, blooms }: { today: DayKey; selected: DayKey; onSelect: (day: DayKey) => void; blooms: (day: DayKey) => number }) {
  const drop = [0, 9, 15, 17, 15, 9, 0]
  return (
    <div className="relative mx-auto mt-3 mb-2 w-full max-w-[560px]">
      <svg viewBox="0 0 700 60" preserveAspectRatio="none" className="absolute inset-x-0 top-[22px] h-[30px] w-full" aria-hidden="true">
        <path d="M0 0Q350 72 700 0" fill="none" stroke="#5f8a55" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <ol className="relative grid grid-cols-7" aria-label="Your past seven days">
        {daysEnding(today, 7).map((day, i) => {
          const b = blooms(day)
          const on = day === selected
          return (
            <li key={day} style={{ paddingTop: drop[i] }}>
              <button type="button" onClick={() => onSelect(day)} aria-current={on ? 'date' : undefined}
                aria-label={`${day === today ? 'Today' : formatDay(day, { weekday: 'long' })}, ${b === 0 ? 'nothing yet' : `${b - 1} of 4 goals reached`}`}
                className="flex min-h-[74px] w-full flex-col items-center rounded-2xl">
                <Marigold bloom={b} size={44} />
                <span className={`mt-1 rounded-full px-2 text-[15px] ${on ? 'bg-ink font-bold text-milk' : day === today ? 'font-bold' : 'text-soft'}`}>{day === today ? 'Today' : formatDay(day, { weekday: 'short' })}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
