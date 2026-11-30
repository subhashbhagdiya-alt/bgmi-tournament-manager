// Pure helpers for live mode (no React, no Supabase import) so they can be unit tested.

export const MODES = ['solo', 'duo', 'squad', 'tdm'];
export const MODE_LABEL = { solo: 'Solo', duo: 'Duo', squad: 'Squad', tdm: 'TDM' };
export const MODE_ICON = { solo: '🎯', duo: '👥', squad: '🛡️', tdm: '⚔️' };
export const MAP_LABEL = { livik: 'Livik', erangel: 'Erangel', miramar: 'Miramar', tdm: 'TDM map' };
export const TEAM_SIZE = { solo: 1, duo: 2, squad: 4, tdm: 4 };
export const POINTS_COST = { solo: 100, duo: 200, squad: 400 };

// Money is stored as integer paise on the server.
export const rupees = (paise) => '₹' + (Number(paise || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const toPaise = (r) => Math.round(Number(r) * 100);

export function mapTournament(row, capacity = {}) {
  const c = capacity[row.id] || { active: 0, confirmed: 0 };
  return {
    id: row.id,
    title: row.title,
    mode: row.mode,
    map: row.map,
    feePaise: row.entry_fee_paise,
    teamSize: row.team_size,
    minTeams: row.min_teams,
    maxTeams: row.max_teams,
    prize: row.prize_structure && typeof row.prize_structure === 'object' ? row.prize_structure : {},
    startsAt: row.starts_at,
    regClosesAt: row.registration_closes_at,
    status: row.status,
    rules: row.rules || {},
    active: c.active,
    confirmed: c.confirmed,
  };
}

export function capacityMap(rows) {
  const out = {};
  for (const r of rows || []) out[r.tournament_id] = { active: r.active_count, confirmed: r.confirmed_count };
  return out;
}

// draft | open | full | closed | locked | live | completed | cancelled
export function liveStatus(t, nowMs) {
  if (t.status !== 'open') return t.status;
  if (t.active >= t.maxTeams) return 'full';
  const closed = t.regClosesAt && nowMs >= Date.parse(t.regClosesAt);
  const started = t.startsAt && nowMs >= Date.parse(t.startsAt);
  return closed || started ? 'closed' : 'open';
}

export const entryCostPaise = (t) => t.feePaise * t.teamSize;

// Prize structure is a JSON object: { "1": paise, "2": paise, ... }
export function prizeEntries(prize) {
  if (!prize || typeof prize !== 'object' || Array.isArray(prize)) return [];
  return Object.entries(prize)
    .map(([place, value]) => ({ place, value }))
    .sort((a, b) => String(a.place).localeCompare(String(b.place), undefined, { numeric: true }));
}

export const prizeTotalPaise = (prize) =>
  prizeEntries(prize).reduce((s, e) => s + (Number.isFinite(Number(e.value)) ? Number(e.value) : 0), 0);

export function placeLabel(place) {
  const map = { 1: '🥇 1st', 2: '🥈 2nd', 3: '🥉 3rd' };
  if (map[place]) return map[place];
  return /^\d+$/.test(String(place)) ? `${place}th` : String(place);
}

export function friendlyError(e) {
  const m = (e && e.message) || String(e || 'Something went wrong');
  if (/jwt|token.*expired/i.test(m)) return 'Your session expired. Please sign in again.';
  if (/failed to fetch|networkerror|network request/i.test(m)) return 'Network problem. Check your connection and try again.';
  return m;
}

// ---- validation (mirrors server rules; the server is still the real authority) ----
export function validateGamingProfile({ uid, name }) {
  if (!/^[0-9]{5,20}$/.test((uid || '').trim())) return 'BGMI Gaming UID must be 5–20 digits.';
  const n = (name || '').trim();
  if (n.length < 2 || n.length > 40) return 'In-game name must be 2–40 characters.';
  return null;
}

export function validateDisplayName(name) {
  const n = (name || '').trim();
  return n.length >= 1 && n.length <= 40 ? null : 'Display name must be 1–40 characters.';
}

export const isInviteCode = (c) => /^[0-9a-f]{48}$/.test((c || '').trim());

export function validateTournamentForm(f, nowMs = Date.now()) {
  const title = (f.title || '').trim();
  if (title.length < 3 || title.length > 100) return 'Title must be 3–100 characters.';
  if (!TEAM_SIZE[f.mode]) return 'Choose a mode.';
  const map = f.mode === 'tdm' ? 'tdm' : f.map;
  if (f.mode !== 'tdm' && !['livik', 'erangel', 'miramar'].includes(map)) return 'Choose Livik, Erangel or Miramar.';
  if (!(Number(f.feeRupees) >= 0)) return 'Entry fee must be 0 or more.';
  const min = Number(f.minTeams); const max = Number(f.maxTeams);
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min) return 'Check the minimum and maximum slots.';
  if (f.mode === 'tdm' && min < 2) return 'TDM needs at least 2 teams.';
  if (f.mode !== 'tdm' && map === 'livik' && min < 8) return 'Livik minimum is 8 players/teams.';
  if (f.mode !== 'tdm' && ['erangel', 'miramar'].includes(map) && min < 14) return 'Erangel/Miramar minimum is 14 players/teams.';
  const start = Date.parse(f.startsAt);
  if (Number.isNaN(start)) return 'Pick a start date and time.';
  if (start <= nowMs) return 'Start time must be in the future.';
  if (f.regClosesAt) {
    const close = Date.parse(f.regClosesAt);
    if (Number.isNaN(close)) return 'Registration close time is invalid.';
    if (close >= start) return 'Registration must close before the match starts.';
  }
  const places = (f.prizes || []).filter((p) => p !== '' && p !== null && p !== undefined);
  if (places.some((p) => !(Number(p) >= 0))) return 'Prize amounts must be 0 or more.';
  return null;
}

export function buildCreateArgs(f) {
  const map = f.mode === 'tdm' ? 'tdm' : f.map;
  const prize = {};
  (f.prizes || []).forEach((p, i) => { if (p !== '' && p !== null && p !== undefined) prize[String(i + 1)] = toPaise(p); });
  return {
    p_title: f.title.trim(),
    p_mode: f.mode,
    p_map: map,
    p_entry_fee_paise: toPaise(f.feeRupees),
    p_team_size: TEAM_SIZE[f.mode],
    p_min_teams: Number(f.minTeams),
    p_max_teams: Number(f.maxTeams),
    p_prize_structure: prize,
    p_starts_at: new Date(f.startsAt).toISOString(),
    p_registration_closes_at: f.regClosesAt ? new Date(f.regClosesAt).toISOString() : null,
    p_rules: {},
  };
}

export const ACTIVE_REG = ['pending', 'confirmed', 'waitlisted'];
export const myActiveRegistration = (regs, tournamentId) =>
  (regs || []).find((r) => r.tournament_id === tournamentId && ACTIVE_REG.includes(r.status));
