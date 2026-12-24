import type { ReactNode } from 'react'

export const Card = ({ title, children }: { title?: string; children: ReactNode }) =>
  <section className="card">{title && <h3>{title}</h3>}{children}</section>

export const Badge = ({ value }: { value: string }) => <span className={`badge ${value}`}>{value}</span>

export const Progress = ({ label, value }: { label: string; value: number }) =>
  <p>{label} <span className="muted">{Math.round(value)}%</span>
    <span className="bar" style={{ display: 'block' }}><i style={{ width: `${value}%` }} /></span></p>

export type Column<T> = [string, (row: T) => ReactNode]

export function Table<T>({ rows, columns, error }: { rows?: T[]; columns: Column<T>[]; error?: string }) {
  if (error) return <p className="error" role="alert">{error}</p>
  if (!rows) return <p className="muted">Loading…</p>
  if (!rows.length) return <p className="muted">Nothing to show.</p>
  return (
    <table>
      <thead><tr>{columns.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{columns.map(([h, cell]) => <td key={h}>{cell(r)}</td>)}</tr>)}</tbody>
    </table>
  )
}
