import React, { useState } from 'react';
import { Countdown, Stat, fmtDate, haptic } from './common.jsx';
import { MODE_ICON, TournamentList } from './Tournaments.jsx';
import { modes } from '../data/seed.js';
import { displayStatus, entryCost, inr, sortedLeaderboard, teamSize } from '../lib/rules.js';
import {
  COINS_PER_JOIN, DAILY_TABLE, REDEEM_COINS, REDEEM_RUPEES, XP_PER_DAILY, claimDaily, dateKey, levelFor, liveStreak,
  suggestTournaments, walletSummary,
} from '../lib/rewards.js';

const myXp = (state) => state.leaderboard.find((e) => e.name.toLowerCase() === state.profile.ign.toLowerCase())?.points ?? 0;

export function Home({ state, setTab, setFilter, onJoin, onOpen }) {
  const now = Date.now();
  const open = state.tournaments.filter((t) => displayStatus(state, t) === 'open');
  const upcoming = [...open].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 4);
  const suggestions = suggestTournaments(state, now);
  const players = state.tournaments.reduce((s, t) => s + (t.filledBase || 0) * teamSize(t.mode), 0)
    + state.registrations.reduce((s, r) => s + r.players.length, 0);
  const pool = open.reduce((s, t) => s + t.prizePool, 0);
  const xp = myXp(state);
  const lvl = levelFor(xp);
  const canClaim = claimDaily(state.daily, dateKey()) !== null;
  const ign = state.profile.ign;

  return (
    <>
      <section className="greet">
        <div className="greet-top">
          <div className="avatar">{ign[0].toUpperCase()}</div>
          <div><small>Welcome back</small><h1>{ign}</h1></div>
          <span className="lvl">{lvl.name}</span>
        </div>
        <div className="xp">
          <div className="xp-row"><span>{xp} XP</span><span>{lvl.next ? `${lvl.toNext} XP to ${lvl.next}` : 'Max level'}</span></div>
          <div className="meter"><i style={{ width: Math.round(lvl.progress * 100) + '%' }} /></div>
        </div>
      </section>

      <div className="quick-grid">
        <button className="qa" onClick={() => setTab('Tournaments')}><span>🏆</span>Matches</button>
        <button className="qa" onClick={() => setTab('Wallet')}><span>💳</span>Add money</button>
        <button className="qa" onClick={() => setTab('Rewards')}><span>🎁</span>Rewards{canClaim && <i className="dot" />}</button>
        <button className="qa" onClick={() => setTab('Prize Pool')}><span>💰</span>Prizes</button>
        <button className="qa" onClick={() => setTab('Leaderboard')}><span>📊</span>Ranks</button>
      </div>

      <section className="stats">
        <Stat label="Wallet" value={inr(state.wallet.balance)} icon="💳" />
        <Stat label="Coins" value={state.coins} icon="🪙" />
        <Stat label="Open Prize Pool" value={inr(pool)} icon="💸" />
        <Stat label="Players Registered" value={players} icon="👥" />
      </section>

      <div className="section-head"><div><h2>Recommended for you</h2><p>Picked from your wallet and play style</p></div></div>
      {suggestions.length === 0 ? (
        <div className="empty"><div>🎯</div><h3>No suggestions right now</h3><p>New tournaments will show up here. Joined ones are hidden.</p></div>
      ) : (
        <div className="scroller">
          {suggestions.map(({ tournament: t, reason }) => (
            <button className="sg-card" key={t.id} onClick={() => onOpen(t)}>
              <span className="reason">{reason}</span>
              <b>{MODE_ICON[t.mode]} {t.name}</b>
              <div className="sg-meta"><span>Entry <strong>{inr(entryCost(t))}</strong></span><span>Prize <strong>{inr(t.prizePool)}</strong></span><span><Countdown date={t.date} /></span></div>
            </button>
          ))}
        </div>
      )}
      {state.wallet.balance < 10 && <div className="tip">Your wallet is low. <button className="textbtn" onClick={() => setTab('Wallet')}>Add money →</button></div>}

      <div className="section-head"><div><h2>Upcoming Matches</h2><p>Find your next competition</p></div><button className="textbtn" onClick={() => setTab('Tournaments')}>View all →</button></div>
      <TournamentList state={state} list={upcoming} onJoin={onJoin} onOpen={onOpen} />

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
      <div className="page-title"><h1>Leaderboard</h1><p>Season 01 · Top players by XP</p></div>
      <div className="leaderboard">
        {rows.map((e, i) => (
          <div className={'leader ' + (e.name.toLowerCase() === me ? 'me' : '')} key={e.name}>
            <b className="rank">{i + 1}</b><div className="avatar">{e.name[0].toUpperCase()}</div>
            <strong>{e.name}{e.name.toLowerCase() === me ? ' (you)' : ''}</strong><span className="points">{e.points} XP</span>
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

export function Wallet({ state, dispatch, notify, setTab }) {
  const [custom, setCustom] = useState('');
  const sum = walletSummary(state.wallet.transactions);
  const affordable = state.tournaments.filter((t) => displayStatus(state, t) === 'open' && entryCost(t) <= state.wallet.balance).length;
  const cheapest = state.tournaments.filter((t) => displayStatus(state, t) === 'open').reduce((m, t) => Math.min(m, entryCost(t)), Infinity);

  const add = (amount) => {
    const n = Number(amount);
    if (!(n > 0) || n > 5000) return notify('Enter an amount between ₹1 and ₹5,000.', 'error');
    dispatch({ type: 'ADD_FUNDS', amount: n });
    haptic();
    notify(`${inr(n)} added to demo wallet.`);
    setCustom('');
  };
  return (
    <>
      <div className="page-title"><h1>Wallet</h1><p>Demo balance only. Real payments need a payment provider and legal review.</p></div>
      <div className="balance-card"><small>AVAILABLE BALANCE</small><strong>{inr(state.wallet.balance)}</strong></div>
      <div className="mini-stats">
        <div><small>SPENT ON ENTRIES</small><b>{inr(sum.spent)}</b></div>
        <div><small>REFUNDED</small><b>{inr(sum.refunded)}</b></div>
        <div><small>ADDED</small><b>{inr(sum.added)}</b></div>
        <div><small>FROM COINS</small><b>{inr(sum.redeemed)}</b></div>
      </div>
      <div className="amounts">
        {[50, 100, 250, 500].map((n) => <button key={n} onClick={() => add(n)}>+ {inr(n)}</button>)}
        <input className="input" type="number" inputMode="numeric" min="1" max="5000" placeholder="Custom" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Custom amount" />
        <button className="primary" onClick={() => add(custom)}>Add</button>
      </div>
      <div className="tip">
        {Number.isFinite(cheapest)
          ? (affordable > 0
            ? <>You can join <b>{affordable}</b> open tournament{affordable === 1 ? '' : 's'} with this balance. <button className="textbtn" onClick={() => setTab('Tournaments')}>Browse →</button></>
            : <>Cheapest open entry is {inr(cheapest)}. Add money or <button className="textbtn" onClick={() => setTab('Rewards')}>redeem coins →</button></>)
          : 'No open tournaments right now.'}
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

export function Rewards({ state, dispatch, notify }) {
  const today = dateKey();
  const xp = myXp(state);
  const lvl = levelFor(xp);
  const preview = claimDaily(state.daily, today);
  const streak = liveStreak(state.daily, today);
  const claimedToday = state.daily.last === today;
  const doneDays = streak > 0 ? ((streak - 1) % 7) + 1 : 0;
  const nextDay = claimedToday ? 0 : (streak % 7) + 1;
  const bundles = Math.floor(state.coins / REDEEM_COINS);

  const claim = () => {
    if (!preview) return;
    dispatch({ type: 'CLAIM_DAILY', today });
    haptic(20);
    notify(`+${preview.coins} coins and +${XP_PER_DAILY} XP. Day ${preview.streak} streak!`);
  };
  const redeem = (n) => {
    dispatch({ type: 'REDEEM_COINS', bundles: n });
    haptic(20);
    notify(`${inr(n * REDEEM_RUPEES)} added to your wallet.`);
  };

  return (
    <>
      <div className="page-title"><h1>Rewards</h1><p>Earn coins by playing, turn them into wallet money.</p></div>

      <div className="lvl-card">
        <div className="greet-top"><div><small>YOUR LEVEL</small><h1>{lvl.name}</h1></div><span className="lvl">{xp} XP</span></div>
        <div className="xp">
          <div className="xp-row"><span>{lvl.next ? `Next: ${lvl.next}` : 'You reached the top level'}</span><span>{lvl.next ? `${lvl.toNext} XP to go` : ''}</span></div>
          <div className="meter"><i style={{ width: Math.round(lvl.progress * 100) + '%' }} /></div>
        </div>
      </div>

      <div className="section-head"><div><h2>Daily reward</h2><p>Come back every day to grow your streak</p></div></div>
      <div className="card">
        <div className="streak">
          {DAILY_TABLE.map((c, i) => (
            <div key={i} className={'day ' + (i < doneDays ? 'done ' : '') + (i + 1 === nextDay ? 'next' : '')}>Day {i + 1}<b>{i < doneDays ? '✓' : `+${c}`}</b></div>
          ))}
        </div>
        <button className="primary" disabled={!preview} onClick={claim}>
          {preview ? `Claim +${preview.coins} coins` : 'Come back tomorrow'}
        </button>
      </div>

      <div className="section-head"><div><h2>Coins</h2><p>{REDEEM_COINS} coins = {inr(REDEEM_RUPEES)} in your wallet</p></div></div>
      <div className="card">
        <div className="greet-top"><div><small>YOUR COINS</small><h1>🪙 {state.coins}</h1></div></div>
        <div className="amounts" style={{ marginTop: 0 }}>
          <button disabled={bundles < 1} onClick={() => redeem(1)}>Redeem {REDEEM_COINS} → {inr(REDEEM_RUPEES)}</button>
          <button disabled={bundles < 2} onClick={() => redeem(bundles)}>Redeem max → {inr(bundles * REDEEM_RUPEES)}</button>
        </div>
        {bundles < 1 && <p className="hint">You need {REDEEM_COINS - state.coins} more coins to redeem.</p>}
      </div>

      <div className="section-head"><div><h2>How to earn</h2></div></div>
      <div className="card">
        <ul className="earn">
          <li>Join a tournament: +{COINS_PER_JOIN} coins and +10 XP</li>
          <li>Claim your daily reward: up to +25 coins and +{XP_PER_DAILY} XP</li>
          <li>Win matches: the admin awards extra XP</li>
        </ul>
        <p className="hint">Coins and XP are demo values stored in this browser. Cancelling a registration takes its coins back.</p>
      </div>
    </>
  );
}
