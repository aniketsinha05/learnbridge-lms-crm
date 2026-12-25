import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { send } from '../api'
import { useFetch } from '../hooks'
import { Badge } from './ui'

const FIELDS = [['lead_source', 'Source', 60], ['lead_origin', 'Origin', 60], ['city', 'City', 60], ['country', 'Country', 60],
  ['occupation', 'Occupation', 60], ['specialization', 'Specialization', 80], ['lead_quality', 'Quality', 40], ['tags', 'Tags', 100]] as const

export type Lead = { lead_id: number; status: string; total_visits: number | null; time_on_website: number | null }
  & Record<(typeof FIELDS)[number][0], string | null>
type Course = { course_id: number; code_module: string; code_presentation: string }
type Followup = { followup_id: number; note: string; due_date: string | null; status: string }

export default function LeadDetail({ lead, admin, changed, close }: { lead: Lead; admin: boolean; changed: () => void; close: () => void }) {
  const [message, setMessage] = useState('')
  const history = useFetch<Followup[]>(`/followups?lead_id=${lead.lead_id}&limit=200`)
  const courses = useFetch<Course[]>('/courses').data

  const submit = (url: string, method: string, done: string, after: (f: HTMLFormElement) => void) =>
    async (e: SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault()
      const form = e.currentTarget
      const body = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v || null]))
      try {
        await send(url, method, url === '/followups' ? { ...body, lead_id: lead.lead_id } : body)
        setMessage(done); changed(); after(form)
      } catch (err) { setMessage((err as Error).message) }
    }

  return <>
    <p className="notice" role="status">{message}</p>
    <p className="row"><Badge value={lead.status} /><span className="muted">{lead.total_visits ?? 0} visits, {lead.time_on_website ?? 0} seconds on site</span></p><br />
    <form className="form" onSubmit={submit(`/leads/${lead.lead_id}`, 'PATCH', 'Lead saved', () => {})}>
      <h3>Details</h3>
      {FIELDS.map(([name, label, max]) => <label key={name}>{label}<input name={name} maxLength={max} defaultValue={lead[name] ?? ''} /></label>)}
      <button className="primary">Save details</button>
    </form>
    <div className="form">
      <h3>Follow-up history</h3>
      {history.error && <p className="error">{history.error}</p>}
      {history.data?.length === 0 && <p className="muted">No follow-ups yet.</p>}
      {history.data?.map(f => <div key={f.followup_id}><Badge value={f.status} /> {f.note} <span className="muted">{f.due_date}</span></div>)}
    </div>
    <form className="form" onSubmit={submit('/followups', 'POST', 'Follow-up added', f => { f.reset(); history.reload() })}>
      <label>Note<input name="note" required maxLength={2000} /></label>
      <label>Due date<input name="due_date" type="date" /></label>
      <button>Add follow-up</button>
    </form>
    {admin && lead.status !== 'converted' && <form className="form" onSubmit={submit(`/leads/${lead.lead_id}/convert`, 'POST', 'Converted', close)}>
      <h3>Convert to student</h3>
      <label>Student name<input name="full_name" required minLength={2} /></label>
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
      <label>Course<select name="course_id">{courses?.map(c => <option key={c.course_id} value={c.course_id}>{c.code_module} {c.code_presentation}</option>)}</select></label>
      <button className="primary">Convert to student</button>
    </form>}
  </>
}
