import { useState } from 'react'
import { foodById, guessLook, LOOKS, newFoodId, type Food, type FoodLook } from '../data/foods'
import { addCustomFood, readFoods, setFoodRemoved, useEntries } from '../lib/store'
import { Detail } from './Detail'
import { FoodIcon } from './FoodIcon'
import { say } from './Toast'

interface Props {
  /** Matches the layoutId of whatever opened it. */
  id: string
  backLabel?: string
  onClose: () => void | false
  onAdd: (food: Food) => void
  /** Asks if the food counts as protein. Without it, it does. */
  chooseKind?: boolean
}

/** A small form for her own food. The picture is guessed from the name, so there is always one. */
export function AddFood({ id, backLabel, onClose, onAdd, chooseKind = false }: Props) {
  const entries = useEntries()
  const [name, setName] = useState('')
  const [portion, setPortion] = useState('')
  const [picked, setPicked] = useState<FoodLook | null>(null)
  const [protein, setProtein] = useState(!chooseKind)
  const look = picked ?? guessLook(name)

  const add = () => {
    const food = { id: newFoodId(protein), name: name.trim(), portion: portion.trim() || '1 serving', look }
    addCustomFood(food)
    onAdd(food)
  }
  return (
    <Detail id={id} title="Add a food" tone="bg-marigold text-ink" backLabel={backLabel} onClose={onClose} action={{ label: 'Add food', onClick: add, disabled: !name.trim(), thenClose: true }}>
      <form onSubmit={(event) => { event.preventDefault(); event.currentTarget.closest('[role=dialog]')?.querySelector<HTMLButtonElement>('[data-action]')?.click() }}>
        <div className="mx-auto mt-3 grid size-28 place-items-center rounded-full bg-milk"><FoodIcon look={look} size={80} /></div>
        <label className="mt-4 block">Food<input className="field mt-1" value={name} maxLength={30} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
        <label className="mt-3 block">How much is one portion?<input className="field mt-1" value={portion} maxLength={24} placeholder="1 bowl" autoComplete="off" onChange={(e) => setPortion(e.target.value)} /></label>
        {chooseKind && (
          <fieldset className="mt-4">
            <legend>Is it a protein food?</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[false, true].map((value) => (
                <button key={String(value)} type="button" aria-pressed={protein === value} onClick={() => setProtein(value)} className={`btn ${protein === value ? 'bg-ink text-milk' : 'bg-milk/65'}`}>{value ? 'Yes' : 'No'}</button>
              ))}
            </div>
          </fieldset>
        )}
        {protein && <p className="mt-2 text-[16px]">Choose an amount with about as much protein as a bowl of dal.</p>}
        <fieldset className="mt-4">
          <legend>Picture</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {LOOKS.map((option) => (
              <button key={option.label} type="button" aria-label={option.label} aria-pressed={option.look.shape === look.shape && option.look.fill === look.fill} onClick={() => setPicked(option.look)}
                className="grid aspect-square place-items-center rounded-2xl border-4 border-transparent bg-milk/65 aria-pressed:border-ink aria-pressed:bg-milk"><FoodIcon look={option.look} size={50} /></button>
            ))}
          </div>
        </fieldset>
        <button className="sr-only" tabIndex={-1} aria-hidden="true">Add food</button>
      </form>
      <CustomFoods foods={readFoods(entries)} />
    </Detail>
  )
}

function CustomFoods({ foods }: { foods: Food[] }) {
  const mine = foods.filter((food) => !food.removed && !foodById(food.id))
  if (mine.length === 0) return null
  return (
    <section className="mt-7">
      <h3 className="text-[20px]">Foods you’ve added</h3>
      <ul>
        {mine.map((food) => (
          <li key={food.id} className="flex items-center gap-3 border-t-2 border-ink/20 py-1">
            <FoodIcon look={food.look} size={40} /><span className="flex-1 break-words">{food.name}</span>
            <button type="button" onClick={() => { setFoodRemoved(food.id, true); say(`${food.name} removed`, () => setFoodRemoved(food.id, false)) }} aria-label={`Remove ${food.name}`} className="min-h-11 px-2 underline underline-offset-4">Remove</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
