import { addDays, toKey } from './dates'
import type { Entries } from './store'
import type { DayLog } from './types'

export const isPreview = import.meta.env.MODE === 'preview'

/** Made-up days so the preview shows a lived-in app. Never included in the real build's data. */
export function sampleEntries(today = toKey(new Date())): Entries {
  const at = Date.now()
  const entries: Entries = {
    profile: {
      at,
      value: { name: (import.meta.env.VITE_WELCOME_NAME as string | undefined) || 'Mom' },
    },
  }
  const day = (ago: number, log: Partial<DayLog>) => {
    const foods: DayLog['foods'] = {}
    for (const meal of Object.values(log.meals ?? {})) for (const [id, n] of Object.entries(meal)) foods[id] = (foods[id] ?? 0) + n
    entries[`day:${addDays(today, -ago)}`] = { at, value: { foods, water: 0, sleep: null, sessions: [], ...log } }
  }
  const s = (kind: 'walk' | 'mat' | 'stretch', title: string, minutes: number, planId?: string) => [{ id: `${title}-${minutes}`, kind, title, minutes, planId }]
  // Earlier weeks follow a pattern, so the month view has something to show.
  for (let ago = 55; ago > 12; ago--) {
    if (ago % 6 === 1) continue
    const good = ago % 3 !== 0
    day(ago, {
      meals: { breakfast: good ? { egg: 2 } : { milk: 1 }, lunch: { dal: 1, roti: 2, ...(ago % 4 && { yogurt: 1 }) } },
      water: 4 + ((ago * 5) % 5), sleep: 6 + ((ago * 3) % 5) / 2,
      sessions: ago % 4 === 0 ? s('walk', 'Treadmill walk', 10 + (ago % 5) * 5) : [],
      ...(ago % 8 === 0 && { weight: 64.4 + (ago % 3) / 10 }),
    })
  }
  day(12, { meals: { lunch: { dal: 1, yogurt: 1 } }, water: 4, sleep: 6, weight: 64.2 })
  day(11, { meals: { breakfast: { egg: 2 }, dinner: { dal: 1 } }, water: 5, sleep: 7, sessions: s('walk', 'Treadmill walk', 15) })
  day(9, { meals: { lunch: { rajma: 1, yogurt: 1 }, snack: { milk: 1 } }, water: 6, sleep: 6 })
  day(8, { meals: { breakfast: { egg: 2 }, lunch: { dal: 1, yogurt: 1 } }, water: 8, sleep: 7, sessions: s('mat', 'Waking up', 5, 'mat-1') })
  day(6, { meals: { lunch: { dal: 1, yogurt: 1 }, dinner: { paneer: 1 } }, water: 6, sleep: 7, weight: 63.9 })
  day(5, { meals: { breakfast: { egg: 2 }, lunch: { dal: 1, yogurt: 1 } }, water: 8, sleep: 7, sessions: s('walk', 'Treadmill walk', 25) })
  day(4, { meals: { lunch: { chole: 1, yogurt: 1 } }, water: 5, sleep: 6 })
  day(3, { meals: { breakfast: { egg: 1, milk: 1 }, dinner: { dal: 1, paneer: 1 } }, water: 8, sleep: 8, sessions: s('mat', 'Waking up', 5, 'mat-1') })
  day(2, { meals: { lunch: { dal: 1 }, snack: { milk: 1, fruit: 1 }, dinner: { dal: 1, roti: 2 } }, water: 7, sleep: 7, weight: 63.7 })
  day(1, { meals: { breakfast: { milk: 1 }, lunch: { rajma: 1, rice: 1, yogurt: 1, salad: 1 }, dinner: { roti: 2, paneer: 1, sabzi: 1 } }, water: 8, sleep: 7, sessions: s('stretch', 'Five minute stretch', 5, 'stretch-1') })
  day(0, { meals: { breakfast: { egg: 2, bread: 2, fruit: 1 } }, water: 3, sleep: 7 })
  entries.meals = { at, value: [{ id: 'usual', name: 'Usual lunch', foods: { dal: 1, roti: 2, sabzi: 1 } }] }
  return entries
}
