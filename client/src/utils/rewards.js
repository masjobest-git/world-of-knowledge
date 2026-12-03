import { BUILDING_POLICY } from './buildingUpgrades.js'

export const REWARD_POLICY = {
  starsPerActivity: 1,
  coinsPerActivity: 5,
  activitiesPerLevel: 10,
  milestones: [
    { id: 'first-step', required: 1 },
    { id: 'young-explorer', required: 10 },
    { id: 'knowledge-builder', required: 30 },
    { id: 'knowledge-master', required: 60 },
  ],
}

export function getGuestRewards(areaCount, previous = null, area = 'market') {
  const areaCounts = {
    market: 0,
    library: 0,
    garden: 0,
    ...previous?.areaCounts,
    [area]: areaCount,
  }
  const completedCount = BUILDING_POLICY.buildings.reduce(
    (total, id) => total + areaCounts[id],
    0,
  )
  const { starsPerActivity, coinsPerActivity, activitiesPerLevel, milestones } =
    REWARD_POLICY

  return {
    completedCount,
    stars: completedCount * starsPerActivity,
    coins:
      completedCount * coinsPerActivity +
      (previous?.dailyBonusCoins ?? 0) -
      (previous?.coinsSpent ?? 0),
    ...(previous?.dailyBonusCoins
      ? { dailyBonusCoins: previous.dailyBonusCoins }
      : {}),
    coinsSpent: previous?.coinsSpent ?? 0,
    buildingLevels:
      previous?.buildingLevels ??
      Object.fromEntries(BUILDING_POLICY.buildings.map((id) => [id, 0])),
    areaCounts,
    level: 1 + Math.floor(completedCount / activitiesPerLevel),
    achievementIds: milestones
      .filter((milestone) => completedCount >= milestone.required)
      .map((milestone) => milestone.id),
  }
}

export function readRewardSummary(data) {
  const keys = ['completedCount', 'stars', 'coins', 'level', 'coinsSpent']
  if (
    !data ||
    keys.some((key) => !Number.isSafeInteger(data[key]) || data[key] < 0) ||
    data.level < 1 ||
    (data.dailyBonusCoins !== undefined &&
      (!Number.isSafeInteger(data.dailyBonusCoins) ||
        data.dailyBonusCoins < 0 ||
        data.dailyBonusCoins % 15 !== 0)) ||
    data.coins + data.coinsSpent !==
      data.completedCount * REWARD_POLICY.coinsPerActivity +
        (data.dailyBonusCoins ?? 0) ||
    !data.buildingLevels ||
    !data.areaCounts ||
    BUILDING_POLICY.buildings.some(
      (id) =>
        !Number.isInteger(data.buildingLevels[id]) ||
        data.buildingLevels[id] < 0 ||
        data.buildingLevels[id] > 3 ||
        !Number.isSafeInteger(data.areaCounts[id]) ||
        data.areaCounts[id] < 0,
    ) ||
    BUILDING_POLICY.buildings.reduce(
      (total, id) => total + data.areaCounts[id],
      0,
    ) !== data.completedCount ||
    !Array.isArray(data.achievementIds) ||
    data.achievementIds.some((id) => typeof id !== 'string') ||
    new Set(data.achievementIds).size !== data.achievementIds.length
  ) {
    throw new Error('Invalid reward summary.')
  }

  return data
}
