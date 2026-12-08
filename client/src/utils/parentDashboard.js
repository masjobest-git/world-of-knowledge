export const PARENT_AREAS = ['market', 'library', 'garden']

export const PARENT_TOPICS = {
  market: [
    'counting',
    'addition',
    'subtraction',
    'multiplication',
    'division',
    'money',
  ],
  library: [
    'alphabet',
    'numbers',
    'colors-shapes',
    'animals',
    'everyday-objects',
    'simple-sentences',
  ],
  garden: ['plants', 'animals', 'water', 'weather', 'seasons', 'ecology'],
}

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

function validTopics(data, areas) {
  if (!data || typeof data !== 'object') return false
  return PARENT_AREAS.every((area) => {
    const topics = data[area]
    if (
      !Array.isArray(topics) ||
      topics.length !== PARENT_TOPICS[area].length ||
      topics.some(
        (topic, index) =>
          topic?.id !== PARENT_TOPICS[area][index] ||
          typeof topic.label !== 'string' ||
          topic.label.length === 0 ||
          !validAnswers(topic.answers),
      )
    )
      return false
    return ['correct', 'incorrect', 'total'].every(
      (key) =>
        topics.reduce((sum, topic) => sum + topic.answers[key], 0) <=
        areas[area].answers[key],
    )
  })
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
  const areaReports = Object.fromEntries(
    PARENT_AREAS.map((id, index) => [id, areas[index]]),
  )
  if (!validTopics(data.topics, areaReports)) invalid()
  const support = data.learningSupport
  if (
    !count(support?.sameQuestionThreshold) ||
    !count(support?.sameTopicThreshold) ||
    !Array.isArray(support.items) ||
    support.items.length > 30 ||
    !support.items.every(
      (item) =>
        PARENT_AREAS.includes(item.area) &&
        typeof item.topic === 'string' &&
        typeof item.questId === 'string' &&
        typeof item.prompt === 'string' &&
        item.prompt.length > 0 &&
        count(item.incorrectCount) &&
        item.incorrectCount > 0 &&
        count(item.topicIncorrectCount) &&
        typeof item.correctAnswer === 'string' &&
        typeof item.lastIncorrectAt === 'string' &&
        Number.isFinite(Date.parse(item.lastIncorrectAt)) &&
        typeof item.recovered === 'boolean' &&
        (item.recoveredAt === null ||
          (typeof item.recoveredAt === 'string' &&
            Number.isFinite(Date.parse(item.recoveredAt)))) &&
        Array.isArray(item.recentAttempts) &&
        item.recentAttempts.length <= 5 &&
        item.recentAttempts.every(
          (attempt) =>
            typeof attempt.answer === 'string' &&
            typeof attempt.isCorrect === 'boolean' &&
            typeof attempt.createdAt === 'string' &&
            Number.isFinite(Date.parse(attempt.createdAt)),
        ),
    )
  )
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
  const areaLabels = {
    market: 'Pijaca',
    library: 'Biblioteka',
    garden: 'Bašta',
  }
  const weakestTopic = PARENT_AREAS.flatMap((area) =>
    report.topics[area].map((topic) => ({ ...topic, area })),
  )
    .filter((topic) => topic.answers.total >= 3 && topic.answers.accuracy < 80)
    .sort(
      (a, b) =>
        a.answers.accuracy - b.answers.accuracy ||
        b.answers.total - a.answers.total,
    )[0]

  if (weakestTopic) {
    return `Predlažemo da ponovite temu „${weakestTopic.label}” u svijetu ${areaLabels[weakestTopic.area]}. Do sada je tačno riješeno ${weakestTopic.answers.correct} od ${weakestTopic.answers.total} provjerenih odgovora.`
  }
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
