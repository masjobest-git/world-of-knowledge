import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { GARDEN_QUESTS } from '../src/constants/gardenQuests.js'
import { getGardenAnimalLesson } from '../src/utils/gardenAnimalWorkshop.js'

test('all ten animal missions retain original options and have three illustrated cards', () => {
  const quests = GARDEN_QUESTS.filter((quest) => quest.topic === 'animals')
  assert.equal(quests.length, 10)
  for (const quest of quests) {
    const lesson = getGardenAnimalLesson(quest)
    assert.equal(lesson.icons.length, quest.options.length)
    assert.equal(new Set(lesson.icons).size, 3)
    for (const icon of lesson.icons)
      assert.ok(
        existsSync(
          new URL(
            `../src/assets/scenes/garden/animals/${icon}.webp`,
            import.meta.url,
          ),
        ),
      )
  }
  assert.equal(getGardenAnimalLesson({ topic: 'plants', position: 1 }), null)
})
