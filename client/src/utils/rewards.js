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

export function getGuestRewards(completedCount) {
  const { starsPerActivity, coinsPerActivity, activitiesPerLevel, milestones } =
    REWARD_POLICY

  return {
    completedCount,
    stars: completedCount * starsPerActivity,
    coins: completedCount * coinsPerActivity,
    level: 1 + Math.floor(completedCount / activitiesPerLevel),
    achievementIds: milestones
      .filter((milestone) => completedCount >= milestone.required)
      .map((milestone) => milestone.id),
  }
}

export function readRewardSummary(data) {
  const keys = ['completedCount', 'stars', 'coins', 'level']
  if (
    !data ||
    keys.some((key) => !Number.isSafeInteger(data[key]) || data[key] < 0) ||
    data.level < 1 ||
    !Array.isArray(data.achievementIds) ||
    data.achievementIds.some((id) => typeof id !== 'string') ||
    new Set(data.achievementIds).size !== data.achievementIds.length
  ) {
    throw new Error('Invalid reward summary.')
  }

  return data
}
