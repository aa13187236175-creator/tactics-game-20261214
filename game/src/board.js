// board.js — Ember Banner rules: movement, attacks, turns, enemy AI, win/lose.
import { COLS, ROWS, MAP, TERRAIN, CLASSES, startingArmies } from "./units.js";

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newBattle(seed) {
  return {
    rand: mulberry(seed || 4242),
    phase: "title",        // title | player | enemy | victory | defeat
    time: 0,
    turn: 1,
    units: startingArmies(),
    selectedId: null,
    cursor: { x: 1, y: 3 },
    log: ["The Ashen Host holds the east bank. Drive them off!"],
    enemyQueue: [],
    enemyTimer: 0,
    flashes: [],           // {x, y, text, color, life}
    message: "Click a blue unit, then a blue tile to move, a red foe to attack.",
  };
}

export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const unitAt = (s, x, y) => s.units.find((u) => u.alive && u.x === x && u.y === y);
export const byId = (s, id) => s.units.find((u) => u.id === id);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra over terrain costs; occupied tiles block, enemies block harder.
export function reachable(s, unit) {
  const budget = CLASSES[unit.cls].move;
  const best = new Map([[unit.x + "," + unit.y, 0]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const occ = unitAt(s, x, y);
      if (occ && occ.id !== unit.id) continue;
      const cost = cur.cost + terrainAt(x, y).cost;
      if (cost > budget) continue;
      const key = x + "," + y;
      if (best.has(key) && best.get(key) <= cost) continue;
      best.set(key, cost);
      frontier.push({ x, y, cost });
    }
  }
  best.delete(unit.x + "," + unit.y);
  return [...best.keys()].map((k) => { const [x, y] = k.split(",").map(Number); return { x, y }; });
}

export function attackTargets(s, unit) {
  const [lo, hi] = CLASSES[unit.cls].range;
  return s.units.filter((u) => u.alive && u.side !== unit.side &&
    dist(unit, u) >= lo && dist(unit, u) <= hi);
}

// Tiles a unit could strike after moving — shown as the red range wash.
export function threatTiles(s, unit) {
  const [lo, hi] = CLASSES[unit.cls].range;
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= lo && d <= hi) out.push({ x, y });
  }
  return out;
}

function say(s, line) {
  s.log.unshift(line);
  s.log = s.log.slice(0, 7);
}

function strike(s, attacker, defender) {
  const hillBonus = MAP[attacker.y][attacker.x] === "H" ? 2 : 0;
  const raw = CLASSES[attacker.cls].power + hillBonus + Math.floor(s.rand() * 4);
  const dmg = Math.max(1, raw - terrainAt(defender.x, defender.y).def);
  defender.hp -= dmg;
  s.flashes.push({ x: defender.x, y: defender.y, text: `-${dmg}`, color: "#ff5a47", life: 1.1 });
  if (defender.hp <= 0) {
    defender.hp = 0; defender.alive = false;
    s.flashes.push({ x: defender.x, y: defender.y, text: "💀", color: "#fff", life: 1.4 });
    say(s, `${attacker.name} fells ${defender.name}! (${dmg} dmg)`);
  } else {
    say(s, `${attacker.name} hits ${defender.name} for ${dmg}.`);
    // Counterattack if the defender can reach back.
    const [lo, hi] = CLASSES[defender.cls].range;
    const d = dist(attacker, defender);
    if (d >= lo && d <= hi) {
      const back = Math.max(1, Math.floor(CLASSES[defender.cls].power / 2) - terrainAt(attacker.x, attacker.y).def);
      attacker.hp -= back;
      s.flashes.push({ x: attacker.x, y: attacker.y, text: `-${back}`, color: "#ffd968", life: 1.1 });
      if (attacker.hp <= 0) { attacker.hp = 0; attacker.alive = false; say(s, `${defender.name} counters and fells ${attacker.name}!`); }
      else say(s, `${defender.name} counters for ${back}.`);
    }
  }
  checkEnd(s);
}

function checkEnd(s) {
  const foes = s.units.filter((u) => u.alive && u.side === "enemy").length;
  const ours = s.units.filter((u) => u.alive && u.side === "player").length;
  if (foes === 0) { s.phase = "victory"; s.message = "Victory! The Ember Banner flies over the cove road."; }
  else if (ours === 0) { s.phase = "defeat"; s.message = "Defeat… the banner falls. Press R to rally again."; }
}

export function selectUnit(s, unit) {
  s.selectedId = unit ? unit.id : null;
  if (unit) {
    const c = CLASSES[unit.cls];
    s.message = `${unit.name} the ${c.label} — move ${c.move}, range ${c.range[0]}-${c.range[1]}, ` +
      `power ${c.power}. Blue tiles: move. Red foes: attack.`;
  }
}

