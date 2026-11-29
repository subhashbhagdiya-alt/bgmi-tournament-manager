import React, { useState } from 'react';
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
const tournaments = [
 {name:'Livik Rush — Solo',mode:'Solo',map:'Livik',fee:'₹20',prize:'₹105',slots:'0/8 players',date:'Schedule pending',status:'Open'},
 {name:'Erangel Duo Clash',mode:'Duo',map:'Erangel',fee:'₹10/player',prize:'₹210',slots:'0/14 teams',date:'Schedule pending',status:'Open'},
 {name:'Miramar Squad Cup',mode:'Squad',map:'Miramar',fee:'₹10/player',prize:'₹420',slots:'0/14 teams',date:'Schedule pending',status:'Filling'},
 {name:'TDM Night 01',mode:'TDM',map:'TDM',fee:'₹10/player',prize:'₹60',slots:'6/8',date:'Today · 9:00 PM',status:'Open'}
];
function App(){
 const [tab,setTab]=useState('Overview'); const [filter,setFilter]=useState('All'); const [admin,setAdmin]=useState(false);
 const tabs=['Overview','Tournaments','Prize Pool','Leaderboard','My Teams'];
 const visible=tournaments.filter(t=>filter==='All'||t.mode===filter);
 return <div className="app">
  <aside className="sidebar"><div className="brand"><span className="logo">B</span><div><b>BGMI ARENA</b><small>TOURNAMENT HUB</small></div></div>
   <div className="nav-label">MENU</div>{tabs.map(x=><button className={'nav '+(tab===x?'active':'')} onClick={()=>setTab(x)} key={x}><span>{({'Overview':'⌂','Tournaments':'🏆','Prize Pool':'💰','Leaderboard':'📊','My Teams':'👥'})[x]}</span>{x}</button>)}
   <div className="sidebar-bottom"><div className="profile"><div className="avatar">S</div><div><b>Player One</b><small>Level 08 · 320 XP</small></div><span>⌄</span></div><button className="admin-toggle" onClick={()=>setAdmin(!admin)}>{admin?'👤 Player View':'⚙️ Admin Preview'}</button></div>
  </aside>
  <main><header><div className="mobile-brand">⚡ BGMI ARENA</div><div className="crumb">Arena / <strong>{admin?'Admin Preview':tab}</strong></div><div className="head-actions"><button className="iconbtn">🔔</button><button className="wallet">💳 ₹250 <span>+</span></button></div></header>
  {admin&&<div className="admin-banner">ADMIN PREVIEW MODE <span>Demo UI · Backend not connected</span></div>}
  {tab==='Overview'&&<><section className="hero"><div className="hero-content"><span className="eyebrow">SEASON 01 · OPEN REGISTRATION</span><h1>PLAY. <em>COMPETE.</em><br/>CLAIM YOUR WIN.</h1><p>Join tournaments, build your team and climb the arena leaderboard.</p><button className="primary" onClick={()=>setTab('Tournaments')}>Explore Tournaments <span>→</span></button></div><div className="hero-art"><div className="ring"></div><div className="fighter">🎮</div><div className="hero-chip">🏆 <b>₹10,000+</b><small>PRIZE POOL</small></div></div></section>
   <section className="stats"><Stat label="Active Tournaments" value="04" icon="🏆"/><Stat label="Players Registered" value="128" icon="👥"/><Stat label="Prize Distributed" value="₹4,250" icon="💸"/><Stat label="Your Arena Points" value="320" icon="⚡"/></section>
   <div className="section-head"><div><h2>Upcoming Matches</h2><p>Find your next competition</p></div><button className="textbtn" onClick={()=>setTab('Tournaments')}>View all →</button></div><TournamentList list={tournaments.slice(0,3)}/>
   <div className="section-head"><div><h2>Choose Your Mode</h2><p>Pick your style of competition</p></div></div><div className="modes">{modes.map(m=><div className="mode-card" key={m.name}><span className="mode-icon">{m.icon}</span><h3>{m.name}</h3><p>{m.detail}</p><div className="mode-meta">ENTRY <b>{m.entry}</b></div><button onClick={()=>{setFilter(m.name);setTab('Tournaments')}}>Browse {m.name} <span>→</span></button></div>)}</div>
  </>}
  {tab==='Tournaments'&&<><div className="page-title"><h1>Tournaments</h1><p>Find a match, register and get ready to drop.</p></div><div className="filters">{['All','Solo','Duo','Squad','TDM'].map(f=><button className={filter===f?'selected':''} onClick={()=>setFilter(f)} key={f}>{f}</button>)}</div><TournamentList list={visible}/></>}
  {tab==='Prize Pool'&&<><div className="page-title"><h1>Prize Charts</h1><p>Map-wise minimum players, entry collection and rewards. Duo/Squad prizes show team total and per-player split.</p></div>{mapPlans.map(map=><section className="map-prize-section" key={map.map}><div className="section-head"><div><h2>{map.map}</h2><p>{map.map==='Livik'?'Livik entry: ₹20 / ₹40 per player':'Entry: ₹10 / ₹20 per player'} · {map.map==='Livik'?'Smaller-map lobby':'Standard lobby'}</p></div></div><div className="prize-grid">{prizePlans.filter(plan=>plan.map===map.map).map(plan=><div className="prize-card" key={plan.map+plan.mode}><div className="prize-head"><span>{plan.mode==='Solo'?'👤':plan.mode==='Duo'?'👥':'🛡️'}</span><h2>{plan.mode}</h2></div><p>{plan.mode==='Solo'?plan.participants+' players minimum':plan.teams+' teams · '+plan.participants+' players minimum'}</p>{plan.rows.map(row=><div className="prize-option" key={row.entry}><div className="fee">Entry ₹{row.entry} / player</div><div className="collection-line"><span>Collection</span><b>₹{row.collection}</b></div><table><thead><tr><th>Place</th><th>Team total</th><th>{plan.mode==='Solo'?'Player gets':'Per person'}</th></tr></thead><tbody>{row.rewards.map((reward,i)=><tr key={i}><td>{['🥇 1st','🥈 2nd','🥉 3rd','4th'][i]}</td><td>{plan.mode==='Solo'?'—':'₹'+reward}</td><td>₹{plan.mode==='Solo'?reward:reward/(plan.mode==='Duo'?2:4)}</td></tr>)}</tbody></table><div className="collection-line reward-line"><span>Total reward</span><b>₹{row.totalReward}</b></div><div className="collection-line remaining-line"><span>Remaining after rewards</span><b>₹{row.remaining}</b></div></div>)}</div>)}</div></section>)}<div className="notice">⚠️ Remaining amount is before payment charges, taxes, refunds and operating costs. TDM pricing and rewards will be finalized separately. Verify applicable laws and platform/payment-provider rules before any paid tournament launch.</div></>}
  {tab==='Leaderboard'&&<><div className="page-title"><h1>Leaderboard</h1><p>Season 01 · Top players</p></div><div className="leaderboard">{['AceHunter','SubhashOP','ClutchKing','MVPxRider','ZoneMaster'].map((n,i)=><div className="leader" key={n}><b className="rank">{i+1}</b><div className="avatar">{n[0]}</div><strong>{n}</strong><span className="points">{[920,850,720,660,540][i]} pts</span></div>)}</div></>}
  {tab==='My Teams'&&<><div className="page-title"><h1>My Teams</h1><p>Manage your team lineup and tournament entries.</p></div><div className="empty"><div>👥</div><h3>No teams joined yet</h3><p>Join a Duo or Squad tournament and create your team.</p><button className="primary" onClick={()=>setTab('Tournaments')}>Find tournaments</button></div></>}
  <footer>BGMI ARENA <span>Community tournament prototype · Play fair, compete responsibly.</span></footer>
 </main></div>
}
function Stat({label,value,icon}){return <div className="stat"><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>}
function TournamentList({list}){return <div className="tournaments">{list.map((t)=><div className="tournament" key={t.name}><div className="t-icon">{t.mode==='Solo'?'🎯':t.mode==='Duo'?'👥':t.mode==='Squad'?'🛡️':'⚔️'}</div><div className="t-main"><b>{t.name}</b><small>{t.map} · {t.date}</small></div><div className="t-info"><small>ENTRY</small><b>{t.fee}</b></div><div className="t-info"><small>PRIZE</small><b>{t.prize}</b></div><div className="t-info slots"><small>SLOTS</small><b>{t.slots}</b></div><span className={'status '+t.status.toLowerCase()}>{t.status}</span><button className="join" onClick={()=>alert('Demo only: registration and payment are not connected yet.')}>Join <span>→</span></button></div>)}</div>}
createRoot(document.getElementById('root')).render(<App/>);
