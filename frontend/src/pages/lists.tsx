import ListPage from '../components/ListPage'
import { Badge, Card, Table } from '../components/ui'
import { send } from '../api'
import { useFetch } from '../hooks'

type Followup = { followup_id: number; lead_id: number; note: string; due_date: string; status: string }
type User = { user_id: number; full_name: string; email: string; role: string; is_active: boolean }
type Feedback = { enrolment_id: number; rating: number; comment: string }
type Course = { code_module: string; code_presentation: string; length_days: number }

const act = (p: Promise<unknown>, reload: () => void) => p.then(reload).catch((e: Error) => window.alert(e.message))

export const Followups = () => <ListPage<Followup> title="Follow-ups" path="/followups" columns={reload => [
  ['Lead', f => f.lead_id], ['Note', f => f.note], ['Due', f => f.due_date], ['Status', f => <Badge value={f.status} />],
  ['Action', f => f.status === 'pending' &&
    <button onClick={() => act(send(`/followups/${f.followup_id}`, 'PATCH', { status: 'done' }), reload)}>Mark done</button>],
]} />

export const Students = () => <ListPage<User> title="Students" path="/users?role=student" search columns={() => [
  ['ID', u => u.user_id], ['Name', u => u.full_name], ['Email', u => u.email]]} />

export const Users = () => <ListPage<User> title="Users" path="/users" search columns={reload => [
  ['Name', u => u.full_name], ['Email', u => u.email], ['Role', u => u.role],
  ['Access', u => <button onClick={() => act(send(`/users/${u.user_id}`, 'PATCH', { is_active: !u.is_active }), reload)}>
    {u.is_active ? 'Deactivate' : 'Activate'}</button>]]} />

export const FeedbackList = () => <ListPage<Feedback> title="Feedback" path="/feedback" columns={() => [
  ['Enrolment', f => f.enrolment_id], ['Rating', f => '★'.repeat(f.rating)], ['Comment', f => f.comment]]} />

export function Courses() {
  const { data, error } = useFetch<Course[]>('/courses')
  return <><h1>Courses</h1><Card><Table rows={data} error={error} columns={[
    ['Module', c => c.code_module], ['Presentation', c => c.code_presentation], ['Days', c => c.length_days]]} /></Card></>
}
