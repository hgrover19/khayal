import type { ReactNode } from 'react'
import { Detail } from '../components/Detail'
import { MoveTrack, ProteinRing, SleepMoon, useSettledLevel, WaterGlass } from '../components/Heroes'
import { Stepper } from '../components/Stepper'
import { readProfile, updateProfile, useEntries } from '../lib/store'
import { supabase, syncEnabled, syncNow } from '../lib/sync'
import type { Goals as GoalValues } from '../lib/types'
import { TONES } from './details'

/** Her four goals. Each drawing answers as she changes its number. */
export function Goals({ onClose }: { onClose: () => void }) {
  const { goals } = readProfile(useEntries())
  const water = useSettledLevel(goals.water / 12)
  const rows: { id: keyof GoalValues; label: string; unit: string; min: number; max: number; tone: string; hero: ReactNode }[] = [
    { id: 'protein', label: 'Protein', unit: 'portions a day', min: 2, max: 8, tone: TONES.protein, hero: <ProteinRing count={goals.protein} goal={goals.protein} /> },
    { id: 'moves', label: 'Movement', unit: goals.moves === 1 ? 'time a week' : 'times a week', min: 1, max: 7, tone: TONES.move, hero: <MoveTrack count={goals.moves} goal={7} /> },
    { id: 'water', label: 'Water', unit: 'glasses a day', min: 4, max: 12, tone: TONES.water, hero: <WaterGlass level={water} /> },
    { id: 'sleep', label: 'Sleep', unit: 'hours a night', min: 5, max: 9, tone: TONES.sleep, hero: <SleepMoon hours={goals.sleep} goal={9} /> },
  ]
  const signOut = async () => {
    await syncNow()
    await (await supabase()).auth.signOut()
  }

  return (
    <Detail id="goals" title="Goals" tone="bg-cream text-ink" slide onClose={onClose}>
      <ul className="mt-1 grid gap-2.5">
        {rows.map(({ id, label, unit, min, max, tone, hero }) => {
          const value = goals[id]
          const change = (n: number) => updateProfile({ goals: { ...goals, [id]: n } })
          return (
            <li key={id} className="flex items-center gap-3 rounded-3xl bg-milk p-3 max-[360px]:gap-2 max-[360px]:p-2.5">
              <span className={`size-14 flex-none rounded-2xl p-2 max-[360px]:size-11 max-[360px]:p-1.5 ${tone}`}>{hero}</span>
              <span className="min-w-0 flex-1 leading-tight"><span className="block font-display text-[18px] font-bold max-[360px]:text-[16px]">{label}</span><span className="text-[15px] text-soft">{unit}</span></span>
              <span className="w-32 flex-none max-[360px]:w-28"><Stepper name={`${label} goal`} onLess={() => change(value - 1)} onMore={() => change(value + 1)} lessDisabled={value <= min} moreDisabled={value >= max}>{value}</Stepper></span>
            </li>
          )
        })}
      </ul>
      {syncEnabled && <button type="button" onClick={signOut} className="mx-auto mt-3 block min-h-11 text-[16px] text-soft underline underline-offset-4">Sign out</button>}
    </Detail>
  )
}
