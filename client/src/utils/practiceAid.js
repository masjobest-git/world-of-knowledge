export function getPracticeAid(activity, moved, guided) {
  const adding = activity.type === 'add-items'
  const stock = adding ? activity.availableCount - moved : moved
  const missing = Math.max(0, activity.requiredCount - moved)
  const excess = Math.max(0, moved - activity.requiredCount)
  const basket = adding
    ? activity.initialCount + moved
    : activity.initialCount - moved

  return {
    basket,
    stock,
    missing,
    excess,
    activeStock: guided
      ? adding
        ? Math.min(stock, missing)
        : Math.min(stock, excess)
      : stock,
    activeBasket: guided
      ? adding
        ? excess
        : Math.min(basket, missing)
      : adding
        ? moved
        : basket,
  }
}

export function movePracticeItem(activity, moved, guided, from, index) {
  const aid = getPracticeAid(activity, moved, guided)
  const adding = activity.type === 'add-items'

  if (!Number.isInteger(index) || index < 0) return moved

  if (from === 'stock' && index < aid.activeStock) {
    return moved + (adding ? 1 : -1)
  }

  if (
    from === 'basket' &&
    index < aid.basket &&
    index >= aid.basket - aid.activeBasket
  ) {
    return moved + (adding ? -1 : 1)
  }

  return moved
}

export function canChangePracticeGroup(activity, groups, index, delta, guided) {
  if (!Number.isInteger(index) || index < 0 || index >= groups.length)
    return false
  const current = groups[index]
  const target =
    activity.type === 'multiply'
      ? activity.itemsPerGroup
      : activity.totalItems / activity.groups
  const used = groups.reduce((sum, value) => sum + value, 0)
  const capacity = activity.availableItems ?? activity.totalItems

  if (delta === 1) return used < capacity && (!guided || current < target)
  if (delta === -1) return current > 0 && (!guided || current > target)
  return false
}

export function canAddPracticeMoney(activity, selected, value, guided) {
  if (!activity.denominations.includes(value) || selected.length >= 20) {
    return false
  }

  const target =
    activity.type === 'change' ? activity.paid - activity.price : activity.price
  const amount = selected.reduce((sum, item) => sum + item, 0)

  return !guided || amount + value <= target
}
