import type { ReactNode } from 'react'
import { MinusIcon, PlusIcon } from './Icons'

interface Props {
  /** What is being counted, for VoiceOver. */
  name: string
  children: ReactNode
  onLess: () => void
  onMore: () => void
  lessDisabled?: boolean
  moreDisabled?: boolean
  size?: 'small' | 'large'
}

/** Minus on the left, the amount in the middle, plus on the right. Used everywhere an amount can change. */
export function Stepper({ name, children, onLess, onMore, lessDisabled, moreDisabled, size = 'small' }: Props) {
  const large = size === 'large'
  const button = `grid flex-none place-items-center rounded-full transition-transform active:scale-90 disabled:opacity-40 motion-reduce:transition-none ${large ? 'size-18 bg-[#bfeef2] text-ink' : 'size-11 bg-ink text-milk max-[360px]:size-10'}`
  return (
    <div role="group" aria-label={name} className={`flex items-center justify-between ${large ? 'gap-5' : 'w-full'}`}>
      <button type="button" onClick={onLess} disabled={lessDisabled} aria-label={`One less ${name}`} className={button}><MinusIcon size={large ? 34 : 24} /></button>
      <span className="text-center font-display text-[24px] leading-none font-bold tabular-nums">{children}</span>
      <button type="button" onClick={onMore} disabled={moreDisabled} aria-label={`One more ${name}`} className={button}><PlusIcon size={large ? 34 : 24} /></button>
    </div>
  )
}
