// main.js — boots Ember Banner and runs the frame loop.
import { newBattle, tick } from "./board.js";
import { render } from "./render.js";
import { attachInput } from "./input.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("cv");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261214);
const state = newBattle(seed);
const shot = params.get("shot");
if (shot) stageShot(state, shot);
attachInput(canvas, state);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) state.time += dt;   // staged scene: ambient motion only
  else tick(state, dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
