import ListPage from '../components/ListPage'
import { Stars } from '../components/ui'

type Feedback = { enrolment_id: number; rating: number; comment: string }

export const FeedbackList = () => <ListPage<Feedback> title="Feedback" description="What students say about their courses" path="/feedback" columns={() => [
  ['Enrolment', f => `#${f.enrolment_id}`], ['Rating', f => <Stars value={f.rating} />], ['Comment', f => f.comment || '–']]} />