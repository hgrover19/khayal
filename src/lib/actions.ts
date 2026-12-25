import { isProtein } from '../data/foods'
import { MEAL_TIMES } from '../data/meals'
import { mealTimeAt, toKey, type DayKey, type MealTime } from './dates'
import { readDay, getEntries, updateDay } from './store'
import { portions } from './stats'
import type { DayLog, LoggedSession } from './types'
import { say, announce } from '../components/Toast'

/** Adds or takes away portions, dropping the food at zero. */
function bump(foods: Record<string, number> = {}, id: string, amount: number) {
  const { [id]: count = 0, ...rest } = foods
  return count + amount > 0 ? { ...rest, [id]: count + amount } : rest
}

function bumpDay(log: DayLog, id: string, amount: number, meal?: MealTime): DayLog {
  const foods = bump(log.foods, id, amount)
  return meal ? { ...log, foods, meals: { ...log.meals, [meal]: bump(log.meals?.[meal], id, amount) } } : { ...log, foods }
}

/** Finds the meal a change belongs to when it's made from the Protein card, which covers the whole day. */
function mealFor(log: DayLog, day: DayKey, id: string, amount: number): MealTime | undefined {
  const now = new Date()
  const current = day === toKey(now) ? mealTimeAt(now.getHours()) : undefined
  if (amount > 0) return current
  const placed = Object.values(log.meals ?? {}).reduce((sum, foods) => sum + (foods[id] ?? 0), 0)
  if ((log.foods[id] ?? 0) > placed) return undefined
  const latestFirst = MEAL_TIMES.map((meal) => meal.id).reverse()
  return [...(current ? [current] : []), ...latestFirst].find((meal) => log.meals?.[meal]?.[id])
}

export function changeFood(day: DayKey, foodId: string, name: string, amount: 1 | -1, goal: number, meal?: MealTime) {
  updateDay(day, (log) => bumpDay(log, foodId, amount, meal ?? mealFor(log, day, foodId, amount)))
  const total = portions(readDay(getEntries(), day))
  announce(`${name} ${amount > 0 ? 'added' : 'removed'}.${isProtein(foodId) ? ` ${total} of ${goal} portions.` : ''}`)
}

function changeMeal(day: DayKey, meal: MealTime, foods: Record<string, number>, sign: 1 | -1) {
  updateDay(day, (log) =>
    Object.entries(foods).reduce((next, [id, n]) => {
      // Takes away only what is still there, in case she changed the meal before tapping Undo.
      const amount = sign === 1 ? n : -Math.min(n, next.meals?.[meal]?.[id] ?? 0)
      return bumpDay(next, id, amount, meal)
    }, log))
}

/** Adds a whole meal at once, with an undo. */
export function addMeal(day: DayKey, meal: MealTime, foods: Record<string, number>, message: string) {
  changeMeal(day, meal, foods, 1)
  say(message, () => changeMeal(day, meal, foods, -1))
}

/** Empties one meal's plate, with an undo. */
export function clearMeal(day: DayKey, meal: MealTime, message: string) {
  const foods = readDay(getEntries(), day).meals?.[meal] ?? {}
  changeMeal(day, meal, foods, -1)
  say(message, () => changeMeal(day, meal, foods, 1))
}

export function logSession(day: DayKey, session: Omit<LoggedSession, 'id'>) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  updateDay(day, (log) => ({ ...log, sessions: [...log.sessions, { ...session, id }] }))
  say(`${session.minutes} minutes. Well done!`, () => removeSession(day, id))
}

export const removeSession = (day: DayKey, id: string) =>
  updateDay(day, (log) => ({ ...log, sessions: log.sessions.filter((s) => s.id !== id) }))
