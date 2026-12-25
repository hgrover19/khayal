import { useRef, useState, type FormEvent } from 'react'
import { LogoMark } from '../components/Logo'
import { APP_NAME, APP_TAGLINE } from '../../app.config'
import { supabase } from '../lib/sync'

const Frame = ({ children }: { children: React.ReactNode }) => (
  <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-6 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">{children}</main>
)

const Masthead = () => (
  <>
    <LogoMark size={120} />
    <h1 className="mt-5 text-[48px]">{APP_NAME}</h1>
    <p className="text-[21px]">{APP_TAGLINE}</p>
  </>
)

export function SignIn() {
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const data = new FormData(form.current!)
    setBusy(true)
    setProblem('')
    try {
      const { error } = await (await supabase()).auth.signInWithPassword({ email: String(data.get('email')).trim(), password: String(data.get('password')) })
      if (error) setProblem(error.status === 400 ? 'That email and password don’t match. Please try again.' : 'Couldn’t sign in just now. Check the internet and try again.')
    } catch {
      setProblem('Couldn’t sign in just now. Check the internet and try again.')
    }
    setBusy(false)
  }
  return (
    <Frame>
      <Masthead />
      <form ref={form} onSubmit={submit} className="mt-8 grid gap-4">
        <label>Email<input id="email" name="email" type="email" required autoComplete="username" className="field mt-1" /></label>
        <label>Password<input id="password" name="password" type="password" required autoComplete="current-password" className="field mt-1" /></label>
        {problem && <p role="alert" className="font-bold text-[#a3271c]">{problem}</p>}
        <button disabled={busy} className="btn min-h-16 bg-marigold text-[21px] disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="text-soft">You only need to do this once on this phone.</p>
      </form>
    </Frame>
  )
}
