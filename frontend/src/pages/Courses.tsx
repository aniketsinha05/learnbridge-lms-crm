import { useState } from 'react'
import { Plus } from 'lucide-react'
import { send } from '../api'
import FormDrawer from '../components/FormDrawer'
import { Card, PageHeader, Table } from '../components/ui'
import { useFetch } from '../hooks'
import CourseDetail from './CourseDetail'
import type { Course } from './CourseDetail'

export default function Courses({ admin }: { admin: boolean }) {
  const { data, error, reload } = useFetch<Course[]>('/courses')
  const [selected, setSelected] = useState<Course>()
  const [editing, setEditing] = useState<Course | 'new'>()
  if (selected) return <CourseDetail course={selected} admin={admin} back={() => setSelected(undefined)} />
  const course = editing === 'new' ? undefined : editing
  return <>
    <PageHeader title="Courses" description="Modules and their presentations"
      actions={admin && <button className="primary" onClick={() => setEditing('new')}><Plus size={16} />Add course</button>} />
    <Card><Table rows={data} error={error} columns={[
      ['Module', c => <b>{c.code_module}</b>], ['Presentation', c => c.code_presentation], ['Days', c => c.length_days ?? '–'],
      ['Actions', c => <div className="row"><button onClick={() => setSelected(c)}>Students</button>
        {admin && <button onClick={() => setEditing(c)}>Edit</button>}</div>]]} /></Card>
    {editing && <FormDrawer title={course ? 'Edit course' : 'Add course'} onClose={() => setEditing(undefined)}
      save={d => send(course ? `/courses/${course.course_id}` : '/courses', course ? 'PATCH' : 'POST',
        { ...d, length_days: Number(d.length_days) || null }).then(reload)}>
      <label>Module<input name="code_module" required maxLength={10} defaultValue={course?.code_module} /></label>
      <label>Presentation<input name="code_presentation" required maxLength={10} defaultValue={course?.code_presentation} /></label>
      <label>Length in days<input name="length_days" type="number" min={1} defaultValue={course?.length_days ?? ''} /></label>
    </FormDrawer>}
  </>
}
