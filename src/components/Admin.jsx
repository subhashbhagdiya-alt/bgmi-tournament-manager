import React, { useState } from 'react';
import { fmtDate } from './common.jsx';
import { modes } from '../data/seed.js';
import { MODE_NAMES, displayStatus, filledSlots, inr, validateTournament } from '../lib/rules.js';

const STATUSES = ['open', 'live', 'completed', 'cancelled'];
const blank = () => ({ name: '', mode: 'Solo', map: 'Livik', fee: 10, prizePool: 100, maxSlots: 50, date: '' });

export default function Admin({ state, dispatch, notify }) {
  const [form, setForm] = useState(blank);
  const [err, setErr] = useState('');
  const [award, setAward] = useState({ name: '', points: 50 });
  const maps = modes.find((m) => m.name === form.mode).maps;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const changeMode = (e) => {
    const mode = e.target.value;
    setForm((f) => ({ ...f, mode, map: modes.find((m) => m.name === mode).maps[0], maxSlots: mode === 'TDM' ? 2 : f.maxSlots }));
  };

  const create = (e) => {
    e.preventDefault();
    const problem = validateTournament(form);
    if (problem) return setErr(problem);
    dispatch({ type: 'ADD_TOURNAMENT', tournament: form });
    notify('Tournament created.');
    setForm(blank());
    setErr('');
  };

  return (
    <>
      <div className="page-title"><h1>Admin</h1><p>Demo admin tools. Anyone can open this in the prototype, so real admin access must be protected by login and server-side roles.</p></div>

      <div className="card">
        <h3>Create tournament</h3>
        <form className="grid-form" onSubmit={create}>
          <label>Name<input className="input" value={form.name} onChange={set('name')} placeholder="Erangel Night Cup" /></label>
          <label>Mode<select className="input" value={form.mode} onChange={changeMode}>{MODE_NAMES.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Map<select className="input" value={form.map} onChange={set('map')}>{maps.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Entry fee per player (₹)<input className="input" type="number" min="0" value={form.fee} onChange={set('fee')} /></label>
          <label>Prize pool (₹)<input className="input" type="number" min="0" value={form.prizePool} onChange={set('prizePool')} /></label>
          <label>{form.mode === 'Solo' ? 'Max players' : 'Max teams'}<input className="input" type="number" min="1" value={form.maxSlots} onChange={set('maxSlots')} /></label>
          <label>Start time<input className="input" type="datetime-local" value={form.date} onChange={set('date')} /></label>
          <div className="form-actions"><button className="primary" type="submit">Create</button></div>
        </form>
        {err && <div className="form-error" role="alert">{err}</div>}
      </div>

      <div className="section-head"><div><h2>Manage tournaments</h2><p>Status, room credentials and removal</p></div></div>
      <div className="cards">
        {state.tournaments.map((t) => (
          <div className="card" key={t.id}>
            <div className="card-head"><div><b>{t.name}</b><small>{t.mode} · {t.map} · {fmtDate(t.date)}</small></div>
              <span className={'status ' + displayStatus(state, t)}>{displayStatus(state, t)}</span></div>
            <small>{filledSlots(state, t)}/{t.maxSlots} slots · prize {inr(t.prizePool)}</small>
            <div className="grid-form compact">
              <label>Status<select className="input" value={t.status} onChange={(e) => dispatch({ type: 'UPDATE_TOURNAMENT', id: t.id, patch: { status: e.target.value } })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label>Room ID<input className="input" value={t.roomId} onChange={(e) => dispatch({ type: 'UPDATE_TOURNAMENT', id: t.id, patch: { roomId: e.target.value } })} /></label>
              <label>Room password<input className="input" value={t.roomPass} onChange={(e) => dispatch({ type: 'UPDATE_TOURNAMENT', id: t.id, patch: { roomPass: e.target.value } })} /></label>
            </div>
            <button className="danger" onClick={() => { if (window.confirm(`Delete "${t.name}"? Registered players are refunded.`)) { dispatch({ type: 'DELETE_TOURNAMENT', id: t.id }); notify('Tournament deleted.'); } }}>Delete</button>
          </div>
        ))}
      </div>

      <div className="section-head"><div><h2>Award points</h2><p>Add result points to a player on the leaderboard</p></div></div>
      <form className="card grid-form" onSubmit={(e) => {
        e.preventDefault();
        if (!award.name.trim() || !Number(award.points)) return notify('Enter a player name and non-zero points.', 'error');
        dispatch({ type: 'AWARD_POINTS', name: award.name, points: award.points });
        notify(`${award.points} points awarded to ${award.name.trim()}.`);
        setAward({ name: '', points: 50 });
      }}>
        <label>Player in-game name<input className="input" value={award.name} onChange={(e) => setAward({ ...award, name: e.target.value })} /></label>
        <label>Points<input className="input" type="number" value={award.points} onChange={(e) => setAward({ ...award, points: e.target.value })} /></label>
        <div className="form-actions"><button className="primary" type="submit">Award</button></div>
      </form>

      <div className="section-head"><div><h2>Demo data</h2></div></div>
      <button className="danger" onClick={() => { if (window.confirm('Reset all demo data?')) { dispatch({ type: 'RESET' }); notify('Demo data reset.'); } }}>Reset demo data</button>
    </>
  );
}
