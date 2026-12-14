// Lantern Tide — spots, species and gear. Original names, art direction and
// tuning; every fish prefers a spot, a depth band and a time of day, so where
// and when you cast matters as much as how you reel.

export const SPOTS = [
  { id: 'pier', name: 'Dawn Pier', key: '1', depth: [0.15, 0.55],
    sky: ['#ffd9a0', '#ff9e7a', '#7ec8c0'], water: ['#2e8b9a', '#14586e', '#0a3548'],
    note: 'Shallows. Small, eager fish; the odd silver flash.' },
  { id: 'reeds', name: 'Reed Hollow', key: '2', depth: [0.4, 0.8],
    sky: ['#bfe8c8', '#6fc7a5', '#2e7d74'], water: ['#2f9e8f', '#17685e', '#0b3d3a'],
    note: 'Weed beds. Ambush fish, heavy and stubborn.' },
  { id: 'reef', name: 'Lantern Reef', key: '3', depth: [0.65, 1.0],
    sky: ['#2b3a6e', '#54457f', '#c96f4a'], water: ['#1d5f7a', '#123f63', '#081f3d'],
    note: 'Deep water after dusk. Rare, glowing, valuable.' },
];

export const PHASES = ['Dawn', 'Morning', 'Noon', 'Afternoon', 'Golden hour', 'Dusk'];

export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', spot: 0, phase: [0, 3], rarity: 1, kg: [0.1, 0.5], price: 6,
    body: '#d98a4b', belly: '#f6d9a8', fin: '#a85a2a', pattern: 'stripe', fight: 0.25 },
  { id: 'perch', name: 'Sun Perch', spot: 0, phase: [1, 4], rarity: 1, kg: [0.3, 1.1], price: 11,
    body: '#e9b949', belly: '#fdf0c0', fin: '#c47b2d', pattern: 'bars', fight: 0.4 },
  { id: 'dace', name: 'Glass Dace', spot: 0, phase: [0, 2], rarity: 2, kg: [0.2, 0.8], price: 18,
    body: '#bfe3ea', belly: '#ffffff', fin: '#7fb6c4', pattern: 'plain', fight: 0.45 },
  { id: 'koi', name: 'Paper Koi', spot: 0, phase: [4, 5], rarity: 4, kg: [0.8, 2.4], price: 85,
    body: '#f7f2e7', belly: '#ffffff', fin: '#e2603f', pattern: 'patch', fight: 0.6 },
  { id: 'pike', name: 'Reed Pike', spot: 1, phase: [1, 4], rarity: 2, kg: [0.9, 3.2], price: 34,
    body: '#5d8a4a', belly: '#d9e6b8', fin: '#3c5c30', pattern: 'spots', fight: 0.85 },
  { id: 'catfish', name: 'Mudwhisker', spot: 1, phase: [3, 5], rarity: 2, kg: [1.2, 4.5], price: 42,
    body: '#6b5a73', belly: '#cbb8d4', fin: '#4a3d52', pattern: 'plain', whiskers: true, fight: 0.9 },
  { id: 'tench', name: 'Velvet Tench', spot: 1, phase: [0, 3], rarity: 3, kg: [0.7, 2.2], price: 55,
    body: '#3f7d5c', belly: '#b7d9a8', fin: '#2a5740', pattern: 'plain', fight: 0.65 },
  { id: 'frogfish', name: 'Bellfrog', spot: 1, phase: [4, 5], rarity: 4, kg: [0.4, 1.3], price: 110,
    body: '#8a6fd6', belly: '#e2d4ff', fin: '#5f46a8', pattern: 'spots', fight: 0.7 },
  { id: 'tuna', name: 'Lantern Tuna', spot: 2, phase: [2, 5], rarity: 3, kg: [2.5, 8.0], price: 95,
    body: '#2e6fb0', belly: '#d6ecff', fin: '#1c4a78', pattern: 'stripe', fight: 1.15 },
  { id: 'eel', name: 'Moon Eel', spot: 2, phase: [4, 5], rarity: 3, kg: [0.8, 2.8], price: 80,
    body: '#9fd8d2', belly: '#eafffb', fin: '#5aa8a2', pattern: 'plain', eel: true, glow: true, fight: 0.95 },
  { id: 'ray', name: 'Ember Ray', spot: 2, phase: [3, 5], rarity: 4, kg: [1.5, 5.0], price: 150,
    body: '#c65b3a', belly: '#f2c49b', fin: '#8f3c22', pattern: 'spots', ray: true, fight: 1.05 },
  { id: 'leviathan', name: 'The Old Lantern', spot: 2, phase: [5, 5], rarity: 5, kg: [6.0, 14.0], price: 420,
    body: '#274b73', belly: '#ffd98a', fin: '#16293f', pattern: 'patch', glow: true, fight: 1.45 },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: ['Bamboo rod', 'Cedar rod', 'Carbon rod', 'Lantern rod'],
    cost: [0, 60, 160, 380], blurb: 'Longer casts, gentler tension.' },
  { id: 'line', name: 'Line', tiers: ['Twine', 'Braided line', 'Steel leader', 'Moonwire'],
    cost: [0, 45, 130, 300], blurb: 'Survives fiercer runs.' },
  { id: 'lure', name: 'Lure', tiers: ['Bread ball', 'Copper spoon', 'Glass minnow', 'Glow lantern'],
    cost: [0, 50, 150, 340], blurb: 'Bites come sooner, rarer fish look.' },
];

export const DAY_CASTS = 18;
export const DAY_GOAL = 500;
