import React, { useState } from 'react';
import { Modal } from './common.jsx';
import { THEMES } from '../lib/rewards.js';

export default function Settings({ state, dispatch, admin, onToggleAdmin, notify, onClose }) {
  const [ign, setIgn] = useState(state.profile.ign);
  const saveIgn = () => {
    const v = ign.trim();
    if (v.length < 2 || v.length > 24) return notify('In-game name must be 2–24 characters.', 'error');
    const taken = v.toLowerCase() !== state.profile.ign.toLowerCase() && state.leaderboard.some((e) => e.name.toLowerCase() === v.toLowerCase());
    if (taken) return notify('That name is already on the leaderboard.', 'error');
    dispatch({ type: 'SET_PROFILE', ign: v });
    notify('Profile updated.');
  };
  return (
    <Modal title="Options" onClose={onClose}>
      <div className="form">
        <label>In-game name
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" value={ign} maxLength={24} onChange={(e) => setIgn(e.target.value)} />
            <button className="primary" type="button" onClick={saveIgn}>Save</button>
          </div>
        </label>
        <div>
          <small style={{ display: 'block', marginBottom: 8, letterSpacing: .5, fontSize: 10 }}>THEME</small>
          <div className="swatches">
            {THEMES.map((t) => (
              <button key={t.id} type="button" className={'swatch ' + (state.settings.theme === t.id ? 'on' : '')} onClick={() => dispatch({ type: 'SET_THEME', theme: t.id })} aria-pressed={state.settings.theme === t.id}>
                <i style={{ background: t.color }} />{t.name}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className={'switch ' + (admin ? 'on' : '')} role="switch" aria-checked={admin} onClick={() => { onToggleAdmin(); onClose(); }}>
          Admin preview <i />
        </button>
        <p className="hint">Admin preview is a demo only and has no protection. Data is stored in this browser.</p>
      </div>
    </Modal>
  );
}
