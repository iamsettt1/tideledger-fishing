// config-species.js — every tuning table in Tideledger: canvas geometry, the three
// fishing spots, the four times of day, twelve invented estuary species (each with
// its own silhouette, pattern, behaviour and price), and the shop's gear ladder.

export const VIEW = { width: 1280, height: 720, sceneWidth: 922, waterY: 438 };
export const DAY_CASTS = 12;
export const DAY_GOAL = { coins: 320, species: 8 };

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', key: '1', depth: 'shallow', tint: '#7fb069',
    blurb: 'Warm reeds, quick small fish', biteSpeed: 1.25, rareBonus: 0.7 },
  { id: 'channel', name: 'Deep Channel', key: '2', depth: 'deep', tint: '#2a7f9e',
    blurb: 'Cold current, heavy fighters', biteSpeed: 0.9, rareBonus: 1.15 },
  { id: 'wreck', name: 'Wreck Buoy', key: '3', depth: 'wreck', tint: '#b5654d',
    blurb: 'Old timbers, strange night fish', biteSpeed: 0.8, rareBonus: 1.55 },
];

export const TIMES = [
  { id: 'dawn', name: 'Dawn', clock: '06:10', sky: ['#2e4a6b', '#e8906f', '#ffd9a0'],
    water: ['#3d7a8c', '#1d4a5e'], hill: '#35586b', sunX: 806, sunY: 296, sun: '#ffb26b', glow: 0.9 },
  { id: 'noon', name: 'Noon', clock: '12:40', sky: ['#3f8fc2', '#8fd0e8', '#dff4f2'],
    water: ['#2f93a8', '#17617a'], hill: '#4d8a72', sunX: 520, sunY: 92, sun: '#fff3b0', glow: 0.55 },
  { id: 'dusk', name: 'Golden Dusk', clock: '18:25', sky: ['#3b2f5e', '#c65d3b', '#ffb26b'],
    water: ['#7a5a72', '#2c3a5e'], hill: '#463a5e', sunX: 760, sunY: 360, sun: '#ff9e57', glow: 1.0 },
  { id: 'night', name: 'Night', clock: '21:50', sky: ['#0b1626', '#1d3350', '#33506b'],
    water: ['#1d4258', '#0d2436'], hill: '#16283a', sunX: 720, sunY: 110, sun: '#e8f0f8', glow: 0.35 },
];

