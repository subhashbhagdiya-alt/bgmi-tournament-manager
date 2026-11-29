export const modes = [
  { name: 'Solo', icon: '👤', detail: '1 player · Individual rewards', entry: '₹10 / ₹20', prizes: ['₹50', '₹25', '₹20', '₹10'], maps: ['Livik', 'Erangel', 'Miramar'] },
  { name: 'Duo', icon: '👥', detail: '2 players per team', entry: '₹10 / ₹20 per player', prizes: ['₹100', '₹50', '₹40', '₹20'], maps: ['Livik', 'Erangel', 'Miramar'] },
  { name: 'Squad', icon: '🛡️', detail: '4 players per team', entry: '₹10 / ₹20 per player', prizes: ['₹200', '₹100', '₹80', '₹40'], maps: ['Livik', 'Erangel', 'Miramar'] },
  { name: 'TDM', icon: '⚔️', detail: '4 vs 4 · Winner takes cash', entry: '₹10 / ₹20 / ₹30 / ₹40', prizes: ['₹60', '₹120', '₹180', '₹240'], maps: ['TDM map · Admin selected'] },
];

const H = 3600e3;
const at = (hours) => new Date(Date.now() + hours * H).toISOString();

// fee = per player. maxSlots counts solo players / teams. filledBase = slots already taken (demo data).
export function seedTournaments() {
  return [
    { id: 't1', name: 'Livik Rush — Solo', mode: 'Solo', map: 'Livik', fee: 10, prizePool: 105, maxSlots: 100, filledBase: 42, date: at(3), status: 'open', roomId: '', roomPass: '' },
    { id: 't2', name: 'Erangel Duo Clash', mode: 'Duo', map: 'Erangel', fee: 20, prizePool: 420, maxSlots: 50, filledBase: 18, date: at(5), status: 'open', roomId: '', roomPass: '' },
    { id: 't3', name: 'Miramar Squad Cup', mode: 'Squad', map: 'Miramar', fee: 10, prizePool: 420, maxSlots: 25, filledBase: 12, date: at(26), status: 'open', roomId: '', roomPass: '' },
    { id: 't4', name: 'TDM Night 01', mode: 'TDM', map: 'TDM', fee: 10, prizePool: 60, maxSlots: 2, filledBase: 1, date: at(6), status: 'open', roomId: '', roomPass: '' },
  ];
}

export const seedLeaderboard = [
  { name: 'AceHunter', points: 920 },
  { name: 'SubhashOP', points: 850 },
  { name: 'ClutchKing', points: 720 },
  { name: 'MVPxRider', points: 660 },
  { name: 'ZoneMaster', points: 540 },
];
