import { useRef, useState } from 'react'
import { AvatarContext } from './AvatarContext'
import AvatarSelection from './AvatarSelection'
import { resolveAvatarAssets } from './avatarAssets'
import { getLocalAvatar } from '../../utils/entryAssets.js'
import { saveAvatarSelection } from '../../services/api'
import {
  DEFAULT_AVATAR_SELECTION,
  writeGuestAvatar,
  readServerAvatar,
  isAvatarSelection,
} from '../../utils/avatarSelection'

export default function AvatarProvider({
  isGuest,
  initialSelection,
  children,
}) {
  const [selection, setSelection] = useState(initialSelection)
  const [initialChoice] = useState(() =>
    !isGuest && initialSelection === null
      ? (getLocalAvatar() ?? DEFAULT_AVATAR_SELECTION)
      : DEFAULT_AVATAR_SELECTION,
  )
  const [open, setOpen] = useState(initialSelection === null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)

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
    openSelection: () => setOpen(true),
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
