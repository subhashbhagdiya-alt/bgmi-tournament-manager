import React, { useState } from 'react';
import { Countdown, Modal, fmtDate, haptic } from '../components/common.jsx';
import * as api from './api.js';
import {
  MAP_LABEL, MODES, MODE_ICON, MODE_LABEL, POINTS_COST, TEAM_SIZE, entryCostPaise, friendlyError, isInviteCode, liveStatus,
  myActiveRegistration, placeLabel, prizeEntries, prizeTotalPaise, rupees, validateDisplayName, validateGamingProfile,
} from './format.js';

const STATUS_LABEL = { open: 'Open', full: 'Full', closed: 'Closed', locked: 'Locked', live: 'Live', completed: 'Completed', cancelled: 'Cancelled', draft: 'Draft' };
const REG_LABEL = { pending: 'Pending payment', confirmed: 'Confirmed', waitlisted: 'Waitlisted', cancelled: 'Cancelled', rejected: 'Rejected' };

const Empty = ({ icon = '🕹️', children }) => <div className="empty"><span>{icon}</span><p>{children}</p></div>;
const NeedLogin = ({ what, onSignIn }) => (
  <div className="empty"><span>🔐</span><p>Sign in to see {what}.</p><button className="primary" onClick={onSignIn}>Sign in</button></div>
);

// Runs an async action with busy state + toast + error handling.
function useAction(notify) {
  const [busy, setBusy] = useState(false);
  const run = async (fn, okText) => {
    setBusy(true);
    try { const r = await fn(); if (okText) notify(okText); haptic(15); return r === undefined ? true : r; }
    catch (e) { notify(friendlyError(e), 'err'); return false; }
    finally { setBusy(false); }
  };
  return [busy, run];
}

function TournamentCard({ t, now, mine, onOpen }) {
  const status = liveStatus(t, now);
  const reg = myActiveRegistration(mine.regs, t.id);
  return (
    <article className="tournament" onClick={() => onOpen(t)}>
      <div className="t-top">
        <span className="t-icon">{MODE_ICON[t.mode]}</span>
        <div className="t-main">
          <b>{t.title}</b>
          <small>{MAP_LABEL[t.map] || t.map} · {fmtDate(t.startsAt)}{status === 'open' ? <> · starts in <Countdown date={t.startsAt} /></> : null}</small>
        </div>
        <span className={'status ' + status}>{STATUS_LABEL[status] || status}</span>
      </div>
      <div className="t-bottom">
        <small>{MODE_LABEL[t.mode]} · {t.active}/{t.maxTeams} slots · Entry {t.feePaise ? rupees(entryCostPaise(t)) : 'Free'} · Prize {rupees(prizeTotalPaise(t.prize))}</small>
        {reg && <span className="registered">✓ {REG_LABEL[reg.status] || reg.status}</span>}
      </div>
    </article>
  );
}

export function Home({ pub, mine, now, session, setTab, onOpen, onSignIn }) {
  const upcoming = pub.tournaments.filter((t) => ['open', 'full', 'live', 'locked'].includes(liveStatus(t, now))).slice(0, 3);
  const unread = mine.notes.filter((n) => !n.read_at && !n.is_read).length;
  return (
    <section>
      <div className="greet">
        <div className="greet-top"><div><small>Welcome{mine.profile?.display_name ? `, ${mine.profile.display_name}` : ''}</small><h1>Ready to drop?</h1></div></div>
        {session
          ? <div className="mini-stats"><div><small>Points</small><b>{mine.points}</b></div><div><small>Entries</small><b>{mine.regs.filter((r) => ['pending', 'confirmed'].includes(r.status)).length}</b></div><div><small>Alerts</small><b>{unread}</b></div></div>
          : <button className="primary" onClick={onSignIn}>Sign in to join matches</button>}
      </div>
      {pub.error && <div className="notice" role="alert">{pub.error}</div>}
      <div className="section-head"><h2>Upcoming matches</h2><button className="textbtn" onClick={() => setTab('Matches')}>See all →</button></div>
      <div className="tournaments">
        {pub.loading ? <Empty icon="⏳">Loading matches…</Empty>
          : upcoming.length ? upcoming.map((t) => <TournamentCard key={t.id} t={t} now={now} mine={mine} onOpen={onOpen} />)
          : <Empty>No open matches right now. Check back soon.</Empty>}
      </div>
      <div className="quick-grid">
        <button className="qa" onClick={() => setTab('Points')}><span>🎁</span><b>Points</b><small>Earn & redeem</small></button>
        <button className="qa" onClick={() => setTab('Ranks')}><span>📊</span><b>Ranks</b><small>Top players</small></button>
        <button className="qa" onClick={() => setTab('Entries')}><span>👥</span><b>Teams</b><small>Squads & entries</small></button>
      </div>
    </section>
  );
}

