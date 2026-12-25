import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { BookOpen, Eye, EyeOff, GraduationCap, MessageSquare, TrendingUp } from 'lucide-react'
import { login } from '../api'
import type { Role } from '../api'
import './login.css'

const FEATURES = [
  { Icon: TrendingUp, title: 'Track leads and enrolments', text: 'Manage prospects and students in one place.' },
  { Icon: BookOpen, title: 'Monitor progress', text: 'Follow learning outcomes and performance.' },
  { Icon: MessageSquare, title: 'Gather feedback', text: 'Build a better learning experience.' },
]

export default function Login({ onLogin }: { onLogin: (r: Role) => void }) {
  const [error, setError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      onLogin(await login(String(d.get('email')), String(d.get('password'))))
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="signin">
      <section className="intro">
        <div className="brand"><GraduationCap />LearnBridge</div>
        <h2>One place for admissions and learning</h2>
        <ul>{FEATURES.map(({ Icon, title, text }) => <li key={title}><Icon /><div><b>{title}</b>{text}</div></li>)}</ul>
      </section>
      <main className="panel">
        <form onSubmit={submit}>
          <div className="head"><h1>Sign in</h1><p>Continue to your LearnBridge dashboard</p></div>
          <p className="error" role="alert">{error}</p>
          <div className="form">
            <label>Email<input name="email" type="email" autoComplete="username" required /></label>
            <label htmlFor="password">Password</label>
            <div className="password">
              <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
            <button type="submit" className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </div>
        </form>
      </main>
    </div>
  )
}
