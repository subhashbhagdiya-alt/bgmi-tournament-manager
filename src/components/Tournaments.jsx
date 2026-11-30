import React, { useMemo, useState } from 'react';
import { Countdown, Modal, fmtDate } from './common.jsx';
import { modes } from '../data/seed.js';
import {
  MODE_NAMES, displayStatus, entryCost, filledSlots, inr, myRegistration, teamSize, validateRegistration,
} from '../lib/rules.js';

export const MODE_ICON = { Solo: '🎯', Duo: '👥', Squad: '🛡️', TDM: '⚔️' };
const STATUS_LABEL = { open: 'Open', full: 'Full', live: 'Live', completed: 'Completed', cancelled: 'Cancelled' };

const RULES = {
  Solo: ['One player per slot, every player for themselves.', 'Maps: Livik, Erangel or Miramar.', 'Be in the room 10 minutes before start.'],
  Duo: ['2 players per team; the captain pays the full entry.', 'Maps: Livik, Erangel or Miramar.', 'Both in-game names must match your BGMI profile.'],
  Squad: ['4 players per team; the captain pays the full entry.', 'Maps: Livik, Erangel or Miramar.', 'All four in-game names must match your BGMI profile.'],
  TDM: ['4 vs 4 team deathmatch on an admin-selected map.', 'Only the winning team gets cash; the losing team earns 20 points per player.', 'Be in the room 10 minutes before start.'],
};

export function TournamentCard({ state, t, onJoin, onOpen }) {
  const status = displayStatus(state, t);
  const filled = filledSlots(state, t);
  const reg = myRegistration(state, t.id);
  const unit = teamSize(t.mode) > 1 ? 'teams' : 'players';
  const open = () => onOpen(t);
  return (
    <div className="tournament" role="button" tabIndex={0} aria-label={`${t.name}, details`} onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      <div className="t-top">
        <div className="t-icon">{MODE_ICON[t.mode]}</div>
        <div className="t-main">
          <b>{t.name}</b>
          <small>{t.map} · {fmtDate(t.date)}{status === 'open' || status === 'full' ? <> · starts in <Countdown date={t.date} /></> : null}</small>
        </div>
        <span className={'status ' + status}>{STATUS_LABEL[status]}</span>
      </div>
      <div className="bar" title={`${filled}/${t.maxSlots} ${unit}`}><i style={{ width: Math.min(100, (filled / t.maxSlots) * 100) + '%' }} /></div>
      <div className="t-bottom">
        <div className="t-info"><small>ENTRY</small><b>{t.fee ? `${inr(t.fee)}${teamSize(t.mode) > 1 ? '/player' : ''}` : 'Free'}</b></div>
        <div className="t-info"><small>PRIZE</small><b>{inr(t.prizePool)}</b></div>
        <div className="t-info"><small>SLOTS</small><b>{filled}/{t.maxSlots}</b></div>
        {reg
          ? <span className="registered">✓ Registered</span>
          : <button className="join" disabled={status !== 'open'} onClick={(e) => { e.stopPropagation(); onJoin(t); }}>{status === 'open' ? 'Join' : STATUS_LABEL[status]}{status === 'open' && <span>→</span>}</button>}
      </div>
    </div>
  );
}

export function TournamentList({ state, list, onJoin, onOpen }) {
  if (list.length === 0) {
    return <div className="empty"><div>🔎</div><h3>No tournaments found</h3><p>Try a different filter or search.</p></div>;
  }
  return <div className="tournaments">{list.map((t) => <TournamentCard key={t.id} state={state} t={t} onJoin={onJoin} onOpen={onOpen} />)}</div>;
}

export default function Tournaments({ state, filter, setFilter, onJoin, onOpen }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('soon');
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = state.tournaments.filter(
      (t) => (filter === 'All' || t.mode === filter) && (!term || t.name.toLowerCase().includes(term) || t.map.toLowerCase().includes(term)),
    );
    const by = {
      soon: (a, b) => new Date(a.date) - new Date(b.date),
      prize: (a, b) => b.prizePool - a.prizePool,
      fee: (a, b) => a.fee - b.fee,
    }[sort];
    return out.sort(by);
  }, [state.tournaments, filter, q, sort]);

  return (
    <>
      <div className="page-title"><h1>Tournaments</h1><p>Tap a match for details, or hit Join to register.</p></div>
      <div className="toolbar">
        <div className="filters">
          {['All', ...MODE_NAMES].map((f) => <button className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)} key={f}>{f}</button>)}
        </div>
        <input className="input" type="search" placeholder="Search name or map…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search tournaments" />
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort tournaments">
          <option value="soon">Starting soon</option>
          <option value="prize">Highest prize</option>
          <option value="fee">Lowest entry</option>
        </select>
      </div>
      <TournamentList state={state} list={list} onJoin={onJoin} onOpen={onOpen} />
    </>
  );
}

