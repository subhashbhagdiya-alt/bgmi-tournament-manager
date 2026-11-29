import React, { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { createRoot } from 'react-dom/client';
import './styles.css';

const modes = [
  {name:'Solo', icon:'👤', detail:'1 player · Individual rewards', entry:'Map-wise pricing', prizes:['₹50','₹25','₹20','₹10'], maps:['Livik','Erangel','Miramar']},
  {name:'Duo', icon:'👥', detail:'2 players per team · Team rewards split equally', entry:'Map-wise pricing', prizes:['₹100','₹50','₹40','₹20'], maps:['Livik','Erangel','Miramar']},
  {name:'Squad', icon:'🛡️', detail:'4 players per team · Team rewards split equally', entry:'Map-wise pricing', prizes:['₹200','₹100','₹80','₹40'], maps:['Livik','Erangel','Miramar']},
  {name:'TDM', icon:'⚔️', detail:'4 vs 4 · Winner takes cash', entry:'To be finalized', prizes:['₹60','₹120','₹180','₹240'], maps:['TDM map · Admin selected']}
];
const mapPlans = [
  {map:'Livik', soloPlayers:8, teams:8, entries:[20,40]},
  {map:'Erangel', soloPlayers:14, teams:14, entries:[10,20]},
  {map:'Miramar', soloPlayers:14, teams:14, entries:[10,20]}
];
const rewardBase = {
  Solo:{entry:10,players:1,rewards:[50,25,20,10]},
  Duo:{entry:10,players:2,rewards:[100,50,40,20]},
  Squad:{entry:10,players:4,rewards:[200,100,80,40]}
};
const prizePlans = mapPlans.flatMap(map => ['Solo','Duo','Squad'].map(mode => {
  const base = rewardBase[mode];
  const participants = mode==='Solo' ? map.soloPlayers : map.teams * base.players;
  return {
    map:map.map, mode, teams:mode==='Solo' ? null : map.teams,
    participants, entries:map.entries,
    rows:map.entries.map(entry => {
      const multiplier = entry / (map.map==='Livik' ? 20 : base.entry);
      const rewards = base.rewards.map(value => value * multiplier);
      const totalReward = rewards.reduce((sum,value)=>sum+value,0);
      const collection = participants * entry;
      return {entry,collection,rewards,totalReward,remaining:collection-totalReward};
    })
  };
}));
function App(){
 const [tab,setTab]=useState('Overview'); const [filter,setFilter]=useState('All');
 const [session,setSession]=useState(null); const [authLoading,setAuthLoading]=useState(true); const [authOpen,setAuthOpen]=useState(false);
 const [installPrompt,setInstallPrompt]=useState(null); const [installNotice,setInstallNotice]=useState(''); const [isInstalled,setIsInstalled]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(display-mode: standalone)').matches);
 useEffect(()=>{
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});}
  const handleInstall=(event)=>{event.preventDefault();setInstallPrompt(event);};
  const handleInstalled=()=>{setIsInstalled(true);setInstallPrompt(null);setInstallNotice('BGMI Arena installed successfully.');};
  window.addEventListener('beforeinstallprompt',handleInstall);window.addEventListener('appinstalled',handleInstalled);
  return ()=>{window.removeEventListener('beforeinstallprompt',handleInstall);window.removeEventListener('appinstalled',handleInstalled);};
 },[]);
 useEffect(()=>{
  if(!supabase){setAuthLoading(false);return;}
  let alive=true;
  supabase.auth.getSession().then(({data})=>{if(alive){setSession(data.session);setAuthLoading(false);}});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>setSession(nextSession));
  return ()=>{alive=false;subscription.unsubscribe();};
 },[]);
 const tabs=['Overview','Tournaments','Prize Pool','Leaderboard','My Teams','My Registrations','My Profile','Admin'];
 return <div className="app">
  <aside className="sidebar"><div className="brand"><span className="logo">B</span><div><b>BGMI ARENA</b><small>TOURNAMENT HUB</small></div></div>
   <div className="nav-label">MENU</div>{tabs.map(x=><button className={'nav '+(tab===x?'active':'')} onClick={()=>setTab(x)} key={x}><span>{({'Overview':'⌂','Tournaments':'🏆','Prize Pool':'💰','Leaderboard':'📊','My Teams':'👥','My Registrations':'📋','My Profile':'👤','Admin':'🔐'})[x]}</span>{x}</button>)}
   <div className="sidebar-bottom"><div className="profile"><div className="avatar">{session?.user?.email?.[0]?.toUpperCase()||'?'}</div><div><b>{session?.user?.email||'Guest player'}</b><small>{session?'Authenticated account':'Sign in to save your profile'}</small></div></div><button className="admin-toggle" onClick={()=>setAuthOpen(true)}>{session?'🔐 Account settings':'🔑 Sign in / Sign up'}</button></div>
  </aside>
  <main><header><div className="mobile-brand">⚡ BGMI ARENA</div><div className="crumb">Arena / <strong>{tab}</strong></div><div className="head-actions"><button className="install-app" onClick={async()=>{setInstallNotice('');if(installPrompt){installPrompt.prompt();const choice=await installPrompt.userChoice;setInstallNotice(choice?.outcome==='accepted'?'Installing BGMI Arena…':'Install cancelled.');setInstallPrompt(null);}else{setInstallNotice('Install tip: browser menu → Install app / Add to Home screen. iPhone: Safari Share → Add to Home Screen.');}}}>{isInstalled?'Installed ✓':'Install app ↓'}</button><button className="iconbtn" onClick={()=>setAuthOpen(true)}>{session?'👤':'🔑'}</button>{session?<button className="wallet" onClick={()=>supabase.auth.signOut()}>Sign out</button>:<button className="wallet" onClick={()=>setAuthOpen(true)}>Sign in</button>}</div></header>{installNotice&&<div className="install-notice" role="status">{installNotice}<button onClick={()=>setInstallNotice('')} aria-label="Dismiss">×</button></div>}
  {tab==='Overview'&&<><section className="hero"><div className="hero-content"><span className="eyebrow">SEASON 01 · OPEN REGISTRATION</span><h1>PLAY. <em>COMPETE.</em><br/>CLAIM YOUR WIN.</h1><p>Join tournaments, build your team and climb the arena leaderboard.</p><button className="primary" onClick={()=>setTab('Tournaments')}>Explore Tournaments <span>→</span></button></div><div className="hero-art"><div className="ring"></div><div className="fighter">🎮</div><div className="hero-chip">🏆 <b>₹10,000+</b><small>PRIZE POOL</small></div></div></section>
   <section className="stats"><Stat label="Game Modes" value="04" icon="🏆"/><Stat label="Battle Maps" value="03" icon="🗺️"/><Stat label="Team Sizes" value="1 · 2 · 4" icon="👥"/><Stat label="Payment Gateway" value="Not enabled" icon="🔒"/></section>
   <div className="section-head"><div><h2>Upcoming Matches</h2><p>Schedule updates from tournament administration</p></div><button className="textbtn" onClick={()=>setTab('Tournaments')}>View all →</button></div><div className="empty compact-empty"><p>Live tournaments will appear here when admin publishes the schedule.</p><button className="textbtn" onClick={()=>setTab('Tournaments')}>Browse tournaments →</button></div>
   <div className="section-head"><div><h2>Choose Your Mode</h2><p>Pick your style of competition</p></div></div><div className="modes">{modes.map(m=><div className="mode-card" key={m.name}><span className="mode-icon">{m.icon}</span><h3>{m.name}</h3><p>{m.detail}</p><div className="mode-meta">ENTRY <b>{m.entry}</b></div><button onClick={()=>{setFilter(m.name);setTab('Tournaments')}}>Browse {m.name} <span>→</span></button></div>)}</div>
  </>}
  {tab==='Tournaments'&&<TournamentBrowser session={session} filter={filter} setFilter={setFilter}/>}
  {tab==='Prize Pool'&&<><div className="page-title"><h1>Prize Charts</h1><p>Map-wise minimum players, entry collection and rewards. Duo/Squad prizes show team total and per-player split.</p></div>{mapPlans.map(map=><section className="map-prize-section" key={map.map}><div className="section-head"><div><h2>{map.map}</h2><p>{map.map==='Livik'?'Livik entry: ₹20 / ₹40 per player':'Entry: ₹10 / ₹20 per player'} · {map.map==='Livik'?'Smaller-map lobby':'Standard lobby'}</p></div></div><div className="prize-grid">{prizePlans.filter(plan=>plan.map===map.map).map(plan=><div className="prize-card" key={plan.map+plan.mode}><div className="prize-head"><span>{plan.mode==='Solo'?'👤':plan.mode==='Duo'?'👥':'🛡️'}</span><h2>{plan.mode}</h2></div><p>{plan.mode==='Solo'?plan.participants+' players minimum':plan.teams+' teams · '+plan.participants+' players minimum'}</p>{plan.rows.map(row=><div className="prize-option" key={row.entry}><div className="fee">Entry ₹{row.entry} / player</div><div className="collection-line"><span>Collection</span><b>₹{row.collection}</b></div><table><thead><tr><th>Place</th><th>Team total</th><th>{plan.mode==='Solo'?'Player gets':'Per person'}</th></tr></thead><tbody>{row.rewards.map((reward,i)=><tr key={i}><td>{['🥇 1st','🥈 2nd','🥉 3rd','4th'][i]}</td><td>{plan.mode==='Solo'?'—':'₹'+reward}</td><td>₹{plan.mode==='Solo'?reward:reward/(plan.mode==='Duo'?2:4)}</td></tr>)}</tbody></table><div className="collection-line reward-line"><span>Total reward</span><b>₹{row.totalReward}</b></div><div className="collection-line remaining-line"><span>Remaining after rewards</span><b>₹{row.remaining}</b></div></div>)}</div>)}</div></section>)}<div className="notice">⚠️ Remaining amount is before payment charges, taxes, refunds and operating costs. TDM pricing and rewards will be finalized separately. Verify applicable laws and platform/payment-provider rules before any paid tournament launch.</div></>}
  {tab==='Leaderboard'&&<Leaderboard/>}
  {tab==='My Teams'&&<TeamManager session={session} onSignIn={()=>setAuthOpen(true)} onProfile={()=>setTab('My Profile')}/>}{tab==='My Registrations'&&<RegistrationPanel session={session} onSignIn={()=>setAuthOpen(true)}/>}{tab==='Admin'&&<AdminPanel session={session} onSignIn={()=>setAuthOpen(true)}/>}
  {tab==='My Profile'&&<><div className="page-title"><h1>Player Profile</h1><p>Save your BGMI Gaming UID and in-game name to your private account profile.</p></div>{session?<GamingProfile session={session}/>:<div className="empty"><div>🔐</div><h3>Sign in required</h3><p>Sign in before saving your BGMI player details.</p><button className="primary" onClick={()=>setAuthOpen(true)}>Sign in / Sign up</button></div>}</>}
  <footer>BGMI ARENA <span>Community tournament prototype · Play fair, compete responsibly.</span></footer>
 </main>{authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onSuccess={()=>setAuthOpen(false)}/>}</div>
}
function AuthModal({onClose,onSuccess}){
 const [mode,setMode]=useState('signin'); const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(''); const [error,setError]=useState('');
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');setMessage('');
  try{
   if(!isSupabaseConfigured||!supabase)throw new Error('Authentication is not configured. Check deployment environment variables.');
   const result=mode==='signin'
    ? await supabase.auth.signInWithPassword({email:email.trim(),password})
    : await supabase.auth.signUp({email:email.trim(),password});
   if(result.error)throw result.error;
   if(mode==='signup'&&!result.data.session){setMessage('Account created. Please verify your email, then sign in.');return;}
   onSuccess();
  }catch(err){setError(err.message||'Authentication failed. Please try again.');}
  finally{setBusy(false);}
 }
 return <div className="auth-backdrop" role="presentation"><section className="auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="auth-close" onClick={onClose} aria-label="Close">×</button><span className="eyebrow">BGMI ARENA ACCOUNT</span><h2 id="auth-title">{mode==='signin'?'Welcome back':'Create your account'}</h2><p>Use your email to securely access your player profile.</p>{!isSupabaseConfigured&&<div className="auth-error">Backend configuration is missing. Sign-in is unavailable until deployment environment variables are set.</div>}<form onSubmit={submit}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required maxLength="254"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='signin'?'current-password':'new-password'} required minLength="8" maxLength="128"/></label><button className="primary auth-submit" disabled={busy||!isSupabaseConfigured}>{busy?'Please wait…':mode==='signin'?'Sign in':'Create account'}</button></form>{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}<button className="auth-switch" onClick={()=>{setMode(mode==='signin'?'signup':'signin');setError('');setMessage('');}}>{mode==='signin'?'New player? Create an account':'Already registered? Sign in'}</button></section></div>;
}

