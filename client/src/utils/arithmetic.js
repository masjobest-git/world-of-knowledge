export function getArithmeticEquation(activity) {
  const {
    type,
    initialCount,
    requiredCount,
    groups,
    itemsPerGroup,
    totalItems,
  } = activity

  if (type === 'add-items' && initialCount > 0) {
    const result = initialCount + requiredCount
    return {
      left: initialCount,
      right: requiredCount,
      symbol: '+',
      result,
      requiresInput: true,
    }
  }

  if (type === 'remove-items') {
    return {
      left: initialCount,
      right: requiredCount,
      symbol: '−',
      result: initialCount - requiredCount,
      requiresInput: true,
    }
  }

  if (type === 'multiply') {
    return {
      left: groups,
      right: itemsPerGroup,
      symbol: '×',
      result: groups * itemsPerGroup,
      requiresInput: true,
    }
  }

  if (type === 'divide') {
    return {
      left: totalItems,
      right: groups,
      symbol: '÷',
      result: totalItems / groups,
      requiresInput: true,
    }
  }

  return null
}

export function isArithmeticResultCorrect(equation, value) {
  if (!equation) return false
  return (
    typeof value === 'string' &&
    /^\d+$/.test(value.trim()) &&
    Number(value) === equation.result
  )
}
