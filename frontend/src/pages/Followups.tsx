import { useState } from 'react'
import { send } from '../api'
import ListPage from '../components/ListPage'
import { Badge } from '../components/ui'

type Followup = { followup_id: number; lead_id: number; note: string; due_date: string | null; status: string }

export default function Followups() {
  const [status, setStatus] = useState('')
  return <ListPage<Followup> key={status} title="Follow-ups" description="Next actions on your leads"
    path={status ? `/followups?status=${status}` : '/followups'}
    filters={<select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}>
      <option value="">All statuses</option><option value="pending">Pending</option><option value="done">Done</option></select>}
    columns={reload => [
      ['Lead', f => `#${f.lead_id}`], ['Note', f => f.note], ['Due', f => f.due_date ?? '–'], ['Status', f => <Badge value={f.status} />],
      ['Action', f => f.status === 'pending' && <button onClick={() => send(`/followups/${f.followup_id}`, 'PATCH', { status: 'done' })
        .then(reload).catch((e: Error) => window.alert(e.message))}>Mark done</button>]]} />
}