function TeamManager({session,onSignIn,onProfile}){
 const [teams,setTeams]=useState([]); const [teamName,setTeamName]=useState(''); const [mode,setMode]=useState('duo');
 const [inviteInput,setInviteInput]=useState(''); const [newInvite,setNewInvite]=useState(''); const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [message,setMessage]=useState('');
 async function loadTeams(){
  if(!supabase||!session){setLoading(false);return;}
  setLoading(true);setError('');
  try{const {data,error}=await supabase.rpc('get_my_teams');if(error)throw error;setTeams(Array.isArray(data)?data:[]);}
  catch(err){setError(err.message||'Could not load teams.');}
  finally{setLoading(false);}
 }
 useEffect(()=>{loadTeams();},[session?.user?.id]);
 async function createTeam(e){
  e.preventDefault();setBusy(true);setError('');setMessage('');setNewInvite('');
  try{const {data,error}=await supabase.rpc('create_team',{p_name:teamName.trim(),p_mode:mode});if(error)throw error;setNewInvite(data.invite_code);setTeamName('');setMessage('Team created. Share this invite code with your teammates.');await loadTeams();}
  catch(err){setError(err.message||'Could not create team.');}
  finally{setBusy(false);}
 }
 async function joinTeam(e){
  e.preventDefault();setBusy(true);setError('');setMessage('');setNewInvite('');
  try{const {error}=await supabase.rpc('join_team_by_code',{p_invite_code:inviteInput.trim().toLowerCase()});if(error)throw error;setInviteInput('');setMessage('You joined the team successfully.');await loadTeams();}
  catch(err){setError(err.message||'Could not join team.');}
  finally{setBusy(false);}
 }
 async function rotateInvite(teamId){
  setBusy(true);setError('');setMessage('');setNewInvite('');
  try{const {data,error}=await supabase.rpc('rotate_team_invite',{p_team_id:teamId});if(error)throw error;setNewInvite(data.invite_code);setMessage('Invite code rotated. The previous code is now invalid.');}
  catch(err){setError(err.message||'Could not rotate invite code.');}
  finally{setBusy(false);}
 }
 async function copyInvite(){
  try{await navigator.clipboard.writeText(newInvite);setMessage('Invite code copied.');}
  catch{setMessage('Copy unavailable on this browser. Select and copy the code manually.');}
 }
 if(!session)return <><div className="page-title"><h1>My Teams</h1><p>Create a Duo/Squad team or join one with an invite code.</p></div><div className="empty"><div>🔐</div><h3>Sign in required</h3><p>Sign in and save your BGMI player profile before creating or joining a team.</p><button className="primary" onClick={onSignIn}>Sign in / Sign up</button></div></>;
 return <><div className="page-title"><h1>My Teams</h1><p>Create a team, share a private invite code, or join a teammate's lobby.</p></div>
  <div className="team-prerequisite">Before creating or joining a team, save your BGMI Gaming UID and Gaming Name in <button onClick={onProfile}>My Profile</button>.</div>
  <div className="team-actions">
   <form className="team-panel" onSubmit={createTeam}><h2>Create a team</h2><label>Team name<input value={teamName} onChange={e=>setTeamName(e.target.value)} minLength="2" maxLength="32" placeholder="Enter team name" required/></label><label>Mode<select value={mode} onChange={e=>setMode(e.target.value)}><option value="duo">Duo · 2 players</option><option value="squad">Squad · 4 players</option><option value="tdm">TDM · 4 players</option></select></label><button className="primary" disabled={busy}>{busy?'Please wait…':'Create team'}</button></form>
   <form className="team-panel" onSubmit={joinTeam}><h2>Join with invite code</h2><label>Invite code<input value={inviteInput} onChange={e=>setInviteInput(e.target.value.replace(/[^0-9a-f]/gi,'').slice(0,48))} minLength="48" maxLength="48" placeholder="Paste 48-character code" required/></label><p>Ask your team captain for the current invite code.</p><button className="primary" disabled={busy||inviteInput.length!==48}>{busy?'Please wait…':'Join team'}</button></form>
  </div>
  {newInvite&&<section className="invite-reveal"><div><b>Private team invite code</b><p>Shown only now. Save it securely; the captain can generate a new code if it is lost.</p></div><code>{newInvite}</code><button onClick={copyInvite}>Copy code</button></section>}
  {error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}
  <div className="section-head"><div><h2>Your teams</h2><p>Membership and roster details</p></div><button className="textbtn" onClick={loadTeams}>Refresh ↻</button></div>
  {loading?<div className="empty">Loading your teams…</div>:teams.length===0?<div className="empty"><div>👥</div><h3>No teams yet</h3><p>Create a new team or join using an invite code.</p></div>:<div className="team-list">{teams.map(team=>{const cap=team.mode==='duo'?2:team.mode==='squad'?4:4;return <article className="team-card" key={team.id}><div className="team-card-head"><div><span className="eyebrow">{team.mode.toUpperCase()} TEAM</span><h3>{team.name}</h3></div><span className="team-count">{team.members.length}/{cap} players</span></div><div className="team-members">{team.members.map(member=><div className="team-member" key={member.user_id}><span className="avatar">{(member.display_name||'P').slice(0,1).toUpperCase()}</span><div><b>{member.display_name||'Player'}</b><small>{member.gaming_name||'BGMI profile pending'}</small></div>{member.user_id===session.user.id&&<span className="captain-label">{team.is_captain?'CAPTAIN':'YOU'}</span>}</div>)}</div>{team.is_captain&&<button className="team-rotate" disabled={busy} onClick={()=>rotateInvite(team.id)}>Generate / rotate invite code</button>}</article>;})}</div>}
 </>;
}

