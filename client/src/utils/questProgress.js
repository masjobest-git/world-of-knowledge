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

export function isActivityCorrect(activity, count) {
  if (!activity || !Number.isInteger(count) || count < 0) {
    return false
  }

  if (activity.type === 'add-items') {
    return count === activity.initialCount + activity.requiredCount
  }

  if (activity.type === 'remove-items') {
    return count === activity.initialCount - activity.requiredCount
  }

  return false
}
