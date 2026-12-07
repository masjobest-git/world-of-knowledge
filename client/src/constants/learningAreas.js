import { MARKET_STALLS, MARKET_QUESTS } from './marketQuests.js'
import {
  MARKET_NODES,
  MARKET_CONNECTIONS,
  MARKET_ENTRANCES,
  MARKET_STALL_POSITIONS,
  INITIAL_MARKET_NODE,
} from './marketPaths.js'
import { LIBRARY_STALLS, LIBRARY_QUESTS } from './libraryQuests.js'
import {
  getMarketProgress,
  submitMarketAnswer,
  getLibraryProgress,
  submitLibraryAnswer,
} from '../services/api.js'
import marketPanorama from '../assets/scenes/market/market-world.webp'
import libraryPanorama from '../assets/scenes/library/library-world.webp'

export const LEARNING_AREAS = {
  market: {
    id: 'market',
    title: 'Pijaca',
    backLabel: 'Pijaca',
    stalls: MARKET_STALLS,
    quests: MARKET_QUESTS,
    nodes: MARKET_NODES,
    connections: MARKET_CONNECTIONS,
    entrances: MARKET_ENTRANCES,
    positions: MARKET_STALL_POSITIONS,
    initialNode: INITIAL_MARKET_NODE,
    panorama: marketPanorama,
    mapAlt: 'Čarobna Pijaca Svijeta znanja',
    getProgress: getMarketProgress,
    submitAnswer: submitMarketAnswer,
    walking: 'Idemo do tezge',
    replay: 'Možeš posjetiti i završene tezge.',
    finished:
      'Bravo! Završio si sve oblasti na Pijaci. Odaberi tezgu za vježbanje.',
    victory: 'Pomogao si svim trgovcima!',
    subject: 'matematičkih zadataka',
    returnLabel: 'Vrati se na Pijacu',
  },
  library: {
    id: 'library',
    title: 'Biblioteka',
    backLabel: 'Biblioteka',
    stalls: LIBRARY_STALLS,
    quests: LIBRARY_QUESTS,
    directEntry: true,
    nodes: { spawn: { x: 50, y: 89 } },
    connections: [],
    initialNode: 'spawn',
    panorama: libraryPanorama,
    activityBackground: libraryPanorama,
    mapAlt: 'Biblioteka Svijeta znanja',
    getProgress: getLibraryProgress,
    submitAnswer: submitLibraryAnswer,
    replay: 'Klikni na otvoreni kutak ili ponovi završeni.',
    finished:
      'Bravo! Završio si sve oblasti u Biblioteci. Odaberi kutak za vježbanje.',
    victory: 'Savladao si svih šest kutaka!',
    subject: 'zadataka iz engleskog jezika',
    returnLabel: 'Vrati se u Biblioteku',
  },
}
