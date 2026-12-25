import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Figure, type PoseName } from './Figure'
import { RINGS, scallop } from './Marigold'

const EXERCISES: PoseName[] = ['sideReach', 'sitStand']
const ARRIVES = 2.6
const BUDS = [{ x: 28, r: 0.36, at: 3.4 }, { x: 178, r: 0.3, at: 3.1 }, { x: 336, r: 0.42, at: 3.7 }, { x: 366, r: 0.28, at: 4 }]

/**
 * The first thing she sees. Someone walks in while a marigold slowly grows beside her, then they exercise together.
 * With reduced motion it is simply the finished picture.
 */
export function WelcomeScene() {
  const still = useReducedMotion() ?? false
  const [pose, setPose] = useState<PoseName>(still ? 'sideReach' : 'walk')
  useEffect(() => {
    if (still) return
    let next = 0
    let timer = setTimeout(function change() {
      setPose(EXERCISES[next++ % EXERCISES.length])
      // Two full repetitions of each.
      timer = setTimeout(change, 8000)
    }, ARRIVES * 1000)
    return () => clearTimeout(timer)
  }, [still])
  const after = (delay: number, duration: number) => (still ? { duration: 0 } : { delay, duration, ease: [0.3, 0, 0.2, 1] as const })
  const pop = (delay: number) => (still ? { duration: 0 } : { delay, type: 'spring' as const, visualDuration: 0.9, bounce: 0.25 })

  return (
    <div className="relative mx-auto aspect-[39/30] w-[min(100%,52dvh)]" aria-hidden="true">
      <svg viewBox="0 0 390 300" className="absolute inset-0 h-full w-full overflow-visible">
        <motion.circle cx="262" cy="126" r="106" fill="#fbdf9f" initial={{ opacity: 0, y: 70 }} animate={{ opacity: 0.75, y: 0 }} transition={after(0, 3.2)} />
        <path d="M0 268Q195 250 390 268" fill="none" stroke="#5f8a55" strokeWidth="7" strokeLinecap="round" />
        <motion.path d="M266 260C276 220 252 180 262 118" fill="none" stroke="#5f8a55" strokeWidth="8" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ ...after(0.3, 2), opacity: { delay: still ? 0 : 0.3, duration: 0.1 } }} />
        {[{ d: 'M0 0C-14 -26 -44 -30 -58 -20C-50 0 -22 10 0 0Z', x: 267, y: 226, at: 1.1 }, { d: 'M0 0C12 -26 40 -32 56 -24C48 -4 22 8 0 0Z', x: 262, y: 200, at: 1.5 }].map((leaf) => (
          <g key={leaf.at} transform={`translate(${leaf.x} ${leaf.y})`}>
            <motion.path d={leaf.d} fill="#5f8a55" style={{ originX: leaf.d.includes('-58') ? 1 : 0, originY: 1 }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(leaf.at)} />
          </g>
        ))}
        <g transform="translate(262 112) scale(1.75)">
          {RINGS.map((ring, i) => (
            <motion.g key={i} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={pop(2 + i * 0.4)}><g fill={ring.fill}>{scallop(ring.count, ring.radius, ring.bump)}</g></motion.g>
          )).reverse()}
          <motion.circle r="4" fill="#df6f12" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(1.9)} />
        </g>
        {BUDS.map((bud) => (
          <g key={bud.x} transform={`translate(${bud.x} ${262 - Math.abs(195 - bud.x) * 0.01})`}>
            <motion.g style={{ originX: 0.5, originY: 1 }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop(bud.at)}>
              <path d="M0 0V-20" stroke="#5f8a55" strokeWidth="4" strokeLinecap="round" />
              <g transform={`translate(0 ${-20 - bud.r * 14}) scale(${bud.r})`}>
                {RINGS.slice(0, 4).map((ring, i) => <g key={i} fill={ring.fill}>{scallop(ring.count, ring.radius, ring.bump)}</g>).reverse()}
                <circle r="4" fill="#df6f12" />
              </g>
            </motion.g>
          </g>
        ))}
      </svg>
      <motion.div className="absolute" style={{ left: '-4%', top: '33.3%', width: '64.1%', height: '58.3%' }}
        initial={still ? false : { x: '-75%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ x: { duration: ARRIVES, ease: [0.2, 0.3, 0.6, 1] }, opacity: { duration: 0.6 } }}>
        <AnimatePresence initial={false}>
          <motion.div key={pose} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}><Figure pose={pose} plain /></motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
