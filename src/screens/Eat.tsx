import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AddFood } from '../components/AddFood'
import { Detail, MORPH } from '../components/Detail'
import { FoodIcon } from '../components/FoodIcon'
import { ClearIcon, CloseIcon, PlusIcon, SaveIcon } from '../components/Icons'
import { Stepper } from '../components/Stepper'
import { Thali, type PlateItem } from '../components/Thali'
import { say } from '../components/Toast'
import { SHELVES, shelfOf, type Food } from '../data/foods'
import { MEAL_TIMES } from '../data/meals'
import { addMeal, changeFood, clearMeal } from '../lib/actions'
import { formatDay, mealTimeAt, type DayKey, type MealTime } from '../lib/dates'
import { lastMeal, portions, sameFoods } from '../lib/stats'
import { readDay, readFoods, readMeals, readProfile, removeMeal, saveMeal, useEntries } from '../lib/store'
import type { SavedMeal } from '../lib/types'

/**
 * One plate, one shelf of foods. Tapping a food puts it on the plate, and the bar under the plate
 * changes whichever food was touched last. The buttons at the top choose whose plate it is.
 */
export function Eat({ today }: { today: DayKey }) {
  const entries = useEntries()
  const { goals } = readProfile(entries)
  const log = readDay(entries, today)
  const allFoods = readFoods(entries)
  const [meal, setMeal] = useState<MealTime>(() => mealTimeAt(new Date().getHours()))
  const [selected, setSelected] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [naming, setNaming] = useState(false)
  const [editing, setEditing] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  const counts = log.meals?.[meal] ?? {}
  const itemsIn = (foods: Record<string, number>): PlateItem[] =>
    Object.entries(foods).flatMap(([id, count]) => {
      const food = allFoods.find((f) => f.id === id)
      return food ? [{ food, count }] : []
    })
  const plate = itemsIn(counts)
  const current = plate.find((item) => item.food.id === selected)
  const last = plate.length === 0 ? lastMeal(entries, today, meal) : null
  const total = portions(log)
  const meals = readMeals(entries)
  const saved = meals.find((m) => sameFoods(m.foods, counts))
  const mealLabel = MEAL_TIMES.find((m) => m.id === meal)!.label

  const focus = (selector: string) =>
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }))
  const change = (food: Food, amount: 1 | -1) => {
    changeFood(today, food.id, food.name, amount, goals.protein, meal)
    setSelected(food.id)
    // The minus button goes away at zero, so hand focus to the food on the shelf.
    if (amount === -1 && counts[food.id] === 1) focus(`[data-food="${food.id}"]`)
  }

  const forget = (old: SavedMeal) => {
    removeMeal(old.id)
    if (meals.length === 1) setEditing(false)
    say('Meal removed', () => saveMeal(old))
  }
  const save = (name: string) => {
    const next: SavedMeal = { id: Date.now().toString(36), foods: counts, ...(name && { name }) }
    saveMeal(next)
    say('Meal saved', () => removeMeal(next.id))
  }

  return (
    <div ref={root}>
      <div inert={adding || naming}>
        <h1 className="text-[34px]">What’s cooking?</h1>

        <div className="mt-4 grid grid-cols-4 rounded-full bg-wheat p-1 md:max-w-[440px]" role="group" aria-label="Meal">
          {MEAL_TIMES.map(({ id, label }) => (
            <button key={id} type="button" data-meal aria-pressed={meal === id} onClick={() => { setMeal(id); setSelected(null) }}
              className={`min-h-12 rounded-full font-display text-[16px] font-bold max-[360px]:text-[14px] ${meal === id ? 'bg-ink text-milk' : ''}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid md:grid-cols-[minmax(0,440px)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-10">
          <section aria-label={`${mealLabel} plate`} className="relative rounded-t-card bg-marigold px-4 pt-4">
            {plate.length > 0 && (
              <button type="button" onClick={() => { setSelected(null); clearMeal(today, meal, `${mealLabel} cleared`); focus('[data-meal][aria-pressed=true]') }} aria-label="Clear the plate" className="absolute top-2 left-2 z-10 grid min-h-12 min-w-12 place-items-center content-center rounded-2xl text-[14px] leading-tight font-bold">
                <ClearIcon />
                <span className="max-[360px]:hidden">Clear</span>
              </button>
            )}
            {plate.length > 0 && !naming && (
              <motion.div layoutId="card-save-meal" transition={MORPH} style={{ borderRadius: 16 }} className="absolute top-2 right-2 z-10 bg-marigold">
                <button type="button" data-save onClick={() => (saved ? forget(saved) : setNaming(true))} aria-pressed={Boolean(saved)} aria-label="Save this meal" className="grid min-h-12 min-w-12 place-items-center content-center rounded-2xl text-[14px] leading-tight font-bold">
                  <SaveIcon filled={Boolean(saved)} />
                  <span className="max-[360px]:hidden">{saved ? 'Saved' : 'Save'}</span>
                </button>
              </motion.div>
            )}
            <Thali key={meal} items={plate} selected={current?.food.id ?? null} onSelect={setSelected} />
          </section>
          {/* Stays in reach while she scrolls through the shelves. */}
          <div className={`-mt-px flex min-h-21 items-center justify-center self-start rounded-b-card bg-marigold px-4 pt-2 pb-3 ${current ? 'sticky top-[env(safe-area-inset-top)] z-20' : ''}`}>
            {current ? (
              <div className="flex w-full items-center justify-between gap-3 rounded-full bg-milk py-2 pr-2 pl-5">
                <p className="min-w-0 leading-tight"><span className="block truncate font-display text-[18px] font-bold">{current.food.name}</span><span className="block truncate text-[15px]">{current.food.portion}</span></p>
                <div className="w-32 flex-none"><Stepper name={current.food.name} onLess={() => change(current.food, -1)} onMore={() => change(current.food, 1)}>{current.count}</Stepper></div>
              </div>
            ) : last ? (
              <button type="button" onClick={() => { addMeal(today, meal, last.foods, `${mealLabel} added`); focus(`[data-food="${Object.keys(last.foods)[0]}"]`) }}
                aria-label={`${sameAs(last.day, last.ago)}: ${itemsIn(last.foods).map(({ food }) => food.name).join(', ')}`} className="btn min-h-14 bg-milk pl-4">
                <span className="flex -space-x-1">{itemsIn(last.foods).slice(0, 4).map(({ food }) => <FoodIcon key={food.id} look={food.look} size={32} />)}</span>
                {sameAs(last.day, last.ago)}
              </button>
            ) : (
              <p className="text-center">{plate.length ? 'Tap anything on the plate to change it' : 'Tap a food below to add it'}</p>
            )}
          </div>

          <section aria-label="Foods" className="mt-5 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0">
            {meals.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px]">Saved meals</h2>
                  <button type="button" onClick={() => setEditing(!editing)} aria-label={editing ? 'Done editing saved meals' : 'Edit saved meals'} className="-my-2 -mr-2 min-h-11 px-2 text-[16px] underline underline-offset-4">{editing ? 'Done' : 'Edit'}</button>
                </div>
                <ul className="mt-2 grid grid-cols-2 gap-2">
                  {meals.map((savedMeal) => {
                    const items = itemsIn(savedMeal.foods)
                    const names = namesOf(items)
                    return (
                      <li key={savedMeal.id}>
                        <button type="button" onClick={() => { if (editing) return forget(savedMeal); setSelected(null); addMeal(today, meal, savedMeal.foods, `Added to ${mealLabel.toLowerCase()}`) }} aria-label={`${editing ? 'Remove' : 'Add'} saved meal: ${savedMeal.name ? `${savedMeal.name}, ` : ''}${names}`}
                          className="relative flex h-full min-h-22 w-full flex-col justify-center gap-1.5 rounded-2xl bg-milk px-3 py-2.5 text-left text-[16px] leading-tight transition-transform active:scale-95 motion-reduce:transition-none">
                          <span className="flex -space-x-1.5">{items.slice(0, 4).map(({ food }) => <FoodIcon key={food.id} look={food.look} size={34} />)}</span>
                          {savedMeal.name && <span className="w-full truncate font-display text-[18px] font-bold">{savedMeal.name}</span>}
                          <span className={savedMeal.name ? 'line-clamp-1 text-[15px] text-soft' : 'line-clamp-2'}>{names}</span>
                          {editing && <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-ink text-milk"><CloseIcon size={18} /></span>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {SHELVES.map(({ id, label }) => {
              const foods = allFoods.filter((food) => shelfOf(food) === id && (!food.removed || counts[food.id]))
              if (foods.length === 0 && id !== 'other') return null
              return (
                <div key={id} className="mb-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-[20px]">{label}</h2>
                    {id === 'protein' && <p className="text-[16px]">{total >= goals.protein ? 'Goal reached today' : `${total} of ${goals.protein} portions today`}</p>}
                  </div>
                  <ul className="mt-2 grid grid-cols-4 gap-2 max-[360px]:grid-cols-3 md:grid-cols-[repeat(auto-fill,minmax(84px,1fr))]">
                    {foods.map((food) => (
                      <li key={food.id}>
                        <button type="button" data-food={food.id} onClick={() => change(food, 1)} aria-label={`Add ${food.name}, ${food.portion}${counts[food.id] ? `, ${counts[food.id]} on the plate` : ''}`}
                          className={`relative flex h-full min-h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl bg-milk px-1 py-2 text-center text-[16px] leading-tight transition-transform active:scale-95 motion-reduce:transition-none ${counts[food.id] ? 'outline-3 -outline-offset-3 outline-marigold' : ''}`}>
                          <FoodIcon look={food.look} size={48} />
                          <span className="line-clamp-2 w-full break-words">{food.name}</span>
                          {counts[food.id] > 0 && <span className="absolute top-1 right-1 grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1 font-display text-[15px] leading-none font-bold text-milk">{counts[food.id]}</span>}
                        </button>
                      </li>
                    ))}
                    {id === 'other' && (
                      <li className="relative min-h-24">
                        {!adding && (
                          <motion.div layoutId="card-new-food" transition={MORPH} style={{ borderRadius: 16 }} className="absolute inset-0 bg-wheat">
                            <button type="button" data-new-food onClick={() => setAdding(true)} className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl text-[16px] leading-tight">
                              <span className="grid size-10 place-items-center rounded-full bg-ink text-milk"><PlusIcon /></span>Add new
                            </button>
                          </motion.div>
                        )}
                      </li>
                    )}
                  </ul>
                </div>
              )
            })}
          </section>
        </div>
      </div>

      <AnimatePresence>
        {adding && <AddFood key="new" id="new-food" onClose={() => { setAdding(false); focus('[data-new-food]') }} onAdd={(food) => change(food, 1)} chooseKind />}
        {naming && <NameMeal key="name" items={plate} onSave={save} onClose={() => { setNaming(false); focus('[data-save]') }} />}
      </AnimatePresence>
    </div>
  )
}

const namesOf = (items: PlateItem[]) => items.map(({ food, count }) => (count > 1 ? `${count} ${food.name}` : food.name)).join(', ')

/** Naming is optional. Without a name, the meal goes by its foods. */
function NameMeal({ items, onSave, onClose }: { items: PlateItem[]; onSave: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  return (
    <Detail id="save-meal" title="Save this meal" tone="bg-marigold text-ink" onClose={onClose} action={{ label: 'Save meal', onClick: () => onSave(name.trim()), thenClose: true }}>
      <form onSubmit={(event) => { event.preventDefault(); event.currentTarget.closest('[role=dialog]')?.querySelector<HTMLButtonElement>('[data-action]')?.click() }}>
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-milk px-4 py-3">
          <span className="flex flex-none -space-x-1.5">{items.slice(0, 4).map(({ food }) => <FoodIcon key={food.id} look={food.look} size={38} />)}</span>
          <span className="line-clamp-2 leading-tight">{namesOf(items)}</span>
        </div>
        <label className="mt-4 block">Name (optional)<input className="field mt-1" value={name} maxLength={30} placeholder="My usual lunch" autoComplete="off" enterKeyHint="done" onChange={(e) => setName(e.target.value)} /></label>
      </form>
    </Detail>
  )
}

const sameAs = (day: DayKey, ago: number) =>
  ago === 1 ? 'Same as yesterday' : ago < 7 ? `Same as ${formatDay(day, { weekday: 'long' })}` : 'Same as last time'
