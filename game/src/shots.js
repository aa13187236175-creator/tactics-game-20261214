// shots.js — stages deterministic scenes for screenshots (?shot=start|play|end&seed=1).
import { byId, selectUnit } from "./board.js";

export function stageShot(s, shot) {
  if (shot === "start") {
    s.phase = "title";
    s.turn = 1;
    s.log = ["The Ashen Host holds the east bank. Drive them off!"];
    s.message = "Click a blue unit, then a blue tile to move, a red foe to attack.";
  } else if (shot === "play") {
    // Mid-battle, turn 3: archer selected, move + range shown, foe in range.
    s.phase = "player";
    s.turn = 3;
    const place = (id, x, y, hp, acted = false) => {
      const u = byId(s, id); u.x = x; u.y = y; u.hp = hp; u.acted = acted; u.moved = acted;
    };
    place("p1", 3, 3, 19);          // knight on the road, mid-map
    place("p2", 3, 1, 16);          // archer selected below
    place("p3", 2, 4, 11, true);    // mage already acted
    place("p4", 5, 5, 14);          // scout across the river
    place("e1", 6, 3, 21);          // brute
    place("e2", 8, 1, 15);          // hexer
    place("e3", 7, 5, 12);          // raider
    place("e4", 5, 1, 13);          // raider in archer range (dist 2)
    place("e5", 9, 4, 30);          // brute at the keep
    s.cursor = { x: 5, y: 1 };
    s.log = [
      "Emberly hits Ghor the Ashen for 9.",
      "Skarr prowls closer.",
      "Ser Branna advances to Old Road.",
      "— Turn 3: Ember Banner —",
    ];
    selectUnit(s, byId(s, "p2"));
  } else if (shot === "end") {
    s.phase = "victory";
    s.turn = 7;
    const place = (id, x, y, hp, alive = true) => {
      const u = byId(s, id); u.x = x; u.y = y; u.hp = hp; u.alive = alive;
    };
    place("p1", 7, 3, 12);
    place("p2", 6, 1, 9);
    place("p3", 5, 4, 6);
    place("p4", 8, 5, 14);
    for (const id of ["e1", "e2", "e3", "e4", "e5"]) place(id, 9, 0, 0, false);
    s.log = [
      "Tallow fells Old Furnace! (8 dmg)",
      "Wren hits Mother Cinder for 7.",
      "— Turn 7: Ember Banner —",
    ];
    s.message = "Victory! The Ember Banner flies over the cove road.";
  }
}
