import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCreateArgs, capacityMap, entryCostPaise, friendlyError, isInviteCode, liveStatus, mapTournament, myActiveRegistration,
  placeLabel, prizeEntries, prizeTotalPaise, rupees, validateDisplayName, validateGamingProfile, validateTournamentForm,
} from '../src/live/format.js';

const row = (o = {}) => ({
  id: 't1', title: 'Night Cup', mode: 'squad', map: 'erangel', entry_fee_paise: 1000, team_size: 4, min_teams: 14, max_teams: 25,
  prize_structure: { 1: 20000, 2: 10000 }, starts_at: '2030-01-01T15:00:00Z', registration_closes_at: '2030-01-01T14:00:00Z', status: 'open', rules: {}, ...o,
});

test('rupees formats paise', () => {
  assert.equal(rupees(1000), '₹10');
  assert.equal(rupees(1050), '₹10.5');
  assert.equal(rupees(null), '₹0');
});

test('mapTournament merges capacity and entry cost is per team', () => {
  const caps = capacityMap([{ tournament_id: 't1', active_count: 3, confirmed_count: 2 }]);
  const t = mapTournament(row(), caps);
  assert.equal(t.active, 3);
  assert.equal(t.confirmed, 2);
  assert.equal(entryCostPaise(t), 4000);
  assert.equal(mapTournament(row({ id: 'zzz' }), caps).active, 0);
});

test('liveStatus: open, full, closed and other statuses', () => {
  const t = mapTournament(row());
  const before = Date.parse('2029-12-31T00:00:00Z');
  assert.equal(liveStatus(t, before), 'open');
  assert.equal(liveStatus({ ...t, active: 25 }, before), 'full');
  assert.equal(liveStatus(t, Date.parse('2030-01-01T14:30:00Z')), 'closed');
  assert.equal(liveStatus({ ...t, status: 'live' }, before), 'live');
  assert.equal(liveStatus({ ...t, status: 'locked' }, before), 'locked');
});

test('prize helpers tolerate bad data', () => {
  const t = mapTournament(row());
  assert.deepEqual(prizeEntries(t.prize).map((e) => e.place), ['1', '2']);
  assert.equal(prizeTotalPaise(t.prize), 30000);
  assert.deepEqual(prizeEntries(null), []);
  assert.deepEqual(prizeEntries([1, 2]), []);
  assert.equal(prizeTotalPaise({ 1: 'lots', 2: 500 }), 500);
  assert.equal(mapTournament(row({ prize_structure: 'oops' })).prize && typeof mapTournament(row({ prize_structure: 'oops' })).prize, 'object');
  assert.equal(placeLabel('1'), '🥇 1st');
  assert.equal(placeLabel('7'), '7th');
});

test('gaming profile validation', () => {
  assert.equal(validateGamingProfile({ uid: '51234567890', name: 'Ace' }), null);
  assert.match(validateGamingProfile({ uid: '12ab', name: 'Ace' }), /digits/);
  assert.match(validateGamingProfile({ uid: '12345', name: 'A' }), /2–40/);
  assert.equal(validateDisplayName(''), 'Display name must be 1–40 characters.');
  assert.equal(validateDisplayName('Subhash'), null);
});

test('invite code format', () => {
  assert.equal(isInviteCode('a'.repeat(48)), true);
  assert.equal(isInviteCode('A'.repeat(48)), false);
  assert.equal(isInviteCode('abc'), false);
});

const good = { title: 'Erangel Night', mode: 'squad', map: 'erangel', feeRupees: 10, minTeams: 14, maxTeams: 25, startsAt: '2030-01-01T20:00', regClosesAt: '2030-01-01T19:00', prizes: [200, 100, ''] };
const now = Date.parse('2029-06-01T00:00:00Z');

test('tournament form mirrors server rules', () => {
  assert.equal(validateTournamentForm(good, now), null);
  assert.match(validateTournamentForm({ ...good, title: 'ab' }, now), /Title/);
  assert.match(validateTournamentForm({ ...good, minTeams: 10 }, now), /Erangel\/Miramar minimum is 14/);
  assert.match(validateTournamentForm({ ...good, map: 'livik', minTeams: 7 }, now), /Livik minimum is 8/);
  assert.equal(validateTournamentForm({ ...good, map: 'livik', minTeams: 8 }, now), null);
  assert.match(validateTournamentForm({ ...good, mode: 'tdm', minTeams: 1 }, now), /TDM needs at least 2/);
  assert.equal(validateTournamentForm({ ...good, mode: 'tdm', map: 'whatever', minTeams: 2, maxTeams: 2 }, now), null);
  assert.match(validateTournamentForm({ ...good, maxTeams: 5 }, now), /slots/);
  assert.match(validateTournamentForm({ ...good, startsAt: '2020-01-01T20:00' }, now), /future/);
  assert.match(validateTournamentForm({ ...good, regClosesAt: '2030-01-01T21:00' }, now), /close before/);
  assert.match(validateTournamentForm({ ...good, prizes: [-5] }, now), /Prize/);
  assert.match(validateTournamentForm({ ...good, map: 'bad' }, now), /Livik, Erangel or Miramar/);
});

test('buildCreateArgs matches the admin_create_tournament signature', () => {
  const a = buildCreateArgs(good);
  assert.equal(a.p_entry_fee_paise, 1000);
  assert.equal(a.p_team_size, 4);
  assert.deepEqual(a.p_prize_structure, { 1: 20000, 2: 10000 });
  assert.equal(a.p_map, 'erangel');
  assert.equal(typeof a.p_starts_at, 'string');
  assert.equal(buildCreateArgs({ ...good, regClosesAt: '' }).p_registration_closes_at, null);
  assert.equal(buildCreateArgs({ ...good, mode: 'tdm', map: 'livik' }).p_map, 'tdm');
  assert.deepEqual(Object.keys(a).sort(), ['p_entry_fee_paise', 'p_map', 'p_max_teams', 'p_min_teams', 'p_mode', 'p_prize_structure', 'p_registration_closes_at', 'p_rules', 'p_starts_at', 'p_team_size', 'p_title']);
});

test('active registration lookup ignores cancelled', () => {
  const regs = [{ tournament_id: 't1', status: 'cancelled' }, { tournament_id: 't2', status: 'pending' }];
  assert.equal(myActiveRegistration(regs, 't1'), undefined);
  assert.equal(myActiveRegistration(regs, 't2').status, 'pending');
});

test('friendly errors', () => {
  assert.match(friendlyError(new Error('JWT expired')), /session expired/);
  assert.match(friendlyError(new Error('Failed to fetch')), /Network/);
  assert.equal(friendlyError(new Error('Complete BGMI profile first')), 'Complete BGMI profile first');
});
