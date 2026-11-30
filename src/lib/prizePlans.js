export const mapPlans = [
  { map: 'Livik', soloPlayers: 8, teams: 8, entries: [20, 40] },
  { map: 'Erangel', soloPlayers: 14, teams: 14, entries: [10, 20] },
  { map: 'Miramar', soloPlayers: 14, teams: 14, entries: [10, 20] }
];

export const rewardBase = {
  Solo: { entry: 10, players: 1, rewards: [50, 25, 20, 10] },
  Duo: { entry: 10, players: 2, rewards: [100, 50, 40, 20] },
  Squad: { entry: 10, players: 4, rewards: [200, 100, 80, 40] }
};

export function calculatePrizePlans(maps = mapPlans) {
  return maps.flatMap(map => ['Solo', 'Duo', 'Squad'].map(mode => {
    const base = rewardBase[mode];
    const participants = mode === 'Solo' ? map.soloPlayers : map.teams * base.players;
    return {
      map: map.map,
      mode,
      teams: mode === 'Solo' ? null : map.teams,
      participants,
      entries: [...map.entries],
      rows: map.entries.map(entry => {
        const multiplier = entry / (map.map === 'Livik' ? 20 : base.entry);
        const rewards = base.rewards.map(value => value * multiplier);
        const totalReward = rewards.reduce((sum, value) => sum + value, 0);
        const collection = participants * entry;
        return { entry, collection, rewards, totalReward, remaining: collection - totalReward };
      })
    };
  }));
}
