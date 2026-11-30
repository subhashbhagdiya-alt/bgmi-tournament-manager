import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePrizePlans, mapPlans, rewardBase } from '../src/lib/prizePlans.js';

test('only approved maps and minimum lobby sizes are included', () => {
  assert.deepEqual(mapPlans.map(m => m.map), ['Livik', 'Erangel', 'Miramar']);
  assert.deepEqual(mapPlans.map(m => m.soloPlayers), [8, 14, 14]);
  assert.deepEqual(mapPlans.map(m => m.teams), [8, 14, 14]);
  assert.deepEqual(mapPlans.map(m => m.entries), [[20, 40], [10, 20], [10, 20]]);
});

test('team size and base prize splits are correct', () => {
  assert.equal(rewardBase.Duo.players, 2);
  assert.equal(rewardBase.Squad.players, 4);
  assert.deepEqual(rewardBase.Solo.rewards, [50, 25, 20, 10]);
  assert.deepEqual(rewardBase.Duo.rewards, [100, 50, 40, 20]);
  assert.deepEqual(rewardBase.Squad.rewards, [200, 100, 80, 40]);
});

test('Livik Solo plan collects and distributes correctly at both entry prices', () => {
  const plans = calculatePrizePlans();
  const plan = plans.find(p => p.map === 'Livik' && p.mode === 'Solo');
  assert.equal(plan.participants, 8);
  assert.deepEqual(plan.rows.map(r => r.collection), [160, 320]);
  assert.deepEqual(plan.rows.map(r => r.totalReward), [105, 210]);
  assert.deepEqual(plan.rows.map(r => r.remaining), [55, 110]);
});

test('Erangel/Miramar team reward totals, player splits and balances are nonnegative', () => {
  const plans = calculatePrizePlans();
  for (const map of ['Erangel', 'Miramar']) {
    for (const mode of ['Solo', 'Duo', 'Squad']) {
      const plan = plans.find(p => p.map === map && p.mode === mode);
      const players = mode === 'Solo' ? 1 : mode === 'Duo' ? 2 : 4;
      assert.equal(plan.participants, 14 * players);
      for (const row of plan.rows) {
        assert.ok(row.collection >= row.totalReward, map + ' ' + mode + ' remaining must not be negative');
        assert.equal(row.rewards.reduce((sum, n) => sum + n, 0), row.totalReward);
        const multiplier = row.entry / (map === 'Livik' ? 20 : 10);
        assert.deepEqual(row.rewards.map(n => n / players), [50, 25, 20, 10].map(n => n * multiplier));
      }
    }
  }
});

test('Duo and Squad prize totals are team totals and per-player split is exact', () => {
  const plans = calculatePrizePlans();
  const duo = plans.find(p => p.map === 'Livik' && p.mode === 'Duo').rows[0];
  const squad = plans.find(p => p.map === 'Livik' && p.mode === 'Squad').rows[0];
  assert.deepEqual(duo.rewards.map(n => n / 2), [50, 25, 20, 10]);
  assert.deepEqual(squad.rewards.map(n => n / 4), [50, 25, 20, 10]);
});

test('prize calculation is isolated and does not mutate map config', () => {
  const original = structuredClone(mapPlans);
  calculatePrizePlans();
  assert.deepEqual(mapPlans, original);
});
