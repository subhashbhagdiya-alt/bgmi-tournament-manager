// Pure business rules. No React, no browser APIs, so they are easy to test.

export const TEAM_SIZE = { Solo: 1, Duo: 2, Squad: 4, TDM: 4 };
export const MODE_NAMES = Object.keys(TEAM_SIZE);

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const teamSize = (mode) => TEAM_SIZE[mode] ?? 1;

export const registrationsFor = (state, tournamentId) =>
  state.registrations.filter((r) => r.tournamentId === tournamentId);

export const filledSlots = (state, t) =>
  (t.filledBase || 0) + registrationsFor(state, t.id).length;

export const slotsLeft = (state, t) => Math.max(0, t.maxSlots - filledSlots(state, t));

// open | full | live | completed | cancelled
export function displayStatus(state, t) {
  if (t.status !== 'open') return t.status;
  return slotsLeft(state, t) === 0 ? 'full' : 'open';
}

export const myRegistration = (state, tournamentId) =>
  state.registrations.find((r) => r.tournamentId === tournamentId);

export const entryCost = (t) => t.fee * teamSize(t.mode);

export function validateRegistration(state, t, form) {
  if (!t) return 'Tournament not found.';
  if (displayStatus(state, t) !== 'open') return 'Registration is closed for this tournament.';
  if (myRegistration(state, t.id)) return 'You are already registered for this tournament.';

  const size = teamSize(t.mode);
  const players = (form.players || []).map((p) => (p || '').trim());
  if (players.length !== size) return `${t.mode} needs exactly ${size} player${size > 1 ? 's' : ''}.`;
  if (players.some((p) => p.length < 2 || p.length > 24)) return 'Each in-game name must be 2–24 characters.';
  if (new Set(players.map((p) => p.toLowerCase())).size !== players.length) return 'In-game names must be unique.';

  if (size > 1) {
    const team = (form.teamName || '').trim();
    if (team.length < 2 || team.length > 24) return 'Team name must be 2–24 characters.';
  }
  if (state.wallet.balance < entryCost(t)) return 'Not enough wallet balance. Add funds first.';
  return null;
}

export function validateTournament(f) {
  const name = (f.name || '').trim();
  if (name.length < 3) return 'Tournament name is too short.';
  if (!TEAM_SIZE[f.mode]) return 'Choose a valid mode.';
  if (!(Number(f.fee) >= 0)) return 'Entry fee must be 0 or more.';
  if (!(Number(f.prizePool) >= 0)) return 'Prize pool must be 0 or more.';
  if (!(Number(f.maxSlots) >= 1)) return 'Slots must be at least 1.';
  if (!f.date || Number.isNaN(new Date(f.date).getTime())) return 'Pick a valid start date and time.';
  return null;
}

export function formatCountdown(ms) {
  if (ms <= 0) return 'Started';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}

export function sortedLeaderboard(entries) {
  return [...entries].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}
