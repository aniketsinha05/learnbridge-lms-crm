import { useFetch } from '../hooks'
import { Card, Progress, Table } from '../components/ui'

type Stats = { leads: number; converted: number; students: number; courses: number; rating: number | null
  sources: { source: string; leads: number; converted: number }[] }
type Feedback = { rating: number; comment: string; enrolment_id: number }

export default function Dashboard({ name }: { name: string }) {
  const { data: s, error } = useFetch<Stats>('/stats')
  const feedback = useFetch<Feedback[]>('/feedback?limit=5')
  const rate = (a: number, b: number) => b ? Math.round(100 * a / b) : 0
  const tiles = s && [['Total leads', s.leads], ['Enrolled students', s.students], ['Courses', s.courses],
    ['Average feedback', s.rating ? `${s.rating} / 5` : '–'], ['Conversion rate', `${rate(s.converted, s.leads)}%`]]
  return (
    <>
      <h1>Welcome back, {name}!</h1>
      {error && <p className="error">{error}</p>}
      <div className="grid">{tiles?.map(([l, v]) => <div className="card stat" key={l}><b>{v}</b>{l}</div>)}</div>
      <div className="grid">
        <Card title="Conversion rate by source">
          {s?.sources.map(x => <Progress key={x.source} label={`${x.source} (${x.leads})`} value={rate(x.converted, x.leads)} />)}
        </Card>
        <Card title="Latest feedback">
          <Table rows={feedback.data} error={feedback.error} columns={[
            ['Rating', f => '★'.repeat(f.rating)], ['Comment', f => f.comment]]} />
        </Card>
      </div>
    </>
  )
}
