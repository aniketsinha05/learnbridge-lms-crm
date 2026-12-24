const BASE = import.meta.env.VITE_API_URL

export type Role = 'admin' | 'mentor' | 'student'
export type Lead = {
  lead_id: number; lead_source: string | null; city: string | null
  occupation: string | null; converted: number
}
export type Progress = {
  enrolment_id: number; course: string; final_result: string | null
  average_score: number | null; total_clicks: number
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  const token = sessionStorage.getItem('token')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (typeof options.body === 'string') headers.set('Content-Type', 'application/json')

  const res = await fetch(BASE + path, { ...options, headers })
  if (res.status === 401 && token) {
    sessionStorage.clear()
    location.reload()
  }
  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(typeof error?.detail === 'string' ? error.detail : `Error ${res.status}`)
  }
  return res.json() as Promise<T>
}

export async function login(email: string, password: string) {
  const data = await api<{ access_token: string; role: Role }>('/auth/login', {
    method: 'POST',
    body: new URLSearchParams({ username: email, password }),
  })
  sessionStorage.setItem('token', data.access_token)
  sessionStorage.setItem('role', data.role)
  return data.role
}
export async function downloadReport() {
  const res = await fetch(BASE + '/exports/report', {
    headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` },
  })
  if (!res.ok) throw new Error(`Download failed (${res.status})`)
  const url = URL.createObjectURL(await res.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = 'learnbridge_report.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

export const send = <T = unknown>(path: string, method: string, data: unknown) =>
  api<T>(path, { method, body: JSON.stringify(data) })
