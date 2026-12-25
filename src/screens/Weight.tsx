import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { motion } from 'motion/react'
import { Detail, MORPH } from '../components/Detail'
import { CloseIcon } from '../components/Icons'
import { say } from '../components/Toast'
import { addDays, formatDay, fromKey, type DayKey } from '../lib/dates'
import { getEntries, readDay, updateDay, useEntries, type Entries, updateProfile } from '../lib/store'

interface Point {
  day: DayKey
  weight: number
}

/** Oldest first. */
const readWeights = (entries: Entries): Point[] =>
  Object.keys(entries)
    .filter((key) => key.startsWith('day:'))
    .sort()
    .map((key) => ({ day: key.slice(4), weight: readDay(entries, key.slice(4)).weight }))
    .filter((p): p is Point => typeof p.weight === 'number')

const setWeight = (day: DayKey, weight: number | undefined) => updateDay(day, (log) => ({ ...log, weight }))

/** Spaced by date, so a gap between weigh-ins looks like a gap. */
function place(points: Point[], width: number, height: number): [number, number][] {
  const time = (p: Point) => fromKey(p.day).getTime()
  const weights = points.map((p) => p.weight)
  const middle = (Math.min(...weights) + Math.max(...weights)) / 2
  // At least two units tall, so a tiny change doesn't look like a big one.
  const span = Math.max(2, Math.max(...weights) - Math.min(...weights))
  const spread = time(points[points.length - 1]) - time(points[0])
  return points.map((p) => [
    spread === 0 ? width / 2 : 10 + ((time(p) - time(points[0])) / spread) * (width - 20),
    height / 2 - ((p.weight - middle) / span) * (height - 20),
  ])
}

function WeightLine({ points, width, height, selected }: { points: Point[]; width: number; height: number; selected: number }) {
  const at = place(points, width, height)
  const line = `M${at.map((p) => p.join(' ')).join('L')}`
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-full w-full" aria-hidden="true">
      <path d={`${line}V${height}H${at[0][0]}Z`} fill="#1d5a41" opacity="0.08" />
      <path d={line} fill="none" stroke="#1d5a41" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.length <= 30 && at.map(([x, y], i) => <circle key={points[i].day} cx={x} cy={y} r="3" fill="#1d5a41" />)}
      <circle cx={at[selected][0]} cy={at[selected][1]} r="6.5" fill="#df6f12" stroke="#fffcf4" strokeWidth="2" />
    </svg>
  )
}

/** One quiet row until she opens it. */
export function WeightCard({ unit, open, onOpen }: { unit: string; open: boolean; onOpen: () => void }) {
  const points = readWeights(useEntries()).slice(-12)
  const last = points[points.length - 1]
  return (
    <div className="relative h-[72px]">
      {!open && (
        <motion.div layoutId="card-weight" transition={MORPH} style={{ borderRadius: 24 }} className="absolute inset-0 flex items-center justify-between gap-4 bg-milk px-4">
          <div>
            <h2 className="text-[18px]">Weight</h2>
            <p className="text-[16px] leading-tight">{last ? `${last.weight.toFixed(1)} ${unit}` : 'Add your weight'}</p>
          </div>
          {points.length > 1 && <div className="h-11 w-32 flex-none"><WeightLine points={points} width={128} height={44} selected={points.length - 1} /></div>}
          <button type="button" data-open="weight" onClick={onOpen} aria-label={last ? `Weight, ${last.weight.toFixed(1)} ${unit}` : 'Weight, add your weight'} className="absolute inset-0 rounded-3xl focus-visible:-outline-offset-8" />
        </motion.div>
      )}
    </div>
  )
}

const RANGES = [
  { label: '1 month', days: 31 },
  { label: '3 months', days: 92 },
  { label: 'All', days: Infinity },
]
const SHORT_LIST = 5

