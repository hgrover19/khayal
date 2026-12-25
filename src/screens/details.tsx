import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { motion } from 'motion/react'
import { AddFood } from '../components/AddFood'
import { Detail } from '../components/Detail'
import { Dial } from '../components/Dial'
import { FoodIcon } from '../components/FoodIcon'
import { GLASS_TRAVEL, MoveTrack, ProteinRing, useSettledLevel, WaterGlass } from '../components/Heroes'
import { PlusIcon } from '../components/Icons'
import { MinutesDial } from '../components/MinutesDial'
import { Stepper } from '../components/Stepper'
import { announce } from '../components/Toast'
import { isProtein, type Food } from '../data/foods'
import { KIND_LABEL, usualMinutes } from '../data/sessions'
import { changeFood, logSession, removeSession } from '../lib/actions'
import type { DayKey } from '../lib/dates'
import { hoursText, portions } from '../lib/stats'
import { getEntries, readFoods, updateDay, useEntries } from '../lib/store'
import type { DayLog, Goals, SessionKind } from '../lib/types'

interface Props {
  day: DayKey
  log: DayLog
  goals: Goals
  onClose: () => void
}

export const TONES = {
  protein: 'bg-marigold text-ink',
  move: 'bg-leaf text-milk on-dark',
  water: 'bg-peacock text-milk on-dark',
  sleep: 'bg-brinjal text-milk on-dark',
}

export function ProteinDetail({ day, log, goals, onClose }: Props) {
  const entries = useEntries()
  const [adding, setAdding] = useState(false)
  const total = portions(log)
  const left = goals.protein - total
  const foods = readFoods(entries).filter((food) => isProtein(food.id) && (!food.removed || log.foods[food.id]))
  const change = (food: Food, amount: 1 | -1) => {
    changeFood(day, food.id, food.name, amount, goals.protein)
    // The minus button goes away at zero, so hand focus to the food itself.
    if (amount === -1 && log.foods[food.id] === 1) focusFood(food.id)
  }

  if (adding) {
    // Closing goes back one step, to the foods.
    return <AddFood id="protein" backLabel="Back to foods" onClose={() => { setAdding(false); return false }} onAdd={(food) => { change(food, 1); focusFood(food.id) }} />
  }

  return (
    <Detail id="protein" title="Protein" tone={TONES.protein} heroSize="max-w-36" onClose={onClose} hero={<ProteinRing count={total} goal={goals.protein} />}>
      <p className="mt-1 text-center font-display text-[22px] font-bold">
        {left > 0 ? `${left} more ${left === 1 ? 'portion' : 'portions'} to go` : 'That’s your goal for the day!'}
      </p>
      <h3 className="mt-5 text-[20px]">What did you eat?</h3>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {foods.map((food) => {
          const count = log.foods[food.id] ?? 0
          return (
            <li key={food.id} className={`relative flex min-h-48 flex-col rounded-3xl p-4 max-[360px]:p-3 ${count ? 'bg-milk' : 'bg-milk/65'}`}>
              {/* The picture makes room for the amount, so the tile stays the same size and nothing below it moves. */}
              <div className={`[&>svg]:h-full [&>svg]:w-full ${count ? 'tuck size-12' : 'my-auto size-24'}`}><FoodIcon look={food.look} /></div>
              <span className="mt-2 font-display text-[18px] leading-tight font-bold break-words">{food.name}</span>
              <span className="text-[16px] leading-snug">{food.portion}</span>
              {/* The whole tile adds one. The count and its buttons appear on top after the first tap. */}
              <button id={`food-${food.id}`} type="button" onClick={() => change(food, 1)} aria-label={`Add ${food.name}, ${food.portion}`} className="absolute inset-0 rounded-3xl" />
              {count > 0 && (
                <motion.div className="relative mt-auto pt-3" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', visualDuration: 0.25, bounce: 0.25 }}>
                  <Stepper name={food.name} onLess={() => change(food, -1)} onMore={() => change(food, 1)}>{count}</Stepper>
                </motion.div>
              )}
            </li>
          )
        })}
        <li>
          <button type="button" onClick={() => setAdding(true)} className="flex h-full min-h-48 w-full flex-col items-center justify-center gap-3 rounded-3xl border-3 border-dashed border-ink/50 p-4 text-center font-display text-[18px] leading-tight font-bold">
            <span className="grid size-14 place-items-center rounded-full bg-ink text-milk"><PlusIcon size={30} /></span>Add your own food
          </button>
        </li>
      </ul>
    </Detail>
  )
}

