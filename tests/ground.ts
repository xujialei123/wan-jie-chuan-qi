import assert from "node:assert/strict";
import { move, dist, valid, seek, clear, pillars } from "../src/ground.ts";
for (const r of [20, 43])
  for (const p of pillars)
    for (let i = 0; i < 16; i++) {
      const a = {
        x: p.x + Math.cos(i * 0.3927) * 245,
        y: p.y + Math.sin(i * 0.3927) * 245,
        r,
      };
      const b = { x: p.x * 2 - a.x, y: p.y * 2 - a.y };
      assert.equal(clear(a, b), false);
      for (let k = 0; k < 220 && dist(a, b) > 5; k++) {
        move(a, seek(a, b), 4);
        assert.ok(valid(a, r));
      }
      assert.ok(dist(a, b) <= 5);
    }
const a = { x: 320, y: 790, r: 20 };
assert.ok(!move(a, { x: 1, y: 0 }, 1200, false) && a.x < 684);
console.log("64 paths + charge collision OK");