export function Matches({ pub, mine, now, onOpen }) {
  const [filter, setFilter] = useState('all');
  const list = pub.tournaments.filter((t) => t.status !== 'draft' && (filter === 'all' || t.mode === filter));
  return (
    <section>
      <h1 className="page-title">Matches</h1>
      <div className="filters">
        {['all', ...MODES].map((m) => <button key={m} className={filter === m ? 'active' : ''} onClick={() => setFilter(m)}>{m === 'all' ? 'All' : MODE_LABEL[m]}</button>)}
      </div>
      <div className="tournaments">
        {list.length ? list.map((t) => <TournamentCard key={t.id} t={t} now={now} mine={mine} onOpen={onOpen} />) : <Empty>No matches found.</Empty>}
      </div>
    </section>
  );
}

export function DetailsModal({ t, now, mine, session, onClose, onSignIn, reload, notify }) {
  const status = liveStatus(t, now);
  const reg = myActiveRegistration(mine.regs, t.id);
  const [busy, run] = useAction(notify);
  const [teamId, setTeamId] = useState('');
  const [couponId, setCouponId] = useState('');
  const [room, setRoom] = useState(null);
  const teams = mine.teams.filter((tm) => tm.mode === t.mode && tm.is_captain !== false);
  const coupons = mine.coupons.filter((c) => c.mode === t.mode);
  const needsTeam = t.teamSize > 1;
  const needsProfile = !mine.game;

  const join = async () => {
    const ok = await run(() => api.registerFor(t.id, needsTeam ? teamId : null, couponId || null),
      couponId ? 'Registered with a free-entry coupon.' : t.feePaise ? 'Entry created. It stays pending until payment is confirmed.' : 'Registered.');
    if (ok) { await reload(); onClose(); }
  };
  const cancel = async () => { if (await run(() => api.cancelRegistration(reg.id), 'Entry cancelled.')) { await reload(); onClose(); } };
  const showRoom = async () => { try { setRoom((await api.myRoom(t.id)) || { none: true }); } catch (e) { notify(friendlyError(e), 'err'); } };

  return (
    <Modal title={t.title} onClose={onClose}>
      <p className="hint">{MODE_LABEL[t.mode]} · {MAP_LABEL[t.map] || t.map} · {fmtDate(t.startsAt)}</p>
      <div className="detail-grid">
        <div><small>Entry</small><b>{t.feePaise ? rupees(entryCostPaise(t)) : 'Free'}</b></div>
        <div><small>Slots</small><b>{t.active}/{t.maxTeams}</b></div>
        <div><small>Prize pool</small><b>{rupees(prizeTotalPaise(t.prize))}</b></div>
      </div>
      <div className="prize-grid">
        {prizeEntries(t.prize).map((p) => <div className="prize-card" key={p.place}><small>{placeLabel(p.place)}</small><b>{rupees(p.value)}</b></div>)}
      </div>
      {reg ? (
        <>
          <div className="notice">Your entry: <b>{REG_LABEL[reg.status] || reg.status}</b>{reg.status === 'pending' && ' — waiting for payment confirmation by the organiser.'}</div>
          {reg.status === 'confirmed' && <button className="primary wide" onClick={showRoom}>Show room ID & password</button>}
          {room && <div className="room">{room.none ? 'Room details are not published yet.' : <>Room ID <b>{room.room_id}</b> · Password <b>{room.room_password || room.password}</b></>}</div>}
          {['pending', 'confirmed', 'waitlisted'].includes(reg.status) && status === 'open' && <button className="danger wide" disabled={busy} onClick={cancel}>Cancel entry</button>}
        </>
      ) : !session ? <button className="primary wide" onClick={() => { onClose(); onSignIn(); }}>Sign in to join</button>
      : needsProfile ? <div className="notice">Add your BGMI UID and in-game name in Profile before joining.</div>
      : (
        <div className="form">
          {needsTeam && (
            <label>Team<select className="input" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">Select your {MODE_LABEL[t.mode]} team…</option>
              {teams.map((tm) => <option key={tm.id || tm.team_id} value={tm.id || tm.team_id}>{tm.name}</option>)}
            </select></label>
          )}
          {coupons.length > 0 && (
            <label>Free-entry coupon<select className="input" value={couponId} onChange={(e) => setCouponId(e.target.value)}>
              <option value="">Don’t use a coupon</option>
              {coupons.map((c) => <option key={c.id} value={c.id}>{MODE_LABEL[c.mode]} · expires {new Date(c.expires_at).toLocaleDateString('en-IN')}</option>)}
            </select></label>
          )}
          {t.feePaise > 0 && !couponId && <p className="hint">Online payment isn’t available in this app yet. A paid entry is saved as <b>pending</b> until the organiser confirms your payment.</p>}
          <button className="primary wide" disabled={busy || status !== 'open' || (needsTeam && !teamId)} onClick={join}>
            {status !== 'open' ? STATUS_LABEL[status] : busy ? 'Please wait…' : couponId ? 'Join with coupon' : t.feePaise ? `Request entry · ${rupees(entryCostPaise(t))}` : 'Join free'}
          </button>
        </div>
      )}
    </Modal>
  );
}

