export function getCurrentQuest(quests, completedIds = []) {
  return quests.find((quest) => !completedIds.includes(quest.id)) ?? null
}

export function completeQuest(quests, questId, completedIds = []) {
  const currentQuest = getCurrentQuest(quests, completedIds)

  if (!currentQuest || currentQuest.id !== questId) {
    return completedIds
  }

  return [...completedIds, questId]
}

export function getStallProgress(quests, stallId, completedIds = []) {
  const stallQuests = quests.filter((quest) => quest.stall === stallId)

  const completed = stallQuests.filter((quest) =>
    completedIds.includes(quest.id),
  ).length

  return {
    completed,
    total: stallQuests.length,
    isCompleted: stallQuests.length > 0 && completed === stallQuests.length,
  }
}

export function isStallUnlocked(quests, stallId, completedIds = []) {
  const firstIndex = quests.findIndex((quest) => quest.stall === stallId)

  if (firstIndex === -1) {
    return false
  }

  return quests
    .slice(0, firstIndex)
    .every((quest) => completedIds.includes(quest.id))
}

export function getStallEntryQuest(quests, stallId, completedIds = []) {
  if (!isStallUnlocked(quests, stallId, completedIds)) {
    return null
  }

  const stallQuests = quests.filter((quest) => quest.stall === stallId)

  return (
    stallQuests.find((quest) => !completedIds.includes(quest.id)) ??
    stallQuests[0] ??
    null
  )
}

export function getNextReplayQuest(quests, questId, completedIds = []) {
  const index = quests.findIndex((quest) => quest.id === questId)
  const current = quests[index]
  const next = quests[index + 1]

  if (
    !current ||
    !completedIds.includes(current.id) ||
    !next ||
    next.stall !== current.stall ||
    !completedIds.includes(next.id)
  ) {
    return null
  }

  return next
}

export function isGroupingCorrect(activity, answer) {
  if (
    !Array.isArray(answer?.groups) ||
    answer.groups.length !== activity.groups ||
    !answer.groups.every((count) => Number.isInteger(count) && count >= 0)
  ) {
    return false
  }

  const total = answer.groups.reduce((sum, count) => sum + count, 0)

  if (activity.type === 'multiply') {
    return (
      answer.groups.every((count) => count === activity.itemsPerGroup) &&
      answer.result === activity.totalItems
    )
  }

  if (activity.type === 'divide') {
    return (
      activity.groups > 0 &&
      total === activity.totalItems &&
      answer.groups.every(
        (count) => count === activity.totalItems / activity.groups,
      ) &&
      answer.result === activity.totalItems / activity.groups
    )
  }

  return false
}

export function isMoneyCorrect(activity, amount) {
  if (!Number.isInteger(amount) || amount < 0) {
    return false
  }

  if (activity.type === 'payment') {
    return amount === activity.price
  }

  if (activity.type === 'change') {
    return amount === activity.paid - activity.price
  }

  return false
}

export function isActivityCorrect(activity, answer) {
  if (activity?.type === 'spelling') {
    return typeof answer === 'string' && answer === activity.word
  }

  if (!activity) {
    return false
  }

  if (activity.type === 'multiply' || activity.type === 'divide') {
    return isGroupingCorrect(activity, answer)
  }

  if (activity.type === 'payment' || activity.type === 'change') {
    return isMoneyCorrect(activity, answer)
  }

  if (!Number.isInteger(answer) || answer < 0) {
    return false
  }

  if (activity.type === 'choice') {
    return (
      Array.isArray(activity.options) &&
      answer < activity.options.length &&
      answer === activity.correctIndex
    )
  }

  if (activity.type === 'add-items') {
    return answer === activity.initialCount + activity.requiredCount
  }

  if (activity.type === 'remove-items') {
    return answer === activity.initialCount - activity.requiredCount
  }

  return false
}
