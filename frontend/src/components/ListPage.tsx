import { useState } from 'react'
import { useFetch } from '../hooks'
import { Card, Table } from './ui'
import type { Column } from './ui'

type Props<T> = { title: string; path: string; columns: (reload: () => void) => Column<T>[]; search?: boolean }

export default function ListPage<T>({ title, path, columns, search }: Props<T>) {
  const [page, setPage] = useState(0)
  const [text, setText] = useState('')
  const query = `${path.includes('?') ? '&' : '?'}limit=50&offset=${page * 50}&search=${encodeURIComponent(text)}`
  const { data, error, reload } = useFetch<T[]>(path + query)
  return (
    <>
      <h1>{title}</h1>
      <Card>
        {search && <div className="row"><input placeholder="Search name or email" value={text}
          onChange={e => { setText(e.target.value); setPage(0) }} /></div>}
        <Table rows={data} error={error} columns={columns(reload)} />
      </Card>
      <div className="row">
        <button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
        <button disabled={(data?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  )
}
