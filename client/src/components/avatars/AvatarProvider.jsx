import { useEffect, useRef, useState } from 'react'
import { AvatarContext } from './AvatarContext'
import AvatarSelection from './AvatarSelection'
import { resolveAvatarAssets } from './avatarAssets'
import { getAvatarSelection, saveAvatarSelection } from '../../services/api'
import {
  DEFAULT_AVATAR_SELECTION,
  readGuestAvatar,
  writeGuestAvatar,
  readServerAvatar,
  isAvatarSelection,
} from '../../utils/avatarSelection'

export default function AvatarProvider({ isGuest, children }) {
  const [selection, setSelection] = useState(null)
  const [initialChoice, setInitialChoice] = useState(DEFAULT_AVATAR_SELECTION)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const value = isGuest
          ? await Promise.resolve(readGuestAvatar(window.localStorage))
          : readServerAvatar(await getAvatarSelection())
        if (!active) return
        setSelection(value)
        if (value === null && !isGuest) {
          try {
            setInitialChoice(
              readGuestAvatar(window.localStorage) ?? DEFAULT_AVATAR_SELECTION,
            )
          } catch {
            setInitialChoice(DEFAULT_AVATAR_SELECTION)
          }
        }
        setOpen(value === null)
      } catch {
        if (active)
          setError(
            'Izbor likova nije učitan. Možeš nastaviti igru i pokušati ponovo.',
          )
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [isGuest])

  async function save(value) {
    if (pending.current || !isAvatarSelection(value)) return
    pending.current = true
    setSaving(true)
    setError('')
    try {
      const saved = isGuest
        ? writeGuestAvatar(window.localStorage, value)
        : readServerAvatar(await saveAvatarSelection(value))
      if (
        !saved ||
        saved.avatar !== value.avatar ||
        saved.companion !== value.companion
      )
        throw new Error('Izbor nije potvrđen.')
      setSelection(saved)
      setOpen(false)
    } catch {
      setError(
        'Izbor nije sačuvan. Pokušaj ponovo. Napredak igre nije izmijenjen.',
      )
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  const value = {
    ...resolveAvatarAssets(selection),
    openSelection: loading ? null : () => setOpen(true),
  }

  return (
    <AvatarContext.Provider value={value}>
      {children}
      {open && (
        <AvatarSelection
          initial={selection ?? initialChoice}
          onSave={save}
          onClose={() => setOpen(false)}
          saving={saving}
          error={error}
        />
      )}
    </AvatarContext.Provider>
  )
}
