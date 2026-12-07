import { useAvatarSelection } from './AvatarContext'
import './AvatarSelection.css'

export default function AvatarPortrait(props) {
  const { avatarImage, avatarLabel, openSelection } = useAvatarSelection()
  if (!openSelection)
    return <img {...props} src={avatarImage} alt={avatarLabel} />
  return (
    <img
      {...props}
      src={avatarImage}
      alt={avatarLabel}
      className={`${props.className ?? ''} wok-avatar-portrait-trigger`}
      role="button"
      tabIndex={0}
      title="Promijeni istraživača i saputnika"
      aria-label="Promijeni istraživača i saputnika"
      onClick={openSelection}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          openSelection()
        }
      }}
    />
  )
}
