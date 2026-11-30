import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import * as api from './api.js';
import { friendlyError } from './format.js';

// undefined = still checking, null = signed out, object = signed in
export function useSession() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setSession(data.session); });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  return session;
}

const EMPTY_MINE = {
  loading: false, error: '', profile: null, game: null, regs: [], teams: [], points: 0, history: [], coupons: [],
  notes: [], results: [], tickets: [], isAdmin: false,
};

// Runs a request; on failure keeps a fallback value and remembers the first error.
async function safe(promise, fallback, errors) {
  try { return await promise; } catch (e) { errors.push(friendlyError(e)); return fallback; }
}

export function useLiveData(userId) {
  const [pub, setPub] = useState({ tournaments: [], leaderboard: [], loading: true, error: '' });
  const [mine, setMine] = useState(EMPTY_MINE);

  const reloadPublic = useCallback(async () => {
    const errors = [];
    const [tournaments, leaderboard] = await Promise.all([
      safe(api.listTournaments(), [], errors),
      safe(api.leaderboard(), [], errors),
    ]);
    setPub({ tournaments, leaderboard, loading: false, error: errors[0] || '' });
  }, []);

  const reloadMine = useCallback(async () => {
    if (!userId) { setMine(EMPTY_MINE); return; }
    const errors = [];
    const profile = await safe(api.ensureProfile(userId), null, errors);
    const [game, regs, teams, points, history, coupons, notes, results, tickets, isAdmin] = await Promise.all([
      safe(api.getGameProfile(userId), null, errors),
      safe(api.myRegistrations(), [], errors),
      safe(api.myTeams(), [], errors),
      safe(api.myPoints(), 0, errors),
      safe(api.pointsHistory(), [], errors),
      safe(api.myCoupons(), [], errors),
      safe(api.myNotifications(), [], errors),
      safe(api.myResults(), [], errors),
      safe(api.mySupportTickets(), [], errors),
      safe(api.isAdmin(), false, errors),
    ]);
    setMine({ loading: false, error: errors[0] || '', profile, game, regs, teams, points, history, coupons, notes, results, tickets, isAdmin: Boolean(isAdmin) });
  }, [userId]);

  useEffect(() => { reloadPublic(); }, [reloadPublic]);
  useEffect(() => { reloadMine(); }, [reloadMine]);

  return { pub, mine, reloadPublic, reloadMine };
}
