import React, { useCallback, useEffect, useState } from 'react';
import { useStore } from './lib/store.js';
import { inr } from './lib/rules.js';
import { Toasts } from './components/common.jsx';
import Tournaments, { JoinModal } from './components/Tournaments.jsx';
import { Leaderboard, MyTeams, Overview, PrizePool, Wallet } from './components/Pages.jsx';
import Admin from './components/Admin.jsx';

const TABS = ['Overview', 'Tournaments', 'Prize Pool', 'Leaderboard', 'My Teams', 'Wallet'];
const ICONS = { Overview: '⌂', Tournaments: '🏆', 'Prize Pool': '💰', Leaderboard: '📊', 'My Teams': '👥', Wallet: '💳', Admin: '⚙️' };
const slug = (t) => t.toLowerCase().replace(/\s+/g, '-');

function tabFromHash(admin) {
  const h = window.location.hash.replace('#', '');
  return [...TABS, ...(admin ? ['Admin'] : [])].find((t) => slug(t) === h) || 'Overview';
}

export default function App() {
  const [state, dispatch] = useStore();
  const [admin, setAdmin] = useState(false);
  const [tab, setTabState] = useState(() => tabFromHash(false));
  const [filter, setFilter] = useState('All');
  const [joining, setJoining] = useState(null);
  const [toasts, setToasts] = useState([]);

  const setTab = useCallback((t) => { window.location.hash = slug(t); setTabState(t); window.scrollTo({ top: 0 }); }, []);
  useEffect(() => {
    const onHash = () => setTabState(tabFromHash(admin));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [admin]);

  const notify = useCallback((text, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const toggleAdmin = () => {
    const next = !admin;
    setAdmin(next);
    if (next) setTab('Admin'); else if (tab === 'Admin') setTab('Overview');
  };

  const tabs = admin ? [...TABS, 'Admin'] : TABS;
  const ign = state.profile.ign;

  const submitJoin = (payload) => {
    dispatch({ type: 'REGISTER', ...payload });
    notify(`Registered for ${joining.name}. Good luck!`);
    setJoining(null);
    setTab('My Teams');
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="logo">B</span><div><b>BGMI ARENA</b><small>TOURNAMENT HUB</small></div></div>
        <div className="nav-label">MENU</div>
        {tabs.map((x) => (
          <button className={'nav ' + (tab === x ? 'active' : '')} onClick={() => setTab(x)} key={x}><span>{ICONS[x]}</span>{x}</button>
        ))}
        <div className="sidebar-bottom">
          <div className="profile"><div className="avatar">{ign[0].toUpperCase()}</div><div><b>{ign}</b><small>{state.registrations.length} registration{state.registrations.length === 1 ? '' : 's'}</small></div></div>
          <button className="admin-toggle" onClick={toggleAdmin}>{admin ? '👤 Player View' : '⚙️ Admin Preview'}</button>
        </div>
      </aside>

      <main>
        <header>
          <div className="mobile-brand">⚡ BGMI ARENA</div>
          <div className="crumb">Arena / <strong>{tab}</strong></div>
          <div className="head-actions">
            <button className="wallet" onClick={() => setTab('Wallet')} aria-label="Open wallet">💳 {inr(state.wallet.balance)} <span>+</span></button>
            <button className="iconbtn mobile-only" onClick={toggleAdmin} aria-label="Toggle admin preview">{admin ? '👤' : '⚙️'}</button>
          </div>
        </header>

        {admin && <div className="admin-banner">ADMIN PREVIEW MODE <span>Demo UI · Data is stored only in this browser</span></div>}

        {tab === 'Overview' && <Overview state={state} setTab={setTab} setFilter={setFilter} onJoin={setJoining} />}
        {tab === 'Tournaments' && <Tournaments state={state} filter={filter} setFilter={setFilter} onJoin={setJoining} />}
        {tab === 'Prize Pool' && <PrizePool />}
        {tab === 'Leaderboard' && <Leaderboard state={state} />}
        {tab === 'My Teams' && <MyTeams state={state} dispatch={dispatch} setTab={setTab} notify={notify} />}
        {tab === 'Wallet' && <Wallet state={state} dispatch={dispatch} notify={notify} />}
        {tab === 'Admin' && admin && <Admin state={state} dispatch={dispatch} notify={notify} />}

        <footer>BGMI ARENA <span>Community tournament prototype · Play fair, compete responsibly.</span></footer>
      </main>

      <nav className="tabbar" aria-label="Primary">
        {tabs.map((x) => (
          <button className={tab === x ? 'active' : ''} onClick={() => setTab(x)} key={x}><span>{ICONS[x]}</span><small>{x.replace('Tournaments', 'Matches').replace('Prize Pool', 'Prizes').replace('Leaderboard', 'Ranks')}</small></button>
        ))}
      </nav>

      {joining && <JoinModal state={state} tournament={joining} onClose={() => setJoining(null)} onSubmit={submitJoin} />}
      <Toasts toasts={toasts} />
    </div>
  );
}
