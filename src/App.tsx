import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { APP_NAME } from '../app.config'
import { EatIcon, MoveIcon, ProgressIcon, TodayIcon } from './components/Icons'
import { LogoMark } from './components/Logo'
import { Toast } from './components/Toast'
import { toKey } from './lib/dates'
import { isPreview } from './lib/demo'
import { getEntries, readProfile, setWelcomed, wasWelcomed } from './lib/store'
import { claimDevice, deviceOwner, startSync, supabase, syncEnabled, syncNow } from './lib/sync'
import { Eat } from './screens/Eat'
import { Move } from './screens/Move'
import { Progress } from './screens/Progress'
import { Goals } from './screens/Goals'
import { Today } from './screens/Today'
import { Onboarding } from './screens/Onboarding'
import { SignIn } from './screens/Welcome'

const TABS = [
  { id: 'today', label: 'Today', Icon: TodayIcon },
  { id: 'eat', label: 'Eat', Icon: EatIcon },
  { id: 'move', label: 'Move', Icon: MoveIcon },
  { id: 'progress', label: 'Progress', Icon: ProgressIcon },
] as const
export type Tab = (typeof TABS)[number]['id']

/** Moves on to the new day if the app was left open overnight. */
function useToday() {
  const [today, setToday] = useState(() => toKey(new Date()))
  useEffect(() => {
    const check = () => setToday(toKey(new Date()))
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

/** null while we find out. Always signed in when Supabase isn't set up. */
function useSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean | null>(syncEnabled ? null : true)
  useEffect(() => {
    if (!syncEnabled) return
    let stop = () => {}
    let gone = false
    void supabase().then((db) => {
      if (gone) return
      const { data } = db.auth.onAuthStateChange((event, session) => {
        if (session) claimDevice(session.user.id)
        // Opening the app without internet shouldn't ask her to sign in again.
        const offline = event === 'INITIAL_SESSION' && !navigator.onLine && deviceOwner() !== null
        setSignedIn(Boolean(session) || offline)
      })
      stop = () => data.subscription.unsubscribe()
    })
    return () => {
      gone = true
      stop()
    }
  }, [])
  return signedIn
}

function Main() {
  const today = useToday()
  const [tab, setTab] = useState<Tab>('today')
  const [goals, setGoals] = useState(false)
  const [welcome, setWelcome] = useState(() => isPreview || !wasWelcomed() || new URLSearchParams(location.search).has('welcome'))
  const go = (next: Tab) => {
    setTab(next)
    window.scrollTo(0, 0)
  }
  const closeGoals = () => {
    setGoals(false)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-open="goals"]')?.focus({ preventScroll: true }))
  }
  // Adding ?welcome to the address shows it again.
  if (welcome) return <Onboarding today={today} onDone={() => { setWelcomed(true); setWelcome(false); if (location.search) history.replaceState(null, '', location.pathname); go('today') }} />

  return (
    <>
      <div inert={goals} className="md:flex">
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-wheat bg-milk pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:h-dvh md:w-60 md:flex-none md:border-t-0 md:border-r-2 md:bg-cream md:p-5">
          <p className="mb-8 hidden items-center gap-3 font-display text-[28px] font-bold md:flex"><LogoMark size={44} />{APP_NAME}</p>
          <ul className="mx-auto grid max-w-[560px] grid-cols-4 md:grid-cols-1 md:gap-1">
            {TABS.map(({ id, label, Icon }) => (
              <li key={id}>
                <button type="button" onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}
                  className={`flex min-h-[68px] w-full flex-col items-center justify-center text-[15px] md:min-h-14 md:flex-row md:justify-start md:gap-3 md:rounded-full md:px-4 md:text-[18px] ${tab === id ? 'font-bold md:bg-wheat' : 'text-soft'}`}>
                  <span className={`grid h-8 w-14 place-items-center rounded-full md:w-8 ${tab === id ? 'bg-marigold md:bg-transparent' : ''}`}><Icon /></span>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <main className="mx-auto w-full max-w-[1080px] min-w-0 px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+110px)] md:px-10 md:pt-9 md:pb-16">
          {tab === 'today' && <Today today={today} go={go} openGoals={() => setGoals(true)} />}
          {tab === 'eat' && <Eat today={today} />}
          {tab === 'move' && <Move today={today} onLogged={() => go('today')} />}
          {tab === 'progress' && <Progress today={today} />}
          {isPreview && tab !== 'today' && <p className="mt-8 text-[16px] text-soft">This preview is filled with sample data.</p>}
        </main>
      </div>
      <AnimatePresence>{goals && <Goals key="goals" onClose={closeGoals} />}</AnimatePresence>
      <Toast />
    </>
  )
}

/** On a new phone, waits for her account to arrive before showing anything that could overwrite it. */
function Signed() {
  const [state, setState] = useState<'ready' | 'loading' | 'failed'>(() => (!syncEnabled || readProfile(getEntries()).name ? 'ready' : 'loading'))
  useEffect(() => {
    if (state === 'loading') void syncNow().then((ok) => setState(ok ? 'ready' : 'failed'))
  }, [state])
  useEffect(() => (syncEnabled && state === 'ready' ? startSync() : undefined), [state])

  if (state === 'ready') return <Main />
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center" aria-busy={state === 'loading'}>
      <LogoMark size={96} />
      <p className="text-[21px]" role="status">{state === 'loading' ? 'Getting things ready…' : 'Couldn’t load just now. Check the internet and try again.'}</p>
      {state === 'failed' && <button type="button" onClick={() => setState('loading')} className="btn bg-marigold">Try again</button>}
    </main>
  )
}

export function App() {
  const signedIn = useSignedIn()
  return (
    <MotionConfig reducedMotion="user">
      {signedIn === null ? null : signedIn ? <Signed /> : <SignIn />}
    </MotionConfig>
  )
}
