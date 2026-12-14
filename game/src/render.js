// render.js — paints the Ember Banner battlefield, units, highlights and HUD.
import { W, H, COLS, ROWS, TILE, BOARD_X, BOARD_Y, MAP, TERRAIN, CLASSES } from "./units.js";
import { reachable, attackTargets, threatTiles, byId, terrainAt } from "./board.js";

const tileX = (x) => BOARD_X + x * TILE;
const tileY = (y) => BOARD_Y + y * TILE;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,220,170,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = "left", bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size}px Georgia, serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(str, x, y);
}

function drawBackdrop(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#3a2c20"); g.addColorStop(1, "#1c1712");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // distant ember hills behind the board
  ctx.fillStyle = "rgba(232,138,90,.16)";
  ctx.beginPath(); ctx.moveTo(0, 104);
  ctx.quadraticCurveTo(280, 30, 560, 88); ctx.quadraticCurveTo(860, 140, W, 70);
  ctx.lineTo(W, 104); ctx.closePath(); ctx.fill();
  void s;
}

function drawBoard(ctx, s) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const t = TERRAIN[MAP[y][x]];
    ctx.fillStyle = t.fill;
    ctx.fillRect(tileX(x), tileY(y), TILE, TILE);
    ctx.strokeStyle = t.edge; ctx.lineWidth = 1.5;
    ctx.strokeRect(tileX(x) + 0.75, tileY(y) + 0.75, TILE - 1.5, TILE - 1.5);
    if (t.glyph) text(ctx, t.glyph, tileX(x) + TILE / 2, tileY(y) + 30, 24, "#fff", "center");
    if (MAP[y][x] === "~") {
      ctx.strokeStyle = "rgba(220,245,255,.7)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tileX(x) + 10, tileY(y) + 52 + Math.sin(s.time * 2 + x + y) * 2);
      ctx.quadraticCurveTo(tileX(x) + 39, tileY(y) + 44, tileX(x) + 68, tileY(y) + 52);
      ctx.stroke();
    }
    if (t.def > 0) text(ctx, `🛡+${t.def}`, tileX(x) + TILE - 6, tileY(y) + TILE - 7, 12, "rgba(255,255,255,.92)", "right", true);
  }
  // coordinate frame
  ctx.strokeStyle = "#e8c98a"; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X - 2, BOARD_Y - 2, COLS * TILE + 4, ROWS * TILE + 4);
  for (let x = 0; x < COLS; x++)
    text(ctx, "ABCDEFGHIJ"[x], tileX(x) + TILE / 2, BOARD_Y - 10, 14, "#e8c98a", "center", true);
  for (let y = 0; y < ROWS; y++)
    text(ctx, String(y + 1), BOARD_X - 14, tileY(y) + TILE / 2 + 5, 14, "#e8c98a", "center", true);
}

