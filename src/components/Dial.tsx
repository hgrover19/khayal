import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { motion, useTransform } from 'motion/react'
import { useSettledLevel } from './Heroes'
import { MinusIcon, PlusIcon } from './Icons'

const R = 94
const point = (turn: number, r: number) => {
  const a = turn * Math.PI * 2 - Math.PI / 2
  return [120 + r * Math.cos(a), 120 + r * Math.sin(a)] as const
}

interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step: number
  /** How much one full trip around the clock is worth. */
  perTurn: number
  /** Numbers printed on the clock face. */
  numerals: number[]
  /** Spoken value, such as "7 hours". */
  valueText: string
  /** The small button labels, such as "5 minutes". */
  stepText: string
  colour: string
  /** Drawn on the handle, centred on 0,0. */
  icon: ReactNode
  /** Shown in the middle. */
  children: ReactNode
}

/**
 * A clock ring with a handle to drag around it, like the sleep schedule in Apple's Health app.
 * The arc follows the finger exactly. The number moves in whole steps, and letting go settles on one.
 */
export function Dial({ label, value, onChange, min, max, step, perTurn, numerals, valueText, stepText, colour, icon, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ angle: number; raw: number; start: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const level = useSettledLevel(value / perTurn, { paused: dragging })

  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  const snap = (v: number) => clamp(Math.round(v / step) * step)

  /** Turns clockwise from 12 o'clock, and distance from the middle as a share of the ring's radius. */
  const locate = (event: PointerEvent) => {
    const rect = box.current!.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    return { turn: (Math.atan2(x, -y) / (Math.PI * 2) + 1) % 1, reach: (Math.hypot(x, y) * 240) / R }
  }
  const show = (raw: number) => {
    level.set(clamp(raw) / perTurn)
    if (snap(raw) !== value) onChange(snap(raw))
  }

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    const { turn, reach } = locate(event)
    if (reach < 0.6 || reach > 1.28) return
    event.currentTarget.setPointerCapture(event.pointerId)
    // The top of the clock is both nothing and a full turn, so take whichever is closer to now.
    const raw = [turn, turn + 1].map((t) => t * perTurn).sort((a, b) => Math.abs(a - value) - Math.abs(b - value))[0]
    drag.current = { angle: turn, raw, start: value }
    setDragging(true)
    show(raw)
  }
  const move = (event: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const { turn } = locate(event)
    // Adding up small turns stops the handle from jumping between full and empty at 12 o'clock.
    d.raw += (((turn - d.angle + 1.5) % 1) - 0.5) * perTurn
    d.angle = turn
    show(d.raw)
  }
  const end = () => {
    drag.current = null
    setDragging(false)
  }
  const cancel = () => {
    if (drag.current) onChange(drag.current.start)
    end()
  }
  const key = (event: KeyboardEvent) => {
    const next = { ArrowUp: value + step, ArrowRight: value + step, ArrowDown: value - step, ArrowLeft: value - step, Home: min, End: max }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChange(clamp(next))
  }

  const arc = useTransform(level, (turn) => {
    const t = Math.max(0.0005, Math.min(turn, 0.9999))
    return `M${point(0, R).join(' ')}A${R} ${R} 0 ${t > 0.5 ? 1 : 0} 1 ${point(t, R).join(' ')}`
  })
  const x = useTransform(level, (t) => point(t, R)[0])
  const y = useTransform(level, (t) => point(t, R)[1])
  const corner = 'absolute bottom-0 grid size-13 place-items-center rounded-full bg-white/18 disabled:opacity-40'

  return (
    <div className="relative h-full w-full select-none">
      <div ref={box} role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={valueText}
        onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onKeyDown={key}
        className="relative h-full w-full touch-none rounded-full">
        <svg viewBox="0 0 240 240" className="h-full w-full overflow-visible" aria-hidden="true">
          <circle cx="120" cy="120" r={R} fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="32" />
          {Array.from({ length: 48 }, (_, i) => {
            const major = i % 4 === 0
            const [x1, y1] = point(i / 48, 72)
            const [x2, y2] = point(i / 48, major ? 66 : 69)
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeOpacity={major ? 0.7 : 0.35} strokeWidth="1.8" strokeLinecap="round" />
          })}
          {numerals.map((n) => {
            const [nx, ny] = point(n / perTurn, 54)
            return <text key={n} x={nx} y={ny} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize="14">{n}</text>
          })}
          <motion.path d={arc} fill="none" stroke={colour} strokeWidth="32" strokeLinecap="round" />
          <motion.g style={{ x, y }}>
            <circle r="21" fill="#fffcf4" stroke={colour} strokeWidth="3" />
            {icon}
          </motion.g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
      </div>
      <button type="button" disabled={value <= min} onClick={() => onChange(clamp(value - step))} aria-label={`${stepText} less`} className={`${corner} -left-1`}><MinusIcon /></button>
      <button type="button" disabled={value >= max} onClick={() => onChange(clamp(value + step))} aria-label={`${stepText} more`} className={`${corner} -right-1`}><PlusIcon /></button>
    </div>
  )
}
