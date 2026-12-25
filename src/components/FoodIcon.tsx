import type { FoodLook } from '../data/foods'

const DOTS = [[20, 21], [28, 19], [36, 20], [44, 21], [24, 25], [32, 24], [40, 25]]

const ABOVE = [[24, 22], [36, 20], [45, 29], [32, 32], [20, 35], [42, 41], [29, 45]]
const GRAINS = [[24, 27, 30], [35, 23, -20], [43, 32, 40], [31, 35, -40], [20, 37, 10], [39, 42, -10], [28, 45, 35]]

/** Small drawings of the foods, made from a few shapes so new foods only need a colour. */
export function FoodIcon({ look, size = 56, fromAbove = false }: { look: FoodLook; size?: number; fromAbove?: boolean }) {
  // Bowls and glasses are the only ones that look different from above.
  if (fromAbove && (look.shape === 'bowl' || look.shape === 'glass')) {
    const r = look.shape === 'bowl' ? 28 : 21
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="#8b9690" />
        <circle cx="32" cy="32" r={r - 1.5} fill="#f1f4f2" />
        <circle cx="32" cy="32" r={r - 4.5} fill={look.fill} />
        {look.shape === 'bowl' && look.dots && ABOVE.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill={look.dots} />)}
        <path d={`M${36 - r} 28A${r - 4} ${r - 4} 0 0128 ${36 - r}`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {look.shape === 'bowl' && (
        <>
          <path d="M8 24C8 44 18 54 32 54S56 44 56 24Z" fill="#8b9690" />
          <path d="M14 34C17 45 23 50 32 51" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
          <ellipse cx="32" cy="24" rx="25" ry="9" fill="#b9c2bd" />
          <ellipse cx="32" cy="24" rx="21" ry="6.6" fill={look.fill} />
          {look.dots && DOTS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="3" ry="2.1" fill={look.dots} />)}
        </>
      )}
      {look.shape === 'cubes' &&
        [[14, 30], [34, 32], [24, 13]].map(([x, y]) => (
          <g key={x} strokeLinejoin="round" stroke="#cdb98d" strokeWidth="1.5">
            <path d={`M${x} ${y + 5}l9 -5 9 5 -9 5z`} fill={look.fill} />
            <path d={`M${x} ${y + 5}l9 5v11l-9 -5z`} fill="#f0e2bf" />
            <path d={`M${x + 18} ${y + 5}l-9 5v11l9 -5z`} fill="#dfcb9b" />
          </g>
        ))}
      {look.shape === 'egg' && (
        <>
          <path d="M32 9C44 9 51 27 51 37A19 18 0 0113 37C13 27 20 9 32 9Z" fill="#fff" stroke="#e2cfa3" strokeWidth="1.5" />
          <circle cx="32" cy="37" r="10" fill={look.fill} />
        </>
      )}
      {look.shape === 'glass' && (
        <>
          <path d="M16 8H48L44 52Q43.5 56 40 56H24Q20.5 56 20 52Z" fill="#c9d3ce" />
          <path d="M18 18H46L42.5 50Q42 53 39 53H25Q22 53 21.5 50Z" fill={look.fill} />
        </>
      )}
      {look.shape === 'round' && (
        <>
          <circle cx="32" cy="32" r="23" fill={look.fill} />
          <circle cx="32" cy="32" r="18.5" fill="#f5cd6d" />
          {[[25, 26], [38, 24], [32, 35], [23, 38], [41, 37]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill={i % 2 ? '#5d8a3a' : '#b4492d'} />)}
        </>
      )}
      {look.shape === 'fruit' && (
        <>
          <path d="M32 20C40 13 55 18 54 33C53 47 43 56 37 56Q32 54 27 56C21 56 11 47 10 33C9 18 24 13 32 20Z" fill={look.fill} />
          <path d="M32 20Q32 12 36 8" stroke="#6b4a2b" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M36 14Q44 4 52 9Q46 18 36 14Z" fill="#5d8a3a" />
          <path d="M18 30Q19 25 24 24" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
        </>
      )}
      {look.shape === 'rice' && (
        <>
          <path d="M32 11C42 10 48 18 53 27C58 37 52 50 40 52C28 55 12 52 9 40C7 30 15 25 19 18Q24 11 32 11Z" fill={look.fill} stroke="#d8c79c" strokeWidth="1.8" />
          {GRAINS.map(([x, y, turn]) => <ellipse key={x} cx={x} cy={y} rx="3.4" ry="1.4" transform={`rotate(${turn} ${x} ${y})`} fill="#c9b588" />)}
        </>
      )}
      {look.shape === 'roti' && (
        <>
          <path d="M33 6C48 6 59 18 58 33C58 48 46 58 32 58C17 58 6 47 6 32C6 17 18 6 33 6Z" fill={look.fill} stroke="#c79a5c" strokeWidth="1.5" />
          {[[22, 20, 5, 3, -30], [41, 23, 6, 3.5, 25], [28, 37, 6.5, 4, 10], [45, 41, 4, 3, -40], [19, 44, 3.5, 2.5, 30], [35, 50, 4.5, 2, 0]].map(([x, y, rx, ry, turn]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${turn} ${x} ${y})`} fill="#b87838" opacity="0.45" />)}
        </>
      )}
      {look.shape === 'folded' && (
        <>
          <path d="M28 10Q32 5 36 10L58 48Q60 55 53 55H11Q4 55 6 48Z" fill={look.fill} stroke="#a8692a" strokeWidth="1.5" />
          <path d="M32 19L48 48H16ZM32 31L39 43H25Z" fill="none" stroke="#a8692a" strokeWidth="2.2" strokeLinejoin="round" opacity="0.6" />
        </>
      )}
      {look.shape === 'rolled' && (
        <>
          <path d="M8 39L47 13Q56 12 57 22L18 50Q8 51 8 39Z" fill={look.fill} stroke="#b57628" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20 37L42 22M26 40L48 25" stroke="#b57628" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
          <ellipse cx="13.5" cy="44" rx="4.5" ry="6.5" transform="rotate(-35 13.5 44)" fill="#fbe3b0" stroke="#b57628" strokeWidth="1.5" />
        </>
      )}
      {look.shape === 'bread' && (
        <>
          <path d="M14 30C5 24 10 11 22 11H42C54 11 59 24 50 30V50Q50 54 46 54H18Q14 54 14 50Z" fill="#b87537" />
          <path d="M18 28C11 23 15 15 23 15H41C49 15 53 23 46 28V48Q46 50 44 50H20Q18 50 18 48Z" fill={look.fill} />
        </>
      )}
      {look.shape === 'salad' && (
        <>
          {[[22, 23, 0], [41, 40, 40]].map(([x, y, turn]) => (
            <g key={x} transform={`rotate(${turn} ${x} ${y})`}><circle cx={x} cy={y} r="15" fill={look.fill} /><circle cx={x} cy={y} r="12" fill="#e3f0c4" />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 6} rx="1.4" ry="2.6" transform={`rotate(${a} ${x} ${y})`} fill="#a9c878" />)}</g>
          ))}
          {[[43, 18, 11], [20, 45, 11]].map(([x, y, r]) => (
            <g key={x}><circle cx={x} cy={y} r={r} fill="#d0452f" /><circle cx={x} cy={y} r={r - 3} fill="#ee8168" /><path d={`M${x} ${y - 6}V${y + 6}M${x - 6} ${y}H${x + 6}`} stroke="#d0452f" strokeWidth="2.4" /></g>
          ))}
        </>
      )}
      {look.shape === 'handful' &&
        [[20, 40], [32, 42], [44, 40], [26, 30], [38, 30], [32, 19]].map(([x, y]) => (
          <g key={`${x}${y}`}><circle cx={x} cy={y} r="8" fill={look.fill} stroke="#a86f35" strokeWidth="1.5" /><path d={`M${x - 3} ${y - 3}q3 -2 6 0`} stroke="#f3cd9a" strokeWidth="2" strokeLinecap="round" fill="none" /></g>
        ))}
    </svg>
  )
}
