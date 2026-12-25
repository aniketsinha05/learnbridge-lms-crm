import { useFetch } from '../hooks'
import { Card, Table } from './ui'

type Score = { assessment_id: number; course: string; assessment_type: string | null
  weight: number | null; submitted_day: number | null; score: number | null }

export default function Scores({ path }: { path: string }) {
  const { data, error } = useFetch<Score[]>(path)
  return <Card title="Assessment scores"><Table rows={data} error={error} columns={[
    ['Course', s => s.course], ['Assessment', s => `${s.assessment_type ?? ''} #${s.assessment_id}`],
    ['Weight', s => s.weight == null ? '–' : `${s.weight}%`], ['Submitted on day', s => s.submitted_day ?? '–'],
    ['Score', s => <b>{s.score ?? '–'}</b>]]} /></Card>
}