export function Entries({ mine, session, reload, notify, onSignIn }) {
  const [busy, run] = useAction(notify);
  const [name, setName] = useState('');
  const [mode, setMode] = useState('duo');
  const [code, setCode] = useState('');
  if (!session) return <NeedLogin what="your entries and teams" onSignIn={onSignIn} />;

  const create = async () => { if (await run(() => api.createTeam(name, mode), 'Team created.')) { setName(''); reload(); } };
  const join = async () => {
    if (!isInviteCode(code)) return notify('That invite code is not valid.', 'err');
    if (await run(() => api.joinTeam(code), 'Joined the team.')) { setCode(''); reload(); }
  };
  return (
    <section>
      <h1 className="page-title">My entries</h1>
      {mine.regs.length ? mine.regs.map((r) => (
        <div className="card" key={r.id}><b>{r.tournament_title || r.title || 'Match'}</b><small> · {REG_LABEL[r.status] || r.status}</small></div>
      )) : <Empty>No entries yet. Join a match from the Matches tab.</Empty>}

      <h2 className="page-title" style={{ marginTop: 20 }}>My teams</h2>
      {mine.teams.map((tm) => {
        const id = tm.id || tm.team_id;
        return (
          <div className="card" key={id}>
            <div className="card-head"><b>{tm.name}</b><small>{MODE_LABEL[tm.mode] || tm.mode} · {tm.member_count ?? '?'}/{TEAM_SIZE[tm.mode] || '?'} players</small></div>
            {tm.invite_code && <p className="hint">Invite code (share only with teammates):<br /><code style={{ wordBreak: 'break-all' }}>{tm.invite_code}</code></p>}
            <div className="head-actions">
              {tm.invite_code && <button className="chip" disabled={busy} onClick={async () => (await run(() => api.rotateInvite(id), 'New invite code created.')) && reload()}>New code</button>}
              <button className="chip" disabled={busy} onClick={async () => (await run(() => api.leaveTeam(id), 'You left the team.')) && reload()}>Leave</button>
            </div>
          </div>
        );
      })}
      <div className="card form">
        <b>Create a team</b>
        <input className="input" placeholder="Team name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
          {['duo', 'squad', 'tdm'].map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}
        </select>
        <button className="primary" disabled={busy || name.trim().length < 2} onClick={create}>Create team</button>
      </div>
      <div className="card form">
        <b>Join with invite code</b>
        <input className="input" placeholder="48-character code" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="none" autoCorrect="off" />
        <button className="primary" disabled={busy || !code.trim()} onClick={join}>Join team</button>
      </div>
    </section>
  );
}

export function Points({ mine, session, reload, notify, onSignIn }) {
  const [busy, run] = useAction(notify);
  if (!session) return <NeedLogin what="your points" onSignIn={onSignIn} />;
  const redeem = async (mode) => { if (await run(() => api.redeemPoints(mode), `${MODE_LABEL[mode]} free-entry coupon created.`)) reload(); };
  return (
    <section>
      <h1 className="page-title">Points & coupons</h1>
      <div className="balance-card"><small>Your points</small><div className="amounts"><b>{mine.points}</b></div></div>
      <div className="section-head"><h2>Redeem for a free entry</h2></div>
      <div className="modes">
        {Object.entries(POINTS_COST).map(([m, cost]) => (
          <button key={m} className="mode-card" disabled={busy || mine.points < cost} onClick={() => redeem(m)}>
            <span>{MODE_ICON[m]}</span><b>{MODE_LABEL[m]}</b><small>{cost} points</small>
          </button>
        ))}
      </div>
      <div className="section-head"><h2>My coupons</h2></div>
      {mine.coupons.length ? mine.coupons.map((c) => <div className="card" key={c.id}>{MODE_ICON[c.mode]} {MODE_LABEL[c.mode]} free entry · expires {new Date(c.expires_at).toLocaleDateString('en-IN')}</div>) : <Empty icon="🎟️">No coupons yet.</Empty>}
      <div className="section-head"><h2>History</h2></div>
      {mine.history.length ? mine.history.slice(0, 30).map((h, i) => (
        <div className="card" key={h.id || i}><b>{h.delta > 0 ? '+' : ''}{h.delta ?? h.points}</b> <small>· {h.reason || h.kind || 'points'} · {h.created_at ? new Date(h.created_at).toLocaleDateString('en-IN') : ''}</small></div>
      )) : <Empty>No points activity yet.</Empty>}
    </section>
  );
}

