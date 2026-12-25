import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DayBars, DayChart, type DayValue } from '../components/DayBars'
import { Detail, MORPH } from '../components/Detail'
import { FlowerCalendar } from '../components/FlowerCalendar'
import { BackIcon } from '../components/Icons'
import { addDays, daysEnding, formatDay, fromKey, monthOf, type DayKey } from '../lib/dates'
import { bloom, dayCount, firstDay, goalsMet, hoursText, portions, summarizeDays, tally } from '../lib/stats'
import { readDay, readProfile, useEntries } from '../lib/store'
import type { DayLog, Goals } from '../lib/types'
import { TONES } from './details'
import { WeightCard, WeightDetail } from './Weight'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

interface Metric {
  id: 'protein' | 'move' | 'water' | 'sleep'
  title: string
  colour: string
  value: (log: DayLog) => number
  text: (n: number) => string
  goal?: (goals: Goals) => number
}
const METRICS: Metric[] = [
  { id: 'protein', title: 'Protein', colour: '#17382b', value: portions, text: (n) => plural(n, 'portion', 'portions'), goal: (g) => g.protein },
  // Its goal is for the week, so there is no line to reach on any one day.
  { id: 'move', title: 'Movement', colour: '#f6a821', value: (log) => log.sessions.reduce((sum, s) => sum + s.minutes, 0), text: (n) => `${n} min` },
  { id: 'water', title: 'Water', colour: '#bfeef2', value: (log) => log.water, text: (n) => plural(n, 'glass', 'glasses'), goal: (g) => g.water },
  { id: 'sleep', title: 'Sleep', colour: '#ffe9b0', value: (log) => log.sleep ?? 0, text: hoursText, goal: (g) => g.sleep },
]

type View = 'week' | 'month'

/** Thirty bars are too fine for a small card, so a month shows one for each row of the calendar: its days at goal, or its minutes. */
function weeksOf(metric: Metric, days: DayValue[]): DayValue[] {
  const rows: DayValue[][] = [[]]
  for (const d of days) {
    if (fromKey(d.day).getDay() === 0 && rows[0].length > 0) rows.push([])
    rows[rows.length - 1].push(d)
  }
  return rows.map((row) => ({
    day: row[0].day, met: true, text: '',
    value: row.reduce((sum, d) => sum + (metric.id === 'move' ? d.value : Number(d.met)), 0),
  }))
}

