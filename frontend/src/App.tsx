import { useEffect, useState } from 'react'
import type { Role } from './api'
import { useFetch } from './hooks'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import Login from './pages/Login'
import MyCourses from './pages/MyCourses'
import Reports from './Reports'
import { Courses, FeedbackList, Followups, Students, Users } from './pages/lists'

const NAV: Record<Role, [string, string[]][]> = {
  admin: [['', ['Dashboard']], ['CRM', ['Leads', 'Follow-ups']], ['LMS', ['Courses', 'Students', 'Feedback']], ['Admin', ['Users', 'Reports']]],
  mentor: [['', ['Dashboard']], ['CRM', ['Leads', 'Follow-ups']], ['LMS', ['Courses', 'Students', 'Feedback']], ['', ['Reports']]],
  student: [['LMS', ['My courses']]],
}

function Shell({ role, logout }: { role: Role; logout: () => void }) {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const change = () => setHash(location.hash)
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  const name = useFetch<{ full_name: string }>('/auth/me').data?.full_name ?? ''
  const allowed = NAV[role].flatMap(([, p]) => p)
  const page = allowed.find(p => `#${p.replace(' ', '-')}` === hash) ?? allowed[0]
  const views: Record<string, React.ReactNode> = {
    Dashboard: <Dashboard name={name} />, Leads: <Leads admin={role === 'admin'} />, 'Follow-ups': <Followups />,
    Courses: <Courses />, Students: <Students />, Feedback: <FeedbackList />, Users: <Users />,
    Reports: <Reports role={role} />, 'My courses': <MyCourses />,
  }
  return (
    <div className="app">
      <aside>
        <h2>🎓 LearnBridge</h2>
        {NAV[role].map(([group, pages], i) => <nav key={i}><small>{group}</small>
          {pages.map(p => <a key={p} className={p === page ? 'on' : ''} href={`#${p.replace(' ', '-')}`}>{p}</a>)}</nav>)}
      </aside>
      <div className="body">
        <header><span><b>{name}</b> · {role}</span><button onClick={logout}>Log out</button></header>
        <main>{views[page]}</main>
      </div>
    </div>
  )
}

export default function App() {
  const [role, setRole] = useState(sessionStorage.getItem('role') as Role | null)
  if (!role) return <Login onLogin={setRole} />
  return <Shell role={role} logout={() => { sessionStorage.clear(); location.hash = ''; setRole(null) }} />
}
