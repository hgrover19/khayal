import { APP_NAME } from '../../app.config'
import { scallop } from './Marigold'

/** Two leaves cupped like hands around a marigold: khayal, care. scripts/make-icons.mjs draws the same shape for the app icon. */
export function LogoMark({ size = 48, leaf = '#1d5a41' }: { size?: number; leaf?: string }) {
  const half = 'M0 35C2 20 13 11 34 5C36 23 25 36 0 35Z'
  return (
    <svg width={size} height={size} viewBox="-38 -34 76 76" aria-hidden="true" className="flex-none">
      <g transform="translate(0 -8)">
        <g fill="#f6a821">{scallop(14, 18.5, 5.6)}</g>
        <circle r="13" fill="#ee8a16" />
        <g fill="#ee8a16">{scallop(10, 11.5, 4.6)}</g>
        <g fill="#f6a821">{scallop(7, 5.5, 3.9)}</g>
        <circle r="3.4" fill="#df6f12" />
      </g>
      <path d={half} fill={leaf} />
      <path d={half} fill={leaf} transform="scale(-1 1)" />
    </svg>
  )
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-display leading-none font-bold" style={{ fontSize: size * 0.72 }}>
      <LogoMark size={size} />{APP_NAME}
    </span>
  )
}
