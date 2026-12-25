import type { KeyboardEvent, PointerEvent } from 'react'
import { motion } from 'motion/react'
import { formatDay, type DayKey } from '../lib/dates'

export interface DayValue {
  day: DayKey
  value: number
  /** Drawn at full strength. The rest are softer. */
  met: boolean
  /** Said by VoiceOver and shown when the day is picked, such as "4 portions". */
  text: string
}

interface Props {
  days: DayValue[]
  /** Draws a dashed line across at this value. */
  goal?: number
  /** Any CSS colour. Text never uses it. */
  colour: string
}

/** One bar for each day, growing from the bottom when the page opens. */
export function DayBars({ days, goal, colour, selected }: Props & { selected?: DayKey }) {
  const top = Math.max(goal ?? 0, ...days.map((d) => d.value), 1)
  const month = days.length > 7
  return (
    <div className="relative h-full w-full" aria-hidden="true">
      {goal !== undefined && <div className="absolute inset-x-0 border-t-2 border-dashed opacity-45" style={{ bottom: `${(goal / top) * 100}%`, borderColor: colour }} />}
      <div className={`flex h-full items-end ${month ? 'gap-[2px]' : 'gap-1.5'}`}>
        {days.map((d, i) => (
          <div key={d.day} className="flex h-full min-w-0 flex-1 items-end justify-center">
            <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: 'spring', visualDuration: 0.45, bounce: 0.15, delay: i * (month ? 0.008 : 0.03) }}
              className={`w-full max-w-8 origin-bottom ${month ? 'rounded-t-[3px]' : 'rounded-t-lg'}`}
              style={{ height: d.value ? `${(d.value / top) * 100}%` : 4, background: colour, opacity: d.value === 0 ? 0.25 : d.met || d.day === selected ? 1 : 0.5 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** The same bars, larger. Drag across them, or use the arrow keys, to read any day. */
export function DayChart({ days, goal, colour, selected, onSelect, label }: Props & { selected: DayKey; onSelect: (day: DayKey) => void; label: string }) {
  const index = days.findIndex((d) => d.day === selected)
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const at = Math.floor(((event.clientX - box.left) / box.width) * days.length)
    onSelect(days[Math.max(0, Math.min(days.length - 1, at))].day)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: days.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    if (days[next]) onSelect(days[next].day)
  }
  const week = days.length <= 7
  return (
    <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={days.length} aria-valuenow={index + 1}
      aria-valuetext={`${formatDay(selected, { weekday: 'long', month: 'long', day: 'numeric' })}, ${days[index].text}`}
      onKeyDown={onKeyDown} className="cursor-pointer touch-pan-y rounded-xl select-none"
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pick(event) }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && pick(event)}>
      <div className="h-44"><DayBars days={days} goal={goal} colour={colour} selected={selected} /></div>
      <div className={`mt-1.5 flex text-center text-[15px] ${week ? 'gap-1.5' : 'gap-[2px]'}`} aria-hidden="true">
        {days.map((d, i) => {
          const on = d.day === selected
          // A month has no room for every date, so it names a few and always the one picked.
          const named = week || on || ((i === 0 || (i + 1) % 7 === 1) && Math.abs(i - index) > 2)
          return (
            <span key={d.day} className="flex min-w-0 flex-1 justify-center">
              <span className={`flex h-7 flex-none items-center justify-center rounded-full whitespace-nowrap ${week ? 'w-full max-w-11' : 'px-1.5'} ${on ? 'bg-milk font-bold text-ink' : ''}`}>
                {named ? formatDay(d.day, week ? { weekday: 'short' } : { day: 'numeric' }) : ''}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
