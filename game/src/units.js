// units.js — Ember Banner rosters, terrain table, and the battlefield map.
export const W = 1152, H = 720;
export const COLS = 10, ROWS = 7;
export const TILE = 78;
export const BOARD_X = 36, BOARD_Y = 104;

// Terrain: move cost to enter, defence bonus, display colours, glyph.
export const TERRAIN = {
  ".": { name: "Meadow", cost: 1, def: 0, fill: "#8fbf6a", edge: "#79a957", glyph: "" },
  "F": { name: "Pinewood", cost: 2, def: 2, fill: "#4e7d4a", edge: "#3d653b", glyph: "🌲" },
  "H": { name: "Ember Hill", cost: 2, def: 1, fill: "#c9a15e", edge: "#ab8547", glyph: "⛰" },
  "~": { name: "River", cost: 99, def: 0, fill: "#4a90c4", edge: "#39739e", glyph: "≈" },
  "R": { name: "Old Road", cost: 1, def: 0, fill: "#d9c08a", edge: "#bfa26c", glyph: "" },
  "K": { name: "Keep Gate", cost: 1, def: 3, fill: "#9a8f85", edge: "#7c7268", glyph: "🏰" },
};

// 10 x 7 map: your banner holds the west, the Ashen Host camps east.
export const MAP = [
  "..F...F.H.",
  ".F..~~..F.",
  "..R.~~.H..",
  "K.RR..RR.K",
  "..R.~~.F..",
  ".H..~~..F.",
  "..F...H...",
];

// Unit classes: hp, move points, attack range [min,max], power, glyph, blurb.
export const CLASSES = {
  knight: { label: "Knight", glyph: "♞", hp: 26, move: 4, range: [1, 1], power: 9,  blurb: "armoured front line" },
  archer: { label: "Archer", glyph: "🏹", hp: 16, move: 4, range: [2, 3], power: 7,  blurb: "shoots over the river" },
  mage:   { label: "Pyromage", glyph: "🔥", hp: 14, move: 3, range: [1, 2], power: 11, blurb: "fragile, devastating" },
  scout:  { label: "Scout", glyph: "🦅", hp: 18, move: 6, range: [1, 1], power: 6,  blurb: "fast flanker" },
  brute:  { label: "Brute", glyph: "👹", hp: 30, move: 3, range: [1, 1], power: 10, blurb: "ashen heavy" },
  hexer:  { label: "Hexer", glyph: "🔮", hp: 15, move: 3, range: [1, 2], power: 9,  blurb: "ashen spellcaster" },
  raider: { label: "Raider", glyph: "🐺", hp: 19, move: 5, range: [1, 1], power: 7,  blurb: "ashen rider" },
};

export function startingArmies() {
  const mk = (id, cls, name, side, x, y) => ({
    id, cls, name, side, x, y,
    hp: CLASSES[cls].hp, maxHp: CLASSES[cls].hp,
    acted: false, moved: false, alive: true,
  });
  return [
    mk("p1", "knight", "Ser Branna", "player", 1, 3),
    mk("p2", "archer", "Wren", "player", 1, 1),
    mk("p3", "mage", "Emberly", "player", 0, 5),
    mk("p4", "scout", "Tallow", "player", 2, 5),
    mk("e1", "brute", "Ghor the Ashen", "enemy", 8, 3),
    mk("e2", "hexer", "Mother Cinder", "enemy", 9, 1),
    mk("e3", "raider", "Skarr", "enemy", 8, 5),
    mk("e4", "raider", "Vex", "enemy", 7, 2),
    mk("e5", "brute", "Old Furnace", "enemy", 9, 4),
  ];
}
