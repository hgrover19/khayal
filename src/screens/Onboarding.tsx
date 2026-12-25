import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { APP_NAME } from '../../app.config'
import { Figure } from '../components/Figure'
import { FoodIcon } from '../components/FoodIcon'
import { MoveTrack, ProteinRing, SleepMoon, useSettledLevel, WaterGlass } from '../components/Heroes'
import { BackIcon, CheckIcon, MinusIcon, PlusIcon, TargetIcon } from '../components/Icons'
import { Logo, LogoMark } from '../components/Logo'
import { Marigold } from '../components/Marigold'
import { WelcomeScene } from '../components/WelcomeScene'
import { FOODS } from '../data/foods'
import { ACTIVITIES, KIND_LABEL } from '../data/sessions'
import type { DayKey } from '../lib/dates'
import { isPreview } from '../lib/demo'
import { hoursText } from '../lib/stats'
import { readProfile, updateDay, updateProfile, useEntries } from '../lib/store'
import type { Goals, Profile } from '../lib/types'
import { TONES } from './details'

/** Set in .env.local, so a real name never ends up in the code. */
const GIFT_NAME = ((import.meta.env.VITE_WELCOME_NAME as string | undefined) ?? '').trim()
/** What the first screen calls her, such as Mama. The rest of the app uses her name. */
const GIFT_GREETING = ((import.meta.env.VITE_WELCOME_GREETING as string | undefined) ?? '').trim()
const GIFT_FROM = ((import.meta.env.VITE_WELCOME_FROM as string | undefined) ?? '').trim()

type StepId = 'welcome' | 'name' | 'foods' | keyof Goals | 'activities' | 'weight' | 'done'

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

