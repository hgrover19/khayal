import { AnimatePresence, motion } from 'motion/react'
import type { Food, FoodLook } from '../data/foods'
import { FoodIcon } from './FoodIcon'

export interface PlateItem {
  food: Food
  count: number
}

/** Where each food sits, in percent of the plate. A few foods sit large, and more share a ring around the middle one. */
function place(index: number, total: number): { x: number; y: number; size: number } {
  if (total === 1) return { x: 50, y: 50, size: 42 }
  const middle = total > 6
  if (middle && index === 0) return { x: 50, y: 50, size: 24 }
  const inRing = middle ? total - 1 : total
  const angle = ((middle ? index - 1 : index) / inRing) * Math.PI * 2 - (total === 2 ? Math.PI : Math.PI / 2)
  const radius = total === 2 ? 20 : total < 5 ? 23 : 29
  const size = total < 4 ? 34 : total < 5 ? 30 : Math.min(27, 2 * radius * Math.sin(Math.PI / inRing) - 1)
  return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius, size }
}

/** Where the count sits, in percent of the picture: bottom right, but inside the food's own outline. */
const COUNT_AT: Partial<Record<FoodLook['shape'], [x: number, y: number]>> = { glass: [63, 63], egg: [63, 70], rolled: [70, 42] }

/** A steel thali seen from above. Foods drop in, and the ones already there shift to make room. */
export function Thali({ items, selected, onSelect }: { items: PlateItem[]; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[270px] md:max-w-[360px]">
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx="100" cy="100" r="99" fill="#a9b4ae" />
        <circle cx="100" cy="100" r="96" fill="#e4e9e6" />
        <circle cx="100" cy="100" r="87" fill="#b9c3be" />
        <circle cx="100" cy="100" r="85" fill="#d3dad6" />
        <path d="M25 66A83 83 0 0166 25" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      </svg>
      {items.length === 0 && <p className="absolute inset-0 grid place-items-center px-14 text-center font-display text-[20px] leading-tight font-bold">What’s on your plate?</p>}
      <ul aria-label="On the plate">
        <AnimatePresence initial={false}>
          {items.map(({ food, count }, i) => {
            const { x, y, size } = place(i, items.length)
            const [countX, countY] = COUNT_AT[food.look.shape] ?? [69, 69]
            const at = { left: `${x - size / 2}%`, top: `${y - size / 2}%`, width: `${size}%`, height: `${size}%` }
            return (
              <motion.li key={food.id} className="absolute" initial={{ ...at, opacity: 0, scale: 0.5, y: 70 }} animate={{ ...at, opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.12 } }} transition={{ type: 'spring', visualDuration: 0.3, bounce: 0.2 }}>
                <button type="button" onClick={() => onSelect(food.id)} aria-pressed={selected === food.id} aria-label={`${food.name}, ${count}`}
                  className={`relative h-full w-full rounded-full [&>svg]:h-full [&>svg]:w-full ${selected === food.id ? 'bg-milk/70' : ''}`}>
                  <FoodIcon look={food.look} fromAbove />
                  {count > 1 && (
                    <span style={{ left: `${countX}%`, top: `${countY}%` }} className="absolute grid size-5 -translate-1/2 place-items-center rounded-full bg-ink font-display text-[14px] leading-none font-bold text-milk md:size-6 md:text-[16px]">{count}</span>
                  )}
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </div>
  )
}
