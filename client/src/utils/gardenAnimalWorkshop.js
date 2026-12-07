export const ANIMAL_LESSONS = [
  {
    title: 'Gnijezdo na drvetu',
    habitat: 'tree',
    icons: ['frog', 'bird', 'fish'],
  },
  {
    title: 'Život u vodi',
    habitat: 'pond',
    icons: ['fish', 'rabbit', 'squirrel'],
  },
  {
    title: 'Cvjetna livada',
    habitat: 'flowers',
    icons: ['turtle', 'deer', 'bee'],
  },
  {
    title: 'Mali stanovnici livade',
    habitat: 'meadow',
    icons: ['crow', 'snail', 'butterfly'],
  },
  {
    title: 'Čudesna promjena',
    habitat: 'flowers',
    icons: ['butterfly', 'hedgehog', 'dog'],
  },
  { title: 'Obala bare', habitat: 'pond', icons: ['cat', 'hen', 'frog'] },
  {
    title: 'Šumsko drveće',
    habitat: 'tree',
    icons: ['fish', 'squirrel', 'duck'],
  },
  {
    title: 'Šumski rub',
    habitat: 'meadow',
    icons: ['hedgehog', 'rabbit', 'deer'],
  },
  {
    title: 'Susret sa divljom životinjom',
    habitat: 'meadow',
    icons: ['chase', 'touch', 'observe'],
  },
  {
    title: 'Briga o životinjama',
    habitat: 'meadow',
    icons: ['smoke', 'care', 'plastic'],
  },
]

export function getGardenAnimalLesson(quest) {
  const lesson = ANIMAL_LESSONS[quest?.position - 1]
  if (quest?.topic !== 'animals' || !lesson) return null
  return lesson
}