/** Shown once on each device. One question to a screen, each with a sensible answer already filled in. */
export function Onboarding({ today, onDone }: { today: DayKey; onDone: () => void }) {
  const saved = readProfile(useEntries())
  const [draft, setDraft] = useState<Profile>(() => ({ ...saved, name: GIFT_NAME || saved.name }))
  const [weight, setWeight] = useState('')
  const [askName] = useState(!draft.name)
  const [index, setIndex] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)

  const steps: StepId[] = ['welcome', ...(askName ? ['name' as const] : []), 'foods', 'protein', 'water', 'sleep', 'activities', 'moves', 'weight', 'done']
  const step = steps[index]
  const questions = steps.length - 2
  const kilos = Math.round(Number(weight.replace(',', '.')) * 10) / 10
  const validWeight = kilos >= 20 && kilos <= 400
  const foods = draft.favourites?.foods ?? []
  const moves = draft.favourites?.moves ?? []

  // Moves VoiceOver and the keyboard to each new question.
  useEffect(() => {
    if (index > 0) heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [index])

  const setGoal = (id: keyof Goals, value: number) => setDraft({ ...draft, goals: { ...draft.goals, [id]: value } })
  const next = () => setIndex(index + 1)
  const finish = () => {
    updateProfile({ name: draft.name.trim(), goals: draft.goals, weightUnit: draft.weightUnit, favourites: { foods, moves } })
    if (validWeight) updateDay(today, (log) => ({ ...log, weight: kilos }))
    onDone()
  }

  if (step === 'welcome') return <Welcome name={GIFT_GREETING || draft.name} from={GIFT_FROM} onBegin={next} onSkip={isPreview ? onDone : undefined} />
  if (step === 'done') return <Done name={draft.name} heading={heading} onBack={() => setIndex(index - 1)} onOpen={finish} />

  const screens: Record<Exclude<StepId, 'welcome' | 'done'>, { tone: string; title: string; hint: string; body: ReactNode; label?: string; blocked?: boolean }> = {
    name: {
      tone: 'bg-marigold text-ink', title: 'What should we call you?', hint: '', blocked: !draft.name.trim(),
      body: <input id="first-name" aria-label="Your name" className="field min-h-16 text-[21px]" value={draft.name} autoComplete="given-name" enterKeyHint="next" maxLength={30} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />,
    },
    foods: {
      tone: TONES.protein, title: 'What do you like to eat?', hint: 'Tap as many as you like.',
      body: (
        <ul className="grid grid-cols-4 gap-2">
          {FOODS.map((food) => (
            <li key={food.id}>
              <Choice on={foods.includes(food.id)} onToggle={() => setDraft({ ...draft, favourites: { foods: toggle(foods, food.id), moves } })} className="min-h-[86px] justify-center gap-0.5 px-1 py-1.5 text-[16px]"><FoodIcon look={food.look} size={44} />{food.name}</Choice>
            </li>
          ))}
        </ul>
      ),
    },
    protein: {
      tone: TONES.protein, title: 'How much protein each day?', hint: 'One portion is a bowl of dal or one egg.',
      body: <GoalPicker name="portion" value={draft.goals.protein} min={2} max={8} aim={{ value: 4, text: 'Aim for 4 portions' }} text={`${draft.goals.protein} portions`} onChange={(n) => setGoal('protein', n)}><ProteinRing count={draft.goals.protein} goal={draft.goals.protein} /></GoalPicker>,
    },
    water: {
      tone: TONES.water, title: 'How much water each day?', hint: '',
      body: <GoalPicker name="glass" value={draft.goals.water} min={4} max={12} aim={{ value: 8, text: 'Aim for 8 glasses' }} text={`${draft.goals.water} glasses`} onChange={(n) => setGoal('water', n)}><Glass level={draft.goals.water / 12} /></GoalPicker>,
    },
    sleep: {
      tone: TONES.sleep, title: 'How long would you like to sleep?', hint: '',
      body: <GoalPicker name="hour" value={draft.goals.sleep} min={5} max={9} aim={{ value: 7, text: 'Aim for 7 hours' }} text={hoursText(draft.goals.sleep)} onChange={(n) => setGoal('sleep', n)}><SleepMoon hours={draft.goals.sleep} goal={9} /></GoalPicker>,
    },
    activities: {
      tone: TONES.move, title: 'How do you like to move?', hint: 'Pick any that sound nice.',
      body: (
        <ul className="grid grid-cols-2 gap-2.5">
          {ACTIVITIES.map(({ kind, pose }) => (
            <li key={kind} className="first:col-span-2">
              <Choice on={moves.includes(kind)} onToggle={() => setDraft({ ...draft, favourites: { foods, moves: toggle(moves, kind) } })} className="h-32 px-3 pt-3 pb-2 text-[17px] max-[360px]:h-28"><span className="min-h-0 w-full flex-1"><Figure pose={pose} /></span>{KIND_LABEL[kind]}</Choice>
            </li>
          ))}
        </ul>
      ),
    },
    moves: {
      tone: TONES.move, title: 'How often each week?', hint: 'Even ten minutes counts.',
      body: <GoalPicker name="session" value={draft.goals.moves} min={1} max={7} aim={{ value: 3, text: 'Aim for 3 times' }} text={draft.goals.moves === 1 ? 'Once a week' : `${draft.goals.moves} times a week`} onChange={(n) => setGoal('moves', n)}><MoveTrack count={draft.goals.moves} goal={7} /></GoalPicker>,
    },
    weight: {
      tone: 'bg-wheat text-ink', title: 'Would you like to track your weight?', hint: '',
      label: weight ? 'Next' : 'Skip for now', blocked: weight !== '' && !validWeight,
      body: (
        <div className="flex items-end gap-3">
          <label className="min-w-0 flex-1">Your weight today<input className="field mt-1 min-h-16 text-[21px]" inputMode="decimal" enterKeyHint="next" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
          <span className="grid h-16 grid-cols-2 rounded-full bg-milk p-1" role="group" aria-label="Weight in">
            {(['kg', 'lb'] as const).map((unit) => <button key={unit} type="button" aria-pressed={draft.weightUnit === unit} onClick={() => setDraft({ ...draft, weightUnit: unit })} className={`w-14 rounded-full font-display font-bold ${draft.weightUnit === unit ? 'bg-ink text-milk' : ''}`}>{unit}</button>)}
          </span>
        </div>
      ),
    },
  }
  const { tone, title, hint, body, label = 'Next', blocked = false } = screens[step]

  return (
    <main className={`min-h-dvh overflow-x-clip transition-colors duration-500 ${tone}`}>
      <form className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pt-[calc(env(safe-area-inset-top)+10px)] pb-[calc(env(safe-area-inset-bottom)+20px)] md:py-10" onSubmit={(event) => { event.preventDefault(); if (!blocked) next() }}>
        <div className="flex min-h-12 items-center">
          <button type="button" onClick={() => setIndex(index - 1)} aria-label="Back" className="-ml-3 grid size-12 place-items-center rounded-full"><BackIcon size={28} /></button>
          <div className="mx-auto flex gap-1.5" role="img" aria-label={`Question ${index} of ${questions}`}>
            {Array.from({ length: questions }, (_, i) => <span key={i} className={`h-2 rounded-full bg-current transition-all duration-300 ${i === index - 1 ? 'w-6' : 'w-2'} ${i < index ? '' : 'opacity-30'}`} />)}
          </div>
          <span className="w-9" />
        </div>
        <motion.div key={step} className="flex flex-1 flex-col" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
          <h1 ref={heading} tabIndex={-1} className="mt-3 text-[32px] outline-none max-[360px]:text-[27px]">{title}</h1>
          {hint && <p className="mt-1.5 text-[18px] leading-snug">{hint}</p>}
          <div className="flex flex-1 flex-col justify-center py-5">{body}</div>
        </motion.div>
        <button disabled={blocked} className="btn min-h-16 w-full bg-milk text-[21px] text-ink disabled:opacity-50">{label}</button>
      </form>
    </main>
  )
}

