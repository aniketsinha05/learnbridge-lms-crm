import { useState } from 'react'
import { Plus } from 'lucide-react'
import { send } from '../api'
import FormDrawer from '../components/FormDrawer'
import LeadDetail from '../components/LeadDetail'
import type { Lead } from '../components/LeadDetail'
import ListPage from '../components/ListPage'
import { Badge, Drawer } from '../components/ui'

const STATUSES = ['new', 'contacted', 'qualified', 'lost']

export default function Leads({ admin }: { admin: boolean }) {
  const [filters, setFilters] = useState({ status: '', source: '', converted: '' })
  const [selected, setSelected] = useState<Lead>()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const changed = () => setVersion(v => v + 1)
  const set = (key: string, value: string) => setFilters(f => ({ ...f, [key]: value }))
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()

  return <>
    <p className="error" role="alert">{error}</p>
    <ListPage<Lead> key={query + version} title="Leads" description="Track prospects from first contact to enrolment"
      path={query ? `/leads?${query}` : '/leads'}
      actions={<button className="primary" onClick={() => setAdding(true)}><Plus size={16} />Add lead</button>}
      filters={<>
        <select aria-label="Status" value={filters.status} onChange={e => set('status', e.target.value)}>
          <option value="">All statuses</option>{[...STATUSES, 'converted'].map(s => <option key={s}>{s}</option>)}</select>
        <select aria-label="Converted" value={filters.converted} onChange={e => set('converted', e.target.value)}>
          <option value="">Converted or not</option><option value="true">Converted</option><option value="false">Not converted</option></select>
        <input aria-label="Source" placeholder="Exact source, then Enter" defaultValue={filters.source}
          onKeyDown={e => { if (e.key === 'Enter') set('source', e.currentTarget.value.trim()) }} />
      </>}
      columns={reload => [
        ['ID', l => `#${l.lead_id}`], ['Source', l => <b>{l.lead_source ?? '–'}</b>], ['City', l => l.city ?? '–'],
        ['Status', l => l.status === 'converted' ? <Badge value={l.status} /> :
          <select aria-label={`Status of lead ${l.lead_id}`} value={l.status}
            onChange={e => send(`/leads/${l.lead_id}`, 'PATCH', { status: e.target.value })
              .then(reload).catch((err: Error) => setError(err.message))}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>],
        ['Action', l => <button onClick={() => setSelected(l)}>View</button>]]} />
    {adding && <FormDrawer title="Add lead" onClose={() => setAdding(false)} save={d => send('/leads', 'POST', d).then(changed)}>
      <label>Source<input name="lead_source" required /></label><label>City<input name="city" /></label>
    </FormDrawer>}
    {selected && <Drawer title={`Lead #${selected.lead_id}`} onClose={() => { setSelected(undefined); changed() }}>
      <LeadDetail lead={selected} admin={admin} changed={() => {}} close={() => { setSelected(undefined); changed() }} />
    </Drawer>}
  </>
}
