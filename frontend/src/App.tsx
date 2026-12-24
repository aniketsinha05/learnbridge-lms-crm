import { useEffect, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { api, login } from './api'
import type { Lead, Progress, Role } from './api'
import Reports from './Reports'

function Login({ onLogin }: { onLogin: (role: Role) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e: SyntheticEvent) {
    e.preventDefault()
    try {
      onLogin(await login(email, password))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>LearnBridge</h1>
      <input type="email" placeholder="Email" value={email}
        onChange={e => setEmail(e.target.value)} required />
      <input type="password" placeholder="Password" value={password}
        onChange={e => setPassword(e.target.value)} required />
      <button>Log in</button>
      <p role="alert">{error}</p>
    </form>
  )
}

function Leads() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Lead[]>(`/leads?limit=50&offset=${page * 50}`)
      .then(setLeads)
      .catch((err: Error) => setError(err.message))
  }, [page])

  return (
    <>
      <h2>Leads</h2>
      <p role="alert">{error}</p>
      <table>
        <thead>
          <tr><th>ID</th><th>Source</th><th>City</th><th>Occupation</th><th>Converted</th></tr>
        </thead>
        <tbody>
          {leads.map(l => (
            <tr key={l.lead_id}>
              <td>{l.lead_id}</td><td>{l.lead_source}</td><td>{l.city}</td>
              <td>{l.occupation}</td><td>{l.converted ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <button disabled={leads.length < 50} onClick={() => setPage(page + 1)}>Next</button>
    </>
  )
}

function MyProgress() {
  const [rows, setRows] = useState<Progress[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    api<Progress[]>('/me/progress')
      .then(setRows)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <>
      <h2>My courses</h2>
      <p role="alert">{error}</p>
      <table>
        <thead>
          <tr><th>Course</th><th>Result</th><th>Average score</th><th>Clicks</th></tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.enrolment_id}>
              <td>{r.course}</td><td>{r.final_result}</td>
              <td>{r.average_score}</td><td>{r.total_clicks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export default function App() {
  const [role, setRole] = useState(sessionStorage.getItem('role') as Role | null)

  if (!role) return <Login onLogin={setRole} />

  return (
    <main>
      <button onClick={() => { sessionStorage.clear(); setRole(null) }}>Log out</button>
      {role === 'student' ? <MyProgress /> : (
        <>
          <Reports role={role} />
          <Leads />
        </>
      )}
    </main>
  )
}