function drawHighlights(ctx, s) {
  const sel = s.selectedId ? byId(s, s.selectedId) : null;
  if (sel && sel.alive && s.phase === "player") {
    // red wash: attack range from current tile
    ctx.fillStyle = "rgba(255,70,50,.20)";
    for (const t of threatTiles(s, sel)) ctx.fillRect(tileX(t.x) + 2, tileY(t.y) + 2, TILE - 4, TILE - 4);
    // blue tiles: reachable moves
    if (!sel.moved) {
      for (const t of reachable(s, sel)) {
        ctx.fillStyle = "rgba(70,150,255,.45)";
        roundRect(ctx, tileX(t.x) + 5, tileY(t.y) + 5, TILE - 10, TILE - 10, 9); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.9)";
        ctx.beginPath(); ctx.arc(tileX(t.x) + TILE / 2, tileY(t.y) + TILE / 2, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // pulsing rings on attackable foes
    for (const foe of attackTargets(s, sel)) {
      ctx.strokeStyle = "#ff3b2f"; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tileX(foe.x) + TILE / 2, tileY(foe.y) + TILE / 2,
              30 + Math.sin(s.time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, "⚔", tileX(foe.x) + TILE / 2, tileY(foe.y) + 16, 20, "#fff", "center", true);
    }
    ctx.strokeStyle = "#ffe14d"; ctx.lineWidth = 4;
    roundRect(ctx, tileX(sel.x) + 3, tileY(sel.y) + 3, TILE - 6, TILE - 6, 10); ctx.stroke();
  }
  // keyboard cursor
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
  roundRect(ctx, tileX(s.cursor.x) + 7, tileY(s.cursor.y) + 7, TILE - 14, TILE - 14, 8); ctx.stroke();
  ctx.setLineDash([]);
}

function drawUnits(ctx, s) {
  for (const u of s.units) {
    if (!u.alive) continue;
    const cx = tileX(u.x) + TILE / 2, cy = tileY(u.y) + TILE / 2;
    const mine = u.side === "player";
    const spent = mine && u.acted && s.phase === "player";
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = spent ? "#7d8aa0" : mine ? "#2f6fd0" : "#c0392b";
    ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mine ? "#bcd8ff" : "#ffc4b8"; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, CLASSES[u.cls].glyph, cx, cy + 9, 27, "#fff", "center");
    // name + HP bar under the token
    text(ctx, u.name, cx, tileY(u.y) + TILE - 16, 11.5, "#ffffff", "center", true);
    const bw = 56;
    ctx.fillStyle = "rgba(0,0,0,.55)"; roundRect(ctx, cx - bw / 2, tileY(u.y) + TILE - 12, bw, 8, 4); ctx.fill();
    const frac = u.hp / u.maxHp;
    ctx.fillStyle = frac > 0.5 ? "#57d977" : frac > 0.25 ? "#ffd968" : "#ff5a47";
    roundRect(ctx, cx - bw / 2 + 1, tileY(u.y) + TILE - 11, (bw - 2) * frac, 6, 3); ctx.fill();
    text(ctx, `${u.hp}`, cx + bw / 2 + 4, tileY(u.y) + TILE - 4, 12, "#fff", "left", true);
    if (spent) text(ctx, "✓", cx + 22, cy - 18, 18, "#dff6ff", "center", true);
  }
  for (const f of s.flashes) {
    text(ctx, f.text, tileX(f.x) + TILE / 2, tileY(f.y) + 26 - (1.1 - f.life) * 26,
         26, f.color, "center", true);
  }
}

function drawTopBar(ctx, s) {
  panel(ctx, 14, 10, 800, 56, "rgba(30,22,16,.9)");
  text(ctx, "🔥 Ember Banner", 30, 47, 27, "#ffe9b8", "left", true);
  const phaseLabel = s.phase === "player" ? "🟦 YOUR TURN" :
                     s.phase === "enemy" ? "🟥 ENEMY TURN" :
                     s.phase === "victory" ? "🏆 VICTORY" :
                     s.phase === "defeat" ? "💀 DEFEAT" : "⚔ BATTLE AWAITS";
  text(ctx, `Turn ${s.turn}`, 300, 47, 21, "#ffffff", "left", true);
  text(ctx, phaseLabel, 408, 47, 21, s.phase === "enemy" ? "#ff9a8a" : "#9fd0ff", "left", true);
  const ours = s.units.filter((u) => u.alive && u.side === "player").length;
  const foes = s.units.filter((u) => u.alive && u.side === "enemy").length;
  text(ctx, `🟦 ${ours}  vs  🟥 ${foes}`, 640, 47, 21, "#ffffff", "left", true);
}

function drawSidePanel(ctx, s) {
  const x = 836, w = 302;
  panel(ctx, x, 10, w, 640, "rgba(30,22,16,.92)");
  text(ctx, "📜 Turn Order", x + 16, 42, 20, "#ffe9b8", "left", true);
  const order = s.units.filter((u) => u.alive)
    .slice().sort((a, b) => (a.side === b.side ? 0 : a.side === "player" ? -1 : 1));
  order.forEach((u, i) => {
    const y = 66 + i * 30;
    const mine = u.side === "player";
    if (s.selectedId === u.id) { ctx.fillStyle = "rgba(255,225,77,.18)"; roundRect(ctx, x + 8, y - 19, w - 16, 27, 7); ctx.fill(); }
    text(ctx, mine ? "🟦" : "🟥", x + 16, y, 15, "#fff");
    text(ctx, `${CLASSES[u.cls].glyph} ${u.name}`, x + 44, y, 15, mine && u.acted ? "#9aa7b8" : "#ffffff", "left", s.selectedId === u.id);
    text(ctx, `HP ${u.hp}/${u.maxHp}`, x + w - 14, y, 14, "#ffd968", "right", true);
  });
  const sel = s.selectedId ? byId(s, s.selectedId) : null;
  const infoY = 66 + 9 * 30 + 18;
  text(ctx, "🎯 Selected Unit", x + 16, infoY, 19, "#ffe9b8", "left", true);
  if (sel) {
    const c = CLASSES[sel.cls];
    text(ctx, `${c.glyph} ${sel.name} — ${c.label}`, x + 16, infoY + 30, 17, "#ffffff", "left", true);
    text(ctx, `Move ${c.move} tiles · Range ${c.range[0]}–${c.range[1]} · Power ${c.power}`,
         x + 16, infoY + 56, 15, "#dff6ff");
    text(ctx, `On ${terrainAt(sel.x, sel.y).name} (🛡+${terrainAt(sel.x, sel.y).def}) · ${c.blurb}`,
         x + 16, infoY + 80, 14, "#cbbfa8");
    text(ctx, "🟦 blue = move    🟥 red = attack range", x + 16, infoY + 106, 14, "#ffffff", "left", true);
  } else {
    text(ctx, "Click a blue unit to see its", x + 16, infoY + 30, 15, "#cbbfa8");
    text(ctx, "move (blue) and range (red).", x + 16, infoY + 54, 15, "#cbbfa8");
    text(ctx, "🌲 Pinewood 🛡+2 · ⛰ Hill 🛡+1, +2 dmg", x + 16, infoY + 84, 14, "#ffffff");
    text(ctx, "≈ River blocks movement · 🏰 Keep 🛡+3", x + 16, infoY + 108, 14, "#ffffff");
  }
  const logY = infoY + 140;
  text(ctx, "⚔ Battle Log", x + 16, logY, 19, "#ffe9b8", "left", true);
  s.log.slice(0, 5).forEach((line, i) => {
    text(ctx, line.length > 40 ? line.slice(0, 40) + "…" : line, x + 16, logY + 26 + i * 22, 13.5, "#e8dcc4");
  });
  // End Turn button
  const btnY = 592;
  ctx.fillStyle = s.phase === "player" ? "#e2725b" : "#6b5a4a";
  roundRect(ctx, x + 16, btnY, w - 32, 44, 11); ctx.fill();
  text(ctx, s.phase === "enemy" ? "⏳ ENEMY MOVING…" : "⏭  END TURN  (E)", x + w / 2, btnY + 29, 19, "#ffffff", "center", true);
}

function drawBottomBar(ctx, s) {
  panel(ctx, 14, H - 62, 800, 50, "rgba(30,22,16,.92)");
  text(ctx, s.message, 30, H - 38, 17, "#ffffff", "left", true);
  text(ctx, "Mouse: select / move / attack · Arrows + Enter: keyboard play · SPACE wait · E end turn · R restart",
       30, H - 18, 13, "#cbbfa8");
}

function drawTitle(ctx) {
  ctx.fillStyle = "rgba(16,10,6,.52)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 196, 118, 560, 330, "rgba(30,22,16,.95)");
  text(ctx, "🔥 Ember Banner", 476, 192, 44, "#ffe9b8", "center", true);
  text(ctx, "Four heroes. Five ashen foes. One river crossing.", 476, 230, 18, "#dff6ff", "center");
  const lines = [
    "🟦  Click a hero — blue tiles are its move",
    "🟥  Red wash is its attack range; ringed foes can be struck",
    "🌲  Pinewood and hills grant defence; the river blocks",
    "⚔  End your turn and the Ashen Host answers — wipe them out!",
  ];
  lines.forEach((l, i) => text(ctx, l, 476, 272 + i * 32, 17, "#ffffff", "center"));
  ctx.fillStyle = "#e2725b"; roundRect(ctx, 356, 380, 240, 48, 12); ctx.fill();
  text(ctx, "▶  TO BATTLE", 476, 412, 21, "#ffffff", "center", true);
}

function drawEnd(ctx, s) {
  const won = s.phase === "victory";
  ctx.fillStyle = won ? "rgba(40,30,8,.5)" : "rgba(30,6,6,.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 216, 130, 560, 360, "rgba(30,22,16,.96)");
  text(ctx, won ? "🏆 VICTORY!" : "💀 DEFEAT", 496, 214, 48, won ? "#ffd968" : "#ff9a8a", "center", true);
  text(ctx, won ? "The Ashen Host is broken. The banner flies again."
                : "The banner falls in the ember ash… this time.",
       496, 254, 18, "#dff6ff", "center");
  const survivors = s.units.filter((u) => u.alive && u.side === "player");
  const rows = [
    ["🗓 Turns fought", `${s.turn}`],
    ["🟦 Heroes standing", `${survivors.length} / 4`],
    ["❤️ Hero HP left", `${survivors.reduce((a, u) => a + u.hp, 0)}`],
    ["🟥 Foes remaining", `${s.units.filter((u) => u.alive && u.side === "enemy").length} / 5`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 300 + i * 38;
    text(ctx, k, 300, y, 19, "#ffffff");
    text(ctx, v, 692, y, 19, "#ffd968", "right", true);
  });
  ctx.fillStyle = "#e2725b"; roundRect(ctx, 376, 428, 240, 46, 12); ctx.fill();
  text(ctx, "↻  PLAY AGAIN  (R)", 496, 458, 20, "#ffffff", "center", true);
}

export function render(ctx, s) {
  drawBackdrop(ctx, s);
  drawBoard(ctx, s);
  drawHighlights(ctx, s);
  drawUnits(ctx, s);
  drawTopBar(ctx, s);
  drawSidePanel(ctx, s);
  drawBottomBar(ctx, s);
  if (s.phase === "title") drawTitle(ctx);
  if (s.phase === "victory" || s.phase === "defeat") drawEnd(ctx, s);
}
