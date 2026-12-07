export const DAILY_AREAS = ['market', 'library', 'garden']
export const DAILY_BONUS = 15
export const GUEST_DAILY_KEY = 'wok-guest-daily-v1'

export function localChallengeDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Podgorica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (name) => parts.find((item) => item.type === name).value
  return `${part('year')}-${part('month')}-${part('day')}`
}

function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const date = new Date(`${day}T00:00:00Z`)
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
  )
}

function validAreas(areas) {
  return areas && DAILY_AREAS.every((area) => typeof areas[area] === 'boolean')
}

function previousDay(day) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

export function readDailyStatus(data) {
  if (
    !data ||
    !validDay(data.date) ||
    !validAreas(data.areas) ||
    data.completedCount !==
      DAILY_AREAS.filter((area) => data.areas[area]).length ||
    data.bonusCoins !== DAILY_BONUS ||
    typeof data.claimed !== 'boolean' ||
    !Number.isSafeInteger(data.streak) ||
    data.streak < 0 ||
    !Array.isArray(data.pendingDates) ||
    data.pendingDates.some((day) => !validDay(day) || day > data.date) ||
    new Set(data.pendingDates).size !== data.pendingDates.length ||
    (data.claimed && data.completedCount !== 3) ||
    data.pendingDates.includes(data.date) !==
      (data.completedCount === 3 && !data.claimed)
  )
    throw new Error('Invalid daily challenge status.')
  return data
}

function emptyRecord() {
  return { market: false, library: false, garden: false, claimed: false }
}

function complete(record) {
  return DAILY_AREAS.every((area) => record[area])
}

export function readGuestDaily(storage) {
  const raw = storage.getItem(GUEST_DAILY_KEY)
  if (raw === null) return {}
  const data = JSON.parse(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Invalid guest daily history.')
  for (const [day, record] of Object.entries(data)) {
    if (
      !validDay(day) ||
      !validAreas(record) ||
      typeof record.claimed !== 'boolean' ||
      (record.claimed && !complete(record))
    )
      throw new Error('Invalid guest daily history.')
  }
  return data
}

export function guestDailyStatus(records, day = localChallengeDay()) {
  if (!validDay(day)) throw new Error('Invalid challenge day.')
  const current = records[day] ?? emptyRecord()
  const areas = Object.fromEntries(
    DAILY_AREAS.map((area) => [area, current[area]]),
  )
  const days = new Set(
    Object.keys(records).filter((key) => key <= day && complete(records[key])),
  )
  let cursor = days.has(day) ? day : previousDay(day)
  let streak = 0
  while (days.has(cursor)) {
    streak += 1
    cursor = previousDay(cursor)
  }
  return readDailyStatus({
    date: day,
    areas,
    completedCount: DAILY_AREAS.filter((area) => areas[area]).length,
    bonusCoins: DAILY_BONUS,
    claimed: current.claimed,
    streak,
    pendingDates: [...days].filter((key) => !records[key].claimed).sort(),
  })
}

export function recordGuestDaily(storage, area, day = localChallengeDay()) {
  if (!DAILY_AREAS.includes(area) || !validDay(day))
    throw new Error('Invalid daily activity.')
  const records = readGuestDaily(storage)
  const current = records[day] ?? emptyRecord()
  if (!current[area]) {
    records[day] = { ...current, [area]: true }
    storage.setItem(GUEST_DAILY_KEY, JSON.stringify(records))
  }
  return guestDailyStatus(records, day)
}

export function claimGuestDaily(storage, date, day = localChallengeDay()) {
  if (!validDay(date) || !validDay(day) || date > day)
    throw new Error('Invalid challenge date.')
  const records = readGuestDaily(storage)
  const record = records[date]
  if (!record || !complete(record))
    throw new Error('Daily challenges are incomplete.')
  const awardedCoins = record.claimed ? 0 : DAILY_BONUS
  if (awardedCoins) {
    records[date] = { ...record, claimed: true }
    storage.setItem(GUEST_DAILY_KEY, JSON.stringify(records))
  }
  return { awardedCoins, daily: guestDailyStatus(records, day) }
}

export function withGuestDaily(operation) {
  if (navigator.locks?.request)
    return navigator.locks.request(GUEST_DAILY_KEY, operation)
  return Promise.resolve().then(operation)
}
