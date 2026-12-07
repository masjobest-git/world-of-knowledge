import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeAudioSettings,
  selectNarratorVoice,
  selectLocalEnglishVoice,
  getAudioSettings,
  updateAudioSettings,
  subscribeAudioSettings,
  speakNarration,
  speakText,
  cancelSpeech,
  scheduleNarration,
  setAudioArea,
  isAudioAreaActive,
  unlockAudio,
  playEffect,
  stopEffects,
  marketExplanation,
  marketNarration,
} from '../src/utils/gameAudio.js'
import { MARKET_QUESTS } from '../src/constants/marketQuests.js'

const voice = (name, lang, localService = true) => ({
  name,
  lang,
  localService,
  voiceURI: `${name}:${lang}`,
})
const lana = voice('Lana', 'hr-HR')
const serbian = voice('Srpski', 'sr-RS')
const british = voice('British', 'en-GB')
const american = voice('American', 'en-US')
const remote = voice('Remote Lana', 'hr-HR', false)

function fixture(voices = [serbian, lana, british, american, remote]) {
  const spoken = []
  const saved = new Map()
  const synthesis = new EventTarget()
  let cancellations = 0
  synthesis.getVoices = () => voices
  synthesis.speak = (utterance) => spoken.push(utterance)
  synthesis.cancel = () => {
    cancellations += 1
  }
  globalThis.window = {
    speechSynthesis: synthesis,
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text
      }
    },
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
    },
  }
  updateAudioSettings(normalizeAudioSettings(null))
  return { synthesis, spoken, saved, cancellations: () => cancellations }
}

function clean() {
  cancelSpeech()
  stopEffects()
  delete globalThis.window
}

test('audio settings validate types, clamp volume and rate, and reject arbitrary values', () => {
  const settings = normalizeAudioSettings({
    enabled: 'false',
    auto: false,
    volume: 10,
    rate: 0,
    voiceURI: 12,
  })
  assert.equal(settings.enabled, true)
  assert.equal(settings.auto, false)
  assert.equal(settings.volume, 1)
  assert.equal(settings.rate, 0.7)
  assert.equal(settings.voiceURI, '')
})

test('the narrator consistently prefers the local Lana voice and excludes remote voices', () => {
  assert.equal(selectNarratorVoice([remote, serbian, lana, british]), lana)
  assert.equal(selectNarratorVoice([remote, british]), null)
  assert.equal(selectNarratorVoice([lana, serbian], serbian.voiceURI), serbian)
  assert.equal(selectNarratorVoice([lana], serbian.voiceURI), null)
})

test('English pronunciation uses a local English voice and prefers British pronunciation', () => {
  assert.equal(selectLocalEnglishVoice([american, lana, british]), british)
  assert.equal(
    selectLocalEnglishVoice([lana, voice('Cloud', 'en-GB', false)]),
    null,
  )
  assert.equal(
    selectLocalEnglishVoice([british, american], american.voiceURI),
    american,
  )
})

test('selected narrator and speech rate stay consistent for all subsequent questions', () => {
  const f = fixture()
  try {
    updateAudioSettings({ voiceURI: serbian.voiceURI, rate: 0.8, volume: 0.5 })
    assert.equal(speakNarration('Pitanje'), true)
    assert.equal(speakNarration('Objašnjenje'), true)
    assert.deepEqual(
      f.spoken.map((item) => item.voice),
      [serbian, serbian],
    )
    assert.equal(f.spoken[1].rate, 0.8)
    assert.equal(f.spoken[1].volume, 0.5)
    assert.equal(f.spoken[1].lang, 'sr-RS')
    assert.ok(f.cancellations() >= 2)
  } finally {
    clean()
  }
})

test('automatic choice is pinned rather than changing when available voice order changes', () => {
  const voices = [serbian, british]
  const f = fixture(voices)
  try {
    speakNarration('Prvo')
    voices.unshift(lana)
    speakNarration('Drugo')
    assert.deepEqual(
      f.spoken.map((item) => item.voice),
      [serbian, serbian],
    )
    speakText('Hello', 'english')
    assert.equal(f.spoken.at(-1).voice, british)
  } finally {
    clean()
  }
})