export function DetailsModal({ state, tournament: t, onClose, onJoin }) {
  const status = displayStatus(state, t);
  const reg = myRegistration(state, t.id);
  const mode = modes.find((m) => m.name === t.mode);
  const unit = teamSize(t.mode) > 1 ? 'teams' : 'players';
  return (
    <Modal title={t.name} onClose={onClose}>
      <div className="detail-grid">
        <div><small>ENTRY</small><b>{t.fee ? inr(entryCost(t)) : 'Free'}</b></div>
        <div><small>PRIZE POOL</small><b>{inr(t.prizePool)}</b></div>
        <div><small>SLOTS</small><b>{filledSlots(state, t)}/{t.maxSlots} {unit}</b></div>
      </div>
      <p className="hint" style={{ marginBottom: 12 }}>{t.mode} · {t.map} · {fmtDate(t.date)}{status === 'open' ? <> · starts in <Countdown date={t.date} /></> : ''}</p>
      <h3 style={{ fontSize: 13, marginBottom: 8 }}>Prize chart ({t.mode})</h3>
      <table>
        <tbody>{mode.prizes.map((p, i) => <tr key={i}><td>{['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'][i]}</td><td>{p}</td></tr>)}</tbody>
      </table>
      <h3 style={{ fontSize: 13, margin: '16px 0 8px' }}>Rules</h3>
      <ul className="rules">{RULES[t.mode].map((r) => <li key={r}>{r}</li>)}</ul>
      {reg && (
        <div className="room" style={{ marginBottom: 12 }}>
          {t.roomId ? <><span>Room ID <b>{t.roomId}</b></span><span>Password <b>{t.roomPass || '—'}</b></span></> : <span>You are registered. Room details appear here before the match.</span>}
        </div>
      )}
      {reg
        ? <button className="primary wide" onClick={onClose}>✓ You are registered</button>
        : <button className="primary wide" disabled={status !== 'open'} onClick={() => { onClose(); onJoin(t); }}>{status === 'open' ? `Join · ${inr(entryCost(t))}` : STATUS_LABEL[status]}</button>}
    </Modal>
  );
}

export function JoinModal({ state, tournament: t, onClose, onSubmit }) {
  const size = teamSize(t.mode);
  const [teamName, setTeamName] = useState('');
  const [players, setPlayers] = useState(() => Array.from({ length: size }, (_, i) => (i === 0 ? state.profile.ign : '')));
  const [error, setError] = useState('');
  const cost = entryCost(t);

  const submit = (e) => {
    e.preventDefault();
    const err = validateRegistration(state, t, { teamName, players });
    if (err) return setError(err);
    onSubmit({ tournamentId: t.id, teamName, players });
  };

  return (
    <Modal title={`Join · ${t.name}`} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {size > 1 && (
          <label>Team name
            <input className="input" value={teamName} maxLength={24} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. Night Reapers" autoFocus />
          </label>
        )}
        {players.map((p, i) => (
          <label key={i}>{size > 1 ? (i === 0 ? 'Captain in-game name' : `Player ${i + 1} in-game name`) : 'In-game name'}
            <input className="input" value={p} maxLength={24} placeholder="BGMI in-game name"
              onChange={(e) => setPlayers(players.map((x, j) => (j === i ? e.target.value : x)))} />
          </label>
        ))}
        <div className="summary">
          <div><span>Entry fee</span><b>{inr(t.fee)} × {size}</b></div>
          <div><span>Total</span><b>{inr(cost)}</b></div>
          <div><span>Wallet balance</span><b>{inr(state.wallet.balance)}</b></div>
          <div><span>You earn</span><b>+10 coins · +10 XP</b></div>
        </div>
        {size > 1 && <p className="hint">The captain pays the full team entry from their wallet.</p>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="primary wide" type="submit">Pay {inr(cost)} & join</button>
        <p className="hint">Demo wallet. No real money is charged.</p>
      </form>
    </Modal>
  );
}