const focusFood = (id: string) =>
  setTimeout(() => {
    const tile = document.getElementById(`food-${id}`)
    tile?.focus({ preventScroll: true })
    tile?.scrollIntoView({ block: 'nearest' })
  }, 50)

const MAX_GLASSES = 15

/**
 * The level follows the finger exactly while dragging. Letting go rounds to a whole glass and settles.
 * If the drag is interrupted, the old amount comes back.
 */
export function WaterDetail({ day, log, goals, onClose }: Props) {
  const goal = goals.water
  const [draft, setDraft] = useState<number | null>(null)
  const drag = useRef<{ y: number; start: number; height: number; moved: boolean } | null>(null)
  // Clearing the draft hands the level back to this spring, which settles it on the saved amount.
  const level = useSettledLevel(log.water / goal, { paused: draft !== null })
  const shown = draft ?? log.water

  const save = (glasses: number) => {
    const next = Math.max(0, Math.min(MAX_GLASSES, glasses))
    updateDay(day, (l) => ({ ...l, water: next }))
    announce(`${next} of ${goal} glasses`)
  }
  const valueAt = (event: PointerEvent) => {
    const d = drag.current!
    const change = (d.y - event.clientY) / (d.height * (GLASS_TRAVEL / 150))
    return Math.max(0, Math.min(1, Math.min(1, d.start) + change))
  }
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { y: event.clientY, start: log.water / goal, height: event.currentTarget.clientHeight, moved: false }
  }
  const move = (event: PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.abs(event.clientY - d.y) < 6) return
    d.moved = true
    const value = valueAt(event)
    level.set(value)
    setDraft(Math.round(value * goal))
  }
  const up = (event: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const glasses = d.moved ? Math.round(valueAt(event) * goal) : log.water + 1
    drag.current = null
    setDraft(null)
    save(glasses)
  }
  const cancel = () => {
    if (!drag.current) return
    drag.current = null
    setDraft(null)
  }
  const key = (event: KeyboardEvent) => {
    const next = { ArrowUp: log.water + 1, ArrowRight: log.water + 1, ArrowDown: log.water - 1, ArrowLeft: log.water - 1, Home: 0, End: goal }[event.key]
    if (next === undefined) return
    event.preventDefault()
    save(next)
  }

  return (
    <Detail id="water" title="Water" tone={TONES.water} onClose={onClose}
      hero={
        <div role="slider" tabIndex={0} aria-label="Glasses of water" aria-valuemin={0} aria-valuemax={MAX_GLASSES} aria-valuenow={shown} aria-valuetext={`${shown} of ${goal} glasses`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onKeyDown={key}
          className="h-full w-full touch-none rounded-3xl select-none">
          <WaterGlass level={level} moving />
        </div>
      }>
      <div className="mt-6 flex justify-center">
        <Stepper size="large" name="glass" lessDisabled={log.water === 0} moreDisabled={log.water === MAX_GLASSES} onLess={() => save(log.water - 1)} onMore={() => save(log.water + 1)}>
          <span className="block w-32 text-[56px]">{shown}</span>
          <span className="mt-1 block font-sans text-[19px] font-normal">of {goal} glasses</span>
        </Stepper>
      </div>
      <p className="mt-7 text-center text-[17px]">{log.water >= goal ? 'All done for the day. Lovely.' : 'You can also slide the water up and down.'}</p>
    </Detail>
  )
}

const DEFAULT_SLEEP = 7

