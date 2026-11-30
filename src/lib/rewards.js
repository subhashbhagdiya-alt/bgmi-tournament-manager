// Pure gamification + recommendation logic (no React, no browser APIs).
import { displayStatus, entryCost, myRegistration, slotsLeft } from './rules.js';

export const THEMES = [
  { id: 'neon', name: 'Neon Lime', color: '#c8ff34' },
  { id: 'blue', name: 'Cyber Blue', color: '#38bdf8' },
  { id: 'gold', name: 'Royal Gold', color: '#fbbf24' },
  { id: 'crimson', name: 'Crimson', color: '#fb7185' },
];
export const isTheme = (id) => THEMES.some((t) => t.id === id);

export const COINS_PER_JOIN = 10;
export const XP_PER_DAILY = 5;
export const REDEEM_COINS = 100; // coins per bundle
export const REDEEM_RUPEES = 10; // wallet credit per bundle

export const LEVELS = [
  { name: 'Rookie', min: 0 },
  { name: 'Fighter', min: 100 },
  { name: 'Elite', min: 300 },
  { name: 'Master', min: 600 },
  { name: 'Legend', min: 1000 },
];

export function levelFor(xp) {
  const safe = Math.max(0, Number(xp) || 0);
  let index = 0;
  LEVELS.forEach((l, i) => { if (safe >= l.min) index = i; });
  const cur = LEVELS[index];
  const next = LEVELS[index + 1] || null;
  return {
    index,
    name: cur.name,
    next: next ? next.name : null,
    toNext: next ? next.min - safe : 0,
    progress: next ? (safe - cur.min) / (next.min - cur.min) : 1,
  };
}

// ----- Daily reward (7-day streak cycle) -----
const DAILY = [5, 5, 10, 10, 15, 15, 25];
export const DAILY_TABLE = DAILY;
export const dailyCoinsFor = (streak) => DAILY[Math.min(Math.max(streak, 1), 7) - 1];

export function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function prevDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

// Returns null if already claimed today, else { streak, coins }.
export function claimDaily(daily, today) {
  if (daily.last === today) return null;
  const streak = daily.last && daily.last === prevDateKey(today) ? daily.streak + 1 : 1;
  return { streak, coins: dailyCoinsFor(streak) };
}

// Streak that is still alive today (resets to 0 if a day was missed).
export function liveStreak(daily, today) {
  if (daily.last === today || (daily.last && daily.last === prevDateKey(today))) return daily.streak;
  return 0;
}

// ----- Money helpers -----
export function walletSummary(transactions) {
  let spent = 0; let refunded = 0; let added = 0; let redeemed = 0;
  for (const t of transactions) {
    if (t.type === 'debit') spent += t.amount;
    else if (t.note.startsWith('Refund')) refunded += t.amount;
    else if (t.note.startsWith('Redeemed')) redeemed += t.amount;
    else added += t.amount;
  }
  return { spent, refunded, added, redeemed };
}

// ----- Suggestions -----
// Up to `limit` open tournaments the player has not joined, each with a short reason.
export function suggestTournaments(state, nowMs, limit = 3) {
  const open = state.tournaments.filter(
    (t) => displayStatus(state, t) === 'open' && !myRegistration(state, t.id) && new Date(t.date).getTime() > nowMs,
  );
  if (open.length === 0) return [];

  const afford = (t) => state.wallet.balance >= entryCost(t);
  const value = (t) => t.prizePool / Math.max(entryCost(t), 1);
  const picked = [];
  const used = new Set();
  const addFirst = (list, reason) => {
    if (picked.length >= limit) return;
    const t = list.find((x) => !used.has(x.id));
    if (t) { used.add(t.id); picked.push({ tournament: t, reason }); }
  };

  const soonest = [...open].sort((a, b) => new Date(a.date) - new Date(b.date));
  addFirst(soonest, 'Starting soon');

  const affordable = open.filter(afford);
  addFirst([...affordable].sort((a, b) => value(b) - value(a)), 'Best value for your wallet');

  const counts = {};
  for (const r of state.registrations) {
    const t = state.tournaments.find((x) => x.id === r.tournamentId);
    if (t) counts[t.mode] = (counts[t.mode] || 0) + 1;
  }
  const favourite = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  if (favourite) {
    const same = open.filter((t) => t.mode === favourite);
    addFirst([...same.filter(afford), ...same.filter((t) => !afford(t))], `You play ${favourite}`);
  }

  const filling = open.filter((t) => slotsLeft(state, t) / t.maxSlots <= 0.25);
  addFirst([...filling].sort((a, b) => slotsLeft(state, a) - slotsLeft(state, b)), 'Filling fast');

  addFirst([...affordable].sort((a, b) => entryCost(a) - entryCost(b)), 'Low entry');
  return picked;
}
