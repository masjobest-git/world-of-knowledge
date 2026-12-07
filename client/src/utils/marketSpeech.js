const numbers = [
  'nula',
  'jedan',
  'dva',
  'tri',
  'četiri',
  'pet',
  'šest',
  'sedam',
  'osam',
  'devet',
  'deset',
  'jedanaest',
  'dvanaest',
  'trinaest',
  'četrnaest',
  'petnaest',
  'šesnaest',
  'sedamnaest',
  'osamnaest',
  'devetnaest',
  'dvadeset',
]

const nouns = {
  apple: ['jabuka', 'jabuku', 'jabuke', 'jabuka'],
  carrot: ['šargarepa', 'šargarepu', 'šargarepe', 'šargarepa'],
  pear: ['kruška', 'krušku', 'kruške', 'krušaka'],
  basket: ['korpa', 'korpu', 'korpe', 'korpi'],
  bread: ['hljeb', 'hljeb', 'hljeba', 'hljebova'],
  euro: ['euro', 'euro', 'eura', 'eura'],
}

function numberWord(count) {
  return numbers[count] ?? String(count)
}

function quantity(count, item, object = true) {
  const forms = nouns[item]
  const feminine = ['apple', 'carrot', 'pear', 'basket'].includes(item)
  const word =
    feminine && count === 1
      ? object
        ? 'jednu'
        : 'jedna'
      : feminine && count === 2
        ? 'dvije'
        : numberWord(count)
  const form =
    count === 1
      ? object
        ? forms[1]
        : forms[0]
      : count >= 2 && count <= 4
        ? forms[2]
        : forms[3]
  return `${word} ${form}`
}

function basketContents(count, item) {
  return `U korpi ${count >= 2 && count <= 4 ? 'su' : 'je'} ${quantity(count, item, false)}.`
}

export function marketNarration(activity) {
  const {
    type,
    initialCount,
    requiredCount,
    groups,
    itemsPerGroup,
    totalItems,
    price,
    paid,
  } = activity
  if (type === 'add-items' && initialCount === 0)
    return `Stavi tačno ${quantity(requiredCount, 'apple')} u praznu korpu.`
  if (type === 'add-items')
    return `${basketContents(initialCount, 'carrot')} Dodaj još ${quantity(requiredCount, 'carrot')}. Koliko ih ima ukupno?`
  if (type === 'remove-items')
    return `${basketContents(initialCount, 'pear')} Izdvoji ${quantity(requiredCount, 'pear')} za kupca. Koliko ih ostaje?`
  if (type === 'multiply')
    return `Pripremi ${quantity(groups, 'basket')}. U svaku stavi po ${quantity(itemsPerGroup, 'bread')}. Koliko hljebova ima ukupno?`
  if (type === 'divide')
    return `Podijeli ${quantity(totalItems, 'apple')} ravnomjerno na ${quantity(groups, 'basket')}. Koliko jabuka dobija svaki kupac?`
  if (type === 'payment')
    return `Porudžbina košta ${quantity(price / 100, 'euro')}. Izaberi novac za tačno plaćanje.`
  if (type === 'change')
    return `Porudžbina košta ${quantity(price / 100, 'euro')}. Kupac je dao ${quantity(paid / 100, 'euro')}. Vrati mu tačan kusur.`
  return 'Pažljivo pročitaj i riješi zadatak.'
}

export function marketExplanation(activity) {
  const {
    type,
    initialCount,
    requiredCount,
    groups,
    itemsPerGroup,
    totalItems,
    price,
    paid,
  } = activity
  if (type === 'add-items' && initialCount === 0)
    return `Bravo! ${basketContents(requiredCount, 'apple')} Dobro si prebrojao!`
  if (type === 'add-items')
    return `Bravo! ${numberWord(initialCount)} plus ${numberWord(requiredCount)} jednako je ${numberWord(initialCount + requiredCount)}.`
  if (type === 'remove-items')
    return `Bravo! ${numberWord(initialCount)} minus ${numberWord(requiredCount)} jednako je ${numberWord(initialCount - requiredCount)}.`
  if (type === 'multiply')
    return `Bravo! ${numberWord(groups)} puta ${numberWord(itemsPerGroup)} jednako je ${numberWord(groups * itemsPerGroup)}.`
  if (type === 'divide')
    return `Bravo! ${numberWord(totalItems)} podijeljeno sa ${numberWord(groups)} jednako je ${numberWord(totalItems / groups)}.`
  if (type === 'payment')
    return `Bravo! Platio si tačno ${quantity(price / 100, 'euro')}.`
  if (type === 'change')
    return `Bravo! ${numberWord(paid / 100)} minus ${numberWord(price / 100)} jednako je ${numberWord((paid - price) / 100)}. Kusur iznosi ${quantity((paid - price) / 100, 'euro')}.`
  return 'Bravo! Tačno si riješio zadatak.'
}