export function WeightDetail({ today, unit, onClose }: { today: DayKey; unit: string; onClose: () => void }) {
  const entries = useEntries()
  const [draft, setDraft] = useState('')
  const [day, setDay] = useState(today)
  const [all, setAll] = useState(false)
  const points = readWeights(entries)
  const value = Math.round(Number(draft.replace(',', '.')) * 10) / 10
  const valid = value >= 20 && value <= 400 && day !== '' && day <= today
  const nameDay = (key: DayKey) => formatDay(key, { month: 'long', day: 'numeric', ...(key.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) })

  const save = () => {
    const before = readDay(getEntries(), day).weight
    setWeight(day, value)
    setDraft('')
    say(`Saved for ${day === today ? 'today' : nameDay(day)}`, () => setWeight(day, before))
  }
  const remove = (point: Point) => {
    setWeight(point.day, undefined)
    say('Weight removed', () => setWeight(point.day, point.weight))
  }

  return (
    <Detail id="weight" title="Weight" tone="bg-wheat text-ink" onClose={onClose} action={{ label: 'Save weight', onClick: save, disabled: !valid }}>
      {points.length > 0 && <Trend points={points} today={today} unit={unit} nameDay={nameDay} />}
      <form className="mt-3 grid grid-cols-[2fr_3fr] gap-3" onSubmit={(event) => { event.preventDefault(); event.currentTarget.closest('[role=dialog]')?.querySelector<HTMLButtonElement>('[data-action]')?.click() }}>
        <label className="min-w-0">Weight in {unit}<input className="field mt-1" inputMode="decimal" enterKeyHint="done" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
        <label className="min-w-0">Date<input type="date" className="field mt-1 block min-w-0 appearance-none px-3 text-left" required max={today} value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <button className="sr-only" tabIndex={-1} aria-hidden="true">Save</button>
      </form>
      <div role="group" aria-label="Weight unit" className="mt-3 flex h-12 w-fit rounded-full bg-milk p-1">
        {(['kg', 'lb'] as const).map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => updateProfile({ weightUnit: u })} className={`w-14 rounded-full font-display font-bold ${unit === u ? 'bg-ink text-milk' : ''}`}>{u}</button>)}
      </div>
      {points.length > 0 && (
        <section className="mt-4">
          <h3 className="text-[18px]">History</h3>
          <ul>
            {[...points].reverse().slice(0, all ? undefined : SHORT_LIST).map((p) => (
              <li key={p.day} className="flex items-center border-b-2 border-ink/10">
                <span className="flex-1">{nameDay(p.day)}</span><strong className="tabular-nums">{p.weight.toFixed(1)} {unit}</strong>
                <button type="button" onClick={() => remove(p)} aria-label={`Remove ${nameDay(p.day)}, ${p.weight.toFixed(1)} ${unit}`} className="-mr-2 grid size-11 place-items-center rounded-full"><CloseIcon size={18} /></button>
              </li>
            ))}
          </ul>
          {points.length > SHORT_LIST && <button type="button" onClick={() => setAll(!all)} className="min-h-12 underline underline-offset-4">{all ? 'Show fewer' : `Show all ${points.length}`}</button>}
        </section>
      )}
    </Detail>
  )
}

/** Drag along the line, or use the arrow keys, to read any weigh-in. */
function Trend({ points, today, unit, nameDay }: { points: Point[]; today: DayKey; unit: string; nameDay: (day: DayKey) => string }) {
  const [range, setRange] = useState(1)
  const [picked, setPicked] = useState<DayKey | null>(null)
  // Only offers ranges that would show something different.
  const long = points[0].day < addDays(today, -RANGES[0].days)
  const inRange = long && RANGES[range].days !== Infinity ? points.filter((p) => p.day > addDays(today, -RANGES[range].days)) : points
  const shown = inRange.length > 0 ? inRange : points.slice(-1)
  const found = shown.findIndex((p) => p.day === picked)
  const index = found === -1 ? shown.length - 1 : found
  const now = shown[index]
  const change = Math.round((now.weight - shown[0].weight) * 10) / 10
  const WIDTH = 320
  const HEIGHT = 130

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * WIDTH
    const distances = place(shown, WIDTH, HEIGHT).map(([px]) => Math.abs(px - x))
    setPicked(shown[distances.indexOf(Math.min(...distances))].day)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: shown.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    if (shown[next]) setPicked(shown[next].day)
  }

  return (
    <div className="mt-1 rounded-2xl bg-milk px-3 pt-3 pb-2">
      <p className="text-center font-display text-[28px] leading-none font-bold">{now.weight.toFixed(1)} {unit}</p>
      <p className="text-center text-[16px] leading-snug">{nameDay(now.day)}</p>
      {shown.length > 1 && (
        <>
          <p className="min-h-6 text-center text-[16px] leading-snug text-soft">
            {index === 0 ? '' : change === 0 ? `The same as on ${nameDay(shown[0].day)}` : `${Math.abs(change).toFixed(1)} ${unit} ${change < 0 ? 'less' : 'more'} than on ${nameDay(shown[0].day)}`}
          </p>
          <div role="slider" tabIndex={0} aria-label="Weight over time" aria-valuemin={1} aria-valuemax={shown.length} aria-valuenow={index + 1} aria-valuetext={`${nameDay(now.day)}, ${now.weight.toFixed(1)} ${unit}`}
            onKeyDown={onKeyDown} className="mt-1 cursor-pointer touch-pan-y rounded-xl"
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pick(event) }}
            onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && pick(event)}>
            <WeightLine points={shown} width={WIDTH} height={HEIGHT} selected={index} />
          </div>
          <p className="flex justify-between text-[15px] text-soft" aria-hidden="true">
            {[shown[0], shown[shown.length - 1]].map((p) => <span key={p.day}>{formatDay(p.day, { month: 'short', day: 'numeric' })}</span>)}
          </p>
        </>
      )}
      {long && (
        <div className="mt-2 grid grid-cols-3 rounded-full bg-wheat p-1" role="group" aria-label="Show">
          {RANGES.map(({ label }, i) => (
            <button key={label} type="button" aria-pressed={range === i} onClick={() => { setRange(i); setPicked(null) }} className={`min-h-11 rounded-full font-display text-[15px] font-bold ${range === i ? 'bg-ink text-milk' : ''}`}>{label}</button>
          ))}
        </div>
      )}
    </div>
  )
}
