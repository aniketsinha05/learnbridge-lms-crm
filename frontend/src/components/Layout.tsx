import type { ReactNode } from 'react'
import { BookOpen, CalendarCheck, FileSpreadsheet, GraduationCap, LayoutDashboard, LogOut, MessageSquare, ShieldCheck, Target, Users } from 'lucide-react'
import type { Role } from '../api'
import { Person } from './ui'

const ICONS: Record<string, typeof Users> = {
  Dashboard: LayoutDashboard, Leads: Target, 'Follow-ups': CalendarCheck, Courses: BookOpen, Students: GraduationCap,
  Feedback: MessageSquare, Users: ShieldCheck, Reports: FileSpreadsheet, 'My courses': BookOpen, 'My scores': BookOpen,
}

type Props = { nav: [string, string[]][]; page: string; name: string; role: Role; logout: () => void; children: ReactNode }

export default function Layout({ nav, page, name, role, logout, children }: Props) {
  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><GraduationCap />LearnBridge</div>
        {nav.map(([group, pages], i) => <nav key={i}>{group ? <small>{group}</small> : <br />}
          {pages.map(p => {
            const Icon = ICONS[p]
            return <a key={p} className={p === page ? 'on' : ''} aria-current={p === page ? 'page' : undefined}
              href={`#${p.replace(' ', '-')}`}><Icon size={18} />{p}</a>
          })}</nav>)}
      </aside>
      <div className="body">
        <header className="top"><Person name={name || '…'} sub={role} />
          <button onClick={logout}><LogOut size={16} />Log out</button></header>
        <main className="page">{children}</main>
      </div>
    </div>
  )
}
