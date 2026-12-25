import Scores from '../components/Scores'
import { PageHeader } from '../components/ui'

export default function MyScores() {
  return <><PageHeader title="My scores" description="Your score for each assessment" /><Scores path="/me/scores" /></>
}
