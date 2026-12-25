import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Inbox, X } from 'lucide-react'

export const PageHeader = ({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) =>
  <div className="head"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions}</div>

export const Card = ({ title, action, pad, children }: { title?: string; action?: ReactNode; pad?: boolean; children: ReactNode }) =>
  <section className="card">{title && <header><h3>{title}</h3>{action}</header>}<div className={pad ? 'pad' : 'scroll'}>{children}</div></section>

export const Badge = ({ value }: { value: string }) => <span className={`badge ${value.toLowerCase()}`}>{value}</span>

export const Person = ({ name, sub }: { name: string; sub?: string }) =>
  <div className="person"><span className="avatar" aria-hidden="true">{name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
    <div><b>{name}</b>{sub && <div className="muted">{sub}</div>}</div></div>

export const Stars = ({ value }: { value: number }) =>
  <span className="stars" role="img" aria-label={`${value} out of 5`}>{'★'.repeat(value)}{'☆'.repeat(Math.max(0, 5 - value))}</span>

export const Empty = ({ text }: { text: string }) => <div className="empty"><Inbox size={28} />{text}</div>

export const Progress = ({ label, value }: { label: string; value: number }) =>
  <div><div className="between"><span>{label}</span><b>{Math.round(value)}%</b></div>
    <span className="bar"><i style={{ width: `${value}%` }} /></span></div>

export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="head"><h1>{title}</h1><button onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        {children}
      </div>
    </div>
  )
}

export type Column<T> = [string, (row: T) => ReactNode]

export function Table<T>({ rows, columns, error }: { rows?: T[]; columns: Column<T>[]; error?: string }) {
  if (error) return <div className="pad"><p className="error" role="alert">{error}</p></div>
  if (!rows) return <div className="empty">Loading…</div>
  if (!rows.length) return <Empty text="Nothing to show yet." />
  return (
    <table>
      <thead><tr>{columns.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{columns.map(([h, cell]) => <td key={h}>{cell(r)}</td>)}</tr>)}</tbody>
    </table>
  )
}
