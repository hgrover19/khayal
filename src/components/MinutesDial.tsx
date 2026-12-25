import { KIND_LABEL } from '../data/sessions'
import type { SessionKind } from '../lib/types'
import { Dial } from './Dial'

/** The clock for how long a session lasted, up to two hours. Used on Today and on the Move page. */
export function MinutesDial({ kind, minutes, onChange }: { kind: SessionKind; minutes: number; onChange: (minutes: number) => void }) {
  return (
    <Dial label={`Minutes of ${KIND_LABEL[kind]}`} value={minutes} onChange={onChange} min={5} max={120} step={5} perTurn={120} numerals={[30, 60, 90, 120]} valueText={`${minutes} minutes`} stepText="5 minutes" colour="#f6a821"
      icon={<path d="M-11 5V-6L-4 -7Q-2 -1 4 0Q11 1 11 5Z" fill="#1d5a41" stroke="#1d5a41" strokeWidth="2" strokeLinejoin="round" />}>
      <span className="font-display text-[46px] leading-none font-bold tabular-nums">{minutes}</span>
      <span className="text-[16px] leading-tight">minutes</span>
    </Dial>
  )
}
