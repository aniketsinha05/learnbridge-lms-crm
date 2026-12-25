import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { Plus } from 'lucide-react'
import ListPage from '../components/ListPage'
import { Badge, Drawer } from '../components/ui'
import { send } from '../api'
import { useFetch } from '../hooks'

type Lead = { lead_id: number; lead_source: string | null; city: string | null; status: string }
type Course = { course_id: number; code_module: string; code_presentation: string }
const STATUSES = ['new', 'contacted', 'qualified', 'lost']

export default function Leads({ admin }: { admin: boolean }) {
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState<Lead | 'new'>()
  const [message, setMessage] = useState('')
  const [version, setVersion] = useState(0)
  const courses = useFetch<Course[]>('/courses').data
  const lead = open === 'new' ? undefined : open
  const show = (value?: Lead | 'new') => { setMessage(''); setOpen(value) }

  const submit = (path: (d: Record<string, FormDataEntryValue>) => [string, unknown], done: string, close = false) =>
    async (e: SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault()
      const form = e.currentTarget
      try {
        const [url, body] = path(Object.fromEntries(new FormData(form)))
        await send(url, 'POST', body)
        setMessage(done); form.reset(); setVersion(v => v + 1)
        if (close) setOpen(undefined)
      } catch (err) { setMessage((err as Error).message) }
    }

  return (
    <>
      {!open && <p className="notice" role="status">{message}</p>}
      <ListPage<Lead> key={filter + version} title="Leads" description="Track prospects from first contact to enrolment"
        path={`/leads?status=${filter}`}
        actions={<button className="primary" onClick={() => show('new')}><Plus size={16} />Add lead</button>}
        filters={<select aria-label="Status" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All statuses</option>{[...STATUSES, 'converted'].map(s => <option key={s}>{s}</option>)}
        </select>}
        columns={reload => [
          ['ID', l => `#${l.lead_id}`], ['Source', l => <b>{l.lead_source ?? '–'}</b>], ['City', l => l.city ?? '–'],
          ['Status', l => l.status === 'converted' ? <Badge value={l.status} /> :
            <select aria-label={`Status of lead ${l.lead_id}`} className={`badge ${l.status}`} value={l.status}
              onChange={e => send(`/leads/${l.lead_id}`, 'PATCH', { status: e.target.value })
                .then(reload).catch((err: Error) => setMessage(err.message))}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>],
          ['Action', l => <button onClick={() => show(l)}>View</button>],
        ]} />

      {open && <Drawer title={lead ? `Lead #${lead.lead_id}` : 'Add lead'} onClose={() => show()}>
        <p className="notice" role="status">{message}</p>
        {!lead && <form className="form" onSubmit={submit(d => ['/leads', d], 'Lead added', true)}>
          <label>Source<input name="lead_source" required autoFocus /></label>
          <label>City<input name="city" /></label>
          <button className="primary">Add lead</button>
        </form>}
        {lead && <form className="form" onSubmit={submit(d => ['/followups', { ...d, due_date: d.due_date || null, lead_id: lead.lead_id }], 'Follow-up added')}>
          <h3>Schedule a follow-up</h3>
          <label>Note<input name="note" required /></label>
          <label>Due date<input name="due_date" type="date" /></label>
          <button>Add follow-up</button>
        </form>}
        {lead && admin && lead.status !== 'converted' &&
          <form className="form" onSubmit={submit(d => [`/leads/${lead.lead_id}/convert`, d], 'Converted to student', true)}>
            <h3>Convert to student</h3>
            <label>Student name<input name="full_name" required minLength={2} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
            <label>Course<select name="course_id">{courses?.map(c => <option key={c.course_id} value={c.course_id}>{c.code_module} {c.code_presentation}</option>)}</select></label>
            <button className="primary">Convert to student</button>
          </form>}
      </Drawer>}
    </>
  )
}
