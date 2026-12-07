import { createContext, useContext } from 'react'
import { resolveAvatarAssets } from './avatarAssets'

export const AvatarContext = createContext({
  ...resolveAvatarAssets(null),
  openSelection: null,
})

export function useAvatarSelection() {
  return useContext(AvatarContext)
}
