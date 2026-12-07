const LESSONS = [
  [
    'Čista priroda',
    ['meadow-trash', 'bin', 'river-trash'],
    'meadow-trash',
    'bin',
    'Otpad ide u kantu.',
  ],
  [
    'Koristi ponovo',
    ['bag', 'smoke', 'dirty-water'],
    'bag',
    'bag',
    'Platnena torba služi više puta.',
  ],
  [
    'Kompostiranje',
    ['bottle', 'battery', 'banana'],
    'banana',
    'compost',
    'Biljni ostaci postaju kompost.',
  ],
  [
    'Štedimo energiju',
    ['tap', 'light-off', 'light-on'],
    'light-on',
    'light-off',
    'Gasi nepotrebno svjetlo.',
  ],
  [
    'Čuvamo cvijeće',
    ['flower', 'uproot', 'trample'],
    'flower',
    'clean-meadow',
    'Ostavi cvijeće da raste.',
  ],
  [
    'Čist vazduh',
    ['burn', 'car', 'walk'],
    'car',
    'walk',
    'Hodanje ne stvara izduvne gasove.',
  ],
  [
    'Stare baterije',
    ['compost', 'battery-bin', 'river-trash'],
    'battery',
    'battery-bin',
    'Baterije odlažemo odvojeno.',
  ],
  [
    'Poslije izleta',
    ['bin', 'bury', 'meadow-trash'],
    'meadow-trash',
    'bin',
    'Ostavi livadu čistom.',
  ],
  [
    'Šumski dom',
    ['meadow-trash', 'dry-tree', 'forest'],
    'forest',
    'forest',
    'Šuma je dom mnogim živim bićima.',
  ],
  [
    'Čuvar planete',
    ['broken', 'care', 'meadow-trash'],
    'care',
    'globe',
    'Male radnje čuvaju našu planetu.',
  ],
]

export function getGardenEcologyLesson(quest) {
  if (quest?.topic !== 'ecology' || !Number.isInteger(quest.position))
    return null
  const lesson = LESSONS[quest.position - 1]
  if (!lesson) return null
  const [title, icons, before, after, caption] = lesson
  return { title, icons, before, after, caption }
}

export function readEcologyDrop(value) {
  return typeof value === 'string' && /^[012]$/.test(value)
    ? Number(value)
    : null
}
