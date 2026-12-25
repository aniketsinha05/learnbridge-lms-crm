import { BookOpen, GraduationCap, Star, Target, TrendingUp } from 'lucide-react'
import { useFetch } from '../hooks'
import { Card, Empty, PageHeader, Progress, Stars, Table } from '../components/ui'

type Stats = { leads: number; converted: number; students: number; courses: number; rating: number | null
  sources: { source: string; leads: number; converted: number }[] }
type Feedback = { rating: number; comment: string; enrolment_id: number }

export default function Dashboard({ name }: { name: string }) {
  const { data: s, error } = useFetch<Stats>('/stats')
  const feedback = useFetch<Feedback[]>('/feedback?limit=5')
  const rate = (a: number, b: number) => b ? Math.round(100 * a / b) : 0
  const tiles = [
    { label: 'Total leads', value: s?.leads, Icon: Target },
    { label: 'Enrolled students', value: s?.students, Icon: GraduationCap },
    { label: 'Courses', value: s?.courses, Icon: BookOpen },
    { label: 'Average feedback', value: s && (s.rating ? `${s.rating} / 5` : '–'), Icon: Star },
    { label: 'Conversion rate', value: s && `${rate(s.converted, s.leads)}%`, Icon: TrendingUp },
  ]
  return (
    <>
      <PageHeader title={`Welcome back, ${name}`} description="Admissions and learning at a glance" />
      <p className="error" role="alert">{error}</p>
      <div className="grid">{tiles.map(({ label, value, Icon }) =>
        <div className="card pad stat" key={label}><Icon /><b>{value ?? '…'}</b><span className="muted">{label}</span></div>)}</div>
      <div className="grid two">
        <Card title="Conversion rate by source" pad>
          {s?.sources.length === 0 && <Empty text="No leads yet." />}
          {s?.sources.map(x => <Progress key={x.source} label={`${x.source} (${x.leads})`} value={rate(x.converted, x.leads)} />)}
        </Card>
        <Card title="Latest feedback">
          <Table rows={feedback.data} error={feedback.error} columns={[
            ['Rating', f => <Stars value={f.rating} />], ['Comment', f => f.comment || '–']]} />
        </Card>
      </div>
    </>
  )
}
