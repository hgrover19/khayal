import type { Entries } from '../lib/store'
import type { DayLog, SessionKind } from '../lib/types'
import type { PoseName } from '../components/Figure'

export interface Step {
  title: string
  cue: string
  seconds: number
  pose: PoseName
  /** What to change on the machine first. The timer waits until she taps Start. */
  setup?: string
}

export interface Session {
  id: string
  kind: SessionKind
  title: string
  blurb: string
  /** Groups longer lists, from easiest to hardest. */
  level?: string
  steps: Step[]
}

export interface Path {
  kind: SessionKind
  title: string
  blurb: string
  sessions: Session[]
}

const step = (title: string, pose: PoseName, seconds: number, cue: string): Step => ({ title, pose, seconds, cue })

const breathe = step('Breathe', 'breathe', 50, 'Lie on your back, knees bent. Breathe in through the nose, and out slowly.')
const tilt = step('Pelvic tilts', 'tilt', 50, 'Gently press your lower back into the mat, then let it go.')
const bridge = step('Bridge', 'bridge', 60, 'Press your feet down and lift your hips. Lower slowly.')
const folds = step('Knee folds', 'kneeFold', 60, 'Float one knee up, then lower it. Change legs each time.')
const cat = step('Cat and cow', 'catCow', 50, 'On hands and knees, round your back up, then let it soften down.')
const child = step('Child’s pose', 'child', 50, 'Sit back on your heels and rest your forehead down.')
const sideLeg = step('Side leg lifts', 'sideLeg', 70, 'Lie on your side and lift the top leg. Turn over halfway.')

// Spring colours and numbers differ between machines, so these only say light, medium or heavy.
const onMachine = (title: string, pose: PoseName, seconds: number, setup: string, cue: string): Step => ({ title, pose, seconds, setup, cue })
const footwork = onMachine('Footwork', 'footwork', 80, 'Heavy springs. Lie back with your toes on the bar.', 'Press away until your legs are long, then come back even slower.')
const footworkHeels = onMachine('Footwork, heels', 'footwork', 70, 'Heavy springs. Heels on the bar, hip width apart.', 'Press through your heels. Keep your knees in line with your toes.')
const calfRun = onMachine('Running in place', 'calfRun', 60, 'Heavy springs. Toes on the bar, legs long.', 'Lower one heel under the bar while the other knee bends. Keep swapping.')
const machineBridge = onMachine('Bridge', 'machineBridge', 60, 'Heavy springs. Feet on the bar, carriage all the way in.', 'Lift your hips, then lower slowly. Try to keep the carriage still.')
const lyingArms = onMachine('Lying arm pulls', 'lyingArms', 70, 'Light spring. Lie back, a strap in each hand, knees up.', 'Pull your arms down by your sides, then let them float back up.')
const hundred = onMachine('The hundred', 'hundred', 60, 'Medium springs. Lie back, a strap in each hand.', 'Lift your head and pump your arms. Breathe in for five, out for five. Rest your head down any time.')
const strapLower = onMachine('Leg lowers', 'strapLower', 70, 'Medium springs. Lie back with a foot in each strap.', 'Lower long legs, then lift them. Keep your lower back heavy.')
const strapFrog = onMachine('Frog', 'strapFrog', 70, 'Medium springs. Feet in the straps, heels together.', 'Bend your knees wide, then press your legs out long.')
const strapCircles = onMachine('Leg circles', 'strapCircles', 70, 'Medium springs. Feet in the straps, legs long.', 'Draw small, smooth circles. Change direction halfway.')
const seatedPull = onMachine('Seated pull back', 'seatedPull', 60, 'Light spring. Sit tall facing the straps, one in each hand.', 'Pull your arms back past your hips and open your chest.')
const hugTree = onMachine('Hug a tree', 'hugTree', 60, 'Light spring. Sit facing the bar, a strap in each hand, arms wide.', 'Bring your arms round as if hugging a big tree, then open again.')
const mermaid = onMachine('Mermaid', 'mermaid', 80, 'Light spring. Sit sideways with one hand on the bar.', 'Press away and reach your other arm over. Turn round halfway.')
const scooter = onMachine('Scooter', 'scooter', 80, 'Light spring. One foot on the floor, one against the shoulder rest, hands on the bar.', 'Push the carriage back with a flat back. Change legs halfway.')
const kneeStretch = onMachine('Knee stretches', 'kneeStretch', 60, 'Medium springs. Kneel with your hands on the bar, hips off your heels.', 'Push your knees back, then pull them in. Keep your arms straight.')
const elephant = onMachine('Elephant', 'elephant', 60, 'Medium springs. Stand on the carriage, heels down, hands on the bar.', 'Hips high. Push your legs back, then draw them in with your tummy.')
const longStretch = onMachine('Long stretch', 'longStretch', 40, 'Medium springs. Hands on the bar, then step back into a plank.', 'Glide out a little, then back in. Lower your knees any time.')

