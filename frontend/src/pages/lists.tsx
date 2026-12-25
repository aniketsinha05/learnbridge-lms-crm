import ListPage from '../components/ListPage'
import { Badge, Card, PageHeader, Person, Stars, Table } from '../components/ui'
import { send } from '../api'
import { useFetch } from '../hooks'

type Followup = { followup_id: number; lead_id: number; note: string; due_date: string; status: string }
type User = { user_id: number; full_name: string; email: string; role: string; is_active: boolean }
type Feedback = { enrolment_id: number; rating: number; comment: string }
type Course = { code_module: string; code_presentation: string; length_days: number }

const act = (p: Promise<unknown>, reload: () => void) => p.then(reload).catch((e: Error) => window.alert(e.message))

export const Followups = () => <ListPage<Followup> title="Follow-ups" description="Next actions on your leads" path="/followups" columns={reload => [
  ['Lead', f => `#${f.lead_id}`], ['Note', f => f.note], ['Due', f => f.due_date ?? '–'], ['Status', f => <Badge value={f.status} />],
  ['Action', f => f.status === 'pending' &&
    <button onClick={() => act(send(`/followups/${f.followup_id}`, 'PATCH', { status: 'done' }), reload)}>Mark done</button>],
]} />

export const Students = () => <ListPage<User> title="Students" description="Everyone enrolled on the platform" path="/users?role=student" search columns={() => [
  ['Student', u => <Person name={u.full_name} sub={u.email} />], ['ID', u => `#${u.user_id}`]]} />

export const Users = () => <ListPage<User> title="Users" description="Manage roles and access" path="/users" search columns={reload => [
  ['User', u => <Person name={u.full_name} sub={u.email} />], ['Role', u => <Badge value={u.role} />],
  ['Status', u => <Badge value={u.is_active ? 'Active' : 'Inactive'} />],
  ['Access', u => <button onClick={() => {
    if (u.is_active && !window.confirm(`Deactivate ${u.full_name}?`)) return
    act(send(`/users/${u.user_id}`, 'PATCH', { is_active: !u.is_active }), reload)
  }}>{u.is_active ? 'Deactivate' : 'Activate'}</button>]]} />

export const FeedbackList = () => <ListPage<Feedback> title="Feedback" description="What students say about their courses" path="/feedback" columns={() => [
  ['Enrolment', f => `#${f.enrolment_id}`], ['Rating', f => <Stars value={f.rating} />], ['Comment', f => f.comment || '–']]} />

export function Courses() {
  const { data, error } = useFetch<Course[]>('/courses')
  return <><PageHeader title="Courses" description="Modules and their presentations" /><Card><Table rows={data} error={error} columns={[
    ['Module', c => <b>{c.code_module}</b>], ['Presentation', c => <Badge value={c.code_presentation} />], ['Length', c => `${c.length_days} days`]]} /></Card></>
}
