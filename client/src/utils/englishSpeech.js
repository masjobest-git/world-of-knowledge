import { speakText } from './gameAudio.js'

export function selectEnglishVoice(voices) {
  return (
    voices.find((voice) => /^en[-_]GB$/i.test(voice.lang)) ??
    voices.find((voice) => /^en([-_]|$)/i.test(voice.lang)) ??
    null
  )
}

export function speakEnglish(value, automatic = false) {
  return speakText(
    value.length === 1 ? value.toUpperCase() : value,
    'english',
    automatic,
  )
}