// pattern: bands | spots | stripe | speckles | plain | diamonds
// spots/times list where the species is active; strength drives the reel fight.
export const SPECIES = [
  { id: 'sprat', name: 'Sunfleck Sprat', rarity: 1, baseValue: 8, weight: [0.1, 0.5],
    lengthCm: [9, 16], body: '#f2c14e', belly: '#fff3d6', fin: '#e07b39', pattern: 'speckles',
    mark: '#b3541e', shape: 0.32, tail: 'fork', strength: 0.25, spots: [0, 1], times: [0, 1, 2] },
  { id: 'ribbon', name: 'Reed Ribbon', rarity: 1, baseValue: 11, weight: [0.2, 0.8],
    lengthCm: [22, 38], body: '#6fae6a', belly: '#dff0c8', fin: '#3f7a4a', pattern: 'stripe',
    mark: '#2e5e35', shape: 0.20, tail: 'point', strength: 0.35, spots: [0], times: [0, 1, 2, 3] },
  { id: 'mudcoin', name: 'Mudcoin Bream', rarity: 1, baseValue: 14, weight: [0.4, 1.4],
    lengthCm: [18, 30], body: '#a98a5b', belly: '#e8dcc0', fin: '#7a5f38', pattern: 'spots',
    mark: '#5e4726', shape: 0.52, tail: 'round', strength: 0.45, spots: [0, 1], times: [1, 2] },
  { id: 'darter', name: 'Copper Darter', rarity: 2, baseValue: 22, weight: [0.3, 1.1],
    lengthCm: [16, 27], body: '#c96f3b', belly: '#ffd9b0', fin: '#8f4520', pattern: 'bands',
    mark: '#6e3315', shape: 0.30, tail: 'fork', strength: 0.6, spots: [0, 2], times: [0, 2] },
  { id: 'lantern', name: 'Lantern Gudgeon', rarity: 2, baseValue: 26, weight: [0.2, 0.9],
    lengthCm: [13, 22], body: '#4a6fa5', belly: '#cfe4ff', fin: '#ffd166', pattern: 'speckles',
    mark: '#ffe9a8', shape: 0.36, tail: 'round', strength: 0.5, spots: [1, 2], times: [3, 0] },
  { id: 'channel', name: 'Channel Pikelet', rarity: 2, baseValue: 30, weight: [0.8, 2.6],
    lengthCm: [34, 58], body: '#5b7a52', belly: '#e4ecc8', fin: '#3c5535', pattern: 'diamonds',
    mark: '#2c4028', shape: 0.26, tail: 'fork', strength: 0.85, spots: [1], times: [0, 1, 2] },
  { id: 'ember', name: 'Ember Koi', rarity: 3, baseValue: 48, weight: [1.2, 3.8],
    lengthCm: [32, 55], body: '#e4572e', belly: '#ffe8d6', fin: '#ffb26b', pattern: 'spots',
    mark: '#fff3e0', shape: 0.40, tail: 'fan', strength: 1.0, spots: [0, 1], times: [0, 2] },
  { id: 'velvet', name: 'Velvet Eel', rarity: 3, baseValue: 55, weight: [0.9, 3.0],
    lengthCm: [55, 95], body: '#3d348b', belly: '#9a8fd0', fin: '#7678ed', pattern: 'stripe',
    mark: '#c9c4ff', shape: 0.16, tail: 'point', strength: 1.1, spots: [1, 2], times: [3, 2] },
  { id: 'tideglass', name: 'Tideglass Perch', rarity: 3, baseValue: 62, weight: [0.7, 2.4],
    lengthCm: [24, 40], body: '#7fd1c0', belly: '#eafff8', fin: '#2a9d8f', pattern: 'bands',
    mark: '#17635a', shape: 0.44, tail: 'fan', strength: 0.95, spots: [1, 2], times: [1, 0] },
  { id: 'wreck', name: 'Wreck Wrasse', rarity: 4, baseValue: 95, weight: [1.5, 4.6],
    lengthCm: [36, 62], body: '#8e4585', belly: '#f0d0e8', fin: '#f2c14e', pattern: 'diamonds',
    mark: '#ffd166', shape: 0.42, tail: 'fan', strength: 1.3, spots: [2], times: [2, 3, 1] },
  { id: 'moonfin', name: 'Moonfin Sturgeon', rarity: 4, baseValue: 130, weight: [3.5, 9.5],
    lengthCm: [70, 120], body: '#8fa3b8', belly: '#eef4fa', fin: '#54677d', pattern: 'speckles',
    mark: '#dfeaf5', shape: 0.28, tail: 'shark', strength: 1.55, spots: [1, 2], times: [3, 0] },
  { id: 'gilded', name: 'Gilded Leviathan', rarity: 5, baseValue: 220, weight: [6, 14],
    lengthCm: [95, 150], body: '#d4a017', belly: '#fff0b8', fin: '#8f6b08', pattern: 'bands',
    mark: '#6e5206', shape: 0.38, tail: 'shark', strength: 1.9, spots: [2, 1], times: [3, 2] },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', max: 4, costs: [40, 90, 170, 300],
    levels: ['Willow switch', 'Split cane', 'Graphite', 'Carbon pro', 'Estuary master'],
    effect: (lvl) => `cast+${lvl * 12}% reel+${lvl * 15}%` },
  { id: 'line', name: 'Line', icon: '🧵', max: 4, costs: [35, 80, 150, 260],
    levels: ['Twine', 'Nylon', 'Braided', 'Fluoro', 'Titan weave'],
    effect: (lvl) => `tension cap ${100 + lvl * 18}%` },
  { id: 'lures', name: 'Lures', icon: '✨', max: 4, costs: [45, 100, 190, 320],
    levels: ['Bread ball', 'Copper spoon', 'Glow jig', 'Prism fly', 'Moon lure'],
    effect: (lvl) => `rare fish +${lvl * 22}%` },
  { id: 'bait', name: 'Bait', icon: '🪱', max: 4, costs: [30, 70, 140, 240],
    levels: ['Crumbs', 'Worms', 'Shrimp', 'Estuary mix', 'Feast paste'],
    effect: (lvl) => `bites ${lvl * 18}% faster` },
];

export function rarityStars(rarity) { return '★'.repeat(rarity) + '☆'.repeat(5 - rarity); }
export function rarityName(rarity) {
  return ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'][rarity] || 'Common';
}
export function speciesById(id) { return SPECIES.find((s) => s.id === id) || SPECIES[0]; }
