import { useEffect, useId } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue, type ValueAnimationTransition } from 'motion/react'

const settle = { type: 'spring', visualDuration: 0.4, bounce: 0.18 } as const

function arc(from: number, to: number, r: number) {
  const point = (t: number) => {
    const a = t * Math.PI * 2 - Math.PI / 2
    return `${60 + r * Math.cos(a)} ${60 + r * Math.sin(a)}`
  }
  return `M${point(from)}A${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${point(to)}`
}

/** One segment for each portion in the goal. */
export function ProteinRing({ count, goal }: { count: number; goal: number }) {
  const gap = 0.034
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
      {Array.from({ length: goal }, (_, i) => {
        const d = arc(i / goal + gap, (i + 1) / goal - gap, 50)
        return (
          <g key={i} fill="none" strokeWidth="13" strokeLinecap="round">
            <path d={d} stroke="#17382b" opacity="0.16" />
            <motion.path d={d} stroke="#17382b" initial={false}
              animate={{ pathLength: i < count ? 1 : 0, opacity: i < count ? 1 : 0 }}
              transition={{ pathLength: { duration: 0.35, ease: 'easeOut' }, opacity: { duration: 0.08 } }} />
          </g>
        )
      })}
      <g fill="#17382b" transform="rotate(-45 60 60)">
        <rect x="40" y="53.5" width="40" height="13" />
        {[[37, 52], [37, 68], [83, 52], [83, 68]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9.5" />)}
      </g>
    </svg>
  )
}

/** A running track that fills as sessions add up, clockwise from the top like the protein ring. */
export function MoveTrack({ count, goal }: { count: number; goal: number }) {
  const track = 'M60 36H80A32 32 0 0180 100H40A32 32 0 0140 36Z'
  return (
    <svg viewBox="0 8 120 120" className="h-full w-full" aria-hidden="true">
      <path d={track} fill="none" stroke="#fff" opacity="0.2" strokeWidth="13" />
      <motion.path d={track} fill="none" stroke="#f6a821" strokeWidth="13" strokeLinecap="round" initial={false}
        animate={{ pathLength: Math.min(1, count / goal), opacity: count > 0 ? 1 : 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} />
      <g fill="#fff">
        <rect x="44" y="65" width="32" height="6" />
        <rect x="37" y="53" width="10" height="30" rx="4" /><rect x="73" y="53" width="10" height="30" rx="4" />
        <rect x="29" y="59" width="7" height="18" rx="3.5" /><rect x="84" y="59" width="7" height="18" rx="3.5" />
      </g>
    </svg>
  )
}

/** Fills from a thin crescent to a full moon as sleep reaches the goal. */
export function SleepMoon({ hours, goal }: { hours: number | null; goal: number }) {
  const id = useId()
  const lit = hours === null ? 0 : Math.min(1, hours / goal)
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
      <clipPath id={id}><circle cx="60" cy="60" r="48" /></clipPath>
      <circle cx="60" cy="60" r="48" fill={hours === null ? '#fff' : '#ffe9b0'} opacity={hours === null ? 0.16 : 1} />
      {hours !== null && (
        <g clipPath={`url(#${id})`}>
          <g fill="#f0d08a"><circle cx="42" cy="38" r="8" /><circle cx="82" cy="82" r="10" /><circle cx="36" cy="84" r="5" /></g>
          <motion.circle cy="60" r="50" fill="#432548" initial={false} animate={{ cx: 60 - lit * 102 }} transition={settle} />
        </g>
      )}
      {hours === null ? (
        <g fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M29 38V82M29 72H91M91 82V64A8 8 0 0083 56H52V72" />
          <circle cx="40.5" cy="58" r="5" />
        </g>
      ) : null}
    </svg>
  )
}

const GLASS = 'M12 8H108L95 132Q94 142 84 142H36Q26 142 25 132Z'
const WAVE = 'M-60 0Q-45 -5 -30 0T0 0T30 0T60 0T90 0T120 0T150 0T180 0T210 0T240 0V160H-60Z'
export const GLASS_TRAVEL = 126

/**
 * The same glass is used on the card and full screen. `level` (0 to 1) can be driven directly by a finger.
 */
export function WaterGlass({ level, moving = false }: { level: MotionValue<number>; moving?: boolean }) {
  const id = useId()
  const y = useTransform(level, (v) => 142 - Math.max(0, Math.min(1, v)) * GLASS_TRAVEL)
  const opacity = useTransform(level, (v) => (v <= 0.002 ? 0 : 1))
  return (
    <svg viewBox="0 0 120 150" className="h-full w-full" aria-hidden="true">
      <clipPath id={id}><path d={GLASS} /></clipPath>
      <path d={GLASS} fill="#fff" opacity="0.2" />
      <g clipPath={`url(#${id})`}>
        <motion.g style={{ y, opacity }}>
          <motion.g initial={false} animate={{ scaleY: moving ? 1.03 : 1 }}>
            <path d={WAVE} fill="#bfeef2" className={moving ? 'wave' : undefined} />
          </motion.g>
        </motion.g>
      </g>
    </svg>
  )
}

interface Settle {
  paused?: boolean
  transition?: ValueAnimationTransition<number>
  /** Where to start when it first appears. Left out, it starts on the target. */
  from?: number
}

/** Follows `target` with a short, soft settle, or jumps straight there with reduced motion. */
export function useSettledLevel(target: number, { paused = false, transition = settle, from = target }: Settle = {}) {
  const level = useMotionValue(from)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (paused) return
    if (reduced) {
      level.set(target)
      return
    }
    const controls = animate(level, target, transition)
    return () => controls.stop()
  }, [target, paused, reduced, level, transition])
  return level
}
