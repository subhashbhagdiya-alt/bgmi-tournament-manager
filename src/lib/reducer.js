import { seedTournaments, seedLeaderboard } from '../data/seed.js';
import { entryCost, teamSize, validateRegistration } from './rules.js';

export const POINTS_PER_JOIN = 10;

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

export function initialState() {
  return {
    tournaments: seedTournaments(),
    registrations: [],
    wallet: {
      balance: 250,
      transactions: [{ id: uid(), type: 'credit', amount: 250, note: 'Welcome demo balance', at: now() }],
    },
    profile: { name: 'Player One', ign: 'PlayerOne' },
    leaderboard: seedLeaderboard.map((e) => ({ ...e })),
  };
}

// Guards against corrupted or tampered browser storage crashing the app.
export function isValidState(s) {
  return Boolean(
    s && typeof s === 'object'
    && Array.isArray(s.tournaments) && Array.isArray(s.registrations) && Array.isArray(s.leaderboard)
    && s.wallet && Number.isFinite(s.wallet.balance) && s.wallet.balance >= 0 && Array.isArray(s.wallet.transactions)
    && s.profile && typeof s.profile.ign === 'string' && s.profile.ign.length > 0
    && s.tournaments.every((t) => t && typeof t.id === 'string' && typeof t.name === 'string' && Number.isFinite(t.maxSlots) && !Number.isNaN(new Date(t.date).getTime()))
    && s.registrations.every((r) => r && typeof r.tournamentId === 'string' && Array.isArray(r.players))
    && s.leaderboard.every((e) => e && typeof e.name === 'string' && e.name.length > 0 && Number.isFinite(e.points)),
  );
}

export function addPoints(leaderboard, name, points) {
  const key = name.toLowerCase();
  const idx = leaderboard.findIndex((e) => e.name.toLowerCase() === key);
  if (idx === -1) return [...leaderboard, { name, points }];
  return leaderboard.map((e, i) => (i === idx ? { ...e, points: e.points + points } : e));
}

const tx = (type, amount, note) => ({ id: uid(), type, amount, note, at: now() });

export function reducer(state, action) {
  switch (action.type) {
    case 'ADD_FUNDS': {
      const amount = Number(action.amount);
      if (!(amount > 0) || amount > 5000) return state;
      return {
        ...state,
        wallet: { balance: state.wallet.balance + amount, transactions: [tx('credit', amount, 'Demo top-up'), ...state.wallet.transactions] },
      };
    }

    case 'REGISTER': {
      const t = state.tournaments.find((x) => x.id === action.tournamentId);
      if (validateRegistration(state, t, action) !== null) return state; // UI validates first; this is a safety net
      const cost = entryCost(t);
      const players = action.players.map((p) => p.trim());
      const reg = {
        id: uid(),
        tournamentId: t.id,
        teamName: teamSize(t.mode) > 1 ? action.teamName.trim() : '',
        players,
        paid: cost,
        at: now(),
      };
      return {
        ...state,
        registrations: [...state.registrations, reg],
        wallet: { balance: state.wallet.balance - cost, transactions: [tx('debit', cost, `Entry · ${t.name}`), ...state.wallet.transactions] },
        leaderboard: addPoints(state.leaderboard, state.profile.ign, POINTS_PER_JOIN),
      };
    }

    case 'CANCEL_REGISTRATION': {
      const reg = state.registrations.find((r) => r.id === action.id);
      const t = reg && state.tournaments.find((x) => x.id === reg.tournamentId);
      if (!reg || !t || t.status !== 'open') return state; // can only cancel before the match goes live
      return {
        ...state,
        registrations: state.registrations.filter((r) => r.id !== reg.id),
        wallet: { balance: state.wallet.balance + reg.paid, transactions: [tx('credit', reg.paid, `Refund · ${t.name}`), ...state.wallet.transactions] },
        leaderboard: addPoints(state.leaderboard, state.profile.ign, -POINTS_PER_JOIN),
      };
    }

    case 'ADD_TOURNAMENT': {
      const f = action.tournament;
      const t = {
        id: uid(), name: f.name.trim(), mode: f.mode, map: f.map, fee: Number(f.fee), prizePool: Number(f.prizePool),
        maxSlots: Number(f.maxSlots), filledBase: 0, date: new Date(f.date).toISOString(), status: 'open', roomId: '', roomPass: '',
      };
      return { ...state, tournaments: [t, ...state.tournaments] };
    }

    case 'UPDATE_TOURNAMENT':
      return { ...state, tournaments: state.tournaments.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)) };

    case 'DELETE_TOURNAMENT': {
      const t = state.tournaments.find((x) => x.id === action.id);
      if (!t) return state;
      // refund anyone registered in a tournament that is removed
      const regs = state.registrations.filter((r) => r.tournamentId === t.id);
      const refund = regs.reduce((s, r) => s + r.paid, 0);
      return {
        ...state,
        tournaments: state.tournaments.filter((x) => x.id !== t.id),
        registrations: state.registrations.filter((r) => r.tournamentId !== t.id),
        wallet: refund > 0
          ? { balance: state.wallet.balance + refund, transactions: [tx('credit', refund, `Refund · ${t.name} removed`), ...state.wallet.transactions] }
          : state.wallet,
      };
    }

    case 'AWARD_POINTS': {
      const name = (action.name || '').trim();
      const pts = Number(action.points);
      if (!name || !Number.isFinite(pts) || pts === 0) return state;
      return { ...state, leaderboard: addPoints(state.leaderboard, name, pts) };
    }

    case 'SET_PROFILE': {
      const ign = (action.ign || '').trim();
      if (ign.length < 2) return state;
      return { ...state, profile: { ...state.profile, ign } };
    }

    case 'RESET':
      return initialState();

    default:
      return state;
  }
}