export function SleepDetail({ day, log, goals, onClose }: Props) {
  const [hours, setHours] = useState(log.sleep ?? DEFAULT_SLEEP)
  const save = (sleep: number | null) => {
    updateDay(day, (l) => ({ ...l, sleep }))
    announce(sleep === null ? 'Sleep cleared' : `${hoursText(sleep)} of sleep saved`)
  }
  return (
    <Detail id="sleep" title="Sleep" tone={TONES.sleep} onClose={onClose} heroSize="max-w-72" action={{ label: `Save ${hoursText(hours)}`, onClick: () => save(hours), thenClose: true }}
      hero={
        <Dial label="Hours of sleep" value={hours} onChange={setHours} min={1} max={12} step={0.5} perTurn={12} numerals={[3, 6, 9, 12]} valueText={hoursText(hours)} stepText="Half an hour" colour="#ffd873"
          icon={<path d="M4 -10A10.5 10.5 0 1010 5A8.5 8.5 0 014 -10Z" fill="#5a3560" />}>
          <span className="font-display text-[46px] leading-none font-bold tabular-nums">{hoursText(hours).split(' ')[0]}</span>
          <span className="text-[16px] leading-tight">{hoursText(hours).split(' ')[1]}</span>
        </Dial>
      }>
      <h3 className="mt-5 text-center text-[22px]">How long did you sleep last night?</h3>
      <p className="mt-2 text-center text-[17px]">{hours >= goals.sleep ? 'Drag the moon around the clock. A rough guess is fine.' : 'Drag the moon around the clock. Be easy on yourself today.'}</p>
      {log.sleep !== null && <button type="button" onClick={() => save(null)} className="mx-auto mt-3 block min-h-11 px-3 underline underline-offset-4">Clear this night</button>}
    </Detail>
  )
}

const KINDS: SessionKind[] = ['walk', 'mat', 'machine', 'stretch', 'strength']

/** First what she did, then how long it took. */
export function MoveDetail({ day, log, goals, onClose, weekCount, onPlan }: Props & { weekCount: number; onPlan: () => void }) {
  const [kind, setKind] = useState<SessionKind | null>(null)
  const [minutes, setMinutes] = useState(0)

  if (kind) {
    const add = () => logSession(day, { kind, title: KIND_LABEL[kind], minutes })
    return (
      <Detail id="move" title={KIND_LABEL[kind]} tone={TONES.move} heroSize="max-w-72" backLabel="Back to activities" onClose={() => { setKind(null); return false }} action={{ label: `Add ${minutes} minutes`, onClick: add, thenClose: true }}
        hero={<MinutesDial kind={kind} minutes={minutes} onChange={setMinutes} />}>
        <h3 className="mt-5 text-center text-[22px]">How long did you do it?</h3>
      </Detail>
    )
  }
  return (
    <Detail id="move" title="Movement" tone={TONES.move} heroSize="max-w-52" onClose={onClose} hero={<div className="mx-auto h-full w-3/4"><MoveTrack count={weekCount} goal={goals.moves} /></div>}>
      <p className="mt-1 text-center font-display text-[22px] font-bold">
        {weekCount >= goals.moves ? 'You’ve reached your weekly goal!' : `${weekCount} of ${goals.moves} sessions in the past week`}
      </p>
      <h3 className="mt-5 text-[20px]">What did you do?</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {KINDS.map((k) => (
          <button key={k} type="button" onClick={() => { setMinutes(usualMinutes(getEntries(), k)); setKind(k) }}
            className="min-h-16 rounded-3xl bg-white/14 px-4 py-2 text-left font-display text-[18px] leading-tight font-bold">{KIND_LABEL[k]}</button>
        ))}
        <button type="button" onClick={onPlan} className="min-h-16 rounded-3xl border-2 border-white/50 px-4 py-2 text-left font-display text-[18px] leading-tight font-bold">Guide me instead</button>
      </div>
      {log.sessions.length > 0 && (
        <ul className="mt-5">
          {log.sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between border-t-2 border-white/20 py-1">
              <span>{s.title}, {s.minutes} min</span>
              <button type="button" onClick={() => { removeSession(day, s.id); announce(`${s.title} removed`) }} className="min-h-11 px-3 underline underline-offset-4" aria-label={`Remove ${s.title}`}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </Detail>
  )
}
