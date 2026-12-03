export const PARENT_AREAS = ['market', 'library', 'garden']

const count = (value) => Number.isSafeInteger(value) && value >= 0
const validDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(`${value}T00:00:00Z`)
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

export function isChildId(value) {
  return Number.isSafeInteger(value) && value > 0
}

function validChild(child) {
  return (
    isChildId(child?.id) &&
    typeof child.username === 'string' &&
    child.username.length > 0 &&
    child.username.length <= 150
  )
}

export function readParentChildren(data) {
  if (
    !Array.isArray(data?.children) ||
    !data.children.every(validChild) ||
    new Set(data.children.map((child) => child.id)).size !==
      data.children.length
  ) {
    throw new Error('Invalid linked accounts.')
  }
  return data.children.map(({ id, username }) => ({ id, username }))
}

function validAnswers(data) {
  return (
    data &&
    ['correct', 'incorrect', 'total'].every((key) => count(data[key])) &&
    data.total === data.correct + data.incorrect &&
    (data.total === 0
      ? data.accuracy === null
      : typeof data.accuracy === 'number' &&
        Number.isFinite(data.accuracy) &&
        data.accuracy >= 0 &&
        data.accuracy <= 100 &&
        Math.abs(data.accuracy - (data.correct * 100) / data.total) <= 0.051)
  )
}

function validProgress(data) {
  return (
    data &&
    ['completed', 'total', 'workshopsCompleted', 'workshopsTotal'].every(
      (key) => count(data[key]),
    ) &&
    data.total > 0 &&
    data.completed <= data.total &&
    data.workshopsTotal > 0 &&
    data.workshopsCompleted <= data.workshopsTotal
  )
}

export function readParentReport(data, childId) {
  const invalid = () => {
    throw new Error('Invalid learning report.')
  }
  if (
    !validChild(data?.child) ||
    data.child.id !== childId ||
    !validDate(data.date) ||
    !validProgress(data) ||
    !count(data.learningDays) ||
    !validAnswers(data.answers) ||
    data.answers.scope !== 'validated_server_submissions_only'
  )
    invalid()
  if (
    data.answers.total === 0
      ? data.answers.firstRecordedDay !== null
      : !validDate(data.answers.firstRecordedDay) ||
        data.answers.firstRecordedDay > data.date
  )
    invalid()
  const areas = PARENT_AREAS.map((id) => data.areas?.[id])
  if (!areas.every((area) => validProgress(area) && validAnswers(area.answers)))
    invalid()
  for (const key of [
    'completed',
    'total',
    'workshopsCompleted',
    'workshopsTotal',
  ]) {
    if (data[key] !== areas.reduce((sum, area) => sum + area[key], 0)) invalid()
  }
  for (const key of ['correct', 'incorrect', 'total']) {
    if (
      data.answers[key] !==
      areas.reduce((sum, area) => sum + area.answers[key], 0)
    )
      invalid()
  }
  if (
    !Array.isArray(data.week) ||
    data.week.length !== 7 ||
    !data.week.every((day, index) => {
      const expected = new Date(`${data.date}T00:00:00Z`)
      expected.setUTCDate(expected.getUTCDate() + index - 6)
      return (
        day?.date === expected.toISOString().slice(0, 10) &&
        ['newCompletions', 'correct', 'incorrect', 'dailyChallengeAreas'].every(
          (key) => count(day[key]),
        ) &&
        day.dailyChallengeAreas <= 3
      )
    })
  )
    invalid()
  const daily = data.dailyChallenges
  const rewards = data.rewards
  if (
    !count(daily?.completedDays) ||
    !count(daily?.streak) ||
    daily.streak > daily.completedDays ||
    !rewards ||
    !['coins', 'coinsSpent', 'coinsEarned', 'dailyBonusCoins', 'stars'].every(
      (key) => count(rewards[key]),
    ) ||
    rewards.coinsEarned !== rewards.coins + rewards.coinsSpent ||
    rewards.dailyBonusCoins > rewards.coinsEarned
  )
    invalid()
  return data
}

export function formatParentDate(date) {
  const [year, month, day] = date.split('-')
  return `${day}.${month}.${year}.`
}

export function learningSuggestion(report) {
  if (report.completed === 0)
    return 'Za početak istražite sve tri oblasti, tempom koji odgovara djetetu.'
  if (report.completed === report.total)
    return 'Sve oblasti su završene. Ponovite omiljene radionice i uživajte u stečenom znanju.'
  const labels = {
    market: 'matematici',
    library: 'engleskom jeziku',
    garden: 'prirodi',
  }
  const sorted = [...PARENT_AREAS].sort(
    (a, b) =>
      report.areas[a].completed / report.areas[a].total -
      report.areas[b].completed / report.areas[b].total,
  )
  const ratio = (id) => report.areas[id].completed / report.areas[id].total
  if (ratio(sorted[0]) === ratio(sorted[1]))
    return 'Podstaknite raznovrsno učenje u sve tri oblasti, bez žurbe i pritiska.'
  return `Možete zajedno istražiti još radionica u ${labels[sorted[0]]}, oblasti sa najmanje završenih zadataka.`
}