function GamingProfile({session}){
 const [gamingUid,setGamingUid]=useState(''); const [gamingName,setGamingName]=useState(''); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(''); const [error,setError]=useState('');
 useEffect(()=>{let alive=true;(async()=>{if(!supabase){setLoading(false);return;}const {data,error}=await supabase.from('player_game_profiles').select('gaming_uid,gaming_name').eq('user_id',session.user.id).maybeSingle();if(!alive)return;if(error)setError('Could not load your player profile. Please retry.');else if(data){setGamingUid(data.gaming_uid||'');setGamingName(data.gaming_name||'');}setLoading(false);})();return()=>{alive=false;};},[session.user.id]);
 async function save(e){e.preventDefault();setError('');setMessage('');if(!/^\d{5,20}$/.test(gamingUid.trim())){setError('Gaming UID must contain 5–20 digits.');return;}if(gamingName.trim().length<2||gamingName.trim().length>40){setError('Gaming Name must contain 2–40 characters.');return;}setBusy(true);try{const {error}=await supabase.from('player_game_profiles').upsert({user_id:session.user.id,game:'BGMI',gaming_uid:gamingUid.trim(),gaming_name:gamingName.trim(),updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;setMessage('BGMI profile saved securely.');}catch(err){setError(err.message||'Unable to save profile.');}finally{setBusy(false);}}
 return <section className="profile-form-card"><div className="account-email">Signed in as <strong>{session.user.email}</strong></div>{loading?<p>Loading your profile…</p>:<form onSubmit={save}><label>BGMI Gaming UID<input inputMode="numeric" value={gamingUid} onChange={e=>setGamingUid(e.target.value.replace(/\D/g,''))} placeholder="Enter 5–20 digit UID" minLength="5" maxLength="20" required/></label><label>BGMI Gaming Name<input value={gamingName} onChange={e=>setGamingName(e.target.value)} placeholder="Your in-game name" minLength="2" maxLength="40" required/></label><button className="primary" disabled={busy}>{busy?'Saving…':'Save player profile'}</button></form>}{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}<p className="privacy-note">Your details are stored against your signed-in user ID. Database Row Level Security restricts access to your own player profile.</p></section>;
}
function Stat({label,value,icon}){return <div className="stat"><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>}

createRoot(document.getElementById('root')).render(<App/>);

function TournamentBrowser({session,filter,setFilter}){
 const [items,setItems]=useState([]),[teams,setTeams]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[joining,setJoining]=useState('');
 async function load(){setLoading(true);setError('');if(!supabase){setError('Database is not configured.');setLoading(false);return;}try{const {data,error}=await supabase.from('tournaments').select('*').in('status',['open','full','locked','live','completed']).order('starts_at',{ascending:true,nullsFirst:false});if(error)throw error;setItems(data||[]);}catch(e){setError(e.message||'Unable to load tournaments.');}finally{setLoading(false);}}
 useEffect(()=>{load();},[]);
 useEffect(()=>{if(session&&supabase){supabase.rpc('get_my_teams').then(({data})=>setTeams(Array.isArray(data)?data:[]));}},[session?.user?.id]);
 const filtered=items.filter(t=>filter==='All'||t.mode===filter.toLowerCase());
 const modeSize=m=>m==='solo'?1:m==='duo'?2:4;
 async function join(t,teamId=null){if(!session){setNotice('Sign in to register.');return;}setJoining(t.id);setNotice('');setError('');try{const {data,error}=await supabase.rpc('register_for_tournament',{p_tournament_id:t.id,p_team_id:teamId});if(error)throw error;setNotice(t.entry_fee_paise===0?'Registration confirmed!':'Registration saved as pending payment. Payment integration is not enabled yet.');await load();}catch(e){setError(e.message||'Registration failed.');}finally{setJoining('');}}
 return <><div className="page-title"><h1>Tournaments</h1><p>Live database tournaments. Registering paid events remains pending until a verified payment workflow is implemented.</p></div><div className="filters">{['All','Solo','Duo','Squad','TDM'].map(f=><button className={filter===f?'selected':''} onClick={()=>setFilter(f)} key={f}>{f}</button>)}</div>{error&&<div className="auth-error">{error}</div>}{notice&&<div className="auth-message">{notice}</div>}{loading?<div className="empty">Loading tournaments…</div>:filtered.length===0?<div className="empty"><div>🏆</div><h3>No tournaments available</h3><p>New tournaments will appear here after admin publishes them.</p></div>:<div className="tournaments">{filtered.map(t=><article className="tournament tournament-live" key={t.id}><div className="t-icon">{t.mode==='solo'?'🎯':t.mode==='duo'?'👥':t.mode==='squad'?'🛡️':'⚔️'}</div><div className="t-main"><b>{t.title}</b><small>{t.map.toUpperCase()} · {t.starts_at?new Date(t.starts_at).toLocaleString():'Schedule TBA'}</small><small>{t.status.toUpperCase()} · {t.min_teams} minimum / {t.max_teams} slots</small></div><div className="t-info"><small>ENTRY</small><b>{t.entry_fee_paise===0?'FREE':'₹'+(t.entry_fee_paise/100).toFixed(2)+(t.team_size>1?'/player':'')}</b></div><div className="t-info"><small>MODE</small><b>{t.mode.toUpperCase()}</b></div><div className="t-info slots"><small>TEAM</small><b>{t.team_size} players</b></div>{t.status==='open'&&session&&t.team_size>1?<div className="register-select"><select defaultValue="" id={'team-'+t.id}><option value="">Choose team…</option>{teams.filter(team=>team.mode===t.mode&&team.is_captain&&team.members.length===t.team_size).map(team=><option value={team.id} key={team.id}>{team.name} · full</option>)}</select><button className="join" disabled={joining===t.id} onClick={()=>join(t,document.getElementById('team-'+t.id)?.value||null)}>{joining===t.id?'…':'Register →'}</button></div>:t.status==='open'?<button className="join" disabled={joining===t.id} onClick={()=>join(t)}>{joining===t.id?'…':session?'Register →':'Sign in →'}</button>:<span className={'status '+t.status}>{t.status}</span>}</article>)}</div>}</>;
}
function RegistrationPanel({session,onSignIn}){
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState(''),[rooms,setRooms]=useState({}),[points,setPoints]=useState(0);
 async function load(){if(!session||!supabase){setLoading(false);return;}setLoading(true);setError('');try{const {data,error}=await supabase.rpc('get_my_registrations');if(error)throw error;setRows(data||[]);}catch(e){setError(e.message||'Could not load registrations.');}finally{setLoading(false);}}
 useEffect(()=>{load();if(session&&supabase){supabase.rpc('get_my_points').then(({data})=>setPoints(Number(data||0)));}},[session?.user?.id]);
 async function revealRoom(id){setError('');try{const {data,error}=await supabase.rpc('get_my_tournament_room',{p_tournament_id:id});if(error)throw error;setRooms(prev=>({...prev,[id]:data?.[0]||null}));}catch(e){setError(e.message||'Room details not available yet.');}}
 async function cancel(id){try{const {error}=await supabase.rpc('cancel_my_registration',{p_registration_id:id});if(error)throw error;setMessage('Registration cancelled.');await load();}catch(e){setError(e.message||'Cancellation failed.');}}
 if(!session)return <div className="empty"><h2>Sign in required</h2><button className="primary" onClick={onSignIn}>Sign in / Sign up</button></div>;
 return <><div className="page-title"><h1>My Registrations</h1><p>Registration status and your tournament entries.</p></div><div className="points-balance">⚡ Arena points balance: <b>{points}</b></div>{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}{loading?<div className="empty">Loading…</div>:rows.length===0?<div className="empty"><h3>No entries yet</h3><p>Register for an open tournament to see it here.</p></div>:<div className="registration-list">{rows.map(r=><article className="registration-card" key={r.registration_id}><div><h3>{r.tournament_title}</h3><p>{r.mode.toUpperCase()} · {r.map.toUpperCase()} · {r.starts_at?new Date(r.starts_at).toLocaleString():'TBA'}</p></div><div className="reg-meta"><span>Status: <b>{r.status}</b></span><span>Fee: ₹{(r.entry_fee_paise/100).toFixed(2)}</span></div>{r.status==='confirmed'&&<button className="textbtn" onClick={()=>revealRoom(r.tournament_id)}>Room details</button>}{rooms[r.tournament_id]&&<div className="room-reveal"><b>Room ID:</b> {rooms[r.tournament_id].room_id}<b>Password:</b> {rooms[r.tournament_id].room_password}<small>Revealed by server-authorized access</small></div>}{['pending','confirmed'].includes(r.status)&&<button className="textbtn" onClick={()=>cancel(r.registration_id)}>Cancel registration</button>}</article>)}</div>}</>;
}
function AdminPanel({session,onSignIn}){
 const [admin,setAdmin]=useState(false),[checking,setChecking]=useState(true),[rows,setRows]=useState([]),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const [title,setTitle]=useState(''),[mode,setMode]=useState('solo'),[map,setMap]=useState('livik'),[fee,setFee]=useState('20'),[min,setMin]=useState('8'),[max,setMax]=useState('8'),[start,setStart]=useState(''),[close,setClose]=useState(''),[prizes,setPrizes]=useState('{"1":50,"2":25,"3":20,"4":10}');
 const [selected,setSelected]=useState(''),[room,setRoom]=useState(''),[password,setPassword]=useState(''),[resultRegs,setResultRegs]=useState([]),[resultReg,setResultReg]=useState(''),[place,setPlace]=useState('1'),[kills,setKills]=useState('0'),[awardPoints,setAwardPoints]=useState('0'),[prize,setPrize]=useState('0');
 async function load(){setChecking(true);if(!session||!supabase){setChecking(false);return;}try{const {data,error}=await supabase.rpc('is_app_admin');if(error)throw error;setAdmin(data===true);if(data===true){const {data:items,error:err}=await supabase.rpc('admin_list_tournaments');if(err)throw err;setRows(items||[]);}}catch(e){setError(e.message||'Admin check failed.');}finally{setChecking(false);}}
 useEffect(()=>{load();},[session?.user?.id]);
 useEffect(()=>{if(selected&&admin){supabase.rpc('admin_get_registrations',{p_tournament_id:selected}).then(({data,error})=>{if(error){setError(error.message);setResultRegs([]);}else setResultRegs(data||[]);});}},[selected,admin]);
 useEffect(()=>{setMap(mode==='tdm'?'tdm':'livik');},[mode]);
 useEffect(()=>{setMin(mode==='tdm'?'2':map==='livik'?'8':'14');setMax(mode==='tdm'?'8':map==='livik'?'8':'14');setFee(mode==='tdm'?'0':map==='livik'?'20':'10');setPrizes(mode==='tdm'?'{}':mode==='squad'?'{"1":200,"2":100,"3":80,"4":40}':mode==='duo'?'{"1":100,"2":50,"3":40,"4":20}':'{"1":50,"2":25,"3":20,"4":10}');},[mode,map]);
 async function create(e){e.preventDefault();setBusy(true);setError('');setMessage('');try{const {data,error}=await supabase.rpc('admin_create_tournament',{p_title:title.trim(),p_mode:mode,p_map:map,p_entry_fee_paise:Math.round(Number(fee)*100),p_team_size:mode==='solo'?1:mode==='duo'?2:4,p_min_teams:Number(min),p_max_teams:Number(max),p_prize_structure:JSON.parse(prizes),p_starts_at:start?new Date(start).toISOString():null,p_registration_closes_at:close?new Date(close).toISOString():null,p_rules:{}});if(error)throw error;setMessage('Tournament saved as draft. ID: '+data);setTitle('');await load();}catch(e){setError(e.message||'Create failed.');}finally{setBusy(false);}}
 async function statusChange(id,status){setBusy(true);setError('');try{const {error}=await supabase.rpc('admin_set_tournament_status',{p_tournament_id:id,p_status:status});if(error)throw error;setMessage('Status updated.');await load();}catch(e){setError(e.message||'Status update failed.');}finally{setBusy(false);}}
 async function saveRoom(){setBusy(true);setError('');try{const {error}=await supabase.rpc('admin_set_room_credentials',{p_tournament_id:selected,p_room_id:room,p_password:password});if(error)throw error;setMessage('Room credentials saved; reveal timing is controlled by server.');setRoom('');setPassword('');}catch(e){setError(e.message||'Could not save room.');}finally{setBusy(false);}}
 async function saveResult(e){e.preventDefault();setBusy(true);setError('');try{const {data,error}=await supabase.rpc('admin_record_match_result',{p_registration_id:resultReg,p_placement:Number(place),p_kills:Number(kills),p_points:Number(awardPoints),p_prize_paise:Math.round(Number(prize)*100)});if(error)throw error;setMessage('Result verified and points awarded. Result ID: '+data);setResultReg('');await load();}catch(e){setError(e.message||'Result submission failed.');}finally{setBusy(false);}}
 if(checking)return <div className="empty">Checking administrator access…</div>;
 if(!session)return <div className="empty"><h2>Admin login required</h2><p>Sign in to check secure administrator access.</p><button className="primary" onClick={onSignIn}>Sign in</button></div>;
 if(!admin)return <><div className="page-title"><h1>Admin Console</h1><p>Restricted management tools.</p></div><div className="empty"><span>🔒</span><h3>Admin access not assigned</h3><p>This account is not on the server-side administrator allow-list. Admin access cannot be self-granted from the website.</p></div></>;
 return <><div className="page-title"><h1>Admin Console</h1><p>Privileged management · audited server-side actions</p></div>{error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-message">{message}</div>}<div className="admin-form"><h2>Create tournament (draft)</h2><form onSubmit={create}><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} minLength="3" maxLength="100" required/></label><div className="form-grid"><label>Mode<select value={mode} onChange={e=>setMode(e.target.value)}><option value="solo">Solo</option><option value="duo">Duo</option><option value="squad">Squad</option><option value="tdm">TDM 4v4</option></select></label><label>Map<select value={map} onChange={e=>setMap(e.target.value)}>{(mode==='tdm'?['tdm']:['livik','erangel','miramar']).map(m=><option value={m} key={m}>{m}</option>)}</select></label><label>Entry fee ₹/player<input type="number" min="0" step="0.01" value={fee} onChange={e=>setFee(e.target.value)}/></label><label>Min slots/teams<input type="number" min="1" value={min} onChange={e=>setMin(e.target.value)}/></label><label>Max slots/teams<input type="number" min="1" value={max} onChange={e=>setMax(e.target.value)}/></label><label>Start time<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></label><label>Registration close<input type="datetime-local" value={close} onChange={e=>setClose(e.target.value)}/></label></div><label>Prize structure (JSON)<textarea rows="3" value={prizes} onChange={e=>setPrizes(e.target.value)}/></label><button className="primary" disabled={busy}>{busy?'Saving…':'Create draft'}</button></form></div><div className="section-head"><div><h2>Manage tournaments</h2><p>{rows.length} records</p></div><button className="textbtn" onClick={load}>Refresh</button></div><div className="admin-form result-form"><h2>Verify match result & points</h2><label>Tournament<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select tournament</option>{rows.map(t=><option value={t.id} key={t.id}>{t.title} · {t.status}</option>)}</select></label><form onSubmit={saveResult}><label>Registration<select value={resultReg} onChange={e=>setResultReg(e.target.value)} required><option value="">Select confirmed registration</option>{resultRegs.filter(r=>r.status==='confirmed').map(r=><option value={r.registration_id} key={r.registration_id}>{r.team_name||r.gaming_name||r.captain_user_id} · {r.status}</option>)}</select></label><div className="form-grid"><label>Placement<input type="number" min="1" value={place} onChange={e=>setPlace(e.target.value)} required/></label><label>Kills<input type="number" min="0" value={kills} onChange={e=>setKills(e.target.value)} required/></label><label>Points to award<input type="number" min="0" value={awardPoints} onChange={e=>setAwardPoints(e.target.value)} required/></label><label>Prize ₹ (record only)<input type="number" min="0" step="0.01" value={prize} onChange={e=>setPrize(e.target.value)} required/></label></div><p>Manual verification only. Prize values are records, not payouts. Points are credited to the captain/player account associated with this registration.</p><button className="primary" disabled={busy||!resultReg}>Record verified result</button></form></div><div className="admin-tournaments">{rows.map(t=><article className="admin-row" key={t.id}><div><b>{t.title}</b><small>{t.mode} · {t.map} · ₹{(t.entry_fee_paise/100).toFixed(2)} · {t.status}</small></div><div className="admin-actions">{t.status==='draft'&&<button onClick={()=>statusChange(t.id,'open')} disabled={busy}>Publish</button>}{['open','full','locked'].includes(t.status)&&<button onClick={()=>statusChange(t.id,'live')} disabled={busy}>Start live</button>}{t.status==='live'&&<button onClick={()=>statusChange(t.id,'completed')} disabled={busy}>Complete</button>}{!['completed','cancelled'].includes(t.status)&&<button className="danger" onClick={()=>statusChange(t.id,'cancelled')} disabled={busy}>Cancel</button>}<button onClick={()=>{setSelected(t.id);}}>Room credentials</button></div>{selected===t.id&&<div className="room-form"><label>Room ID<input value={room} onChange={e=>setRoom(e.target.value)}/></label><label>Password<input value={password} onChange={e=>setPassword(e.target.value)}/></label><button onClick={saveRoom} disabled={busy||!room||!password}>Save room</button><button onClick={()=>setSelected('')}>Close</button></div>}</article>)}</div></>;
}
function Leaderboard(){const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');useEffect(()=>{supabase?.rpc('get_public_leaderboard').then(({data,error})=>{if(error)setError(error.message);else setItems(data||[]);setLoading(false);});},[]);return <><div className="page-title"><h1>Leaderboard</h1><p>Points earned from verified tournament results</p></div>{error&&<div className="auth-error">{error}</div>}{loading?<div className="empty">Loading leaderboard…</div>:items.length===0?<div className="empty"><h3>No verified points yet</h3><p>Rankings appear after admins publish match results.</p></div>:<div className="leaderboard">{items.map((p,i)=><div className="leader" key={i}><b className="rank">{i+1}</b><div className="avatar">{(p.player_name||'P').slice(0,1).toUpperCase()}</div><strong>{p.player_name}</strong><span className="points">{p.points} pts</span></div>)}</div>}</>;}