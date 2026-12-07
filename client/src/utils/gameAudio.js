const storageKey = 'wok-audio-settings-v1'
const defaults = {
  enabled: true,
  auto: true,
  speech: true,
  effects: true,
  ambient: false,
  volume: 0.7,
  rate: 0.87,
  voiceURI: '',
  englishVoiceURI: '',
}

export function normalizeAudioSettings(value) {
  const input = value && typeof value === 'object' ? value : {}
  const result = { ...defaults }
  for (const key of ['enabled', 'auto', 'speech', 'effects', 'ambient']) {
    if (typeof input[key] === 'boolean') result[key] = input[key]
  }
  for (const key of ['voiceURI', 'englishVoiceURI']) {
    if (typeof input[key] === 'string' && input[key].length <= 512)
      result[key] = input[key]
  }
  if (Number.isFinite(input.volume))
    result.volume = Math.max(0, Math.min(1, input.volume))
  if (Number.isFinite(input.rate))
    result.rate = Math.max(0.7, Math.min(1.1, input.rate))
  return result
}

function loadSettings() {
  try {
    return normalizeAudioSettings(
      JSON.parse(window.localStorage.getItem(storageKey)),
    )
  } catch {
    return normalizeAudioSettings(null)
  }
}

let settings = loadSettings()
const listeners = new Set()
let currentSpeech = null
let context = null
let output = null
let activeArea = ''
let generation = 0
let pinnedNarrator = ''
let pinnedEnglish = ''
const playing = new Set()

export const getAudioSettings = () => settings
export function subscribeAudioSettings(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function updateAudioSettings(patch) {
  settings = normalizeAudioSettings({ ...settings, ...patch })
  if ('voiceURI' in patch) pinnedNarrator = ''
  if ('englishVoiceURI' in patch) pinnedEnglish = ''
  if (
    !settings.enabled ||
    !settings.speech ||
    !settings.volume ||
    'voiceURI' in patch ||
    'englishVoiceURI' in patch ||
    patch.auto === false ||
    'volume' in patch ||
    'rate' in patch
  )
    cancelSpeech()
  if (
    !settings.enabled ||
    !settings.effects ||
    !settings.volume ||
    patch.ambient === false
  )
    stopEffects()
  if (output && context) output.gain.value = settings.volume * 0.12
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings))
  } catch {
    void 0
  }
  listeners.forEach((listener) => listener())
}

export function localVoices(voices, language = 'narrator') {
  const pattern =
    language === 'english' ? /^en([-_]|$)/i : /^(sr|hr|bs|cnr|me)([-_]|$)/i
  return voices.filter(
    (voice) => voice.localService === true && pattern.test(voice.lang),
  )
}

export function selectNarratorVoice(voices, preferred = '') {
  const available = localVoices(voices)
  if (preferred)
    return available.find((voice) => voice.voiceURI === preferred) ?? null
  return (
    available.find((voice) => /\blana\b/i.test(voice.name)) ??
    available.find((voice) => /^(cnr|me)([-_]|$)/i.test(voice.lang)) ??
    available.find((voice) => /^hr([-_]|$)/i.test(voice.lang)) ??
    available[0] ??
    null
  )
}

export function selectLocalEnglishVoice(voices, preferred = '') {
  const available = localVoices(voices, 'english')
  if (preferred)
    return available.find((voice) => voice.voiceURI === preferred) ?? null
  return (
    available.find((voice) => /^en[-_]GB$/i.test(voice.lang)) ??
    available[0] ??
    null
  )
}

export function getAvailableVoices() {
  try {
    return window.speechSynthesis?.getVoices() ?? []
  } catch {
    return []
  }
}

export function cancelSpeech() {
  generation += 1
  currentSpeech = null
  if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
  if (output && context) output.gain.value = settings.volume * 0.12
}

