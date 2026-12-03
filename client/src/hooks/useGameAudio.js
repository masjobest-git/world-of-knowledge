import { useContext, useEffect, useSyncExternalStore } from 'react'
import { AudioAreaContext } from '../context/AudioAreaContext.js'
import {
  cancelSpeech,
  getAudioSettings,
  playEffect,
  scheduleNarration,
  subscribeAudioSettings,
} from '../utils/gameAudio.js'

export function useAudioSettings() {
  return useSyncExternalStore(subscribeAudioSettings, getAudioSettings)
}

export function useNarration(text, key) {
  const active = useContext(AudioAreaContext)
  const { auto, enabled, speech, voiceURI } = useAudioSettings()
  useEffect(() => {
    if (!active || !text) return
    const cancel = auto && enabled && speech ? scheduleNarration(text) : null
    return () => {
      cancel?.()
      cancelSpeech()
    }
  }, [active, text, key, auto, enabled, speech, voiceURI])
}

export function useAmbient(active) {
  const visible = useContext(AudioAreaContext)
  const { ambient, enabled } = useAudioSettings()
  useEffect(() => {
    if (!active || !visible || !ambient || !enabled) return
    const timer = setInterval(() => {
      if (!document.hidden) playEffect('ambient')
    }, 14000)
    return () => clearInterval(timer)
  }, [active, visible, ambient, enabled])
}
