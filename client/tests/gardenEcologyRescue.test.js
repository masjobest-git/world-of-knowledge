import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { GARDEN_QUESTS } from '../src/constants/gardenQuests.js'
import {
  getEcologyRescue,
  startEcologyRescue,
  ecologyRescueTransition,
  ecologyNatureHealth,
} from '../src/utils/gardenEcologyRescue.js'

const quests = GARDEN_QUESTS.filter((quest) => quest.topic === 'ecology')
const cases = quests.flatMap((quest) =>
  [0, 1, 2]
    .filter((answer) => answer !== quest.activity.correctIndex)
    .map((answer) => ({ quest, answer })),
)

test('each of 20 wrong answers has a unique consequence and valid rescue actions', () => {
  assert.equal(cases.length, 20)
  const consequences = new Set()
  for (const { quest, answer } of cases) {
    const mission = getEcologyRescue(quest, answer)
    assert.ok(mission.consequence)
    consequences.add(mission.consequence)
    assert.equal(mission.options.length, 3)
    assert.ok(mission.correct >= 0 && mission.correct < 3)
    assert.ok(mission.actions.length >= 2)
    for (const [, icon] of [...mission.options, ...mission.actions])
      assert.ok(
        existsSync(
          new URL(
            `../src/assets/scenes/garden/ecology/${icon}.svg`,
            import.meta.url,
          ),
        ),
      )
  }
  assert.equal(consequences.size, 20)
})

test('correct answers do not trigger rescue; invalid values are rejected', () => {
  for (const quest of quests) {
    assert.equal(startEcologyRescue(quest, quest.activity.correctIndex), null)
    for (const bad of [null, undefined, -1, 3, '0', 1.5])
      assert.equal(startEcologyRescue(quest, bad), null)
  }
  assert.equal(startEcologyRescue({ topic: 'plants', position: 1 }, 0), null)
})

test('all 20 rescue branches enforce the additional question and every recovery action', () => {
  for (const { quest, answer } of cases) {
    let state = startEcologyRescue(quest, answer)
    assert.equal(ecologyNatureHealth(state), 60)
    assert.equal(ecologyRescueTransition(state, { type: 'return' }), state)
    assert.equal(
      ecologyRescueTransition(state, { type: 'repair', index: 0 }),
      state,
    )
    for (const wrong of [0, 1, 2].filter(
      (index) => index !== state.mission.correct,
    )) {
      state = ecologyRescueTransition(state, { type: 'select', index: wrong })
      state = ecologyRescueTransition(state, { type: 'verify' })
      assert.equal(state.phase, 'question')
      assert.equal(state.wrong, true)
    }
    state = ecologyRescueTransition(state, {
      type: 'select',
      index: state.mission.correct,
    })
    state = ecologyRescueTransition(state, { type: 'verify' })
    assert.equal(state.phase, 'repair')
    assert.equal(
      ecologyRescueTransition(state, {
        type: 'repair',
        index: state.mission.actions.length - 1,
      }),
      state,
    )
    for (let index = 0; index < state.mission.actions.length; index++) {
      const before = ecologyNatureHealth(state)
      state = ecologyRescueTransition(state, { type: 'repair', index })
      assert.ok(ecologyNatureHealth(state) > before)
      assert.equal(
        ecologyRescueTransition(state, { type: 'repair', index }),
        state,
      )
    }
    assert.equal(state.phase, 'restored')
    assert.equal(ecologyNatureHealth(state), 100)
    assert.equal(ecologyRescueTransition(state, { type: 'return' }), null)
  }
})

test('rescue state is independent for every original mission and never mutates data', () => {
  const { quest, answer } = cases[0]
  const state = startEcologyRescue(quest, answer)
  const next = ecologyRescueTransition(state, {
    type: 'select',
    index: state.mission.correct,
  })
  assert.equal(state.selected, null)
  assert.equal(next.selected, state.mission.correct)
  assert.deepEqual(startEcologyRescue(cases[1].quest, cases[1].answer).done, [])
  assert.equal(ecologyNatureHealth(null), 100)
})
