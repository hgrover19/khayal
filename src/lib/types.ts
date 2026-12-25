import type { MealTime } from './dates'

export type SessionKind = 'walk' | 'mat' | 'machine' | 'stretch' | 'strength'

export interface LoggedSession {
  id: string
  kind: SessionKind
  title: string
  minutes: number
  /** Set when it came from a guided session, so the plan can move forward. */
  planId?: string
}

export interface DayLog {
  /** Food id to number of portions, for the whole day. */
  foods: Record<string, number>
  /** Which of those foods went with which meal. Foods added to a past day aren't placed in one. */
  meals?: Partial<Record<MealTime, Record<string, number>>>
  /** Glasses. */
  water: number
  /** Hours, or null when not entered. */
  sleep: number | null
  sessions: LoggedSession[]
  weight?: number
}

export interface Goals {
  protein: number
  water: number
  sleep: number
  /** Sessions in any seven days. */
  moves: number
}

export interface Profile {
  name: string
  weightUnit: 'kg' | 'lb'
  goals: Goals
  /** Food ids and activities she picked at the start. They are listed first. */
  favourites?: { foods: string[]; moves: SessionKind[] }
}

/** A plate she saved to add again later. */
export interface SavedMeal {
  id: string
  /** Optional. Without one, it goes by its foods. */
  name?: string
  foods: Record<string, number>
}