test('muting blocks both narration and pronunciation; manual speech works with auto off', () => {
  const f = fixture()
  try {
    updateAudioSettings({ enabled: false })
    speakNarration('Pitanje')
    speakText('Hello', 'english')
    assert.equal(f.spoken.length, 0)
    updateAudioSettings({ enabled: true, auto: false })
    speakNarration('Automatski', true)
    assert.equal(f.spoken.length, 0)
    speakNarration('Ručno')
    assert.equal(f.spoken.length, 1)
  } finally {
    clean()
  }
})

test('preferences are saved locally and subscribers observe changes', () => {
  const f = fixture()
  let calls = 0
  const unsubscribe = subscribeAudioSettings(() => {
    calls += 1
  })
  try {
    updateAudioSettings({ voiceURI: lana.voiceURI, ambient: true })
    const saved = JSON.parse(f.saved.get('wok-audio-settings-v1'))
    assert.equal(saved.voiceURI, lana.voiceURI)
    assert.equal(saved.ambient, true)
    assert.equal(getAudioSettings().ambient, true)
    assert.equal(calls, 1)
    unsubscribe()
    updateAudioSettings({ ambient: false })
    assert.equal(calls, 1)
  } finally {
    unsubscribe()
    clean()
  }
})

test('remote-only voices are never invoked and missing voice is reported', () => {
  const f = fixture([remote])
  try {
    assert.equal(speakNarration('Pitanje'), false)
    assert.equal(speakText('Hello', 'english'), false)
    assert.equal(f.spoken.length, 0)
  } finally {
    clean()
  }
})

test('automatic narration waits for local voices and speaks at most once', async () => {
  const voices = []
  const f = fixture(voices)
  const cancel = scheduleNarration('Pitanje')
  try {
    voices.push(lana)
    f.synthesis.dispatchEvent(new Event('voiceschanged'))
    f.synthesis.dispatchEvent(new Event('voiceschanged'))
    await new Promise((resolve) => setTimeout(resolve, 120))
    assert.equal(f.spoken.length, 1)
  } finally {
    cancel()
    clean()
  }
})

test('navigation cancels queued narration; manual speech replaces a pending question', async () => {
  const f = fixture()
  setAudioArea('market')
  const first = scheduleNarration('Staro pitanje')
  setAudioArea('garden')
  const second = scheduleNarration('Novo pitanje')
  speakNarration('Ručno čitanje')
  try {
    await new Promise((resolve) => setTimeout(resolve, 120))
    assert.deepEqual(
      f.spoken.map((item) => item.text),
      ['Ručno čitanje'],
    )
    assert.equal(isAudioAreaActive('garden'), true)
    assert.equal(isAudioAreaActive('market'), false)
  } finally {
    first()
    second()
    setAudioArea('')
    clean()
  }
})

test('every market task has a concrete spoken explanation after confirmation', () => {
  assert.equal(MARKET_QUESTS.length, 60)
  for (const quest of MARKET_QUESTS) {
    const explanation = marketExplanation(quest.activity)
    assert.ok(explanation.startsWith('Bravo!'))
    assert.doesNotMatch(explanation, /\d/)
    assert.doesNotMatch(marketNarration(quest.activity), /\d/)
    assert.ok(!explanation.includes('undefined'))
  }
  assert.match(
    marketExplanation({ type: 'add-items', initialCount: 2, requiredCount: 3 }),
    /dva plus tri jednako je pet/,
  )
  assert.match(
    marketExplanation({ type: 'change', paid: 1000, price: 400 }),
    /Kusur iznosi šest eura/,
  )
})

test('unavailable Web Audio does not interrupt the game', () => {
  fixture()
  try {
    assert.doesNotThrow(() => unlockAudio())
    assert.doesNotThrow(() => playEffect('reward'))
    assert.doesNotThrow(() => playEffect('unknown'))
    assert.doesNotThrow(() => stopEffects())
  } finally {
    clean()
  }
})

test('effects schedule bounded local tones and muting stops active oscillators', () => {
  fixture()
  const oscillators = []
  const gain = () => ({
    gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    connect() {},
    disconnect() {},
  })
  globalThis.window.AudioContext = class {
    state = 'running'
    currentTime = 1
    destination = {}
    createGain() {
      return gain()
    }
    createOscillator() {
      const oscillator = {
        frequency: { value: 0 },
        starts: [],
        stops: [],
        connect() {},
        disconnect() {},
        start(time) {
          this.starts.push(time)
        },
        stop(time) {
          this.stops.push(time)
        },
      }
      oscillators.push(oscillator)
      return oscillator
    }
  }
  try {
    unlockAudio()
    playEffect('reward')
    assert.equal(oscillators.length, 3)
    assert.ok(
      oscillators.every(
        (item) => item.starts[0] >= 1 && item.stops[0] > item.starts[0],
      ),
    )
    updateAudioSettings({ enabled: false })
    assert.ok(oscillators.every((item) => item.stops.length === 2))
    playEffect('correct')
    assert.equal(oscillators.length, 3)
  } finally {
    clean()
  }
})

