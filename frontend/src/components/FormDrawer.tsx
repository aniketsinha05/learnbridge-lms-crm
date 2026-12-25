import { useState } from 'react'
import type { ReactNode, SyntheticEvent } from 'react'
import { Drawer } from './ui'

type Props = { title: string; onClose: () => void; save: (d: Record<string, string>) => Promise<unknown>; children: ReactNode }

export default function FormDrawer({ title, onClose, save, children }: Props) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    try {
      await save(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>)
      onClose()
    } catch (err) { setError((err as Error).message); setBusy(false) }
  }
  return (
    <Drawer title={title} onClose={onClose}>
      <p className="error" role="alert">{error}</p>
      <form className="form" onSubmit={submit}>{children}<button className="primary" disabled={busy}>Save</button></form>
    </Drawer>
  )
}
