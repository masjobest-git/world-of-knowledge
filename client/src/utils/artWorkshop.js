const COLORS = {
  red: ['crvena', '#e63232'],
  blue: ['plava', '#2879de'],
  green: ['zelena', '#64ad32'],
  yellow: ['žuta', '#ffc824'],
  white: ['bijela', '#fffdf3'],
  black: ['crna', '#262631'],
  pink: ['ružičasta', '#ec77b1'],
}

const SHAPES = {
  circle: 'krug',
  square: 'kvadrat',
  triangle: 'trougao',
  rectangle: 'pravougaonik',
}

export function getArtLesson(activity) {
  const word = activity.options[activity.correctIndex]
  const kind = Object.hasOwn(COLORS, word) ? 'color' : 'shape'
  return {
    kind,
    word,
    translation: kind === 'color' ? COLORS[word][0] : SHAPES[word],
    options: activity.options.map((option) => ({
      word: option,
      shape: kind === 'color' ? 'circle' : option,
      color: kind === 'color' ? COLORS[option][1] : '#35a9d8',
    })),
  }
}

export function isArtSelection(activity, index) {
  return (
    Number.isInteger(index) && index >= 0 && index < activity.options.length
  )
}

export function isArtCreationCorrect(activity, applied) {
  return isArtSelection(activity, applied) && applied === activity.correctIndex
}

export function canCheckArt(activity, applied, selected) {
  return (
    isArtCreationCorrect(activity, applied) &&
    isArtSelection(activity, selected)
  )
}

export function getArtHint(activity, applied) {
  return isArtCreationCorrect(activity, applied) ? null : activity.correctIndex
}
