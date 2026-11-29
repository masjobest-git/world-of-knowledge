import marketLevel0 from '../assets/world/buildings/market/level-0.webp'
import marketLevel1 from '../assets/world/buildings/market/level-1.webp'
import marketLevel2 from '../assets/world/buildings/market/level-2.webp'
import marketLevel3 from '../assets/world/buildings/market/level-3.webp'

import libraryLevel0 from '../assets/world/buildings/library/level-0.webp'
import libraryLevel1 from '../assets/world/buildings/library/level-1.webp'
import libraryLevel2 from '../assets/world/buildings/library/level-2.webp'
import libraryLevel3 from '../assets/world/buildings/library/level-3.webp'

import gardenLevel0 from '../assets/world/buildings/garden/level-0.webp'
import gardenLevel1 from '../assets/world/buildings/garden/level-1.webp'
import gardenLevel2 from '../assets/world/buildings/garden/level-2.webp'
import gardenLevel3 from '../assets/world/buildings/garden/level-3.webp'

export const BUILDINGS = [
  {
    id: 'market',
    locationName: 'Pijaca',
    name: 'Pijaca',
    subject: 'Matematika',
    description: 'Pomozi trgovcima koristeći svoje znanje matematike.',
    icon: 'coin',
    maxLevel: 3,
    levels: [
      {
        level: 0,
        name: 'Prazna parcela',
        description: 'Mjesto na kojem će nastati tvoja pijaca.',
        image: marketLevel0,
      },
      {
        level: 1,
        name: 'Mala tezga',
        description: 'Prva tezga sa svježim voćem i povrćem.',
        image: marketLevel1,
      },
      {
        level: 2,
        name: 'Seoska pijaca',
        description: 'Razvijena pijaca sa brojnim trgovcima.',
        image: marketLevel2,
      },
      {
        level: 3,
        name: 'Gradska pijaca',
        description: 'Veliki trgovački centar tvog grada.',
        image: marketLevel3,
      },
    ],
  },
  {
    id: 'library',
    locationName: 'Biblioteka',
    name: 'Biblioteka',
    subject: 'Engleski jezik',
    description: 'Otkrij nove riječi i pomozi u obnovi biblioteke.',
    icon: 'book',
    maxLevel: 3,
    levels: [
      {
        level: 0,
        name: 'Stara građevina',
        description: 'Zaboravljena građevina koja čeka obnovu.',
        image: libraryLevel0,
      },
      {
        level: 1,
        name: 'Čitaonica',
        description: 'Malo mjesto za čitanje i učenje.',
        image: libraryLevel1,
      },
      {
        level: 2,
        name: 'Biblioteka',
        description: 'Bogata biblioteka puna novih znanja.',
        image: libraryLevel2,
      },
      {
        level: 3,
        name: 'Palata znanja',
        description: 'Veličanstvena riznica knjiga i znanja.',
        image: libraryLevel3,
      },
    ],
  },
  {
    id: 'garden',
    locationName: 'Bašta',
    name: 'Bašta',
    subject: 'Priroda',
    description: 'Istražuj prirodu i stvori čarobnu baštu.',
    icon: 'star',
    maxLevel: 3,
    levels: [
      {
        level: 0,
        name: 'Prazna bašta',
        description: 'Plodno zemljište koje čeka prve biljke.',
        image: gardenLevel0,
      },
      {
        level: 1,
        name: 'Povrtnjak',
        description: 'Mala bašta sa prvim povrćem.',
        image: gardenLevel1,
      },
      {
        level: 2,
        name: 'Cvjetna bašta',
        description: 'Šarena bašta puna cvijeća i života.',
        image: gardenLevel2,
      },
      {
        level: 3,
        name: 'Botanička bašta',
        description: 'Predivan svijet biljaka, cvijeća i prirode.',
        image: gardenLevel3,
      },
    ],
  },
]

export const INITIAL_BUILDING_LEVELS = {
  market: 0,
  library: 0,
  garden: 0,
}

export function getBuildingLevel(building, level) {
  return building.levels.find((item) => item.level === level)
}
