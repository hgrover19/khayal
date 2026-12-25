import type { ReactNode } from 'react'

function Icon({ children, size = 26 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
type P = { size?: number }
export const BackIcon = (p: P) => <Icon {...p}><path d="M15 5l-7 7 7 7" /></Icon>
export const CloseIcon = (p: P) => <Icon {...p}><path d="M6 6l12 12M18 6L6 18" /></Icon>
export const PlusIcon = (p: P) => <Icon {...p}><path d="M12 5v14M5 12h14" /></Icon>
export const MinusIcon = (p: P) => <Icon {...p}><path d="M5 12h14" /></Icon>
export const CheckIcon = (p: P) => <Icon {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>
export const PlayIcon = (p: P) => <Icon {...p}><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></Icon>
export const PauseIcon = (p: P) => <Icon {...p}><path d="M8.5 6v12M15.5 6v12" strokeWidth="3.4" /></Icon>
export const TargetIcon = (p: P) => <Icon {...p}><path d="M13.2 6.1A8.5 8.5 0 1 0 17.9 10.8M10.9 9.8A4.3 4.3 0 1 0 14.2 13.1M10 14l7.5-7.5" /><path d="M17.5 6.5V3.7l2.7-2.2.4 1.9 1.9.4-2.2 2.7z" fill="currentColor" /></Icon>
export const ClearIcon = (p: P) => <Icon {...p}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4l.8-12.5M10.2 11v5M13.8 11v5" /></Icon>
export const SaveIcon = ({ filled, ...p }: P & { filled: boolean }) => <Icon {...p}><path d="M6.5 4h11v16.5L12 16.5l-5.5 4z" fill={filled ? 'currentColor' : 'none'} /></Icon>
export const TodayIcon = (p: P) => <Icon {...p}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" /></Icon>
export const EatIcon = (p: P) => <Icon {...p}><path d="M3.5 11.5h17a8.5 8.5 0 01-17 0z" /><path d="M9 4c-1 1.3 1 2.2 0 3.5M14 4c-1 1.3 1 2.2 0 3.5" /></Icon>
export const MoveIcon = (p: P) => <Icon {...p}><circle cx="13" cy="4.5" r="1.8" /><path d="M12.5 8.5l-1.5 5.5 3.5 2.5 1 4.5M11 14l-1.5 3.5L6 20M12.5 9l3 2.5 2.5-.5M12 9L8.5 10.5 7.5 13.5" /></Icon>
export const ProgressIcon = (p: P) => <Icon {...p}><path d="M5 20v-5M12 20V10M19 20V4" strokeWidth="4" /></Icon>
