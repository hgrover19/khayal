import { motion, useReducedMotion } from 'motion/react'

type Point = [number, number]
/** Joints in a 200 by 130 drawing with the floor at 114. */
interface Pose {
  head: Point
  neck: Point
  hip: Point
  /** Where the back bends. Defaults to a straight back. */
  bend?: Point
  arm: [Point, Point]
  leg: [Point, Point]
  otherLeg?: [Point, Point]
  otherArm?: [Point, Point]
  /** Left edge of the Pilates machine's sliding carriage. */
  carriage?: number
}
type Prop = 'mat' | 'chair' | 'wall' | 'machine' | 'machineTurned' | 'treadmill' | 'support'
interface Move {
  prop: Prop
  /** The two ends of the movement. */
  from: Pose
  to: Pose
  /** Which end of her holds the machine's straps. */
  strap?: 'hand' | 'foot'
}

const lying: Pose = { head: [28, 104], neck: [44, 107], hip: [102, 107], arm: [[64, 110], [86, 109]], leg: [[130, 78], [146, 110]] }

const MOVES = {
  breathe: { prop: 'mat', from: { ...lying, arm: [[62, 100], [84, 100]] }, to: { ...lying, bend: [73, 98], arm: [[62, 94], [84, 92]] } },
  tilt: { prop: 'mat', from: { ...lying, bend: [73, 98] }, to: { ...lying, hip: [103, 102], bend: [73, 110] } },
  bridge: { prop: 'mat', from: lying, to: { ...lying, hip: [104, 76], leg: [[136, 74], [146, 110]] } },
  kneeFold: { prop: 'mat', from: { ...lying, otherLeg: [[126, 80], [140, 110]] }, to: { ...lying, leg: [[110, 66], [140, 62]], otherLeg: [[126, 80], [140, 110]] } },
  sideLeg: { prop: 'mat',
    from: { head: [34, 90], neck: [50, 98], hip: [104, 106], arm: [[40, 108], [28, 100]], leg: [[134, 104], [166, 104]], otherLeg: [[134, 109], [166, 110]] },
    to: { head: [34, 90], neck: [50, 98], hip: [104, 106], arm: [[40, 108], [28, 100]], leg: [[132, 88], [160, 68]], otherLeg: [[134, 109], [166, 110]] } },
  catCow: { prop: 'mat',
    from: { head: [44, 60], neck: [62, 70], hip: [124, 70], bend: [93, 84], arm: [[62, 92], [62, 110]], leg: [[124, 110], [156, 110]] },
    to: { head: [48, 90], neck: [62, 74], hip: [124, 74], bend: [93, 42], arm: [[62, 92], [62, 110]], leg: [[124, 110], [156, 110]] } },
  child: { prop: 'mat',
    from: { head: [58, 102], neck: [74, 98], hip: [126, 84], bend: [100, 76], arm: [[50, 109], [26, 110]], leg: [[96, 109], [142, 110]] },
    to: { head: [56, 104], neck: [72, 101], hip: [130, 88], bend: [100, 78], arm: [[48, 110], [22, 110]], leg: [[96, 109], [142, 110]] } },
  shoulders: { prop: 'chair',
    from: { head: [92, 24], neck: [92, 40], hip: [90, 80], arm: [[106, 58], [116, 76]], leg: [[124, 80], [124, 112]] },
    to: { head: [92, 22], neck: [90, 37], hip: [90, 80], arm: [[80, 58], [104, 74]], leg: [[124, 80], [124, 112]] } },
  sideReach: { prop: 'mat',
    from: { head: [100, 18], neck: [100, 34], hip: [100, 72], arm: [[114, 20], [112, -2]], otherArm: [[88, 50], [92, 68]], leg: [[108, 92], [110, 112]], otherLeg: [[92, 92], [90, 112]] },
    to: { head: [80, 24], neck: [88, 38], hip: [102, 72], bend: [101, 54], arm: [[92, 16], [68, 6]], otherArm: [[80, 54], [90, 70]], leg: [[108, 92], [110, 112]], otherLeg: [[94, 92], [90, 112]] } },
  forwardFold: { prop: 'mat',
    from: { head: [58, 46], neck: [58, 62], hip: [56, 106], arm: [[78, 78], [98, 92]], leg: [[98, 104], [140, 108]] },
    to: { head: [98, 72], neck: [86, 78], hip: [56, 106], bend: [64, 82], arm: [[108, 92], [132, 98]], leg: [[98, 104], [140, 108]] } },
  sitStand: { prop: 'chair',
    from: { head: [98, 26], neck: [96, 42], hip: [88, 80], arm: [[112, 56], [130, 54]], leg: [[122, 80], [118, 112]] },
    to: { head: [114, 4], neck: [114, 20], hip: [114, 60], arm: [[130, 34], [148, 34]], leg: [[118, 86], [118, 112]] } },
  wallPush: { prop: 'wall',
    from: { head: [104, 20], neck: [106, 36], hip: [90, 72], arm: [[130, 40], [156, 42]], leg: [[80, 92], [68, 112]] },
    to: { head: [130, 24], neck: [130, 40], hip: [104, 74], arm: [[134, 62], [156, 44]], leg: [[88, 94], [68, 112]] } },
  heelRaise: { prop: 'support',
    from: { head: [92, 14], neck: [92, 30], hip: [92, 68], arm: [[108, 48], [128, 60]], leg: [[93, 90], [92, 112]] },
    to: { head: [94, 2], neck: [94, 18], hip: [94, 56], arm: [[110, 42], [128, 60]], leg: [[95, 79], [96, 102]] } },
  footwork: { prop: 'machine',
    from: { head: [54, 84], neck: [70, 88], hip: [122, 88], carriage: 44, arm: [[88, 94], [106, 92]], leg: [[140, 58], [166, 64]] },
    to: { head: [22, 84], neck: [38, 88], hip: [90, 88], carriage: 12, arm: [[56, 94], [74, 92]], leg: [[128, 74], [166, 64]] } },
  calfRun: { prop: 'machine',
    from: { carriage: 14, head: [24, 84], neck: [40, 88], hip: [92, 88], arm: [[58, 94], [76, 92]], leg: [[130, 74], [166, 60]], otherLeg: [[136, 56], [166, 64]] },
    to: { carriage: 14, head: [24, 84], neck: [40, 88], hip: [92, 88], arm: [[58, 94], [76, 92]], leg: [[136, 56], [166, 64]], otherLeg: [[130, 74], [166, 60]] } },
  machineBridge: { prop: 'machine',
    from: { carriage: 40, head: [50, 84], neck: [66, 88], hip: [118, 88], arm: [[84, 94], [102, 92]], leg: [[140, 56], [166, 64]] },
    to: { carriage: 40, head: [50, 84], neck: [66, 88], hip: [114, 64], arm: [[84, 94], [102, 92]], leg: [[142, 48], [166, 64]] } },
  lyingArms: { prop: 'machine', strap: 'hand',
    from: { carriage: 50, head: [60, 84], neck: [76, 88], hip: [128, 88], arm: [[78, 66], [80, 44]], leg: [[138, 56], [166, 54]] },
    to: { carriage: 34, head: [44, 84], neck: [60, 88], hip: [112, 88], arm: [[80, 86], [102, 84]], leg: [[122, 56], [150, 54]] } },
  hundred: { prop: 'machine', strap: 'hand',
    from: { carriage: 34, head: [46, 68], neck: [60, 78], hip: [112, 88], bend: [82, 94], arm: [[80, 74], [102, 68]], leg: [[136, 66], [160, 44]] },
    to: { carriage: 34, head: [46, 68], neck: [60, 78], hip: [112, 88], bend: [82, 94], arm: [[80, 82], [102, 82]], leg: [[136, 66], [160, 44]] } },
  strapLower: { prop: 'machine', strap: 'foot',
    from: { carriage: 38, head: [48, 84], neck: [64, 88], hip: [116, 88], arm: [[82, 94], [100, 92]], leg: [[120, 58], [122, 26]] },
    to: { carriage: 20, head: [30, 84], neck: [46, 88], hip: [98, 88], arm: [[64, 94], [82, 92]], leg: [[124, 68], [150, 48]] } },
  strapFrog: { prop: 'machine', strap: 'foot',
    from: { carriage: 42, head: [52, 84], neck: [68, 88], hip: [120, 88], arm: [[86, 94], [104, 92]], leg: [[142, 60], [122, 40]] },
    to: { carriage: 20, head: [30, 84], neck: [46, 88], hip: [98, 88], arm: [[64, 94], [82, 92]], leg: [[124, 68], [150, 48]] } },
  strapCircles: { prop: 'machine', strap: 'foot',
    from: { carriage: 30, head: [40, 84], neck: [56, 88], hip: [108, 88], arm: [[74, 94], [92, 92]], leg: [[122, 60], [134, 32]], otherLeg: [[134, 70], [160, 54]] },
    to: { carriage: 24, head: [34, 84], neck: [50, 88], hip: [102, 88], arm: [[68, 94], [86, 92]], leg: [[128, 70], [154, 54]], otherLeg: [[116, 60], [128, 32]] } },
  seatedPull: { prop: 'machineTurned', strap: 'hand',
    from: { carriage: 34, head: [66, 32], neck: [66, 48], hip: [62, 88], arm: [[86, 60], [108, 62]], leg: [[92, 80], [118, 92]] },
    to: { carriage: 48, head: [80, 30], neck: [80, 46], hip: [76, 88], arm: [[70, 66], [82, 84]], leg: [[106, 80], [132, 92]] } },
  hugTree: { prop: 'machine', strap: 'hand',
    from: { carriage: 48, head: [88, 32], neck: [88, 48], hip: [86, 88], arm: [[82, 60], [92, 72]], leg: [[116, 82], [100, 92]] },
    to: { carriage: 36, head: [76, 32], neck: [76, 48], hip: [74, 88], arm: [[98, 52], [120, 54]], leg: [[104, 82], [88, 92]] } },
  mermaid: { prop: 'machine',
    from: { carriage: 56, head: [104, 32], neck: [104, 48], hip: [100, 88], arm: [[136, 56], [166, 66]], otherArm: [[92, 66], [84, 88]], leg: [[72, 90], [96, 94]] },
    to: { carriage: 30, head: [108, 52], neck: [96, 60], hip: [74, 88], bend: [76, 68], arm: [[130, 62], [166, 66]], otherArm: [[108, 34], [132, 30]], leg: [[46, 90], [70, 94]] } },
  scooter: { prop: 'machine',
    from: { carriage: 72, head: [146, 24], neck: [134, 36], hip: [102, 60], arm: [[152, 50], [166, 66]], leg: [[122, 84], [112, 113]], otherLeg: [[104, 88], [82, 94]] },
    to: { carriage: 38, head: [146, 24], neck: [134, 36], hip: [102, 60], arm: [[152, 50], [166, 66]], leg: [[122, 84], [112, 113]], otherLeg: [[76, 78], [48, 94]] } },
  kneeStretch: { prop: 'machine',
    from: { carriage: 68, head: [146, 48], neck: [134, 52], hip: [96, 68], bend: [112, 38], arm: [[152, 58], [166, 66]], leg: [[112, 92], [82, 94]] },
    to: { carriage: 38, head: [138, 46], neck: [126, 50], hip: [80, 62], bend: [100, 36], arm: [[148, 56], [166, 66]], leg: [[82, 92], [52, 94]] } },
  elephant: { prop: 'machine',
    from: { carriage: 60, head: [146, 60], neck: [136, 48], hip: [104, 30], bend: [122, 26], arm: [[152, 56], [166, 66]], leg: [[108, 62], [112, 94]] },
    to: { carriage: 30, head: [140, 62], neck: [130, 50], hip: [96, 32], bend: [114, 28], arm: [[150, 56], [166, 66]], leg: [[90, 64], [82, 94]] } },
  longStretch: { prop: 'machine',
    from: { carriage: 52, head: [164, 30], neck: [150, 38], hip: [108, 62], arm: [[160, 52], [167, 66]], leg: [[86, 78], [64, 94]] },
    to: { carriage: 26, head: [138, 38], neck: [124, 44], hip: [82, 68], arm: [[146, 54], [167, 66]], leg: [[60, 82], [38, 94]] } },
  walk: { prop: 'treadmill',
    from: { head: [92, 14], neck: [92, 30], hip: [90, 66], arm: [[104, 46], [116, 40]], otherArm: [[80, 48], [72, 62]], leg: [[106, 84], [112, 104]], otherLeg: [[86, 86], [68, 100]] },
    to: { head: [92, 14], neck: [92, 30], hip: [90, 66], arm: [[80, 48], [72, 62]], otherArm: [[104, 46], [116, 40]], leg: [[86, 86], [68, 100]], otherLeg: [[106, 84], [112, 104]] } },
} satisfies Record<string, Move>

