import React, { useMemo, useState } from 'react';
import { Countdown, Modal, fmtDate } from './common.jsx';
import {
  MODE_NAMES, displayStatus, entryCost, filledSlots, inr, myRegistration, teamSize, validateRegistration,
} from '../lib/rules.js';

const ICON = { Solo: '🎯', Duo: '👥', Squad: '🛡️', TDM: '⚔️' };
const STATUS_LABEL = { open: 'Open', full: 'Full', live: 'Live', completed: 'Completed', cancelled: 'Cancelled' };

export function TournamentList({ state, list, onJoin }) {
  if (list.length === 0) {
    return <div className="empty"><div>🔎</div><h3>No tournaments found</h3><p>Try a different filter or search.</p></div>;
  }
  return (
    <div className="tournaments">
      {list.map((t) => {
        const status = displayStatus(state, t);
        const filled = filledSlots(state, t);
        const reg = myRegistration(state, t.id);
        const unit = teamSize(t.mode) > 1 ? 'teams' : 'players';
        return (
          <div className="tournament" key={t.id}>
            <div className="t-icon">{ICON[t.mode]}</div>
            <div className="t-main">
              <b>{t.name}</b>
              <small>{t.map} · {fmtDate(t.date)}{status === 'open' || status === 'full' ? <> · starts in <Countdown date={t.date} /></> : null}</small>
              <div className="bar" title={`${filled}/${t.maxSlots} ${unit}`}><i style={{ width: Math.min(100, (filled / t.maxSlots) * 100) + '%' }} /></div>
            </div>
            <div className="t-info"><small>ENTRY</small><b>{t.fee ? `${inr(t.fee)}${teamSize(t.mode) > 1 ? '/player' : ''}` : 'Free'}</b></div>
            <div className="t-info"><small>PRIZE</small><b>{inr(t.prizePool)}</b></div>
            <div className="t-info slots"><small>SLOTS</small><b>{filled}/{t.maxSlots} {unit}</b></div>
            <span className={'status ' + status}>{STATUS_LABEL[status]}</span>
            {reg
              ? <span className="registered">✓ Registered</span>
              : <button className="join" disabled={status !== 'open'} onClick={() => onJoin(t)}>{status === 'open' ? 'Join' : STATUS_LABEL[status]}{status === 'open' && <span>→</span>}</button>}
          </div>
        );
      })}
    </div>
  );
}

export default function Tournaments({ state, filter, setFilter, onJoin }) {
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
      <div className="page-title"><h1>Tournaments</h1><p>Find a match, register and get ready to drop.</p></div>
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
      <TournamentList state={state} list={list} onJoin={onJoin} />
    </>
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
        </div>
        {size > 1 && <p className="hint">The captain pays the full team entry from their wallet.</p>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="primary wide" type="submit">Pay {inr(cost)} & join</button>
        <p className="hint">Demo wallet. No real money is charged.</p>
      </form>
    </Modal>
  );
}
