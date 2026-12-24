import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import ListPage from '../components/ListPage'
import { Badge, Card } from '../components/ui'
import { send } from '../api'
import { useFetch } from '../hooks'

type Lead = { lead_id: number; lead_source: string | null; city: string | null; status: string }
type Course = { course_id: number; code_module: string; code_presentation: string }
const STATUSES = ['new', 'contacted', 'qualified', 'lost']

export default function Leads({ admin }: { admin: boolean }) {
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<Lead>()
  const [message, setMessage] = useState('')
  const [version, setVersion] = useState(0)
  const courses = useFetch<Course[]>('/courses').data

  const submit = (path: (d: Record<string, FormDataEntryValue>) => [string, unknown], done: string) =>
    async (e: SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault()
      const form = e.currentTarget
      try {
        const [url, body] = path(Object.fromEntries(new FormData(form)))
        await send(url, 'POST', body)
        setMessage(done); form.reset(); setVersion(v => v + 1)
      } catch (err) { setMessage((err as Error).message) }
    }

  return (
    <>
      <p role="status">{message}</p>
      <Card title="Add lead">
        <form className="row" onSubmit={submit(d => ['/leads', d], 'Lead added')}>
          <input name="lead_source" placeholder="Source" required />
          <input name="city" placeholder="City" />
          <button className="primary">Add</button>
        </form>
      </Card>
      {selected && (
        <Card title={`Lead #${selected.lead_id}`}>
          <form className="row" onSubmit={submit(d => ['/followups', { ...d, due_date: d.due_date || null, lead_id: selected.lead_id }], 'Follow-up added')}>
            <input name="note" placeholder="Follow-up note" required /><input name="due_date" type="date" />
            <button>Add follow-up</button>
          </form>
          {admin && selected.status !== 'converted' && (
            <form className="row" onSubmit={submit(d => [`/leads/${selected.lead_id}/convert`, d], 'Converted to student')}>
              <input name="full_name" placeholder="Student name" required minLength={2} />
              <input name="email" type="email" placeholder="Email" required />
              <input name="password" type="password" placeholder="Password" required minLength={8} />
              <select name="course_id">{courses?.map(c => <option key={c.course_id} value={c.course_id}>{c.code_module} {c.code_presentation}</option>)}</select>
              <button className="primary">Convert</button>
            </form>
          )}
          <button onClick={() => setSelected(undefined)}>Close</button>
        </Card>
      )}
      <div className="row">Status:
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All</option>{[...STATUSES, 'converted'].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ListPage<Lead> key={filter + version} title="Leads" path={`/leads?status=${filter}`} columns={reload => [
        ['ID', l => l.lead_id], ['Source', l => l.lead_source], ['City', l => l.city],
        ['Status', l => l.status === 'converted' ? <Badge value={l.status} /> :
          <select value={l.status} onChange={e => send(`/leads/${l.lead_id}`, 'PATCH', { status: e.target.value })
            .then(reload).catch((err: Error) => setMessage(err.message))}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>],
        ['Action', l => <button onClick={() => { setSelected(l); setMessage('') }}>View</button>],
      ]} />
    </>
  )
}