export function Progress({ today }: { today: DayKey }) {
  const entries = useEntries()
  const { goals, weightUnit } = readProfile(entries)
  const [view, setView] = useState<View>('week')
  const [back, setBack] = useState(0)
  const [picked, setPicked] = useState<DayKey | null>(null)
  const [open, setOpen] = useState<Metric['id'] | 'weight' | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const daysFor = (ago: number) => (view === 'week' ? daysEnding(addDays(today, -7 * ago), 7) : monthOf(today, ago))
  const days = daysFor(back)
  const before = daysFor(back + 1)
  const past = days.filter((day) => day <= today)
  const first = firstDay(entries)
  const totals = tally(entries, past, goals)
  const monthName = (day: DayKey) => formatDay(day, { month: 'long', ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) })
  const title = view === 'month' ? monthName(days[0]) : back === 0 ? 'This week' : `${formatDay(days[0], { month: 'short', day: 'numeric' })} to ${formatDay(days[6], { month: 'short', day: 'numeric' })}`
  const sentence = summarizeDays(entries, past, before, goals, view === 'week'
    ? { now: back === 0 ? 'this week' : 'that week', before: 'the week before' }
    : { now: back === 0 ? 'this month' : `in ${monthName(days[0])}`, before: `in ${monthName(before[0])}` })

  const move = (nextView: View, nextBack: number) => {
    setView(nextView)
    setBack(nextBack)
    setPicked(null)
  }
  const close = () => {
    const id = open
    setOpen(null)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-open="${id}"]`)?.focus({ preventScroll: true }))
  }
  const valuesFor = (metric: Metric): DayValue[] =>
    days.map((day) => {
      const log = readDay(entries, day)
      const value = day > today ? 0 : metric.value(log)
      return { day, value, met: goalsMet(log, goals)[metric.id], text: value ? metric.text(value) : 'nothing logged' }
    })
  const reached = { protein: totals.proteinDays, move: totals.activeDays, water: totals.waterDays, sleep: totals.sleepDays }
  const metric = METRICS.find((m) => m.id === open)

  return (
    <div ref={root}>
      <div inert={open !== null}>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[34px] max-[360px]:text-[28px]">Progress</h1>
          <div className="grid w-44 flex-none grid-cols-2 rounded-full bg-wheat p-1 max-[360px]:w-40" role="group" aria-label="Show">
            {(['week', 'month'] as const).map((id) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => move(id, 0)} className={`min-h-11 rounded-full font-display text-[16px] font-bold ${view === id ? 'bg-ink text-milk' : ''}`}>{id === 'week' ? 'Week' : 'Month'}</button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid items-start gap-3 md:grid-cols-2 md:gap-5">
          <section className="rounded-card bg-milk px-3 pt-1 pb-3 md:px-5 md:pb-5">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => move(view, back + 1)} disabled={first === null || first >= days[0]} aria-label={`Earlier ${view}`} className="grid size-12 place-items-center rounded-full disabled:opacity-25"><BackIcon /></button>
              <h2 className="text-[20px]" aria-live="polite">{title}</h2>
              <button type="button" onClick={() => move(view, back - 1)} disabled={back === 0} aria-label={`Later ${view}`} className="grid size-12 rotate-180 place-items-center rounded-full disabled:opacity-25"><BackIcon /></button>
            </div>
            {/* A day's numbers take the place of the sentence, so nothing below moves. */}
            <div className="flex min-h-[62px] items-center justify-center px-2 pb-2 text-center" aria-live="polite">
              {picked ? <DayNumbers day={picked} log={readDay(entries, picked)} /> : <p className="text-[18px] leading-snug text-balance">{sentence}</p>}
            </div>
            <FlowerCalendar key={days[0]} days={days} today={today} blooms={(day) => (day > today ? 0 : bloom(readDay(entries, day), goals))} selected={picked} onSelect={(day) => setPicked(picked === day ? null : day)} />
          </section>

          <div className="grid gap-3 md:gap-4">
            <div className="grid grid-cols-2 gap-3 md:gap-4">
              {METRICS.map((m) => {
                const big = m.id === 'move' ? `${totals.minutes} min` : dayCount(reached[m.id])
                const small = m.id === 'move' ? plural(totals.sessions, 'session', 'sessions') : 'at goal'
                return (
                  <div key={m.id} className="relative h-[154px] md:h-[172px]">
                    {open !== m.id && (
                      <motion.div layoutId={`card-progress-${m.id}`} transition={MORPH} style={{ borderRadius: 24 }} className={`absolute inset-0 flex flex-col p-3.5 ${TONES[m.id]}`}>
                        <h3 className="text-[17px]">{m.title}</h3>
                        <p className="leading-tight whitespace-nowrap"><span className="font-display text-[23px] font-bold max-[360px]:text-[19px]">{big}</span> <span className="text-[15px] max-[360px]:block">{small}</span></p>
                        <div className="mt-2 min-h-0 flex-1"><DayBars key={days[0] + view} days={view === 'week' ? valuesFor(m) : weeksOf(m, valuesFor(m))} goal={view === 'week' ? m.goal?.(goals) : undefined} colour={m.colour} /></div>
                        <button type="button" data-open={m.id} onClick={() => setOpen(m.id)} aria-label={`${m.title}, ${big} ${small}`} className="absolute inset-0 rounded-3xl focus-visible:-outline-offset-8" />
                      </motion.div>
                    )}
                  </div>
                )
              })}
            </div>
            <WeightCard unit={weightUnit} open={open === 'weight'} onOpen={() => setOpen('weight')} />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {metric && <MetricDetail key={metric.id} metric={metric} period={title} days={valuesFor(metric).filter((d) => d.day <= today)} goal={metric.goal?.(goals)} reached={reached[metric.id]} onClose={close} />}
        {open === 'weight' && <WeightDetail key="weight" today={today} unit={weightUnit} onClose={close} />}
      </AnimatePresence>
    </div>
  )
}

/** What she logged on the day she tapped. */
function DayNumbers({ day, log }: { day: DayKey; log: DayLog }) {
  const parts = METRICS.map((m) => ({ id: m.id, n: m.value(log), text: m.text(m.value(log)) })).filter((part) => part.n > 0)
  return (
    <div>
      <p className="font-display text-[18px] leading-tight font-bold">{formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <p className="flex flex-wrap justify-center gap-x-3 text-[16px]">
        {parts.length === 0 ? 'Nothing logged' : parts.map((part) => (
          <span key={part.id} className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className={`size-2.5 rounded-full ${TONES[part.id]}`} />{part.text}</span>
        ))}
      </p>
    </div>
  )
}

interface MetricDetailProps {
  metric: Metric
  period: string
  days: DayValue[]
  goal?: number
  reached: number
  onClose: () => void
}

function MetricDetail({ metric, period, days, goal, reached, onClose }: MetricDetailProps) {
  const logged = days.filter((d) => d.value > 0)
  const [selected, setSelected] = useState((logged[logged.length - 1] ?? days[days.length - 1]).day)
  const day = days.find((d) => d.day === selected) ?? days[days.length - 1]
  const average = logged.reduce((sum, d) => sum + d.value, 0) / (logged.length || 1)
  const rounded = metric.id === 'move' ? Math.round(average) : Math.round(average * 2) / 2
  const facts = [
    { label: goal === undefined ? 'Days you moved' : 'Days at your goal', value: `${reached} of ${days.length}` },
    // Days she didn't log are left out, since she may have just forgotten.
    { label: 'Average when logged', value: logged.length ? metric.text(rounded) : 'Not yet' },
  ]
  return (
    <Detail id={`progress-${metric.id}`} title={metric.title} tone={TONES[metric.id]} onClose={onClose}>
      <p className="px-1">{period}</p>
      <p className="mt-3 text-center font-display text-[30px] leading-tight font-bold first-letter:uppercase">{day.text}</p>
      <p className="mb-4 text-center">{formatDay(day.day, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <DayChart days={days} goal={goal} colour={metric.colour} selected={day.day} onSelect={setSelected} label={`${metric.title} by day`} />
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {facts.map((fact) => (
          <div key={fact.label} className={`rounded-2xl px-4 py-2.5 ${metric.id === 'protein' ? 'bg-milk/65' : 'bg-white/14'}`}><dt className="text-[16px] leading-tight">{fact.label}</dt><dd className="font-display text-[20px] font-bold">{fact.value}</dd></div>
        ))}
      </dl>
    </Detail>
  )
}
