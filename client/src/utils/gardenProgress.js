import { GARDEN_QUESTS } from '../constants/gardenQuests.js'

export const GARDEN_TOPICS = [
  { id: 'plants', name: 'Biljni svijet', ready: true },
  { id: 'animals', name: 'Životinjski svijet', ready: true },
  { id: 'water', name: 'Svijet vode', ready: true },
  { id: 'weather', name: 'Vrijeme', ready: true },
  { id: 'seasons', name: 'Godišnja doba', ready: true },
  { id: 'ecology', name: 'Zaštita prirode', ready: true },
]

export function readGardenProgress(ids) {
  if (
    !Array.isArray(ids) ||
    ids.length >
      GARDEN_QUESTS.filter((quest) =>
        GARDEN_TOPICS.some((topic) => topic.ready && topic.id === quest.topic),
      ).length ||
    ids.some((id, index) => id !== GARDEN_QUESTS[index].id)
  ) {
    throw new Error('Invalid garden progress.')
  }
  return ids
}

export function getGardenEntry(topic, ids) {
  const group = GARDEN_QUESTS.filter((quest) => quest.topic === topic)
  if (
    !GARDEN_TOPICS.some((item) => item.id === topic && item.ready) ||
    !group.length
  )
    return null
  const firstIndex = GARDEN_QUESTS.indexOf(group[0])
  if (ids.length < firstIndex) return null
  return group.find((quest) => !ids.includes(quest.id)) ?? group[0]
}

export function answerGuestGarden(questId, answer, ids) {
  readGardenProgress(ids)
  const index = GARDEN_QUESTS.findIndex((quest) => quest.id === questId)
  if (
    index < 0 ||
    index > ids.length ||
    !GARDEN_TOPICS.some(
      (topic) => topic.ready && topic.id === GARDEN_QUESTS[index].topic,
    ) ||
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer > 2
  )
    throw new Error('Invalid or locked activity.')
  const correct = GARDEN_QUESTS[index].activity.correctIndex === answer
  const newlyCompleted = correct && index === ids.length
  return {
    correct,
    newlyCompleted,
    completedIds: newlyCompleted ? [...ids, questId] : ids,
  }
}
