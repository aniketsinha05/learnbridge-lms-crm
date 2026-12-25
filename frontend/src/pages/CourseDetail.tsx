import { useState } from 'react'
import { ArrowLeft, Plus } from 'lucide-react'
import { send } from '../api'
import FormDrawer from '../components/FormDrawer'
import ListPage from '../components/ListPage'
import { Badge, Person } from '../components/ui'
import { useFetch } from '../hooks'

type Enrolment = { enrolment_id: number; user_id: number; mentor_id: number | null; final_result: string | null
  student_name: string; mentor_name: string | null }
type User = { user_id: number; full_name: string; email: string }
export type Course = { course_id: number; code_module: string; code_presentation: string; length_days: number | null }

function EnrolForm({ courseId, onClose }: { courseId: number; onClose: () => void }) {
  const [text, setText] = useState('')
  const students = useFetch<User[]>(`/users?role=student&limit=20&search=${encodeURIComponent(text)}`).data
  return <FormDrawer title="Enrol student" onClose={onClose}
    save={d => send('/enrolments', 'POST', { user_id: Number(d.user_id), course_id: courseId })}>
    <label>Find student<input value={text} onChange={e => setText(e.target.value)} placeholder="Name or email" /></label>
    <label>Student<select name="user_id" required>{students?.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name} ({u.email})</option>)}</select></label>
  </FormDrawer>
}

export default function CourseDetail({ course, admin, back }: { course: Course; admin: boolean; back: () => void }) {
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const mentors = useFetch<User[]>('/users?role=mentor&limit=200').data
  return <>
    <p className="error" role="alert">{error}</p>
    <ListPage<Enrolment> key={version} title={`${course.code_module} ${course.code_presentation}`} description="Enrolled students"
      path={`/courses/${course.course_id}/enrolments`}
      actions={<div className="row"><button onClick={back}><ArrowLeft size={16} />All courses</button>
        {admin && <button className="primary" onClick={() => setAdding(true)}><Plus size={16} />Enrol student</button>}</div>}
      columns={reload => [
        ['Student', e => <Person name={e.student_name} />],
        ['Result', e => <Badge value={e.final_result ?? 'In progress'} />],
        ['Mentor', e => !admin ? e.mentor_name ?? '–' :
          <select aria-label={`Mentor for ${e.student_name}`} value={e.mentor_id ?? ''}
            onChange={ev => send(`/enrolments/${e.enrolment_id}/mentor`, 'PATCH', { mentor_id: Number(ev.target.value) || null })
              .then(reload).catch((err: Error) => setError(err.message))}>
            <option value="">Unassigned</option>
            {mentors?.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
          </select>],
      ]} />
    {adding && <EnrolForm courseId={course.course_id} onClose={() => { setAdding(false); setVersion(v => v + 1) }} />}
  </>
}
