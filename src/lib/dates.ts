/** Days are local calendar dates written as YYYY-MM-DD, never UTC timestamps. */
export type DayKey = string

export function toKey(date: Date): DayKey {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Noon keeps date arithmetic clear of daylight-saving changes. */
export function fromKey(key: DayKey): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function addDays(key: DayKey, amount: number): DayKey {
  const date = fromKey(key)
  date.setDate(date.getDate() + amount)
  return toKey(date)
}

/** `count` days ending on `end`, oldest first. */
export function daysEnding(end: DayKey, count: number): DayKey[] {
  return Array.from({ length: count }, (_, i) => addDays(end, i - count + 1))
}

/** Every day of the calendar month `ago` months before the one `day` is in. */
export function monthOf(day: DayKey, ago = 0): DayKey[] {
  const [year, month] = day.split('-').map(Number)
  const length = new Date(year, month - ago, 0, 12).getDate()
  return Array.from({ length }, (_, i) => toKey(new Date(year, month - 1 - ago, i + 1, 12)))
}

export const formatDay = (key: DayKey, options: Intl.DateTimeFormatOptions) =>
  fromKey(key).toLocaleDateString('en-US', options)

export type MealTime = 'breakfast' | 'lunch' | 'snack' | 'dinner'

export function mealTimeAt(hour: number): MealTime {
  if (hour >= 4 && hour < 11) return 'breakfast'
  if (hour >= 11 && hour < 15) return 'lunch'
  if (hour >= 15 && hour < 18) return 'snack'
  return 'dinner'
}

export function greetingAt(hour: number): string {
  if (hour >= 4 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}