function Choice({ on, onToggle, className, children }: { on: boolean; onToggle: () => void; className: string; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onToggle} className={`relative flex w-full flex-col items-center rounded-2xl text-center leading-tight text-ink transition-transform active:scale-95 motion-reduce:transition-none ${on ? 'bg-milk outline-3 -outline-offset-3 outline-ink' : 'bg-[#fbe3ae]'} ${className}`}>
      {children}
      {on && <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-ink text-milk"><CheckIcon size={16} /></span>}
    </button>
  )
}

function Glass({ level }: { level: number }) {
  return <WaterGlass level={useSettledLevel(level)} moving />
}

interface GoalPickerProps {
  /** One of what is being counted, for VoiceOver. */
  name: string
  value: number
  min: number
  max: number
  /** Tapping the target sets it. */
  aim: { value: number; text: string }
  text: string
  onChange: (value: number) => void
  children: ReactNode
}

/** The drawing answers as she changes the number. */
function GoalPicker({ name, value, min, max, aim, text, onChange, children }: GoalPickerProps) {
  const button = 'grid size-18 flex-none place-items-center rounded-full bg-milk text-ink transition-transform active:scale-90 disabled:opacity-40 motion-reduce:transition-none'
  return (
    <div className="flex flex-col items-center">
      <button type="button" aria-pressed={value === aim.value} onClick={() => onChange(aim.value)} className={`btn mb-5 min-h-12 gap-2 [@media(max-height:600px)]:mb-3 border-2 border-current py-1 pr-5 pl-3.5 text-[18px] ${value === aim.value ? '' : 'opacity-75'}`}><TargetIcon size={26} />{aim.text}</button>
      <div className="size-[min(230px,30dvh)] [@media(max-height:600px)]:size-28">{children}</div>
      <p className="mt-4 font-display text-[30px] font-bold" role="status">{text}</p>
      <div className="mt-4 flex gap-10">
        <button type="button" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`One less ${name}`} className={button}><MinusIcon size={34} /></button>
        <button type="button" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`One more ${name}`} className={button}><PlusIcon size={34} /></button>
      </div>
    </div>
  )
}

function Welcome({ name, from, onBegin, onSkip }: { name: string; from: string; onBegin: () => void; onSkip?: () => void }) {
  const still = useReducedMotion()
  const rise = (delay: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: still ? 0 : delay, duration: 0.7, ease: 'easeOut' as const } })
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col overflow-x-clip px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+20px)] text-center md:py-10">
      <motion.p {...rise(0.1)}><Logo size={52} /></motion.p>
      <div className="flex flex-1 flex-col justify-center py-3">
        <WelcomeScene />
        <motion.h1 {...rise(0.9)} className="mt-5 text-[44px] max-[360px]:text-[36px]">Welcome{name && ` ${name}`}</motion.h1>
        {from && <motion.p {...rise(1.6)} className="font-display text-[23px] leading-tight font-semibold text-[#b4500a]">with love from {from}</motion.p>}
        <motion.p {...rise(2.2)} className="mx-auto mt-4 max-w-[28ch] text-[19px] leading-snug text-balance">A simple way to eat well, move more and feel your best, one day at a time.</motion.p>
      </div>
      <motion.div {...rise(2.8)}>
        <button type="button" onClick={onBegin} className="btn min-h-16 w-full bg-marigold text-[21px]">Begin</button>
        {onSkip && <button type="button" onClick={onSkip} className="mt-1 min-h-11 text-[16px] text-soft underline underline-offset-4">Skip to the app (preview only)</button>}
      </motion.div>
    </main>
  )
}

function Done({ name, heading, onBack, onOpen }: { name: string; heading: React.RefObject<HTMLHeadingElement | null>; onBack: () => void; onOpen: () => void }) {
  // One flower for each day of the first week, opening in turn.
  const [open, setOpen] = useState(0)
  useEffect(() => {
    if (open === 7) return
    const timer = setTimeout(() => setOpen(open + 1), 220)
    return () => clearTimeout(timer)
  }, [open])
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pt-[calc(env(safe-area-inset-top)+10px)] pb-[calc(env(safe-area-inset-bottom)+20px)] text-center md:py-10">
      <button type="button" onClick={onBack} aria-label="Back" className="-ml-3 grid size-12 place-items-center rounded-full"><BackIcon size={28} /></button>
      <div className="flex flex-1 flex-col items-center justify-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', visualDuration: 0.6, bounce: 0.3 }}><LogoMark size={168} /></motion.div>
        <h1 ref={heading} tabIndex={-1} className="mt-6 text-[36px] outline-none">You’re all set{name && `, ${name.trim()}`}</h1>
        <p className="mt-2 max-w-[28ch] text-[19px] leading-snug text-balance">Each day you check in, a new flower opens.</p>
        <div className="mt-6 flex h-12 w-full max-w-[340px] items-center justify-between" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <span key={i} className="grid size-11 place-items-center">{i < open ? <Marigold bloom={5} size={44} /> : <span className="size-2 rounded-full bg-[#d9c596]" />}</span>)}
        </div>
      </div>
      <button type="button" onClick={onOpen} className="btn min-h-16 w-full bg-marigold text-[21px]">Open {APP_NAME}</button>
    </main>
  )
}