export function Ranks({ pub }) {
  return (
    <section>
      <h1 className="page-title">Leaderboard</h1>
      {pub.leaderboard.length ? (
        <div className="leaderboard">
          {pub.leaderboard.map((r, i) => (
            <div className="rank" key={r.user_id || r.display_name || i}>
              <span>{i + 1}</span><b>{r.display_name || r.gaming_name || 'Player'}</b><small>{r.total_points ?? r.points ?? 0} pts · {r.total_kills ?? r.kills ?? 0} kills</small>
            </div>
          ))}
        </div>
      ) : <Empty icon="📊">Rankings appear after the first match results.</Empty>}
    </section>
  );
}

export function Profile({ mine, session, reload, notify, onSignIn, onSignOut, theme }) {
  const [busy, run] = useAction(notify);
  const [dn, setDn] = useState(mine.profile?.display_name || '');
  const [uid, setUid] = useState(mine.game?.gaming_uid || '');
  const [gn, setGn] = useState(mine.game?.gaming_name || '');
  const [tk, setTk] = useState({ category: 'payment', subject: '', message: '' });
  if (!session) return <NeedLogin what="your profile" onSignIn={onSignIn} />;

  const saveName = async () => {
    const err = validateDisplayName(dn); if (err) return notify(err, 'err');
    if (await run(() => api.saveDisplayName(session.user.id, dn), 'Display name saved.')) reload();
  };
  const saveGame = async () => {
    const err = validateGamingProfile({ uid, name: gn }); if (err) return notify(err, 'err');
    if (await run(() => api.saveGameProfile(session.user.id, { uid, name: gn }), 'BGMI profile saved.')) reload();
  };
  const ticket = async () => {
    if (tk.subject.trim().length < 3 || tk.message.trim().length < 5) return notify('Add a subject and a short message.', 'err');
    if (await run(() => api.createTicket(tk), 'Support request sent.')) { setTk({ ...tk, subject: '', message: '' }); reload(); }
  };
  return (
    <section>
      <h1 className="page-title">Profile</h1>
      <div className="card form">
        <small>{session.user.email}</small>
        <label>Display name<input className="input" value={dn} maxLength={40} onChange={(e) => setDn(e.target.value)} /></label>
        <button className="primary" disabled={busy} onClick={saveName}>Save name</button>
      </div>
      <div className="card form">
        <b>BGMI profile</b>
        <label>Gaming UID<input className="input" inputMode="numeric" value={uid} onChange={(e) => setUid(e.target.value)} /></label>
        <label>In-game name<input className="input" value={gn} maxLength={40} onChange={(e) => setGn(e.target.value)} /></label>
        <button className="primary" disabled={busy} onClick={saveGame}>Save BGMI profile</button>
      </div>
      <div className="section-head"><h2>My results</h2></div>
      {mine.results.length ? mine.results.slice(0, 20).map((r, i) => (
        <div className="card" key={r.id || i}><b>{r.tournament_title || 'Match'}</b><small> · #{r.placement} · {r.kills} kills · {rupees(r.prize_paise)}</small></div>
      )) : <Empty>No results yet.</Empty>}
      <div className="card form">
        <b>Contact support</b>
        <select className="input" value={tk.category} onChange={(e) => setTk({ ...tk, category: e.target.value })}>
          {['payment', 'room', 'result', 'account', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input className="input" placeholder="Subject" maxLength={120} value={tk.subject} onChange={(e) => setTk({ ...tk, subject: e.target.value })} />
        <textarea className="input" rows={3} placeholder="What happened?" maxLength={1000} value={tk.message} onChange={(e) => setTk({ ...tk, message: e.target.value })} />
        <button className="primary" disabled={busy} onClick={ticket}>Send</button>
        {mine.tickets.length > 0 && <p className="hint">{mine.tickets.length} earlier request(s).</p>}
      </div>
      {theme}
      <button className="danger wide" onClick={onSignOut}>Sign out</button>
    </section>
  );
}
