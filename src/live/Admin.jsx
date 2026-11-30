import React, { useEffect, useState } from 'react';
import * as api from './api.js';
import { MODES, MODE_LABEL, buildCreateArgs, friendlyError, rupees, validateTournamentForm } from './format.js';

const STATUSES = ['draft', 'open', 'closed', 'locked', 'live', 'completed', 'cancelled'];
const blank = { title: '', mode: 'squad', map: 'erangel', feeRupees: 0, minTeams: 14, maxTeams: 25, startsAt: '', regClosesAt: '', prizes: ['', '', ''] };

export default function Admin({ reload, notify }) {
  const [list, setList] = useState([]);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(null);
  const [regs, setRegs] = useState([]);
  const [room, setRoom] = useState({ id: '', pw: '' });
  const [res, setRes] = useState({ registrationId: '', placement: 1, kills: 0, points: 0, prizePaise: 0 });

  const load = async () => { try { setList((await api.adminTournaments()) || []); } catch (e) { notify(friendlyError(e), 'err'); } };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!sel) return;
    api.adminRegistrations(sel).then((r) => setRegs(r || [])).catch((e) => notify(friendlyError(e), 'err'));
  }, [sel]);

  const act = async (fn, ok) => {
    setBusy(true);
    try { await fn(); notify(ok); await load(); reload(); return true; }
    catch (e) { notify(friendlyError(e), 'err'); return false; }
    finally { setBusy(false); }
  };
  const create = async () => {
    const err = validateTournamentForm(f); if (err) return notify(err, 'err');
    if (await act(() => api.adminCreate(buildCreateArgs(f)), 'Tournament created as draft.')) setF(blank);
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <section>
      <h1 className="page-title">Admin</h1>
      <div className="card form">
        <b>Create tournament</b>
        <input className="input" placeholder="Title" value={f.title} onChange={set('title')} />
        <div className="grid-form compact">
          <select className="input" value={f.mode} onChange={set('mode')}>{MODES.map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}</select>
          <select className="input" value={f.map} disabled={f.mode === 'tdm'} onChange={set('map')}>{['livik', 'erangel', 'miramar'].map((m) => <option key={m}>{m}</option>)}</select>
          <label>Fee per player ₹<input className="input" type="number" min="0" value={f.feeRupees} onChange={set('feeRupees')} /></label>
          <label>Min teams<input className="input" type="number" value={f.minTeams} onChange={set('minTeams')} /></label>
          <label>Max teams<input className="input" type="number" value={f.maxTeams} onChange={set('maxTeams')} /></label>
          <label>Starts<input className="input" type="datetime-local" value={f.startsAt} onChange={set('startsAt')} /></label>
          <label>Registration closes<input className="input" type="datetime-local" value={f.regClosesAt} onChange={set('regClosesAt')} /></label>
        </div>
        <small>Prizes ₹ (1st, 2nd, 3rd)</small>
        <div className="grid-form compact">{f.prizes.map((p, i) => <input key={i} className="input" type="number" min="0" value={p} onChange={(e) => setF({ ...f, prizes: f.prizes.map((x, j) => (j === i ? e.target.value : x)) })} />)}</div>
        <button className="primary" disabled={busy} onClick={create}>Create draft</button>
      </div>

      <div className="section-head"><h2>Tournaments</h2></div>
      {list.map((t) => (
        <div className="card" key={t.id}>
          <div className="card-head"><b>{t.title}</b><small>{t.status} · {rupees(t.entry_fee_paise)}</small></div>
          <div className="head-actions">
            <select className="input" value={t.status} disabled={busy} onChange={(e) => act(() => api.adminSetStatus(t.id, e.target.value), 'Status updated.')}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button className="chip" onClick={() => setSel(sel === t.id ? null : t.id)}>{sel === t.id ? 'Hide' : 'Manage'}</button>
          </div>
          {sel === t.id && (
            <div className="form">
              <b>Room credentials</b>
              <input className="input" placeholder="Room ID" value={room.id} onChange={(e) => setRoom({ ...room, id: e.target.value })} />
              <input className="input" placeholder="Password" value={room.pw} onChange={(e) => setRoom({ ...room, pw: e.target.value })} />
              <button className="primary" disabled={busy || !room.id || !room.pw} onClick={() => act(() => api.adminSetRoom(t.id, room.id.trim(), room.pw.trim()), 'Room saved.')}>Save room</button>
              <b>Registrations ({regs.length})</b>
              {regs.map((r) => <div key={r.id || r.registration_id}><small>{r.team_name || r.display_name || r.user_id} · {r.status}</small></div>)}
              <b>Record result</b>
              <select className="input" value={res.registrationId} onChange={(e) => setRes({ ...res, registrationId: e.target.value })}>
                <option value="">Select registration…</option>
                {regs.filter((r) => r.status === 'confirmed').map((r) => { const id = r.id || r.registration_id; return <option key={id} value={id}>{r.team_name || r.display_name || id}</option>; })}
              </select>
              <div className="grid-form compact">
                {[['placement', 'Place'], ['kills', 'Kills'], ['points', 'Points']].map(([k, l]) => <label key={k}>{l}<input className="input" type="number" min="0" value={res[k]} onChange={(e) => setRes({ ...res, [k]: Number(e.target.value) })} /></label>)}
                <label>Prize ₹<input className="input" type="number" min="0" value={res.prizePaise / 100} onChange={(e) => setRes({ ...res, prizePaise: Math.round(Number(e.target.value) * 100) })} /></label>
              </div>
              <button className="primary" disabled={busy || !res.registrationId} onClick={() => act(() => api.adminRecordResult(res), 'Result saved.')}>Save result</button>
              <p className="hint">Marking payments as received isn’t available yet, so paid entries can’t be confirmed from here.</p>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
