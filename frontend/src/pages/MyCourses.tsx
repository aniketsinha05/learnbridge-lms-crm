import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { send } from '../api'
import { useFetch } from '../hooks'
import { Card, Table } from '../components/ui'
import type { Progress } from '../api'

export default function MyCourses() {
  const { data, error } = useFetch<Progress[]>('/me/progress')
  const [message, setMessage] = useState('')
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    try {
      await send('/feedback', 'POST', Object.fromEntries(new FormData(form)))
      setMessage('Thanks for your feedback'); form.reset()
    } catch (err) { setMessage((err as Error).message) }
  }
  return (
    <>
      <h1>My courses</h1>
      <Card><Table rows={data} error={error} columns={[['Course', r => r.course], ['Result', r => r.final_result ?? 'In progress'],
        ['Average score', r => r.average_score ?? '–'], ['Clicks', r => r.total_clicks]]} /></Card>
      <Card title="Give feedback">
        <form className="row" onSubmit={submit}>
          <select name="enrolment_id">{data?.map(r => <option key={r.enrolment_id} value={r.enrolment_id}>{r.course}</option>)}</select>
          <select name="rating">{[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}</select>
          <input name="comment" placeholder="Comment" maxLength={2000} />
          <button className="primary">Send</button>
        </form>
        <p role="status">{message}</p>
      </Card>
    </>
  )
}
