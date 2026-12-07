export const MARKET_NODES = {
  spawn: { x: 46, y: 90 },
  entrance: { x: 46, y: 77 },
  south: { x: 46, y: 65 },
  southWest: { x: 31, y: 65 },
  southEast: { x: 53, y: 64 },
  west: { x: 30, y: 53 },
  northWest: { x: 31, y: 43 },
  north: { x: 43, y: 41 },
  east: { x: 61, y: 43 },
  eastMarket: { x: 74, y: 43 },
  shopEntrance: { x: 74, y: 54 },
  fruit: { x: 18, y: 44 },
  vegetables: { x: 34, y: 41 },
  orders: { x: 65, y: 42 },
  bakery: { x: 29, y: 70 },
  distribution: { x: 55, y: 70 },
  shop: { x: 83, y: 73 },
  shopSouth: { x: 67, y: 74 },
}

export const MARKET_CONNECTIONS = [
  ['spawn', 'entrance'],
  ['entrance', 'south'],
  ['south', 'southWest'],
  ['southWest', 'west'],
  ['west', 'northWest'],
  ['northWest', 'fruit'],
  ['northWest', 'vegetables'],
  ['vegetables', 'north'],
  ['northWest', 'north'],
  ['north', 'east'],
  ['east', 'orders'],
  ['east', 'eastMarket'],
  ['eastMarket', 'shopEntrance'],
  ['southWest', 'bakery'],
  ['south', 'southEast'],
  ['southEast', 'distribution'],
  ['entrance', 'shopSouth'],
  ['shopSouth', 'shop'],
]

export const MARKET_ENTRANCES = {
  fruit: 'bakery',
  vegetables: 'fruit',
  orders: 'vegetables',
  bakery: 'orders',
  distribution: 'distribution',
  shop: 'shop',
}

export const MARKET_STALL_POSITIONS = {
  fruit: { x: 17, y: 43 },
  vegetables: { x: 16, y: 20 },
  orders: { x: 34.5, y: 19 },
  bakery: { x: 65, y: 20 },
  distribution: { x: 66, y: 45 },
  shop: { x: 83, y: 42 },
}

export const INITIAL_MARKET_NODE = 'spawn'
