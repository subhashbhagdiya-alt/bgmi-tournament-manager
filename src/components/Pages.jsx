import React, { useState } from 'react';
import { Stat, fmtDate } from './common.jsx';
import { TournamentList } from './Tournaments.jsx';
import { modes } from '../data/seed.js';
import { displayStatus, inr, sortedLeaderboard, teamSize } from '../lib/rules.js';

export function Overview({ state, setTab, setFilter, onJoin }) {
  const open = state.tournaments.filter((t) => displayStatus(state, t) === 'open');
  const upcoming = [...open].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 3);
  const players = state.tournaments.reduce((s, t) => s + (t.filledBase || 0) * teamSize(t.mode), 0)
    + state.registrations.reduce((s, r) => s + r.players.length, 0);
  const pool = open.reduce((s, t) => s + t.prizePool, 0);
  const myPts = state.leaderboard.find((e) => e.name.toLowerCase() === state.profile.ign.toLowerCase())?.points ?? 0;

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">SEASON 01 · OPEN REGISTRATION</span>
          <h1>PLAY. <em>COMPETE.</em><br />CLAIM YOUR WIN.</h1>
          <p>Join tournaments, build your team and climb the arena leaderboard.</p>
          <button className="primary" onClick={() => setTab('Tournaments')}>Explore Tournaments <span>→</span></button>
        </div>
        <div className="hero-art"><div className="ring" /><div className="fighter">🎮</div>
          <div className="hero-chip">🏆 <b>{inr(pool)}</b><small>OPEN PRIZE POOL</small></div></div>
      </section>
      <section className="stats">
        <Stat label="Open Tournaments" value={String(open.length).padStart(2, '0')} icon="🏆" />
        <Stat label="Players Registered" value={players} icon="👥" />
        <Stat label="Open Prize Pool" value={inr(pool)} icon="💸" />
        <Stat label="Your Arena Points" value={myPts} icon="⚡" />
      </section>
      <div className="section-head"><div><h2>Upcoming Matches</h2><p>Find your next competition</p></div><button className="textbtn" onClick={() => setTab('Tournaments')}>View all →</button></div>
      <TournamentList state={state} list={upcoming} onJoin={onJoin} />
      <div className="section-head"><div><h2>Choose Your Mode</h2><p>Pick your style of competition</p></div></div>
      <div className="modes">
        {modes.map((m) => (
          <div className="mode-card" key={m.name}>
            <span className="mode-icon">{m.icon}</span><h3>{m.name}</h3><p>{m.detail}</p>
            <div className="mode-meta">ENTRY <b>{m.entry}</b></div>
            <button onClick={() => { setFilter(m.name); setTab('Tournaments'); }}>Browse {m.name} <span>→</span></button>
          </div>
        ))}
      </div>
    </>
  );
}

export function PrizePool() {
  return (
    <>
      <div className="page-title"><h1>Prize Charts</h1><p>Transparent rewards · Amounts are shown per player or per winning team as labelled.</p></div>
      <div className="prize-grid">
        {modes.map((m) => (
          <div className="prize-card" key={m.name}>
            <div className="prize-head"><span>{m.icon}</span><h2>{m.name}</h2></div>
            <p>{m.detail}</p><div className="fee">{m.entry}</div>
            <table>
              <thead><tr><th>Place</th><th>Reward</th></tr></thead>
              <tbody>{m.prizes.map((p, i) => (
                <tr key={i}><td>{['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'][i]}</td><td>{p}{m.name !== 'TDM' && m.name !== 'Solo' ? ' team total' : ''}</td></tr>
              ))}</tbody>
            </table>
            {m.name === 'TDM' && <p className="small-note">Reward is for winning team; losing team gets 20 points/player, no cash.</p>}
          </div>
        ))}
      </div>
      <div className="notice">⚠️ Prize pools must be funded before a tournament goes live. Verify entry collection, fees, refunds and applicable laws before launch.</div>
    </>
  );
}

