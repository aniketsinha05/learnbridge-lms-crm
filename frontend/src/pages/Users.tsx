import { useState } from 'react'
import { Plus } from 'lucide-react'
import { send } from '../api'
import FormDrawer from '../components/FormDrawer'
import ListPage from '../components/ListPage'
import { Badge, Person } from '../components/ui'

type User = { user_id: number; full_name: string; email: string; role: string; is_active: boolean }

export default function Users() {
  const [editing, setEditing] = useState<User | 'new'>()
  const [version, setVersion] = useState(0)
  const user = editing === 'new' ? undefined : editing
  const save = async ({ password, ...d }: Record<string, string>) => {
    await send(user ? `/users/${user.user_id}` : '/users', user ? 'PATCH' : 'POST', password ? { ...d, password } : d)
    setVersion(v => v + 1)
  }
  return <>
    <ListPage<User> key={version} title="Users" description="Manage accounts and access" path="/users" search
      actions={<button className="primary" onClick={() => setEditing('new')}><Plus size={16} />Add user</button>}
      columns={reload => [
        ['User', u => <Person name={u.full_name} sub={u.email} />], ['Role', u => <Badge value={u.role} />],
        ['Status', u => <Badge value={u.is_active ? 'Active' : 'Inactive'} />],
        ['Actions', u => <div className="row"><button onClick={() => setEditing(u)}>Edit</button>
          <button onClick={() => {
            if (u.is_active && !window.confirm(`Deactivate ${u.full_name}?`)) return
            send(`/users/${u.user_id}`, 'PATCH', { is_active: !u.is_active }).then(reload).catch((e: Error) => window.alert(e.message))
          }}>{u.is_active ? 'Deactivate' : 'Activate'}</button></div>]]} />
    {editing && <FormDrawer title={user ? 'Edit user' : 'Add user'} onClose={() => setEditing(undefined)} save={save}>
      <label>Full name<input name="full_name" required minLength={2} maxLength={120} defaultValue={user?.full_name} /></label>
      <label>Email<input name="email" type="email" required defaultValue={user?.email} /></label>
      <label>{user ? 'New password (leave blank to keep)' : 'Password'}
        <input name="password" type="password" required={!user} minLength={8} maxLength={72} autoComplete="new-password" /></label>
      {!user && <label>Role<select name="role" defaultValue="student"><option>student</option><option>mentor</option><option>admin</option></select></label>}
    </FormDrawer>}
  </>
}
