import type { ReactNode } from 'react'
import { motion, useTransform } from 'motion/react'
import { useSettledLevel } from './Heroes'

export interface Goal {
  id: string
  /** Said by VoiceOver, such as "Protein, 2 of 4 portions". */
  label: string
  /** 0 to 1, or more when she has gone past it. */
  progress: number
  colour: string
  /** A small white drawing, about 10 wide and centred on 0,0. It marks where the ring starts. */
  icon: ReactNode
}

const OUTER = 91
const WIDTH = 15
const GAP = 2.5
/** Slow enough to watch a ring fill. */
const FILL = { duration: 1.6, ease: [0.35, 0, 0.15, 1] } as const

/**
 * One ring for each goal, each in the colour of its card. A full ring means the goal is reached.
 * They fill from empty each time the page opens. `hold` keeps the rings still while a pop-up covers them, so they fill once she can see them.
 */
export function GoalRings({ goals, hold, children }: { goals: Goal[]; hold: boolean; children: ReactNode }) {
  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 200 200" role="img" aria-label={`Goals. ${goals.map((goal) => goal.label).join('. ')}`} className="absolute inset-0 h-full w-full">
        {goals.map((goal, i) => <Ring key={goal.id} goal={goal} hold={hold} radius={OUTER - i * (WIDTH + GAP)} />)}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

function Ring({ goal, hold, radius }: { goal: Goal; hold: boolean; radius: number }) {
  const level = useSettledLevel(goal.progress, { paused: hold, transition: FILL, from: 0 })
  const length = useTransform(level, (v) => Math.max(0.0001, Math.min(1, v)))
  return (
    <g>
      <circle cx="100" cy="100" r={radius} fill="none" stroke={goal.colour} strokeWidth={WIDTH} opacity="0.2" />
      <motion.circle cx="100" cy="100" r={radius} fill="none" stroke={goal.colour} strokeWidth={WIDTH} strokeLinecap="round" transform="rotate(-90 100 100)" style={{ pathLength: length }} />
      <g transform={`translate(100 ${100 - radius})`}>
        <circle r={WIDTH / 2} fill={goal.colour} />
        {goal.icon}
      </g>
    </g>
  )
}

export const GOAL_ICONS = {
  protein: <g fill="#17382b" transform="rotate(-45)"><path d="M-3.4 -1.2H3.4V1.2H-3.4Z" /><circle cx="-3.7" cy="-1.5" r="1.8" /><circle cx="-3.7" cy="1.5" r="1.8" /><circle cx="3.7" cy="-1.5" r="1.8" /><circle cx="3.7" cy="1.5" r="1.8" /></g>,
  move: <path d="M-4.8 2.6V-2.8L-1.8 -3.2Q-.9 -.6 1.8 0Q4.8 .5 4.8 2.6Z" fill="#fff" />,
  water: <path d="M0 -5Q4 -.4 4 1.6A4 4 0 01-4 1.6Q-4 -.4 0 -5Z" fill="#fff" />,
  sleep: <path d="M1 -4.6A4.6 4.6 0 104.6 1.6A3.8 3.8 0 011 -4.6Z" fill="#fff" />,
}
