import { describe, expect, it } from 'vitest'
import { guessLook, LOOKS } from '../../src/data/foods'
import { PATHS, timesDone, usualMinutes } from '../../src/data/sessions'
import { addDays, daysEnding, mealTimeAt, monthOf } from '../../src/lib/dates'
import { bloom, hasAnything, hoursText, lastMeal, portions, sameFoods, summarizeDays, weekEnding } from '../../src/lib/stats'
import { DEFAULT_PROFILE, EMPTY_DAY, mergeEntries, readProfile, type Entries } from '../../src/lib/store'
import type { DayLog, LoggedSession } from '../../src/lib/types'

const goals = DEFAULT_PROFILE.goals
const TODAY = '2026-12-25'
const day = (ago: number, log: Partial<DayLog>): Entries => ({ [`day:${addDays(TODAY, -ago)}`]: { at: 1, value: log } })
const summarize = (entries: Entries, today: string, g: typeof goals) =>
  summarizeDays(entries, daysEnding(today, 7), daysEnding(addDays(today, -7), 7), g, { now: 'this week', before: 'the week before' })
const walk = (n = 1): LoggedSession[] => Array.from({ length: n }, (_, i) => ({ id: `${i}`, kind: 'walk', title: 'Walk', minutes: 10 }))

describe('dates', () => {
  it('crosses months, years and daylight-saving changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15')
    expect(addDays('2027-11-07', -1)).toBe('2027-11-06')
  })
  it('lists days oldest first', () => expect(daysEnding('2026-03-01', 3)).toEqual(['2026-02-27', '2026-02-28', '2026-03-01']))
  it('lists every day of a month, across years and leap years', () => {
    expect(monthOf('2027-01-15', 1)).toHaveLength(31)
    expect(monthOf('2027-01-15', 1)[0]).toBe('2026-12-01')
    expect(monthOf('2028-03-31', 1).at(-1)).toBe('2028-02-29')
  })
  it('has a meal for every hour', () => {
    expect([3, 4, 11, 15, 18, 23].map(mealTimeAt)).toEqual(['dinner', 'breakfast', 'lunch', 'snack', 'dinner', 'dinner'])
  })
})

describe('flowers', () => {
  it('is a bud with nothing logged and full with every goal met', () => {
    expect(bloom(EMPTY_DAY, goals)).toBe(0)
    expect(bloom({ ...EMPTY_DAY, water: 1 }, goals)).toBe(1)
    expect(bloom({ foods: { dal: 4 }, water: 8, sleep: 7, sessions: walk() }, goals)).toBe(5)
  })
})

describe('weekly summary', () => {
  it('counts only the last seven days', () => {
    const entries = { ...day(6, { sessions: walk() }), ...day(7, { sessions: walk() }) }
    expect(weekEnding(entries, TODAY, goals).sessions).toBe(1)
  })
  it('names the biggest improvement', () => {
    const entries = { ...day(8, { sessions: walk() }), ...day(0, { sessions: walk() }), ...day(1, { sessions: walk() }) }
    expect(summarize(entries, TODAY, goals)).toBe('You moved on 2 days, 1 more than the week before.')
  })
  it('never mentions a drop', () => {
    const entries = { ...day(8, { sessions: walk() }), ...day(9, { sessions: walk() }), ...day(0, { sessions: walk() }) }
    expect(summarize(entries, TODAY, goals)).toBe('You moved on 1 day this week.')
  })
  it('is kind when no goal was reached, and when empty', () => {
    expect(summarize(day(0, { water: 1 }), TODAY, goals)).toContain('That is how it starts')
    expect(summarize({}, TODAY, goals)).toContain('Tap anything')
  })
})

describe('exercise plan', () => {
  it('counts guided sessions, not ones she logged herself', () => {
    const [mat] = PATHS.find((path) => path.kind === 'mat')!.sessions
    const session = { id: 'a', kind: 'mat' as const, title: 'Mat', minutes: 5 }
    expect(timesDone(day(1, { sessions: [{ ...session, planId: mat.id }, session] }), mat)).toBe(1)
  })
  it('starts the clock at the length she did last time', () => {
    const entries = { ...day(1, { sessions: [{ ...walk()[0], minutes: 45 }] }), ...day(3, { sessions: walk() }) }
    expect(usualMinutes(entries, 'walk')).toBe(45)
    expect(usualMinutes({}, 'walk')).toBe(20)
  })
})

describe('saved data', () => {
  it('keeps the newest version of each entry', () => {
    const local: Entries = { a: { value: 'new', at: 2, dirty: true }, b: { value: 'old', at: 1 } }
    const merged = mergeEntries(local, { a: { value: 'old', at: 1 }, b: { value: 'new', at: 2 }, c: { value: 'c', at: 1 } })
    expect([merged.a.value, merged.a.dirty, merged.b.value, merged.c.value]).toEqual(['new', true, 'new', 'c'])
  })
  it('fills in goals added after a profile was saved', () => {
    expect(readProfile({ profile: { at: 1, value: { name: 'A', goals: { water: 6 } } } }).goals).toEqual({ ...goals, water: 6 })
  })
})

it('counts only foods that can still be seen', () => {
  expect(portions({ ...EMPTY_DAY, foods: { dal: 2, 'my-abc': 1, tofu: 3 } })).toBe(3)
})

it('keeps roti, rice and fruit out of the protein count, but still counts the day', () => {
  const log = { ...EMPTY_DAY, foods: { roti: 2, fruit: 1, 'side-abc': 1 } }
  expect(portions(log)).toBe(0)
  expect(hasAnything(log)).toBe(true)
})

it('writes hours the way people say them', () => {
  expect([0.5, 1, 7, 7.5].map(hoursText)).toEqual(['½ hour', '1 hour', '7 hours', '7½ hours'])
})

it('always finds a picture', () => {
  const label = (name: string) => LOOKS.find((l) => l.look === guessLook(name))?.label
  expect(['Protein shake', 'Peanuts', 'Idli', 'Boiled eggs', 'Tofu', '???', ''].map(label)).toEqual(['Pink glass', 'Nuts', 'Rice', 'Egg', 'Cubes', 'Yellow bowl', 'Yellow bowl'])
})

it('matches saved meals by foods and amounts, in any order', () => {
  expect(sameFoods({ dal: 1, roti: 2 }, { roti: 2, dal: 1 })).toBe(true)
  expect(sameFoods({ dal: 1, roti: 2 }, { dal: 1, roti: 1 })).toBe(false)
  expect(sameFoods({ dal: 1 }, { dal: 1, roti: 1 })).toBe(false)
})

describe('having the same meal again', () => {
  const lunch = (ago: number, foods: Record<string, number>) => day(ago, { foods, meals: { lunch: foods } })
  it('offers the most recent one, from the same meal only', () => {
    const entries = { ...lunch(5, { rajma: 1 }), ...lunch(2, { dal: 2 }), ...day(1, { foods: { egg: 1 }, meals: { dinner: { egg: 1 } } }) }
    expect(lastMeal(entries, TODAY, 'lunch')).toEqual({ day: addDays(TODAY, -2), ago: 2, foods: { dal: 2 } })
    expect(lastMeal(entries, TODAY, 'snack')).toBeNull()
  })
  it('forgets after two weeks, and leaves out foods that are gone', () => {
    expect(lastMeal(lunch(15, { dal: 1 }), TODAY, 'lunch')).toBeNull()
    expect(lastMeal({ ...lunch(1, { tofu: 1 }), ...lunch(3, { tofu: 1, dal: 1 }) }, TODAY, 'lunch')?.foods).toEqual({ dal: 1 })
  })
})
