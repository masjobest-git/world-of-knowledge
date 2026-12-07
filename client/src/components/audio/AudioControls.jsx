import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAudioSettings } from '../../hooks/useGameAudio.js'
import {
  cancelSpeech,
  getAvailableVoices,
  localVoices,
  playEffect,
  speakNarration,
  speakText,
  stopEffects,
  unlockAudio,
  updateAudioSettings,
} from '../../utils/gameAudio.js'
import './AudioControls.css'

export default function AudioControls() {
  const settings = useAudioSettings()
  const [voices, setVoices] = useState(getAvailableVoices)
  const [message, setMessage] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    const synthesis = window.speechSynthesis
    const refresh = () => setVoices(getAvailableVoices())
    const visibility = () => {
      if (document.hidden) {
        cancelSpeech()
        stopEffects()
      }
    }
    synthesis?.addEventListener('voiceschanged', refresh)
    window.addEventListener('pointerdown', unlockAudio, true)
    window.addEventListener('keydown', unlockAudio, true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      synthesis?.removeEventListener('voiceschanged', refresh)
      window.removeEventListener('pointerdown', unlockAudio, true)
      window.removeEventListener('keydown', unlockAudio, true)
      document.removeEventListener('visibilitychange', visibility)
      cancelSpeech()
      stopEffects()
    }
  }, [])

  function open() {
    cancelSpeech()
    setVoices(getAvailableVoices())
    setMessage('')
    dialog.current?.showModal()
  }

  function preview(language) {
    if (!settings.enabled || !settings.speech || !settings.volume) {
      setMessage('Prvo uključi zvuk i glasovno čitanje i pojačaj jačinu.')
      return
    }
    const success =
      language === 'english'
        ? speakText('Hello, little explorer! Let us learn together.', 'english')
        : speakNarration(
            'Zdravo, mali istraživaču! Danas zajedno otkrivamo svijet znanja.',
          )
    setMessage(
      success
        ? ''
        : 'Odabrani lokalni glas nije dostupan. Izaberi drugi glas u podešavanjima.',
    )
  }

  return createPortal(
    <>
      <button
        className="audio-controls__trigger"
        type="button"
        onClick={open}
        aria-label="Podešavanja zvuka"
        title="Podešavanja zvuka"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor" />
          <path
            d={
              settings.enabled
                ? 'M16 8q5 4 0 8m3-11q7 7 0 14'
                : 'm16 9 6 6m0-6-6 6'
            }
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <dialog
        className="audio-controls__dialog"
        ref={dialog}
        onClose={cancelSpeech}
        aria-labelledby="audio-title"
      >
        <h2 id="audio-title">Zvuk i narator</h2>
        <label>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(event) =>
              updateAudioSettings({ enabled: event.target.checked })
            }
          />{' '}
          Zvuk uključen
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.speech}
            onChange={(event) =>
              updateAudioSettings({ speech: event.target.checked })
            }
          />{' '}
          Glasovno čitanje (narator i engleski)
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.auto}
            onChange={(event) =>
              updateAudioSettings({ auto: event.target.checked })
            }
          />{' '}
          Automatsko čitanje
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.effects}
            onChange={(event) =>
              updateAudioSettings({ effects: event.target.checked })
            }
          />{' '}
          Zvučni efekti
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.ambient}
            onChange={(event) =>
              updateAudioSettings({ ambient: event.target.checked })
            }
          />{' '}
          Tiha melodija na mapama
        </label>
        <label>
          Jačina zvuka: {Math.round(settings.volume * 100)}%
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.volume}
            onChange={(event) =>
              updateAudioSettings({ volume: Number(event.target.value) })
            }
          />
        </label>
        <label>
          Brzina čitanja
          <input
            type="range"
            min="0.7"
            max="1.1"
            step="0.01"
            value={settings.rate}
            onChange={(event) =>
              updateAudioSettings({ rate: Number(event.target.value) })
            }
          />
        </label>
        <label>
          Glas naratora
          <select
            value={settings.voiceURI}
            onChange={(event) =>
              updateAudioSettings({ voiceURI: event.target.value })
            }
          >
            <option value="">Automatski (Lana ako je dostupna)</option>
            {settings.voiceURI &&
              !localVoices(voices).some(
                (voice) => voice.voiceURI === settings.voiceURI,
              ) && (
                <option value={settings.voiceURI}>
                  Sačuvani glas nije dostupan
                </option>
              )}
            {localVoices(voices).map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} ({voice.lang})
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => preview('narrator')}>
          Poslušaj naratora
        </button>
        <label>
          Engleski izgovor
          <select
            value={settings.englishVoiceURI}
            onChange={(event) =>
              updateAudioSettings({ englishVoiceURI: event.target.value })
            }
          >
            <option value="">Automatski (britanski ako je dostupan)</option>
            {settings.englishVoiceURI &&
              !localVoices(voices, 'english').some(
                (voice) => voice.voiceURI === settings.englishVoiceURI,
              ) && (
                <option value={settings.englishVoiceURI}>
                  Sačuvani glas nije dostupan
                </option>
              )}
            {localVoices(voices, 'english').map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} ({voice.lang})
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => preview('english')}>
          Poslušaj engleski
        </button>
        <button
          type="button"
          onClick={() => {
            unlockAudio()
            playEffect('reward')
          }}
        >
          Poslušaj efekat nagrade
        </button>
        <p className="audio-controls__note">
          Koristimo samo lokalne glasove uređaja. Engleski ima zaseban glas radi
          pravilnog izgovora.
        </p>
        {message && <p role="status">{message}</p>}
        <form method="dialog">
          <button type="submit">Zatvori</button>
        </form>
      </dialog>
    </>,
    document.body,
  )
}
