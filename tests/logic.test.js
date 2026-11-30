import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, isValidState, reducer } from '../src/lib/reducer.js';
import {
  LEVELS, claimDaily, dailyCoinsFor, levelFor, liveStreak, prevDateKey, suggestTournaments, walletSummary,
} from '../src/lib/rewards.js';
import {
  validateRegistration, displayStatus, filledSlots, entryCost, formatCountdown, validateTournament, sortedLeaderboard,
} from '../src/lib/rules.js';

const solo = (s) => s.tournaments.find((t) => t.mode === 'Solo');
const squad = (s) => s.tournaments.find((t) => t.mode === 'Squad');

test('solo registration deducts fee, adds registration and points', () => {
  let s = initialState();
  const t = solo(s);
  const before = s.wallet.balance;
  s = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: '', players: ['Ace99'] });
  assert.equal(s.wallet.balance, before - t.fee);
  assert.equal(s.registrations.length, 1);
  assert.equal(filledSlots(s, t), t.filledBase + 1);
  assert.equal(s.leaderboard.find((e) => e.name === 'PlayerOne').points, 10);
});

test('cannot register twice for the same tournament', () => {
  let s = initialState();
  const t = solo(s);
  s = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: '', players: ['Ace99'] });
  assert.match(validateRegistration(s, t, { players: ['Ace99'] }), /already registered/);
  const again = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: '', players: ['Ace99'] });
  assert.equal(again.registrations.length, 1);
});

test('squad needs 4 unique names and a team name; costs fee x 4', () => {
  const s = initialState();
  const t = squad(s);
  assert.equal(entryCost(t), t.fee * 4);
  assert.match(validateRegistration(s, t, { teamName: 'X', players: ['a1', 'b2', 'c3', 'd4'] }), /Team name/);
  assert.match(validateRegistration(s, t, { teamName: 'Team', players: ['a1', 'a1', 'c3', 'd4'] }), /unique/);
  assert.match(validateRegistration(s, t, { teamName: 'Team', players: ['a1', 'b2'] }), /exactly 4/);
  assert.equal(validateRegistration(s, t, { teamName: 'Team', players: ['a1', 'b2', 'c3', 'd4'] }), null);
});

test('insufficient balance blocks registration', () => {
  let s = initialState();
  s = { ...s, wallet: { ...s.wallet, balance: 5 } };
  assert.match(validateRegistration(s, solo(s), { players: ['Ace99'] }), /balance/);
});

test('full tournament shows full and rejects joins', () => {
  const s = initialState();
  const t = s.tournaments.find((x) => x.mode === 'TDM'); // 1 of 2 taken
  let s2 = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: 'Reapers', players: ['a1', 'b2', 'c3', 'd4'] });
  assert.equal(displayStatus(s2, t), 'full');
  assert.match(validateRegistration(s2, t, { teamName: 'Other', players: ['e5', 'f6', 'g7', 'h8'] }), /closed/);
});

test('cancel refunds and removes points; blocked once live', () => {
  let s = initialState();
  const t = solo(s);
  s = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: '', players: ['Ace99'] });
  const reg = s.registrations[0];
  const live = reducer(s, { type: 'UPDATE_TOURNAMENT', id: t.id, patch: { status: 'live' } });
  assert.equal(reducer(live, { type: 'CANCEL_REGISTRATION', id: reg.id }).registrations.length, 1);
  const cancelled = reducer(s, { type: 'CANCEL_REGISTRATION', id: reg.id });
  assert.equal(cancelled.registrations.length, 0);
  assert.equal(cancelled.wallet.balance, 250);
  assert.equal(cancelled.leaderboard.find((e) => e.name === 'PlayerOne').points, 0);
});

test('deleting a tournament refunds registrants', () => {
  let s = initialState();
  const t = solo(s);
  s = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: '', players: ['Ace99'] });
  s = reducer(s, { type: 'DELETE_TOURNAMENT', id: t.id });
  assert.equal(s.wallet.balance, 250);
  assert.equal(s.registrations.length, 0);
});

