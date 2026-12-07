export const MARKET_STALLS = [
  {
    id: 'fruit',
    name: 'Brojanje',
    npc: 'Nikola',
    position: { x: 29, y: 70 },
  },
  {
    id: 'vegetables',
    name: 'Sabiranje',
    npc: 'Milica',
    position: { x: 18, y: 44 },
  },
  {
    id: 'orders',
    name: 'Oduzimanje',
    npc: 'Petar',
    position: { x: 34, y: 41 },
  },
  {
    id: 'bakery',
    name: 'Množenje',
    npc: 'Bodin',
    position: { x: 65, y: 42 },
  },
  {
    id: 'distribution',
    name: 'Dijeljenje',
    npc: 'Jovana',
    position: { x: 55, y: 70 },
  },
  {
    id: 'shop',
    name: 'Kupovina i novac',
    npc: 'Stefan',
    position: { x: 83, y: 73 },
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

const multiplicationTasks = [
  [2, 2],
  [2, 3],
  [3, 2],
  [3, 3],
  [2, 4],
  [4, 2],
  [3, 4],
  [4, 3],
  [4, 4],
  [5, 4],
]

const divisionTasks = [
  [4, 2],
  [6, 2],
  [6, 3],
  [8, 2],
  [9, 3],
  [10, 2],
  [12, 3],
  [12, 4],
  [15, 3],
  [20, 4],
]

const moneyTasks = [
  [100, 0],
  [200, 0],
  [300, 0],
  [500, 0],
  [700, 0],
  [300, 500],
  [400, 1000],
  [600, 1000],
  [800, 1000],
  [1200, 2000],
]

function createCountingQuests() {
  return countingTasks.map(([requiredCount, availableCount], index) => ({
    id: `counting-${index + 1}`,
    stall: 'fruit',
    topic: 'counting',
    position: index + 1,
    title: `Brojanje ${index + 1}`,
    dialogue: `Stavi tačno ${requiredCount} ${requiredCount === 1 ? 'jabuku' : requiredCount <= 4 ? 'jabuke' : 'jabuka'} u praznu korpu.`,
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
    dialogue: `U korpi: ${initialCount} ${initialCount === 1 ? 'šargarepa' : initialCount <= 4 ? 'šargarepe' : 'šargarepa'}. Dodaj još ${requiredCount} ${requiredCount === 1 ? 'šargarepu' : requiredCount <= 4 ? 'šargarepe' : 'šargarepa'}. Koliko ih ima ukupno?`,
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
    dialogue: `U korpi: ${initialCount} ${initialCount <= 4 ? 'kruške' : 'krušaka'}. Izdvoji ${requiredCount} ${requiredCount === 1 ? 'krušku' : requiredCount <= 4 ? 'kruške' : 'krušaka'} za kupca. Koliko ih ostaje?`,
    activity: {
      type: 'remove-items',
      item: 'pear',
      initialCount,
      requiredCount,
      availableCount: 0,
    },
  }))
}

function createMultiplicationQuests() {
  return multiplicationTasks.map(([groups, itemsPerGroup], index) => ({
    id: `multiplication-${index + 1}`,
    stall: 'bakery',
    topic: 'multiplication',
    position: index + 1,
    title: `Množenje ${index + 1}`,
    dialogue: `Pripremi ${groups} ${groups <= 4 ? 'korpe' : 'korpi'}. U svaku stavi po ${itemsPerGroup} hljeba. Koliko hljebova ima ukupno?`,
    activity: {
      type: 'multiply',
      item: 'bread',
      groups,
      itemsPerGroup,
      totalItems: groups * itemsPerGroup,
      availableItems: groups * itemsPerGroup + 2,
    },
  }))
}

function createDivisionQuests() {
  return divisionTasks.map(([totalItems, groups], index) => ({
    id: `division-${index + 1}`,
    stall: 'distribution',
    topic: 'division',
    position: index + 1,
    title: `Dijeljenje ${index + 1}`,
    dialogue: `Podijeli ${totalItems} ${totalItems === 4 ? 'jabuke' : 'jabuka'} ravnomjerno na ${groups} korpe. Koliko jabuka dobija svaki kupac?`,
    activity: {
      type: 'divide',
      item: 'apple',
      groups,
      totalItems,
      availableItems: totalItems,
    },
  }))
}

function createMoneyQuests() {
  return moneyTasks.map(([price, paid], index) => ({
    id: `money-${index + 1}`,
    stall: 'shop',
    topic: 'money',
    position: index + 1,
    title: `Kupovina i novac ${index + 1}`,
    dialogue:
      paid === 0
        ? `Porudžbina košta ${price / 100} ${price === 100 ? 'euro' : 'eura'}. Izaberi novac za tačno plaćanje.`
        : `Porudžbina košta ${price / 100} eura. Kupac je dao ${paid / 100} eura. Vrati mu tačan kusur.`,
    activity: {
      type: paid === 0 ? 'payment' : 'change',
      price,
      paid,
      denominations: [100, 200, 500, 1000, 2000],
    },
  }))
}

export const MARKET_QUESTS = [
  ...createCountingQuests(),
  ...createAdditionQuests(),
  ...createSubtractionQuests(),
  ...createMultiplicationQuests(),
  ...createDivisionQuests(),
  ...createMoneyQuests(),
]
