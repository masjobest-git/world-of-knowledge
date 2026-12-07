export function accountExperience(user, isGuest) {
  if (user) {
    if (user.role === 'guardian') return 'guardian'
    if (user.role === 'player') return 'player'
    if (user.role === 'staff') return 'staff'
    return 'blocked'
  }
  return isGuest ? 'guest' : 'public'
}
