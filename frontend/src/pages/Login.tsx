import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { login } from '../api'
import type { Role } from '../api'
import './login.css'

const FEATURES = [
  ['📈', 'Track Leads & Enrolments', 'Manage your prospects and students efficiently.'],
  ['📖', 'Monitor Progress', 'Track learning outcomes and performance.'],
  ['★', 'Gather Feedback', 'Build a better learning experience.'],
]
const Brand = () => <>Learn<span>Bridge</span></>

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
      <section className="hero">
        <h1><Brand /></h1>
        <h2>Learn. Grow. <b>Achieve.</b><br /><span>Together.</span></h2>
        <p>A complete learning and student management platform for a smarter, more connected education journey.</p>
        <ul>
          {FEATURES.map(([icon, title, text]) => (
            <li key={title}><i aria-hidden="true">{icon}</i><div><b>{title}</b><small>{text}</small></div></li>
          ))}
        </ul>
      </section>
      <main className="panel">
        <form onSubmit={submit}>
          <div className="logo">🎓<h3><Brand /></h3></div>
          <h2>Welcome Back!</h2>
          <p className="muted">Sign in to continue to your dashboard</p>
          <label className="field">👤
            <input name="email" type="email" placeholder="Email" autoComplete="username" required />
          </label>
          <div className="field">🔒
            <input name="password" type={show ? 'text' : 'password'} placeholder="Password"
              aria-label="Password" autoComplete="current-password" required />
            <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </div>
          <button className="primary submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign In →'}</button>
          <p className="error" role="alert">{error}</p>
          <p className="muted">🛡 Secure &amp; Trusted</p>
          <p className="tag"><b>🎓 LearnBridge</b> | Education. Simplified.</p>
        </form>
      </main>
    </div>
  )
}
