export const MARKET_STALLS = [
  {
    id: 'fruit',
    name: 'Brojanje',
    npc: 'Milica',
    position: { x: 20, y: 76 },
  },
  {
    id: 'vegetables',
    name: 'Sabiranje',
    npc: 'Petar',
    position: { x: 50, y: 76 },
  },
  {
    id: 'orders',
    name: 'Oduzimanje',
    npc: 'Ana',
    position: { x: 80, y: 76 },
  },
]

const countingTasks = [
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 6],
  [5, 7],
  [6, 8],
  [7, 9],
  [8, 10],
  [9, 11],
  [10, 12],
]

const additionTasks = [
  [1, 1],
  [2, 1],
  [2, 2],
  [2, 3],
  [3, 3],
  [3, 4],
  [4, 4],
  [5, 4],
  [5, 5],
  [6, 5],
]

const subtractionTasks = [
  [2, 1],
  [3, 1],
  [4, 2],
  [5, 2],
  [6, 3],
  [7, 3],
  [8, 4],
  [9, 4],
  [10, 5],
  [12, 6],
]

function createCountingQuests() {
  return countingTasks.map(([requiredCount, availableCount], index) => ({
    id: `counting-${index + 1}`,
    stall: 'fruit',
    topic: 'counting',
    position: index + 1,
    title: `Brojanje ${index + 1}`,
    dialogue: `Stavi tačno ${requiredCount} predmeta u praznu korpu.`,
    activity: {
      type: 'add-items',
      item: 'apple',
      initialCount: 0,
      requiredCount,
      availableCount,
    },
  }))
}

function createAdditionQuests() {
  return additionTasks.map(([initialCount, requiredCount], index) => ({
    id: `addition-${index + 1}`,
    stall: 'vegetables',
    topic: 'addition',
    position: index + 1,
    title: `Sabiranje ${index + 1}`,
    dialogue: `U korpi imaš ${initialCount} predmeta. Dodaj još ${requiredCount}.`,
    activity: {
      type: 'add-items',
      item: 'carrot',
      initialCount,
      requiredCount,
      availableCount: requiredCount + 2,
    },
  }))
}

function createSubtractionQuests() {
  return subtractionTasks.map(([initialCount, requiredCount], index) => ({
    id: `subtraction-${index + 1}`,
    stall: 'orders',
    topic: 'subtraction',
    position: index + 1,
    title: `Oduzimanje ${index + 1}`,
    dialogue: `U korpi imaš ${initialCount} predmeta. Izdvoji ${requiredCount} za kupca.`,
    activity: {
      type: 'remove-items',
      item: 'pear',
      initialCount,
      requiredCount,
      availableCount: 0,
    },
  }))
}

export const MARKET_QUESTS = [
  ...createCountingQuests(),
  ...createAdditionQuests(),
  ...createSubtractionQuests(),
]