export function Leaderboard({ state }) {
  const rows = sortedLeaderboard(state.leaderboard);
  const me = state.profile.ign.toLowerCase();
  return (
    <>
      <div className="page-title"><h1>Leaderboard</h1><p>Season 01 · Top players · +10 points for every tournament you join</p></div>
      <div className="leaderboard">
        {rows.map((e, i) => (
          <div className={'leader ' + (e.name.toLowerCase() === me ? 'me' : '')} key={e.name}>
            <b className="rank">{i + 1}</b><div className="avatar">{e.name[0].toUpperCase()}</div>
            <strong>{e.name}{e.name.toLowerCase() === me ? ' (you)' : ''}</strong><span className="points">{e.points} pts</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function MyTeams({ state, dispatch, setTab, notify }) {
  const regs = [...state.registrations].reverse();
  return (
    <>
      <div className="page-title"><h1>My Teams</h1><p>Your registrations, lineups and match room details.</p></div>
      {regs.length === 0 ? (
        <div className="empty"><div>👥</div><h3>No teams joined yet</h3><p>Join a tournament to see your lineup and room details here.</p>
          <button className="primary" onClick={() => setTab('Tournaments')}>Find tournaments</button></div>
      ) : (
        <div className="cards">
          {regs.map((r) => {
            const t = state.tournaments.find((x) => x.id === r.tournamentId);
            if (!t) return null;
            return (
              <div className="card" key={r.id}>
                <div className="card-head"><div><b>{t.name}</b><small>{t.map} · {fmtDate(t.date)}</small></div><span className={'status ' + t.status}>{t.status}</span></div>
                {r.teamName && <p className="team-name">🛡️ {r.teamName}</p>}
                <ul className="players">{r.players.map((p, i) => <li key={i}>{i === 0 && r.players.length > 1 ? '👑 ' : ''}{p}</li>)}</ul>
                <div className="room">
                  {t.roomId ? <><span>Room ID <b>{t.roomId}</b></span><span>Password <b>{t.roomPass || '—'}</b></span></> : <span>Room details will appear here before the match starts.</span>}
                </div>
                {t.status === 'open' && (
                  <button className="danger" onClick={() => { dispatch({ type: 'CANCEL_REGISTRATION', id: r.id }); notify(`Registration cancelled. ${inr(r.paid)} refunded.`); }}>Cancel & refund {inr(r.paid)}</button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export function Wallet({ state, dispatch, notify }) {
  const [custom, setCustom] = useState('');
  const add = (amount) => {
    const n = Number(amount);
    if (!(n > 0) || n > 5000) return notify('Enter an amount between ₹1 and ₹5,000.', 'error');
    dispatch({ type: 'ADD_FUNDS', amount: n });
    notify(`${inr(n)} added to demo wallet.`);
    setCustom('');
  };
  return (
    <>
      <div className="page-title"><h1>Wallet</h1><p>Demo balance only. Real payments need a payment provider and legal review.</p></div>
      <div className="balance-card"><small>AVAILABLE BALANCE</small><strong>{inr(state.wallet.balance)}</strong></div>
      <div className="quick">
        {[50, 100, 250, 500].map((n) => <button key={n} onClick={() => add(n)}>+ {inr(n)}</button>)}
        <input className="input" type="number" min="1" max="5000" placeholder="Custom" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Custom amount" />
        <button className="primary" onClick={() => add(custom)}>Add</button>
      </div>
      <div className="section-head"><div><h2>Transactions</h2></div></div>
      <div className="leaderboard">
        {state.wallet.transactions.slice(0, 30).map((t) => (
          <div className="leader" key={t.id}>
            <div className="avatar">{t.type === 'credit' ? '+' : '−'}</div>
            <div className="tx"><strong>{t.note}</strong><small>{fmtDate(t.at)}</small></div>
            <span className={'points ' + t.type}>{t.type === 'credit' ? '+' : '−'}{inr(t.amount)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
