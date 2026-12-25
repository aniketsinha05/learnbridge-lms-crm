import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from './api'
import Layout from './components/Layout'
import { useFetch } from './hooks'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import Login from './pages/Login'
import MyCourses from './pages/MyCourses'
import Reports from './Reports'
import { FeedbackList } from './pages/lists'
import Courses from './pages/Courses'
import Followups from './pages/Followups'
import MyScores from './pages/MyScores'
import Students from './pages/Students'
import Users from './pages/Users'

const NAV: Record<Role, [string, string[]][]> = {
  admin: [['', ['Dashboard']], ['CRM', ['Leads', 'Follow-ups']], ['LMS', ['Courses', 'Students', 'Feedback']], ['Admin', ['Users', 'Reports']]],
  mentor: [['', ['Dashboard']], ['CRM', ['Leads', 'Follow-ups']], ['LMS', ['Courses', 'Students', 'Feedback']], ['Insights', ['Reports']]],
  student: [['LMS', ['My courses', 'My scores']]],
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
  const views: Record<string, ReactNode> = {
    Dashboard: <Dashboard name={name} />, Leads: <Leads admin={role === 'admin'} />, 'Follow-ups': <Followups />,
    Courses: <Courses admin={role === 'admin'} />, 'My scores': <MyScores />, Students: <Students />, Feedback: <FeedbackList />, Users: <Users />,
    Reports: <Reports role={role} />, 'My courses': <MyCourses />,
  }
  return <Layout nav={NAV[role]} page={page} name={name} role={role} logout={logout}>{views[page]}</Layout>
}

export default function App() {
  const [role, setRole] = useState(sessionStorage.getItem('role') as Role | null)
  if (!role) return <Login onLogin={setRole} />
  return <Shell role={role} logout={() => { sessionStorage.clear(); location.hash = ''; setRole(null) }} />
}
