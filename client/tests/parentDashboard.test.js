import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PARENT_TOPICS,
  readParentChildren,
  readParentReport,
  learningSuggestion,
  formatParentDate,
} from '../src/utils/parentDashboard.js'
import { getParentChildren, getParentProgress } from '../src/services/api.js'

function emptyReport() {
  const answers = { correct: 0, incorrect: 0, total: 0, accuracy: null }
  const areas = Object.fromEntries(
    ['market', 'library', 'garden'].map((id) => [
      id,
      {
        completed: 0,
        total: 60,
        workshopsCompleted: 0,
        workshopsTotal: 6,
        answers: { ...answers },
      },
    ]),
  )

  return {
    child: { id: 7, username: 'demo-child' },
    date: '2026-12-03',
    completed: 0,
    total: 180,
    workshopsCompleted: 0,
    workshopsTotal: 18,
    learningDays: 0,
    learningSupport: {
      sameQuestionThreshold: 3,
      sameTopicThreshold: 5,
      items: [],
    },
    areas,
    topics: Object.fromEntries(
      Object.entries(PARENT_TOPICS).map(([area, ids]) => [
        area,
        ids.map((id) => ({
          id,
          label: id,
          answers: { ...answers },
        })),
      ]),
    ),
    answers: {
      ...answers,
      firstRecordedDay: null,
      scope: 'validated_server_submissions_only',
    },
    week: [
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ].map((date) => ({
      date,
      newCompletions: 0,
      correct: 0,
      incorrect: 0,
      dailyChallengeAreas: 0,
    })),
    dailyChallenges: { completedDays: 0, streak: 0 },
    rewards: {
      coins: 0,
      coinsSpent: 0,
      coinsEarned: 0,
      dailyBonusCoins: 0,
      stars: 0,
    },
  }
}

test('parent list accepts only valid unique linked accounts and ignores extra fields', () => {
  assert.deepEqual(
    readParentChildren({
      children: [{ id: 7, username: 'child', extra: 'ignored' }],
    }),
    [{ id: 7, username: 'child' }],
  )
  assert.deepEqual(readParentChildren({ children: [] }), [])

  for (const children of [
    [{ id: 0, username: 'x' }],
    [{ id: '7', username: 'x' }],
    [{ id: 7, username: '' }],
    [
      { id: 7, username: 'a' },
      { id: 7, username: 'b' },
    ],
  ]) {
    assert.throws(() => readParentChildren({ children }))
  }
})

test('parent report preserves real zero progress and unknown accuracy', () => {
  const report = emptyReport()
  assert.deepEqual(readParentReport(report, 7), report)
  assert.equal(report.answers.accuracy, null)
  assert.match(learningSuggestion(report), /sve tri oblasti/)
  assert.equal(formatParentDate(report.date), '03.12.2026.')
})

test('historical completions do not fabricate answer statistics', () => {
  const report = emptyReport()
  report.completed = 10
  report.workshopsCompleted = 1
  report.areas.market.completed = 10
  report.areas.market.workshopsCompleted = 1
  report.week[6].newCompletions = 10
  report.learningDays = 1
  assert.equal(readParentReport(report, 7).answers.accuracy, null)
})

test('older area-only answer records remain valid without topic history', () => {
  const report = emptyReport()
  const answers = { correct: 2, incorrect: 1, total: 3, accuracy: 66.7 }
  Object.assign(report.answers, answers, { firstRecordedDay: '2026-12-03' })
  Object.assign(report.areas.market.answers, answers)
  assert.equal(readParentReport(report, 7).answers.accuracy, 66.7)
  assert.equal(report.topics.market[0].answers.total, 0)
})

test('recorded accuracy includes only validated submissions', () => {
  const report = emptyReport()
  const answers = { correct: 2, incorrect: 1, total: 3, accuracy: 66.7 }
  Object.assign(report.answers, answers, { firstRecordedDay: '2026-12-03' })
  Object.assign(report.areas.market.answers, answers)
  report.topics.market[0].answers = { ...answers }
  report.week[6].correct = 2
  report.week[6].incorrect = 1
  assert.equal(readParentReport(report, 7).answers.accuracy, 66.7)
  report.answers.accuracy = 100
  assert.throws(() => readParentReport(report, 7))
})

test('report rejects a response for a different child and inconsistent progress', () => {
  assert.throws(() => readParentReport(emptyReport(), 8))
  const report = emptyReport()
  report.areas.garden.completed = 61
  assert.throws(() => readParentReport(report, 7))
  report.areas.garden.completed = 1
  assert.throws(() => readParentReport(report, 7))
})

test('report rejects incomplete week, invalid date, and impossible rewards', () => {
  for (const change of [
    (r) => r.week.pop(),
    (r) => {
      r.date = '2026-02-30'
    },
    (r) => {
      r.week[0].dailyChallengeAreas = 4
    },
    (r) => {
      r.rewards.coinsEarned = 15
    },
    (r) => {
      r.dailyChallenges.streak = 2
    },
  ]) {
    const report = emptyReport()
    change(report)
    assert.throws(() => readParentReport(report, 7))
  }
})

test('learning suggestions prioritize topics with repeated incorrect answers', () => {
  const report = emptyReport()
  report.completed = 40
  report.areas.market.completed = 20
  report.areas.library.completed = 19
  report.areas.garden.completed = 1
  assert.match(learningSuggestion(report), /prirodi/)

  report.topics.garden[0].answers = {
    correct: 1,
    incorrect: 3,
    total: 4,
    accuracy: 25,
  }
  assert.match(learningSuggestion(report), /plants/)

  report.completed = report.total
  report.topics.garden[0].answers = {
    correct: 0,
    incorrect: 0,
    total: 0,
    accuracy: null,
  }
  assert.match(learningSuggestion(report), /Sve oblasti su završene/)
})

test('parent requests use read-only session scoped endpoints without caching', async (t) => {
  const controller = new AbortController()
  const calls = []

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return new Response(
      JSON.stringify(
        url.endsWith('/progress/')
          ? emptyReport()
          : { children: [{ id: 7, username: 'demo-child' }] },
      ),
    )
  })

  assert.equal((await getParentChildren(controller.signal))[0].id, 7)
  assert.equal((await getParentProgress(7, controller.signal)).child.id, 7)
  assert.deepEqual(
    calls.map(({ url }) => url),
    ['/api/parent/children/', '/api/parent/children/7/progress/'],
  )

  for (const { options } of calls) {
    assert.equal(options.credentials, 'same-origin')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.signal, controller.signal)
    assert.equal(options.method, undefined)
  }

  await assert.rejects(getParentProgress('../other', controller.signal))
  assert.equal(calls.length, 2)
})

test('denied or revoked parental access never becomes empty or successful data', async (t) => {
  for (const status of [401, 403, 404]) {
    const mock = t.mock.method(
      globalThis,
      'fetch',
      async () => new Response(JSON.stringify({ error: 'Denied' }), { status }),
    )

    await assert.rejects(getParentProgress(7), { status })
    await assert.rejects(getParentChildren(), { status })
    mock.mock.restore()
  }
})

test('report rejects missing or inconsistent topic statistics', () => {
  const report = emptyReport()
  report.topics.market.pop()
  assert.throws(() => readParentReport(report, 7))

  const inconsistent = emptyReport()
  inconsistent.topics.library[0].answers = {
    correct: 1,
    incorrect: 0,
    total: 1,
    accuracy: 100,
  }
  assert.throws(() => readParentReport(inconsistent, 7))
})
