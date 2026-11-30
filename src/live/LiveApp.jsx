import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Toasts, haptic, useNow } from '../components/common.jsx';
import { useLiveData, useSession } from './useLive.js';
import { signOut } from './api.js';
import AuthScreen from './AuthScreen.jsx';
import Admin from './Admin.jsx';
import { DetailsModal, Entries, Home, Matches, Points, Profile, Ranks } from './Pages.jsx';

const TABS = ['Home', 'Matches', 'Entries', 'Points', 'Ranks', 'Profile'];
const ICONS = { Home: '⌂', Matches: '🏆', Entries: '👥', Points: '🎁', Ranks: '📊', Profile: '👤', Admin: '⚙️' };
const MOBILE = ['Home', 'Matches', 'Points', 'Entries', 'Profile'];
const slug = (t) => t.toLowerCase();
const subscribeHash = (cb) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
const getHash = () => window.location.hash.replace('#', '');

export default function LiveApp() {
  const session = useSession();
  const userId = session?.user?.id || null;
  const { pub, mine, reloadPublic, reloadMine } = useLiveData(userId);
  const now = useNow(30000);
  const [toasts, setToasts] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
  const [viewing, setViewing] = useState(null);

  const hash = useSyncExternalStore(subscribeHash, getHash, () => '');
  const tabs = mine.isAdmin ? [...TABS, 'Admin'] : TABS;
  const tab = tabs.find((t) => slug(t) === hash) || 'Home';
  const setTab = useCallback((t) => { window.location.hash = slug(t); window.scrollTo({ top: 0 }); haptic(8); }, []);

  useEffect(() => { document.documentElement.dataset.theme = 'neon'; }, []);
  const notify = useCallback((text, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  const reload = useCallback(async () => { await Promise.all([reloadPublic(), reloadMine()]); }, [reloadPublic, reloadMine]);

  if (session === undefined) return <div className="app"><main><div className="empty"><span>⏳</span><p>Loading…</p></div></main></div>;

  const openSignIn = () => setShowAuth(true);
  const common = { pub, mine, now, session, setTab, notify, reload, onSignIn: openSignIn };
  const current = viewing && pub.tournaments.find((t) => t.id === viewing.id);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="logo">B</span><div><b>BGMI ARENA</b><small>LIVE</small></div></div>
        <div className="nav-label">MENU</div>
        {tabs.map((x) => <button key={x} className={'nav ' + (tab === x ? 'active' : '')} onClick={() => setTab(x)}><span>{ICONS[x]}</span>{x}</button>)}
        <div className="sidebar-bottom">
          {session ? <button className="side-btn" onClick={() => signOut()}>Sign out</button> : <button className="side-btn" onClick={openSignIn}>Sign in</button>}
        </div>
      </aside>
      <main>
        <header>
          <div className="mobile-brand">⚡ BGMI ARENA</div>
          <div className="crumb">Arena / <strong>{tab}</strong></div>
          <div className="head-actions">
            {session ? <button className="chip" onClick={() => setTab('Points')}>🎁 <b>{mine.points}</b></button> : <button className="chip" onClick={openSignIn}>Sign in</button>}
          </div>
        </header>
        {mine.error && session && <div className="notice" role="alert">Some data could not be loaded: {mine.error}</div>}
        {tab === 'Home' && <Home {...common} onOpen={setViewing} />}
        {tab === 'Matches' && <Matches {...common} onOpen={setViewing} />}
        {tab === 'Entries' && <Entries {...common} />}
        {tab === 'Points' && <Points {...common} />}
        {tab === 'Ranks' && <Ranks pub={pub} />}
        {tab === 'Profile' && <Profile {...common} onSignOut={() => signOut()} />}
        {tab === 'Admin' && mine.isAdmin && <Admin reload={reload} notify={notify} />}
        <footer>BGMI ARENA <span>Community tournaments · Play fair, compete responsibly.</span></footer>
      </main>
      <nav className="tabbar" aria-label="Primary">
        {MOBILE.map((t) => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}><span>{ICONS[t]}</span><small>{t}</small></button>)}
      </nav>
      {current && <DetailsModal t={current} now={now} mine={mine} session={session} onClose={() => setViewing(null)} onSignIn={openSignIn} reload={reload} notify={notify} />}
      {showAuth && <AuthScreen onClose={() => setShowAuth(false)} notify={notify} />}
      <Toasts toasts={toasts} />
    </div>
  );
}
