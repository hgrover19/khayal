import { motion } from 'motion/react'

export const scallop = (count: number, radius: number, bump: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + count
    return <circle key={i} cx={Math.cos(angle) * radius} cy={Math.sin(angle) * radius} r={bump} />
  })

export const RINGS = [
  { count: 6, radius: 5, bump: 4.6, fill: '#f6a821' },
  { count: 9, radius: 9.5, bump: 4.8, fill: '#ee8a16' },
  { count: 12, radius: 14, bump: 5, fill: '#f6a821' },
  { count: 15, radius: 18.5, bump: 5.2, fill: '#ee8a16' },
  { count: 18, radius: 23, bump: 5.4, fill: '#f6a821' },
]

/** A genda flower. `bloom` runs from 0 (a closed bud) to 5 (every goal met). */
export function Marigold({ bloom, size = 44 }: { bloom: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-30 -30 60 60" aria-hidden="true" className="overflow-visible">
      {bloom === 0 ? (
        <g>
          <path d="M0 -13C9 -6 9 8 0 12C-9 8 -9 -6 0 -13Z" fill="#c4d3a4" />
          <path d="M-8 3C-6 14 6 14 8 3C4 7 -4 7 -8 3Z" fill="#5f8a55" />
        </g>
      ) : (
        RINGS.slice(0, bloom)
          .map((ring, i) => (
            <motion.g key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', visualDuration: 0.4, bounce: 0.3 }}>
              <g fill={ring.fill}>{scallop(ring.count, ring.radius, ring.bump)}</g>
            </motion.g>
          ))
          .reverse()
      )}
      {bloom > 0 && <circle r="4" fill="#df6f12" />}
    </svg>
  )
}
