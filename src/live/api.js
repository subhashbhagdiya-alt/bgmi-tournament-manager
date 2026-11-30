import { supabase } from '../lib/supabase.js';
import { capacityMap, mapTournament } from './format.js';

// Every call goes through Supabase Row Level Security or server-side functions (RPC).
// The browser never writes balances, registrations or results directly.
const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.message || 'Request failed');
  return data;
};
const rpc = async (name, args) => unwrap(await supabase.rpc(name, args));

// ---- public ----
export async function listTournaments() {
  const [rows, caps] = await Promise.all([
    supabase.from('tournaments').select('*').order('starts_at', { ascending: true, nullsFirst: false }).then(unwrap),
    rpc('get_tournament_capacity'),
  ]);
  const cap = capacityMap(caps);
  return (rows || []).map((r) => mapTournament(r, cap));
}
export const leaderboard = () => rpc('get_public_leaderboard');

// ---- profile ----
export async function ensureProfile(userId) {
  const get = async () => unwrap(await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle());
  const found = await get();
  if (found) return found;
  const { error } = await supabase.from('profiles').insert({ user_id: userId });
  if (error && !/duplicate|unique/i.test(error.message)) throw new Error(error.message);
  return get();
}
export async function saveDisplayName(userId, displayName) {
  unwrap(await supabase.from('profiles').update({ display_name: displayName.trim() }).eq('user_id', userId));
}
export const getGameProfile = async (userId) =>
  unwrap(await supabase.from('player_game_profiles').select('*').eq('user_id', userId).maybeSingle());
export async function saveGameProfile(userId, { uid, name }) {
  unwrap(await supabase.from('player_game_profiles').upsert(
    { user_id: userId, game: 'BGMI', gaming_uid: uid.trim(), gaming_name: name.trim(), updated_at: new Date().toISOString() },
    { onConflict: 'user_id' },
  ));
}
export const isAdmin = () => rpc('is_app_admin');

// ---- registrations ----
export const myRegistrations = () => rpc('get_my_registrations');
export const registerFor = (tournamentId, teamId, couponId) =>
  rpc('register_for_tournament', { p_tournament_id: tournamentId, p_team_id: teamId || null, p_free_entry_coupon_id: couponId || null });
export const cancelRegistration = (id) => rpc('cancel_my_registration', { p_registration_id: id });
export const myRoom = async (tournamentId) => {
  const rows = await rpc('get_my_tournament_room', { p_tournament_id: tournamentId });
  return Array.isArray(rows) ? rows[0] || null : rows;
};

// ---- teams ----
export const myTeams = async () => (await rpc('get_my_teams')) || [];
export const createTeam = (name, mode) => rpc('create_team', { p_name: name.trim(), p_mode: mode });
export const joinTeam = (code) => rpc('join_team_by_code', { p_invite_code: code.trim() });
export const rotateInvite = (teamId) => rpc('rotate_team_invite', { p_team_id: teamId });
export const leaveTeam = (teamId) => rpc('leave_team', { p_team_id: teamId });
export const removeMember = (teamId, userId) => rpc('captain_remove_team_member', { p_team_id: teamId, p_user_id: userId });

// ---- points & coupons ----
export const myPoints = async () => Number((await rpc('get_my_points')) || 0);
export const pointsHistory = () => rpc('get_my_points_history');
export const redeemPoints = (mode) => rpc('redeem_points_for_free_entry', { p_mode: mode });
export const myCoupons = async () =>
  unwrap(await supabase.from('free_entry_coupons').select('*').eq('status', 'available').gt('expires_at', new Date().toISOString()).order('expires_at'));

// ---- notifications, results, support ----
export const myNotifications = () => rpc('get_my_notifications');
export const markRead = (id) => rpc('mark_notification_read', { p_notification_id: id });
export const myResults = () => rpc('get_my_match_results');
export const mySupportTickets = () => rpc('get_my_support_tickets');
export const createTicket = ({ registrationId, category, subject, message }) =>
  rpc('create_support_ticket', { p_registration_id: registrationId || null, p_category: category, p_subject: subject.trim(), p_message: message.trim() });

// ---- admin (server checks is_app_admin on every call) ----
export const adminTournaments = () => rpc('admin_list_tournaments');
export const adminCreate = (args) => rpc('admin_create_tournament', args);
export const adminSetStatus = (id, status) => rpc('admin_set_tournament_status', { p_tournament_id: id, p_status: status });
export const adminSetRoom = (id, roomId, password) => rpc('admin_set_room_credentials', { p_tournament_id: id, p_room_id: roomId, p_password: password });
export const adminRegistrations = (id) => rpc('admin_get_registrations', { p_tournament_id: id });
export const adminRecordResult = (a) => rpc('admin_record_match_result', {
  p_registration_id: a.registrationId, p_placement: a.placement, p_kills: a.kills, p_points: a.points, p_prize_paise: a.prizePaise,
});

// ---- auth ----
export const signIn = async (email, password) => {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
};
export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  return { needsConfirm: !data.session };
}
export const signOut = () => supabase.auth.signOut();
