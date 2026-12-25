import type { MealTime } from '../lib/dates'

/** In the order of the day. */
export const MEAL_TIMES: { id: MealTime; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'snack', label: 'Snack' },
  { id: 'dinner', label: 'Dinner' },
]
