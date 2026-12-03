import girl from '../../assets/characters/explorer-girl-full.webp'
import boy from '../../assets/characters/explorer-boy.webp'
import lynx from '../../assets/characters/lynx.webp'
import cat from '../../assets/characters/black-cat.webp'

export const AVATARS = [
  { id: 'girl', label: 'Djevojčica', image: girl },
  { id: 'boy', label: 'Dječak', image: boy },
]

export const COMPANIONS = [
  { id: 'lynx', label: 'Ris', image: lynx },
  { id: 'cat', label: 'Crna mačka', image: cat },
]

export function resolveAvatarAssets(selection) {
  const avatar =
    AVATARS.find((item) => item.id === selection?.avatar) ?? AVATARS[0]
  const companion =
    COMPANIONS.find((item) => item.id === selection?.companion) ?? COMPANIONS[0]
  return {
    avatarImage: avatar.image,
    avatarLabel: avatar.label,
    companionImage: companion.image,
    companionLabel: companion.label,
  }
}
