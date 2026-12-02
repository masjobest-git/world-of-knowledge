import ChoiceActivity from './ChoiceActivity'
import CountingActivity from './CountingActivity'
import MoneyActivity from './MoneyActivity'
import ArithmeticPractice from './ArithmeticPractice'

const ACTIVITY_COMPONENTS = {
  choice: ChoiceActivity,
  'add-items': CountingActivity,
  payment: MoneyActivity,
  change: MoneyActivity,
}

export default function ActivityRenderer({
  activity,
  equation,
  onComplete,
  onValidate,
  pending,
}) {
  if (equation) {
    return (
      <ArithmeticPractice
        activity={activity}
        equation={equation}
        onComplete={onComplete}
        onValidate={onValidate}
        pending={pending}
      />
    )
  }

  const Activity = ACTIVITY_COMPONENTS[activity?.type]

  if (!Activity) {
    return <p role="alert">Ova aktivnost trenutno nije dostupna.</p>
  }

  return (
    <Activity
      activity={activity}
      onComplete={onComplete}
      onValidate={onValidate}
      pending={pending}
    />
  )
}