export type PoseName = keyof typeof MOVES

const limb = (...points: Point[]) => 'M' + points.map((p) => p.join(' ')).join('L')
const back = ({ neck, hip, bend }: Pose) => {
  const [x, y] = bend ?? [(neck[0] + hip[0]) / 2, (neck[1] + hip[1]) / 2]
  return `M${neck.join(' ')}Q${x} ${y} ${hip.join(' ')}`
}

function Props({ prop }: { prop: Prop }) {
  const line = { stroke: '#5f8a55', strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const
  return (
    <>
      {prop === 'mat' && <rect x="8" y="116" width="184" height="7" rx="3.5" fill="#5f8a55" />}
      {prop !== 'mat' && <path d="M10 119H190" stroke="#d9c596" strokeWidth="4" strokeLinecap="round" />}
      {prop === 'chair' && <path d="M66 44V116M66 90H102V116" {...line} />}
      {prop === 'support' && <path d="M130 62V116M130 90H162V116" {...line} />}
      {prop === 'wall' && <path d="M164 0V118" {...line} strokeWidth="8" />}
      {prop === 'machine' && <path d="M8 108H190M16 108V116M182 108V116M176 108L168 70M8 108V72" {...line} />}
      {prop === 'machineTurned' && <path d="M10 108H192M18 108V116M184 108V116M24 108L32 70M192 108V72" {...line} />}
      {prop === 'treadmill' && <path d="M44 112H142L150 40H136" {...line} />}
    </>
  )
}

/** Shows an exercise as a slow, looping drawing. With reduced motion it rests at the end of the movement. */
export function Figure({ pose, seconds = 4, plain = false }: { pose: PoseName; seconds?: number; /** Leaves out the mat, chair or machine. */ plain?: boolean }) {
  const { prop, from, to, strap } = MOVES[pose] as Move
  const still = useReducedMotion()
  const loop = { duration: pose === 'walk' ? 1.3 : seconds, repeat: Infinity, ease: 'easeInOut' as const }
  // A plain path when still, since there is nothing to animate.
  const limbPath = (get: (p: Pose) => string, stroke: string, strokeWidth: number) => {
    const line = { stroke, strokeWidth, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
    return still ? <path d={get(to)} {...line} /> : <motion.path initial={{ d: get(from) }} animate={{ d: [get(from), get(to), get(from)] }} transition={loop} {...line} />
  }
  const pulley: Point = [prop === 'machineTurned' ? 192 : 8, 72]
  const strapEnd = (p: Pose) => (strap === 'foot' ? p.leg[1] : p.arm[1])
  const head = (
    <>
      <circle r="10.5" fill="#d99a72" />
      <path d="M-10.5 1A10.5 10.5 0 018 -7C2 -6 -4 -3 -5 4Z" fill="#2b2320" />
      <circle cx="-10" cy="-4" r="5" fill="#2b2320" />
    </>
  )
  return (
    <svg viewBox="0 -12 200 140" className="h-full w-full" aria-hidden="true">
      {!plain && <Props prop={prop} />}
      {from.carriage !== undefined && limbPath((p) => `M${p.carriage! + 4} 101H${p.carriage! + 84}`, '#8c9690', 8)}
      {strap && limbPath((p) => limb(pulley, strapEnd(p)), '#8c9690', 2.5)}
      {from.otherArm && limbPath((p) => limb(p.neck, ...p.otherArm!), '#c78a63', 8)}
      {from.otherLeg && limbPath((p) => limb(p.hip, ...p.otherLeg!), '#123d2c', 11)}
      {limbPath((p) => limb(p.hip, ...p.leg), '#1d5a41', 11)}
      {limbPath(back, '#df6f12', 17)}
      {limbPath((p) => limb(p.neck, ...p.arm), '#d99a72', 8)}
      {still ? (
        <g transform={`translate(${to.head.join(' ')})`}>{head}</g>
      ) : (
        <motion.g initial={{ x: from.head[0], y: from.head[1] }} animate={{ x: [from.head[0], to.head[0], from.head[0]], y: [from.head[1], to.head[1], from.head[1]] }} transition={loop}>{head}</motion.g>
      )}
    </svg>
  )
}
