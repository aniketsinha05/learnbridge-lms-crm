import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { api, downloadReport } from './api'
import type { Role } from './api'

type UploadResult = {
  added: number
  rejected_count: number
  rejected: { line: number; reason: string }[]
}

function Upload({ kind }: { kind: 'leads' | 'feedback' }) {
  const [message, setMessage] = useState('')
  const [rejected, setRejected] = useState<UploadResult['rejected']>([])

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    setMessage('Uploading...')
    setRejected([])
    try {
      const result = await api<UploadResult>(`/uploads/${kind}`, { method: 'POST', body })
      setMessage(`Added ${result.added}, rejected ${result.rejected_count}`)
      setRejected(result.rejected)
    } catch (err) {
      setMessage((err as Error).message)
    }
    input.value = '' // lets the same file be chosen again
  }

  return (
    <>
      <p><label>Upload {kind} CSV: <input type="file" accept=".csv" onChange={upload} /></label></p>
      <p role="status">{message}</p>
      <ul>
        {rejected.slice(0, 20).map(r => <li key={r.line}>Line {r.line}: {r.reason}</li>)}
      </ul>
      {rejected.length > 20 && <p>Showing the first 20 rejected rows.</p>}
    </>
  )
}

export default function Reports({ role }: { role: Role }) {
  const [error, setError] = useState('')

  return (
    <>
      <h2>Reports and uploads</h2>
      <button onClick={() => downloadReport().catch((err: Error) => setError(err.message))}>
        Download Excel report
      </button>
      <p role="alert">{error}</p>
      {role === 'admin' && (
        <>
          <Upload kind="leads" />
          <Upload kind="feedback" />
        </>
      )}
    </>
  )
}