test('counting uses feminine accusative in questions and nominative in explanations', () => {
  const quests = MARKET_QUESTS.slice(0, 10)
  const quantities = [
    'jednu jabuku',
    'dvije jabuke',
    'tri jabuke',
    'četiri jabuke',
    'pet jabuka',
    'šest jabuka',
    'sedam jabuka',
    'osam jabuka',
    'devet jabuka',
    'deset jabuka',
  ]
  for (const [index, quest] of quests.entries()) {
    assert.equal(
      marketNarration(quest.activity),
      `Stavi tačno ${quantities[index]} u praznu korpu.`,
    )
  }
  assert.match(marketExplanation(quests[0].activity), /U korpi je jedna jabuka/)
  assert.match(marketExplanation(quests[1].activity), /U korpi su dvije jabuke/)
})

test('addition and subtraction use natural gender, number and case', () => {
  assert.equal(
    marketNarration(MARKET_QUESTS[10].activity),
    'U korpi je jedna šargarepa. Dodaj još jednu šargarepu. Koliko ih ima ukupno?',
  )
  assert.match(
    marketNarration(MARKET_QUESTS[12].activity),
    /dvije šargarepe.*dvije šargarepe/,
  )
  assert.match(
    marketNarration(MARKET_QUESTS[20].activity),
    /dvije kruške.*jednu krušku/,
  )
  assert.match(marketNarration(MARKET_QUESTS[28].activity), /pet krušaka/)
})

test('multiplication, division and money use correctly inflected spoken quantities', () => {
  assert.match(
    marketNarration(MARKET_QUESTS[30].activity),
    /dvije korpe.*dva hljeba/,
  )
  assert.match(
    marketNarration(MARKET_QUESTS[40].activity),
    /četiri jabuke.*dvije korpe/,
  )
  assert.match(marketNarration(MARKET_QUESTS[50].activity), /jedan euro/)
  assert.match(marketExplanation(MARKET_QUESTS[50].activity), /jedan euro/)
  assert.match(
    marketExplanation(MARKET_QUESTS[55].activity),
    /Kusur iznosi dva eura/,
  )
})

test('speech can be disabled independently of effects and ambient music', () => {
  const f = fixture()
  try {
    speakNarration('Pitanje')
    const before = f.cancellations()
    updateAudioSettings({ speech: false, effects: true, ambient: true })
    assert.ok(f.cancellations() > before)
    assert.equal(getAudioSettings().effects, true)
    assert.equal(getAudioSettings().ambient, true)
    speakNarration('Bravo!', true)
    speakNarration('Ručno')
    speakText('Well done!', 'english')
    assert.equal(f.spoken.length, 1)
    assert.equal(JSON.parse(f.saved.get('wok-audio-settings-v1')).speech, false)
    updateAudioSettings({ speech: true })
    speakNarration('Bravo!', true)
    assert.equal(f.spoken.at(-1).text, 'Bravo!')
  } finally {
    clean()
  }
})

test('disabling speech cancels pending automatic success narration', async () => {
  const f = fixture()
  const cancel = scheduleNarration('Bravo! Tačan odgovor.')
  try {
    updateAudioSettings({ speech: false })
    updateAudioSettings({ speech: true })
    await new Promise((resolve) => setTimeout(resolve, 120))
    assert.equal(f.spoken.length, 0)
  } finally {
    cancel()
    clean()
  }
})

test('automatic English congratulations respect auto reading preference', () => {
  const f = fixture()
  try {
    updateAudioSettings({ auto: false })
    speakText('Well done!', 'english', true)
    assert.equal(f.spoken.length, 0)
    speakText('Apple', 'english')
    assert.equal(f.spoken.length, 1)
    assert.equal(f.spoken[0].voice, british)
  } finally {
    clean()
  }
})
