export const CITY_NODES = {
  spawn: { x: 16, y: 73 },
  bridge: { x: 26, y: 65 },
  bridgeExit: { x: 35, y: 60 },
  fountainWest: { x: 41, y: 54 },
  fountainSouth: { x: 51, y: 58 },
  fountainEast: { x: 62, y: 51 },
  marketPath: { x: 38, y: 44 },
  marketEntrance: { x: 31, y: 48 },
  libraryPath: { x: 72, y: 52 },
  libraryEntrance: { x: 75, y: 49 },
  gardenPath: { x: 46, y: 68 },
  gardenSouth: { x: 57, y: 81 },
  gardenEntrance: { x: 69, y: 81 },
}

export const CITY_CONNECTIONS = [
  ['spawn', 'bridge'],
  ['bridge', 'bridgeExit'],
  ['bridgeExit', 'fountainWest'],
  ['fountainWest', 'fountainSouth'],
  ['fountainSouth', 'fountainEast'],
  ['fountainWest', 'marketPath'],
  ['marketPath', 'marketEntrance'],
  ['fountainEast', 'libraryPath'],
  ['libraryPath', 'libraryEntrance'],
  ['fountainSouth', 'gardenPath'],
  ['gardenPath', 'gardenSouth'],
  ['gardenSouth', 'gardenEntrance'],
]

export const BUILDING_ENTRANCES = {
  market: 'marketEntrance',
  library: 'libraryEntrance',
  garden: 'gardenEntrance',
}

export const INITIAL_PLAYER_NODE = 'spawn'
