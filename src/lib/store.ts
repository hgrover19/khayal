import { useSyncExternalStore } from 'react'
import { FOODS, type Food } from '../data/foods'
import type { DayKey } from './dates'
import type { DayLog, Profile, SavedMeal } from './types'

/**
 * Everything is saved on the device first, so the app opens instantly and works offline.
 * sync.ts copies the same entries to Supabase when that is set up.
 */
export interface Entry {
  value: unknown
  /** When it last changed, in milliseconds. The newest version wins. */
  at: number
  /** Not yet copied to Supabase. */
  dirty?: boolean
}
export type Entries = Record<string, Entry>

const STORAGE_KEY = 'khayal:v1'
export const EMPTY_DAY: DayLog = { foods: {}, water: 0, sleep: null, sessions: [] }
export const DEFAULT_PROFILE: Profile = {
  name: '',
  weightUnit: 'kg',
  goals: { protein: 4, water: 8, sleep: 7, moves: 3 },
}

let entries: Entries = read()
const listeners = new Set<() => void>()
let saveFailed = false

function read(): Entries {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Entries
  } catch {
    return {}
  }
}

function commit(next: Entries) {
  entries = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    saveFailed = false
  } catch {
    saveFailed = true
  }
  listeners.forEach((listener) => listener())
}

export const getEntries = () => entries
export const didSaveFail = () => saveFailed

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

// Keeps two open tabs in step.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    entries = read()
    listeners.forEach((listener) => listener())
  })
}

export function put(key: string, value: unknown) {
  commit({ ...entries, [key]: { value, at: Date.now(), dirty: true } })
}

export const replaceEntries = (next: Entries) => commit(next)

/** Newest wins. Ties keep what is already on this device. */
export function mergeEntries(local: Entries, remote: Entries): Entries {
  const merged = { ...local }
  for (const [key, entry] of Object.entries(remote)) {
    if (!merged[key] || entry.at > merged[key].at) merged[key] = { value: entry.value, at: entry.at }
  }
  return merged
}

export const useEntries = () => useSyncExternalStore(subscribe, getEntries)

export const readDay = (all: Entries, day: DayKey): DayLog => ({
  ...EMPTY_DAY,
  ...(all[`day:${day}`]?.value as Partial<DayLog> | undefined),
})

export function updateDay(day: DayKey, change: (log: DayLog) => DayLog) {
  put(`day:${day}`, change(readDay(entries, day)))
}

export function readProfile(all: Entries): Profile {
  const saved = all.profile?.value as Partial<Profile> | undefined
  return { ...DEFAULT_PROFILE, ...saved, goals: { ...DEFAULT_PROFILE.goals, ...saved?.goals } }
}

export const updateProfile = (change: Partial<Profile>) =>
  put('profile', { ...readProfile(entries), ...change })

const readCustomFoods = (all: Entries) => (all.foods?.value as Food[] | undefined) ?? []
/** Her favourites, then the other built-in foods, then her own. */
export function readFoods(all: Entries) {
  const favourites = readProfile(all).favourites?.foods ?? []
  return favouritesFirst([...FOODS, ...readCustomFoods(all)], (food) => favourites.includes(food.id))
}
/** Keeps the usual order within each half. */
export const favouritesFirst = <T,>(list: T[], isFavourite: (item: T) => boolean) => [...list.filter(isFavourite), ...list.filter((item) => !isFavourite(item))]
export const addCustomFood = (food: Food) => put('foods', [...readCustomFoods(entries), food])
export const setFoodRemoved = (id: string, removed: boolean) =>
  put('foods', readCustomFoods(entries).map((food) => (food.id === id ? { ...food, removed } : food)))

export const readMeals = (all: Entries) => (all.meals?.value as SavedMeal[] | undefined) ?? []
export const saveMeal = (meal: SavedMeal) => put('meals', [...readMeals(entries), meal])
export const removeMeal = (id: string) => put('meals', readMeals(entries).filter((meal) => meal.id !== id))

/** Whether this device has been through the welcome. Kept off the server, so setting things up elsewhere doesn't use it up. */
const WELCOME_KEY = 'khayal:welcomed'
export const wasWelcomed = () => {
  try {
    return localStorage.getItem(WELCOME_KEY) !== null
  } catch {
    return false
  }
}
export function setWelcomed(done: boolean) {
  try {
    if (done) localStorage.setItem(WELCOME_KEY, '1')
    else localStorage.removeItem(WELCOME_KEY)
  } catch {
    // Private browsing: the welcome simply shows again next time.
  }
}
