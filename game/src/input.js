// input.js — mouse + keyboard controls for Ember Banner.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y } from "./units.js";
import { clickTile, endPlayerTurn, waitSelected, restart } from "./board.js";

export function attachInput(canvas, s) {
  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  canvas.addEventListener("click", (e) => {
    const { x, y } = toCanvas(e);
    if (s.phase === "title" || s.phase === "victory" || s.phase === "defeat") {
      restart(s);
      return;
    }
    // End Turn button in the side panel
    if (x >= 852 && x <= 1122 && y >= 592 && y <= 636) { endPlayerTurn(s); return; }
    const tx = Math.floor((x - BOARD_X) / TILE);
    const ty = Math.floor((y - BOARD_Y) / TILE);
    if (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS) clickTile(s, tx, ty);
  });

  canvas.addEventListener("mousemove", (e) => {
    const { x, y } = toCanvas(e);
    const tx = Math.floor((x - BOARD_X) / TILE);
    const ty = Math.floor((y - BOARD_Y) / TILE);
    if (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS) s.cursor = { x: tx, y: ty };
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "r" || e.key === "R") { restart(s); return; }
    if (s.phase === "title" || s.phase === "victory" || s.phase === "defeat") {
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); restart(s); }
      return;
    }
    if (e.key === "e" || e.key === "E") endPlayerTurn(s);
    else if (e.code === "Space") { e.preventDefault(); waitSelected(s); }
    else if (e.code === "Enter") clickTile(s, s.cursor.x, s.cursor.y);
    else if (e.key === "ArrowLeft") s.cursor.x = Math.max(0, s.cursor.x - 1);
    else if (e.key === "ArrowRight") s.cursor.x = Math.min(COLS - 1, s.cursor.x + 1);
    else if (e.key === "ArrowUp") s.cursor.y = Math.max(0, s.cursor.y - 1);
    else if (e.key === "ArrowDown") s.cursor.y = Math.min(ROWS - 1, s.cursor.y + 1);
    else if (e.key === "Escape") s.selectedId = null;
  });
}