test('add funds validates amount', () => {
  const s = initialState();
  assert.equal(reducer(s, { type: 'ADD_FUNDS', amount: -5 }).wallet.balance, 250);
  assert.equal(reducer(s, { type: 'ADD_FUNDS', amount: 999999 }).wallet.balance, 250);
  assert.equal(reducer(s, { type: 'ADD_FUNDS', amount: 100 }).wallet.balance, 350);
});

test('tournament form validation and creation', () => {
  const good = { name: 'Night Cup', mode: 'Duo', map: 'Erangel', fee: 10, prizePool: 100, maxSlots: 20, date: '2030-01-01T20:00' };
  assert.equal(validateTournament(good), null);
  assert.match(validateTournament({ ...good, name: 'ab' }), /short/);
  assert.match(validateTournament({ ...good, maxSlots: 0 }), /Slots/);
  const s = reducer(initialState(), { type: 'ADD_TOURNAMENT', tournament: good });
  assert.equal(s.tournaments[0].name, 'Night Cup');
  assert.equal(s.tournaments[0].status, 'open');
});

test('countdown formatting', () => {
  assert.equal(formatCountdown(-1), 'Started');
  assert.equal(formatCountdown(65 * 1000), '1m 05s');
  assert.equal(formatCountdown(3 * 3600e3 + 5 * 60e3), '3h 5m');
  assert.equal(formatCountdown(2 * 86400e3 + 3 * 3600e3), '2d 3h');
});

test('leaderboard sorts by points desc', () => {
  const out = sortedLeaderboard([{ name: 'b', points: 1 }, { name: 'a', points: 5 }]);
  assert.deepEqual(out.map((e) => e.name), ['a', 'b']);
});

test('isValidState rejects corrupted or tampered storage', () => {
  const ok = initialState();
  assert.equal(isValidState(ok), true);
  assert.equal(isValidState(null), false);
  assert.equal(isValidState({}), false);
  assert.equal(isValidState({ ...ok, wallet: { ...ok.wallet, balance: -5 } }), false);
  assert.equal(isValidState({ ...ok, wallet: { ...ok.wallet, balance: 'lots' } }), false);
  assert.equal(isValidState({ ...ok, tournaments: [{ id: 1 }] }), false);
  assert.equal(isValidState({ ...ok, leaderboard: [{ name: 'x', points: NaN }] }), false);
});

test('levels and progress', () => {
  assert.equal(levelFor(0).name, 'Rookie');
  assert.equal(levelFor(150).name, 'Fighter');
  assert.equal(levelFor(150).toNext, 150);
  assert.equal(levelFor(5000).next, null);
  assert.equal(levelFor(-10).name, 'Rookie');
  assert.equal(LEVELS[0].min, 0);
});

test('daily reward: once per day, streak continues, resets after a gap', () => {
  assert.equal(prevDateKey('2026-03-01'), '2026-02-28');
  assert.deepEqual(claimDaily({ last: '', streak: 0 }, '2026-11-30'), { streak: 1, coins: 5 });
  assert.equal(claimDaily({ last: '2026-11-30', streak: 1 }, '2026-11-30'), null);
  assert.deepEqual(claimDaily({ last: '2026-11-29', streak: 6 }, '2026-11-30'), { streak: 7, coins: 25 });
  assert.deepEqual(claimDaily({ last: '2026-11-20', streak: 6 }, '2026-11-30'), { streak: 1, coins: 5 });
  assert.equal(dailyCoinsFor(20), 25);
  assert.equal(liveStreak({ last: '2026-11-20', streak: 6 }, '2026-11-30'), 0);
  assert.equal(liveStreak({ last: '2026-11-29', streak: 3 }, '2026-11-30'), 3);
});

test('CLAIM_DAILY gives coins + xp once', () => {
  let s = initialState();
  s = reducer(s, { type: 'CLAIM_DAILY', today: '2026-11-30' });
  assert.equal(s.coins, 25);
  assert.equal(s.leaderboard.find((e) => e.name === 'PlayerOne').points, 5);
  const again = reducer(s, { type: 'CLAIM_DAILY', today: '2026-11-30' });
  assert.equal(again.coins, 25);
});

test('join earns coins; cancel takes them back (never below 0)', () => {
  let s = initialState();
  const t = solo(s);
  s = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: '', players: ['Ace99'] });
  assert.equal(s.coins, 30);
  const c = reducer(s, { type: 'CANCEL_REGISTRATION', id: s.registrations[0].id });
  assert.equal(c.coins, 20);
  const low = reducer({ ...s, coins: 3 }, { type: 'CANCEL_REGISTRATION', id: s.registrations[0].id });
  assert.equal(low.coins, 0);
});