export const PATHS: Path[] = [
  {
    kind: 'mat', title: 'Back to Pilates',
    blurb: 'Short sessions on the mat, from gentle to stronger.',
    sessions: [
      { id: 'mat-1', kind: 'mat', title: 'Waking up', blurb: 'Soft and slow, all lying down.', steps: [breathe, tilt, bridge, folds, child] },
      { id: 'mat-2', kind: 'mat', title: 'Finding your centre', blurb: 'The same moves, with a little more.', steps: [breathe, tilt, bridge, folds, sideLeg, cat, child] },
      { id: 'mat-3', kind: 'mat', title: 'Feeling strong', blurb: 'Two easy rounds.', steps: [breathe, bridge, folds, sideLeg, cat, bridge, folds, sideLeg, child] },
    ],
  },
  {
    kind: 'machine', title: 'Pilates machine',
    blurb: 'Before the first time, have someone help you check the springs, straps and wheels.',
    sessions: [
      { id: 'machine-1', kind: 'machine', level: 'Gentle', title: 'Hello again', blurb: 'Lying down, small movements.', steps: [footwork, footworkHeels, machineBridge, calfRun, breathe] },
      { id: 'machine-2', kind: 'machine', level: 'Gentle', title: 'Arms and legs', blurb: 'Adds the hand straps.', steps: [footwork, calfRun, lyingArms, machineBridge, mermaid, child] },
      { id: 'machine-3', kind: 'machine', level: 'Steady', title: 'Feet in straps', blurb: 'Long, smooth legs.', steps: [footwork, footworkHeels, machineBridge, strapLower, strapFrog, mermaid, child] },
      { id: 'machine-4', kind: 'machine', level: 'Steady', title: 'Sitting tall', blurb: 'Arms, back and posture.', steps: [footwork, calfRun, lyingArms, seatedPull, hugTree, mermaid, child] },
      { id: 'machine-5', kind: 'machine', level: 'Strong', title: 'Strong middle', blurb: 'Works the tummy and hips.', steps: [footwork, hundred, strapLower, strapCircles, kneeStretch, scooter, mermaid, child] },
      { id: 'machine-6', kind: 'machine', level: 'Strong', title: 'Up on your feet', blurb: 'Standing and kneeling.', steps: [footwork, footworkHeels, seatedPull, hugTree, scooter, elephant, kneeStretch, mermaid, child] },
      { id: 'machine-7', kind: 'machine', level: 'Advanced', title: 'Long and strong', blurb: 'Builds up to a moving plank.', steps: [footwork, hundred, strapCircles, elephant, kneeStretch, longStretch, scooter, mermaid, child] },
      { id: 'machine-8', kind: 'machine', level: 'Advanced', title: 'The full flow', blurb: 'A bit of everything.', steps: [footwork, footworkHeels, calfRun, hundred, strapLower, strapFrog, seatedPull, hugTree, elephant, longStretch, kneeStretch, mermaid, child] },
    ],
  },
  {
    kind: 'stretch', title: 'Stretch',
    blurb: 'For mornings, or after sitting a while.',
    sessions: [
      { id: 'stretch-1', kind: 'stretch', title: 'Five minute stretch', blurb: 'No mat needed for most of it.', steps: [step('Shoulder rolls', 'shoulders', 50, 'Sit tall and roll your shoulders back, slowly.'), step('Side reach', 'sideReach', 60, 'Reach one arm up and over. Change sides each time.'), step('Forward fold', 'forwardFold', 60, 'Legs long, reach towards your feet. Knees can bend.'), cat, child] },
    ],
  },
  {
    kind: 'strength', title: 'Light strength',
    blurb: 'Uses a chair and a wall. Good for bones and knees.',
    sessions: [
      { id: 'strength-1', kind: 'strength', title: 'Chair and wall', blurb: 'Six minutes in ordinary clothes.', steps: [step('Sit to stand', 'sitStand', 60, 'Stand up from a sturdy chair, then sit down slowly.'), step('Wall push-ups', 'wallPush', 60, 'Hands on the wall. Bend your elbows, then press away.'), step('Heel raises', 'heelRaise', 60, 'Hold the chair and rise onto your toes.'), step('Sit to stand', 'sitStand', 60, 'Once more, nice and steady.'), step('Wall push-ups', 'wallPush', 60, 'Keep your body in one long line.'), step('Shoulder rolls', 'shoulders', 50, 'Sit down and loosen up.')] },
    ],
  },
]

export const sessionMinutes = (s: Session) => Math.max(1, Math.round(s.steps.reduce((sum, x) => sum + x.seconds, 0) / 60))

const logged = (entries: Entries) =>
  Object.entries(entries)
    .filter(([key, entry]) => key.startsWith('day:') && entry.value)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([, entry]) => (entry.value as Partial<DayLog>).sessions ?? [])

/** How often she has finished a guided session. */
export const timesDone = (entries: Entries, session: Session) => logged(entries).filter((s) => s.planId === session.id).length

/** Opens on the level she did last. */
export function usualLevel(entries: Entries, path: Path): string | undefined {
  const last = logged(entries).findLast((s) => path.sessions.some((session) => session.id === s.planId))
  return (path.sessions.find((session) => session.id === last?.planId) ?? path.sessions[0]).level
}

/** Starts the clock at the length she did last time. */
export function usualMinutes(entries: Entries, kind: SessionKind): number {
  return logged(entries).findLast((s) => s.kind === kind)?.minutes ?? (kind === 'walk' ? 20 : 10)
}

export const KIND_LABEL: Record<SessionKind, string> = {
  walk: 'Treadmill walk', mat: 'Mat Pilates', machine: 'Pilates machine', stretch: 'Stretch', strength: 'Light strength',
}

/** Each activity with the drawing that stands for it. */
export const ACTIVITIES: { kind: SessionKind; pose: PoseName }[] = [
  { kind: 'walk', pose: 'walk' },
  { kind: 'mat', pose: 'bridge' },
  { kind: 'machine', pose: 'footwork' },
  { kind: 'stretch', pose: 'sideReach' },
  { kind: 'strength', pose: 'sitStand' },
]
