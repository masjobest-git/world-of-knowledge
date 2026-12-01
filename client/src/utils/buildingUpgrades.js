export const BUILDING_POLICY = {
  buildings: ['market', 'library', 'garden'],
  levels: [
    { level: 1, cost: 25, required: 10 },
    { level: 2, cost: 50, required: 30 },
    { level: 3, cost: 100, required: 60 },
  ],
}

export function getUpgradeRule(level) {
  return BUILDING_POLICY.levels.find((rule) => rule.level === level)
}

export function getUpgradeStatus(summary, building, level) {
  const rule = getUpgradeRule(level)
  if (!BUILDING_POLICY.buildings.includes(building) || !rule) return 'invalid'
  const current = summary.buildingLevels[building]
  if (level <= current) return 'already_upgraded'
  if (level !== current + 1 || summary.areaCounts[building] < rule.required)
    return 'locked'
  if (summary.coins < rule.cost) return 'insufficient_coins'
  return 'ready'
}

export function upgradeGuestBuilding(summary, building, level) {
  if (getUpgradeStatus(summary, building, level) !== 'ready') return summary
  const { cost } = getUpgradeRule(level)
  return {
    ...summary,
    coins: summary.coins - cost,
    coinsSpent: summary.coinsSpent + cost,
    buildingLevels: { ...summary.buildingLevels, [building]: level },
  }
}