export function clickTile(s, x, y) {
  if (s.phase !== "player") return;
  s.cursor = { x, y };
  const clicked = unitAt(s, x, y);
  const sel = s.selectedId ? byId(s, s.selectedId) : null;
  if (sel && sel.alive && !sel.acted && clicked && clicked.side === "enemy" &&
      attackTargets(s, sel).includes(clicked)) {
    strike(s, sel, clicked);
    sel.acted = true; sel.moved = true;
    s.selectedId = null;
    afterPlayerAction(s);
    return;
  }
  if (clicked && clicked.side === "player" && !clicked.acted) { selectUnit(s, clicked); return; }
  if (sel && sel.alive && !sel.moved && !clicked &&
      reachable(s, sel).some((t) => t.x === x && t.y === y)) {
    sel.x = x; sel.y = y; sel.moved = true;
    say(s, `${sel.name} advances to ${terrainAt(x, y).name}.`);
    if (attackTargets(s, sel).length === 0) {
      sel.acted = true; s.selectedId = null; afterPlayerAction(s);
    } else {
      s.message = `${sel.name} can strike! Click a red-ringed foe, or press SPACE to wait.`;
    }
    return;
  }
  if (clicked) {
    const c = CLASSES[clicked.cls];
    s.message = `${clicked.name} the ${c.label} (${clicked.side}) — HP ${clicked.hp}/${clicked.maxHp}, ` +
      `move ${c.move}, range ${c.range[0]}-${c.range[1]}. ${c.blurb}.`;
  }
}

export function waitSelected(s) {
  const sel = s.selectedId ? byId(s, s.selectedId) : null;
  if (sel && s.phase === "player") {
    sel.acted = true; sel.moved = true; s.selectedId = null;
    afterPlayerAction(s);
  }
}

function afterPlayerAction(s) {
  if (s.phase !== "player") return;
  const left = s.units.filter((u) => u.alive && u.side === "player" && !u.acted);
  if (left.length === 0) endPlayerTurn(s);
  else s.message = `${left.length} unit${left.length > 1 ? "s" : ""} still to act — or press E to end turn.`;
}

export function endPlayerTurn(s) {
  if (s.phase !== "player") return;
  s.phase = "enemy";
  s.selectedId = null;
  s.enemyQueue = s.units.filter((u) => u.alive && u.side === "enemy").map((u) => u.id);
  s.enemyTimer = 0.7;
  s.message = "⚔ Enemy turn — the Ashen Host advances…";
  say(s, `— Turn ${s.turn}: Ashen Host moves —`);
}

function enemyAct(s, unit) {
  if (!unit.alive) return;
  const targetsNow = attackTargets(s, unit);
  const weakest = (list) => list.slice().sort((a, b) => a.hp - b.hp)[0];
  if (targetsNow.length) { strike(s, unit, weakest(targetsNow)); return; }
  // Move toward the nearest player unit, preferring cover, then strike if able.
  const players = s.units.filter((u) => u.alive && u.side === "player");
  if (!players.length) return;
  const options = reachable(s, unit).concat([{ x: unit.x, y: unit.y }]);
  let bestTile = options[0], bestScore = -Infinity;
  for (const t of options) {
    const nearest = Math.min(...players.map((p) => Math.abs(p.x - t.x) + Math.abs(p.y - t.y)));
    const [lo, hi] = CLASSES[unit.cls].range;
    const canHit = players.some((p) => { const d = Math.abs(p.x - t.x) + Math.abs(p.y - t.y); return d >= lo && d <= hi; });
    const score = (canHit ? 100 : 0) - nearest * 6 + terrainAt(t.x, t.y).def * 3;
    if (score > bestScore) { bestScore = score; bestTile = t; }
  }
  unit.x = bestTile.x; unit.y = bestTile.y;
  const after = attackTargets(s, unit);
  if (after.length) strike(s, unit, weakest(after));
  else say(s, `${unit.name} prowls closer.`);
}

export function tick(s, dt) {
  s.time += dt;
  s.flashes = s.flashes.filter((f) => (f.life -= dt) > 0);
  if (s.phase === "enemy") {
    s.enemyTimer -= dt;
    if (s.enemyTimer <= 0) {
      const nextId = s.enemyQueue.shift();
      if (nextId) {
        enemyAct(s, byId(s, nextId));
        s.enemyTimer = 0.75;
      }
      if (s.phase === "enemy" && s.enemyQueue.length === 0) {
        s.turn++;
        for (const u of s.units) { u.acted = false; u.moved = false; }
        s.phase = "player";
        s.message = `Turn ${s.turn} — your move, commander. Click a blue unit.`;
        say(s, `— Turn ${s.turn}: Ember Banner —`);
      }
    }
  }
}

export function restart(s) {
  const seed = Math.floor(s.rand() * 1e9);
  Object.assign(s, newBattle(seed));
  s.phase = "player";
}
