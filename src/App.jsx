import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useStore } from './lib/store.js';
import { inr } from './lib/rules.js';
import { claimDaily, dateKey, isTheme } from './lib/rewards.js';
import { Toasts, haptic } from './components/common.jsx';
import Tournaments, { DetailsModal, JoinModal } from './components/Tournaments.jsx';
import { Home, Leaderboard, MyTeams, PrizePool, Rewards, Wallet } from './components/Pages.jsx';
import Admin from './components/Admin.jsx';
import Settings from './components/Settings.jsx';

const TABS = ['Home', 'Tournaments', 'Prize Pool', 'Leaderboard', 'My Teams', 'Wallet', 'Rewards'];
const ICONS = { Home: '⌂', Tournaments: '🏆', 'Prize Pool': '💰', Leaderboard: '📊', 'My Teams': '👥', Wallet: '💳', Rewards: '🎁', Admin: '⚙️' };
// Bottom bar on phones: the five most-used screens. Prizes and Ranks are on the Home quick actions.
const MOBILE_TABS = [['Home', 'Home'], ['Tournaments', 'Matches'], ['Rewards', 'Rewards'], ['My Teams', 'Teams'], ['Wallet', 'Wallet']];
const slug = (t) => t.toLowerCase().replace(/\s+/g, '-');

// The URL hash is the single source of truth for the current screen.
const subscribeHash = (cb) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
const getHash = () => window.location.hash.replace('#', '');

export default function App() {
  const [state, dispatch] = useStore();
  const [admin, setAdmin] = useState(false);
  const [filter, setFilter] = useState('All');
  const [joining, setJoining] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [showOptions, setShowOptions] = useState(false);
  const [toasts, setToasts] = useState([]);

  const hash = useSyncExternalStore(subscribeHash, getHash, () => '');
  const found = [...TABS, 'Admin'].find((t) => slug(t) === hash) || 'Home';
  const tab = found === 'Admin' && !admin ? 'Home' : found;

  const setTab = useCallback((t) => {
    if (slug(t) !== getHash()) window.location.hash = slug(t);
    window.scrollTo({ top: 0 });
    haptic(8);
  }, []);

  useEffect(() => {
    const theme = isTheme(state.settings.theme) ? state.settings.theme : 'neon';
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0a0d11');
  }, [state.settings.theme]);

  const notify = useCallback((text, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const toggleAdmin = () => {
    const next = !admin;
    setAdmin(next);
    if (next) setTab('Admin'); else if (tab === 'Admin') setTab('Home');
  };

  const tabs = admin ? [...TABS, 'Admin'] : TABS;
  const ign = state.profile.ign;
  const canClaim = claimDaily(state.daily, dateKey()) !== null;

  const submitJoin = (payload) => {
    dispatch({ type: 'REGISTER', ...payload });
    haptic(20);
    notify(`Registered for ${joining.name}. +10 coins, +10 XP.`);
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
          <div className="profile"><div className="avatar">{ign[0].toUpperCase()}</div><div><b>{ign}</b><small>🪙 {state.coins} coins</small></div></div>
          <button className="side-btn" onClick={() => setShowOptions(true)}>⚙️ Options &amp; theme</button>
        </div>
      </aside>

      <main>
        <header>
          <div className="mobile-brand">⚡ BGMI ARENA</div>
          <div className="crumb">Arena / <strong>{tab}</strong></div>
          <div className="head-actions">
            <button className="chip" onClick={() => setTab('Rewards')} aria-label="Rewards and coins">🪙 <b>{state.coins}</b></button>
            <button className="chip" onClick={() => setTab('Wallet')} aria-label="Open wallet">💳 <b>{inr(state.wallet.balance)}</b></button>
            <button className="iconbtn mobile-only" onClick={() => setShowOptions(true)} aria-label="Options">⚙️</button>
          </div>
        </header>

        {admin && <div className="admin-banner">ADMIN PREVIEW MODE <span>Demo UI · Data is stored only in this browser</span></div>}

        {tab === 'Home' && <Home state={state} setTab={setTab} setFilter={setFilter} onJoin={setJoining} onOpen={setViewing} />}
        {tab === 'Tournaments' && <Tournaments state={state} filter={filter} setFilter={setFilter} onJoin={setJoining} onOpen={setViewing} />}
        {tab === 'Prize Pool' && <PrizePool />}
        {tab === 'Leaderboard' && <Leaderboard state={state} />}
        {tab === 'My Teams' && <MyTeams state={state} dispatch={dispatch} setTab={setTab} notify={notify} />}
        {tab === 'Wallet' && <Wallet state={state} dispatch={dispatch} notify={notify} setTab={setTab} />}
        {tab === 'Rewards' && <Rewards state={state} dispatch={dispatch} notify={notify} />}
        {tab === 'Admin' && admin && <Admin state={state} dispatch={dispatch} notify={notify} />}

        <footer>BGMI ARENA <span>Community tournament prototype · Play fair, compete responsibly.</span></footer>
      </main>

      <nav className="tabbar" aria-label="Primary">
        {MOBILE_TABS.map(([t, label]) => (
          <button className={tab === t ? 'active' : ''} onClick={() => setTab(t)} key={t} aria-current={tab === t ? 'page' : undefined}>
            <span>{ICONS[t]}</span><small>{label}</small>{t === 'Rewards' && canClaim && <i className="dot" />}
          </button>
        ))}
      </nav>

      {viewing && <DetailsModal state={state} tournament={state.tournaments.find((t) => t.id === viewing.id) || viewing} onClose={() => setViewing(null)} onJoin={setJoining} />}
      {joining && <JoinModal state={state} tournament={joining} onClose={() => setJoining(null)} onSubmit={submitJoin} />}
      {showOptions && <Settings state={state} dispatch={dispatch} admin={admin} onToggleAdmin={toggleAdmin} notify={notify} onClose={() => setShowOptions(false)} />}
      <Toasts toasts={toasts} />
    </div>
  );
}
