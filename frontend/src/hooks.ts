import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

export function useFetch<T>(path: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let live = true
    api<T>(path)
      .then(d => { if (live) { setData(d); setError('') } })
      .catch((e: Error) => { if (live) setError(e.message) })
    return () => { live = false }
  }, [path, version])
  return { data, error, reload: useCallback(() => setVersion(v => v + 1), []) }
}
