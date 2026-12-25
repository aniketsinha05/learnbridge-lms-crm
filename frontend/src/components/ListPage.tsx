import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useFetch } from '../hooks'
import { Card, PageHeader, Table } from './ui'
import type { Column } from './ui'

type Props<T> = { title: string; description?: string; actions?: ReactNode; filters?: ReactNode
  path: string; columns: (reload: () => void) => Column<T>[]; search?: boolean }

export default function ListPage<T>({ title, description, actions, filters, path, columns, search }: Props<T>) {
  const [page, setPage] = useState(0)
  const [text, setText] = useState('')
  const query = `${path.includes('?') ? '&' : '?'}limit=50&offset=${page * 50}&search=${encodeURIComponent(text)}`
  const { data, error, reload } = useFetch<T[]>(path + query)
  return (
    <>
      <PageHeader title={title} description={description} actions={actions} />
      <Card>
        {(search || filters) && <div className="row toolbar">
          {search && <div className="search"><Search size={16} /><input aria-label="Search" placeholder="Search name or email"
            value={text} onChange={e => { setText(e.target.value); setPage(0) }} /></div>}
          {filters}
        </div>}
        <Table rows={data} error={error} columns={columns(reload)} />
      </Card>
      <div className="pager"><span className="muted">Page {page + 1}</span>
        <button disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft size={16} />Previous</button>
        <button disabled={(data?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Next<ChevronRight size={16} /></button>
      </div>
    </>
  )
}
