import { formatDay, fromKey, type DayKey } from '../lib/dates'
import { Marigold } from './Marigold'

interface Props {
  days: DayKey[]
  today: DayKey
  blooms: (day: DayKey) => number
  selected: DayKey | null
  onSelect: (day: DayKey) => void
}

/** A flower on every day she checked in, with its date underneath. One row for a week, a full page for a month. */
export function FlowerCalendar({ days, today, blooms, selected, onSelect }: Props) {
  const month = days.length > 7
  const blanks = month ? fromKey(days[0]).getDay() : 0
  return (
    <div className="grid grid-cols-7">
      {days.slice(0, 7).map((_, i) => {
        // A month always starts its rows on Sunday. A week starts on whichever day it began.
        const day = month ? days[(i - blanks + 7) % 7] : days[i]
        return <span key={day} aria-hidden="true" className="pb-1 text-center text-[15px] text-soft">{formatDay(day, { weekday: month ? 'narrow' : 'short' })}</span>
      })}
      {days.map((day, i) => {
        const bloom = blooms(day)
        return (
          <button key={day} type="button" disabled={day > today} onClick={() => onSelect(day)} aria-pressed={selected === day} style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
            aria-label={`${formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}, ${bloom === 0 ? 'nothing logged' : `${bloom - 1} of 4 goals reached`}`}
            className={`mx-auto flex w-full max-w-14 flex-col items-center justify-end rounded-2xl pb-0.5 ${month ? 'h-[52px]' : 'h-[68px]'} ${selected === day ? 'bg-wheat' : ''}`}>
            <span className={`grid flex-1 place-items-center ${day > today ? 'opacity-40' : ''}`}>
              {bloom > 0 ? <Marigold bloom={bloom} size={month ? 30 : 42} /> : <span className="size-1.5 rounded-full bg-[#d9c596]" />}
            </span>
            <span className={`text-[15px] leading-[18px] ${day === today ? 'rounded-full bg-ink px-1.5 font-bold text-milk' : day > today ? 'text-soft opacity-50' : bloom > 0 ? 'font-bold' : 'text-soft'}`}>{formatDay(day, { day: 'numeric' })}</span>
          </button>
        )
      })}
    </div>
  )
}
