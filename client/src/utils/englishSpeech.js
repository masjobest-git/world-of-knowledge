export function selectEnglishVoice(voices) {
  return (
    voices.find((voice) => /^en[-_]GB$/i.test(voice.lang)) ??
    voices.find((voice) => /^en([-_]|$)/i.test(voice.lang)) ??
    null
  )
}

export function speakEnglish(value) {
  const synthesis = window.speechSynthesis
  if (!synthesis || !window.SpeechSynthesisUtterance) return false
  const voice = selectEnglishVoice(synthesis.getVoices())
  if (!voice) return false
  const speech = new window.SpeechSynthesisUtterance(
    value.length === 1 ? value.toUpperCase() : value,
  )
  speech.voice = voice
  speech.lang = voice.lang
  speech.rate = 0.85
  synthesis.cancel()
  synthesis.speak(speech)
  return true
}