test('redeem coins converts 100 coins to Rs 10 wallet credit', () => {
  let s = { ...initialState(), coins: 250 };
  s = reducer(s, { type: 'REDEEM_COINS', bundles: 2 });
  assert.equal(s.coins, 50);
  assert.equal(s.wallet.balance, 270);
  assert.match(s.wallet.transactions[0].note, /Redeemed 200 coins/);
  assert.equal(reducer(s, { type: 'REDEEM_COINS', bundles: 1 }).coins, 50); // not enough coins
  assert.equal(reducer(s, { type: 'REDEEM_COINS', bundles: 0 }).coins, 50);
  assert.equal(reducer(s, { type: 'REDEEM_COINS', bundles: -3 }).coins, 50);
});

test('theme only accepts known themes', () => {
  const s = initialState();
  assert.equal(reducer(s, { type: 'SET_THEME', theme: 'blue' }).settings.theme, 'blue');
  assert.equal(reducer(s, { type: 'SET_THEME', theme: 'evil<script>' }).settings.theme, 'neon');
});

test('wallet summary groups transactions', () => {
  const sum = walletSummary([
    { type: 'credit', amount: 250, note: 'Welcome demo balance' },
    { type: 'debit', amount: 40, note: 'Entry · X' },
    { type: 'credit', amount: 40, note: 'Refund · X' },
    { type: 'credit', amount: 10, note: 'Redeemed 100 coins' },
    { type: 'credit', amount: 100, note: 'Demo top-up' },
  ]);
  assert.deepEqual(sum, { spent: 40, refunded: 40, added: 350, redeemed: 10 });
});

test('suggestions: unique, skip joined/past, include reasons', () => {
  const s = initialState();
  const out = suggestTournaments(s, Date.now());
  assert.ok(out.length >= 2 && out.length <= 3);
  assert.equal(new Set(out.map((x) => x.tournament.id)).size, out.length);
  assert.equal(out[0].reason, 'Starting soon');
  // joined tournaments are excluded
  const t = out[0].tournament;
  const joined = reducer(s, { type: 'REGISTER', tournamentId: t.id, teamName: t.mode === 'Solo' ? '' : 'Crew', players: t.mode === 'Solo' ? ['Ace99'] : ['a1', 'b2', 'c3', 'd4'].slice(0, t.mode === 'Duo' ? 2 : 4) });
  assert.ok(!suggestTournaments(joined, Date.now()).some((x) => x.tournament.id === t.id));
  // everything in the past -> nothing
  assert.deepEqual(suggestTournaments(s, Date.now() + 365 * 86400e3), []);
  // broke wallet: nothing is "best value" or "low entry"
  const broke = { ...s, wallet: { ...s.wallet, balance: 0 } };
  const reasons = suggestTournaments(broke, Date.now()).map((x) => x.reason);
  assert.ok(!reasons.includes('Best value for your wallet') && !reasons.includes('Low entry'));
});

test('old saves without new fields stay valid', () => {
  const { coins, daily, settings, ...old } = initialState();
  assert.equal(isValidState(old), true);
  assert.equal(isValidState({ ...old, coins: -1 }), false);
});

test('renaming keeps XP and refuses names taken by other players', () => {
  let s = initialState();
  s = reducer(s, { type: 'CLAIM_DAILY', today: '2026-11-30' }); // 5 XP for PlayerOne
  const renamed = reducer(s, { type: 'SET_PROFILE', ign: 'NightWolf' });
  assert.equal(renamed.profile.ign, 'NightWolf');
  assert.equal(renamed.leaderboard.find((e) => e.name === 'NightWolf').points, 5);
  assert.equal(renamed.leaderboard.some((e) => e.name === 'PlayerOne'), false);
  assert.equal(reducer(s, { type: 'SET_PROFILE', ign: 'acehunter' }).profile.ign, 'PlayerOne');
  assert.equal(reducer(s, { type: 'SET_PROFILE', ign: 'x' }).profile.ign, 'PlayerOne');
});
