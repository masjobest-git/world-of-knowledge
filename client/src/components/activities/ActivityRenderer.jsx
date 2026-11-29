import CountingActivity from './CountingActivity'
import GroupingActivity from './GroupingActivity'
import MoneyActivity from './MoneyActivity'

const ACTIVITY_COMPONENTS = {
  'add-items': CountingActivity,
  'remove-items': CountingActivity,
  multiply: GroupingActivity,
  divide: GroupingActivity,
  payment: MoneyActivity,
  change: MoneyActivity,
}

export default function ActivityRenderer({ activity, onComplete }) {
  const Activity = ACTIVITY_COMPONENTS[activity?.type]

  if (!Activity) {
    return <p role="alert">Ova aktivnost trenutno nije dostupna.</p>
  }

  return <Activity activity={activity} onComplete={onComplete} />
}
