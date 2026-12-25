import { isKnownFood, isProtein } from '../data/foods'
import { addDays, daysEnding, type DayKey, type MealTime } from './dates'
import { readDay, readFoods, type Entries } from './store'
import type { DayLog, Goals } from './types'

/** Protein portions. Roti, rice, vegetables and the like don't count. */
export const portions = (log: DayLog) =>
  Object.entries(log.foods).reduce((sum, [id, n]) => (isProtein(id) ? sum + n : sum), 0)

/** The same foods in the same amounts, in any order. */
export function sameFoods(a: Record<string, number>, b: Record<string, number>) {
  const ids = Object.keys(a)
  return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id])
}

/** What she had the last time she logged this meal in the past two weeks, leaving out foods she has since removed. */
export function lastMeal(entries: Entries, today: DayKey, meal: MealTime) {
  const available = new Set(readFoods(entries).filter((food) => !food.removed).map((food) => food.id))
  for (let ago = 1; ago <= 14; ago++) {
    const day = addDays(today, -ago)
    const foods = Object.fromEntries(Object.entries(readDay(entries, day).meals?.[meal] ?? {}).filter(([id]) => available.has(id)))
    if (Object.keys(foods).length > 0) return { day, ago, foods }
  }
  return null
}

/** 7.5 becomes "7½ hours". */
export const hoursText = (h: number) => `${Math.floor(h) || ''}${h % 1 ? '½' : ''} ${h <= 1 ? 'hour' : 'hours'}`

export const hasAnything = (log: DayLog) =>
  Object.keys(log.foods).some(isKnownFood) || log.water > 0 || log.sleep !== null || log.sessions.length > 0

export function goalsMet(log: DayLog, goals: Goals) {
  return {
    protein: portions(log) >= goals.protein,
    move: log.sessions.length > 0,
    water: log.water >= goals.water,
    sleep: log.sleep !== null && log.sleep >= goals.sleep,
  }
}

/** 0 is a closed bud. Logging anything opens the flower, and each goal met adds a ring of petals. */
export function bloom(log: DayLog, goals: Goals): number {
  if (!hasAnything(log)) return 0
  return 1 + Object.values(goalsMet(log, goals)).filter(Boolean).length
}

export interface Tally {
  logged: number
  sessions: number
  activeDays: number
  minutes: number
  proteinDays: number
  waterDays: number
  sleepDays: number
}

export function tally(entries: Entries, days: DayKey[], goals: Goals): Tally {
  const logs = days.map((day) => readDay(entries, day))
  const met = logs.map((log) => goalsMet(log, goals))
  return {
    logged: logs.filter(hasAnything).length,
    sessions: logs.reduce((sum, log) => sum + log.sessions.length, 0),
    activeDays: met.filter((m) => m.move).length,
    minutes: logs.flatMap((log) => log.sessions).reduce((sum, s) => sum + s.minutes, 0),
    proteinDays: met.filter((m) => m.protein).length,
    waterDays: met.filter((m) => m.water).length,
    sleepDays: met.filter((m) => m.sleep).length,
  }
}

/** The seven days ending on `end`. A rolling week never resets to zero on a Monday. */
export const weekEnding = (entries: Entries, end: DayKey, goals: Goals) => tally(entries, daysEnding(end, 7), goals)

/** The first day she logged anything, or null. */
export const firstDay = (entries: Entries): DayKey | null =>
  Object.keys(entries).filter((key) => key.startsWith('day:')).map((key) => key.slice(4)).sort().find((day) => hasAnything(readDay(entries, day))) ?? null

export const dayCount = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** One plain sentence. It notices what went up and never points out what went down. */
export function summarizeDays(entries: Entries, days: DayKey[], earlier: DayKey[], goals: Goals, words: { now: string; before: string }): string {
  const now = tally(entries, days, goals)
  const before = tally(entries, earlier, goals)
  if (now.logged === 0) return words.now.startsWith('this') ? 'Tap anything on Today and it will start to fill in here.' : `Nothing logged ${words.now}.`

  const lines = [
    { now: now.activeDays, before: before.activeDays, text: `You moved on ${dayCount(now.activeDays)}` },
    { now: now.proteinDays, before: before.proteinDays, text: `You reached your protein goal on ${dayCount(now.proteinDays)}` },
    { now: now.waterDays, before: before.waterDays, text: `You drank enough water on ${dayCount(now.waterDays)}` },
    { now: now.sleepDays, before: before.sleepDays, text: `You slept well on ${dayCount(now.sleepDays)}` },
  ].filter((line) => line.now > 0)

  if (before.logged > 0) {
    const better = lines.filter((l) => l.now > l.before).sort((a, b) => b.now - b.before - (a.now - a.before))[0]
    if (better) return `${better.text}, ${better.now - better.before} more than ${words.before}.`
  }
  if (lines.length > 0) return `${lines[0].text} ${words.now}.`
  return `You checked in on ${dayCount(now.logged)} ${words.now}. That is how it starts.`
}
