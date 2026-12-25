import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { Progress } from '../api'
import ListPage from '../components/ListPage'
import Scores from '../components/Scores'
import { Badge, Card, PageHeader, Person, Table } from '../components/ui'
import { useFetch } from '../hooks'

type Student = { user_id: number; full_name: string; email: string }

function Detail({ student, back }: { student: Student; back: () => void }) {
  const { data, error } = useFetch<Progress[]>(`/students/${student.user_id}/progress`)
  return <>
    <PageHeader title={student.full_name} description={student.email}
      actions={<button onClick={back}><ArrowLeft size={16} />All students</button>} />
    <Card title="Progress"><Table rows={data} error={error} columns={[
      ['Course', r => <b>{r.course}</b>], ['Result', r => <Badge value={r.final_result ?? 'In progress'} />],
      ['Average score', r => r.average_score ?? '–'], ['Clicks', r => r.total_clicks.toLocaleString()]]} /></Card>
    <Scores path={`/students/${student.user_id}/scores`} />
  </>
}

export default function Students() {
  const [student, setStudent] = useState<Student>()
  if (student) return <Detail student={student} back={() => setStudent(undefined)} />
  return <ListPage<Student> title="Students" description="Open a student to see progress and scores" path="/users?role=student" search
    columns={() => [['Student', u => <Person name={u.full_name} sub={u.email} />],
      ['Action', u => <button onClick={() => setStudent(u)}>View</button>]]} />
}