export function speakText(text, language = 'narrator', automatic = false) {
  if (
    !settings.enabled ||
    !settings.speech ||
    !settings.volume ||
    (automatic && !settings.auto)
  )
    return true
  if (typeof window === 'undefined' || typeof text !== 'string' || !text.trim())
    return false
  if (automatic && window.document?.hidden) return true
  const synthesis = window.speechSynthesis
  const voice =
    language === 'english'
      ? selectLocalEnglishVoice(
          getAvailableVoices(),
          settings.englishVoiceURI || pinnedEnglish,
        )
      : selectNarratorVoice(
          getAvailableVoices(),
          settings.voiceURI || pinnedNarrator,
        )
  if (!synthesis || !window.SpeechSynthesisUtterance || !voice) return false
  if (language === 'english') pinnedEnglish = voice.voiceURI
  else pinnedNarrator = voice.voiceURI
  cancelSpeech()
  try {
    const utterance = new window.SpeechSynthesisUtterance(text.trim())
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = settings.rate
    utterance.pitch = 1
    utterance.volume = settings.volume
    currentSpeech = utterance
    const finish = () => {
      if (currentSpeech !== utterance) return
      currentSpeech = null
      if (output && context) output.gain.value = settings.volume * 0.12
    }
    utterance.onend = finish
    utterance.onerror = finish
    if (output && context) output.gain.value = settings.volume * 0.045
    synthesis.speak(utterance)
    return true
  } catch {
    cancelSpeech()
    return false
  }
}

export const speakNarration = (text, automatic = false) =>
  speakText(text, 'narrator', automatic)

export function scheduleNarration(text) {
  const ticket = generation
  let spoken = false
  const synthesis =
    typeof window === 'undefined' ? null : window.speechSynthesis
  function trySpeak() {
    if (!spoken && ticket === generation) spoken = speakNarration(text, true)
  }
  const timer = setTimeout(trySpeak, 100)
  synthesis?.addEventListener('voiceschanged', trySpeak)
  return () => {
    clearTimeout(timer)
    synthesis?.removeEventListener('voiceschanged', trySpeak)
  }
}

export function setAudioArea(area) {
  if (activeArea === area) return
  activeArea = area
  cancelSpeech()
  stopEffects()
}

export function isAudioAreaActive(area) {
  return activeArea === area
}

export function unlockAudio() {
  if (
    !settings.enabled ||
    (!settings.effects && !settings.ambient) ||
    typeof window === 'undefined'
  )
    return
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return
    if (!context || context.state === 'closed') {
      context = new AudioContext()
      output = context.createGain()
      output.gain.value = settings.volume * 0.12
      output.connect(context.destination)
    }
    if (context.state === 'suspended') context.resume().catch(() => {})
  } catch {
    return
  }
}

const patterns = {
  correct: [
    [523, 0, 0.16],
    [659, 0.1, 0.2],
  ],
  wrong: [
    [392, 0, 0.15],
    [330, 0.13, 0.2],
  ],
  reward: [
    [523, 0, 0.14],
    [659, 0.09, 0.14],
    [784, 0.18, 0.25],
  ],
  upgrade: [
    [392, 0, 0.14],
    [523, 0.12, 0.14],
    [659, 0.24, 0.14],
    [784, 0.36, 0.3],
  ],
  workshop: [
    [440, 0, 0.12],
    [587, 0.12, 0.16],
    [698, 0.24, 0.24],
  ],
  entry: [
    [440, 0, 0.12],
    [523, 0.12, 0.18],
  ],
  repair: [
    [330, 0, 0.18],
    [440, 0.16, 0.24],
  ],
  ambient: [
    [523, 0, 0.7],
    [659, 0.24, 0.7],
    [784, 0.48, 0.9],
  ],
}

export function playEffect(name) {
  const ambient = name === 'ambient'
  if (
    !settings.enabled ||
    !settings.volume ||
    !(ambient ? settings.ambient : settings.effects) ||
    !context ||
    context.state !== 'running' ||
    !output ||
    !Object.hasOwn(patterns, name)
  )
    return
  if (ambient && currentSpeech) return
  try {
    const start = context.currentTime
    for (const [frequency, offset, duration] of patterns[name]) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const time = start + offset
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.001, time)
      gain.gain.exponentialRampToValueAtTime(ambient ? 0.13 : 0.6, time + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration)
      oscillator.connect(gain)
      gain.connect(output)
      playing.add(oscillator)
      oscillator.onended = () => {
        playing.delete(oscillator)
        oscillator.disconnect()
        gain.disconnect()
      }
      oscillator.start(time)
      oscillator.stop(time + duration + 0.01)
    }
  } catch {
    stopEffects()
  }
}

export function stopEffects() {
  for (const oscillator of playing) {
    try {
      oscillator.stop()
    } catch {
      continue
    }
  }
  playing.clear()
}

export { marketNarration, marketExplanation } from './marketSpeech.js'
