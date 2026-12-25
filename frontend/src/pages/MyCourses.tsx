import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { send } from '../api'
import type { Progress } from '../api'
import { useFetch } from '../hooks'
import { Badge, Card, PageHeader, Table } from '../components/ui'

export default function MyCourses() {
  const { data, error } = useFetch<Progress[]>('/me/progress')
  const [message, setMessage] = useState('')
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    try {
      await send('/feedback', 'POST', Object.fromEntries(new FormData(form)))
      setMessage('Feedback sent. Thank you.'); form.reset()
    } catch (err) { setMessage((err as Error).message) }
  }
  return (
    <>
      <PageHeader title="My courses" description="Your results and activity" />
      <Card><Table rows={data} error={error} columns={[['Course', r => <b>{r.course}</b>],
        ['Result', r => <Badge value={r.final_result ?? 'In progress'} />],
        ['Average score', r => r.average_score ?? '–'], ['Clicks', r => r.total_clicks.toLocaleString()]]} /></Card>
      <Card title="Give feedback" pad>
        <p className="notice" role="status">{message}</p>
        <form className="form" onSubmit={submit}>
          <label>Course<select name="enrolment_id">{data?.map(r => <option key={r.enrolment_id} value={r.enrolment_id}>{r.course}</option>)}</select></label>
          <label>Rating<select name="rating">{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} out of 5</option>)}</select></label>
          <label>Comment<input name="comment" maxLength={2000} /></label>
          <button className="primary" disabled={!data?.length}>Send feedback</button>
        </form>
      </Card>
    </>
  )
}
