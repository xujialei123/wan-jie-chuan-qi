import "./ground.ts";
import "./loot.ts";
import { Room, Actor } from "../src/room.ts";
import { item } from "../src/loot.ts";
import { dist, dir, clear, seek } from "../src/ground.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const run = (w: Room, n: number) => {
  for (let i = 0; i < n; i++) w.step();
};
let w = new Room(3);
run(w, 180);
assert.equal(w.elapsed, 0);
assert.equal(w.kills, 0);
w.p.hp = 100;
w.mate!.hp = 50;
w.press(1);
run(w, 20);
assert.equal(w.p.hp, 178);
assert.equal(w.mate!.hp, 170);
run(w, 12);
w.press(2);
run(w, 20);
assert.ok(w.mate!.shield === 100);
w.hurt(w.mate!, w.enemies[0], 56);
assert.equal(w.mate!.hp, 170);
w = new Room(2);
w.press(2);
run(w, 25);
assert.ok(w.mate);
run(w, 430);
assert.ok(!w.mate);
w = new Room(1);
w.press(1);
run(w, 18);
assert.ok(w.enemies[0].stun > 0);
w = new Room(0);
w.spawn(2);
w.started = true;
let e = w.enemies[0];
e.x = 495;
e.y = 790;
w.p.x = 1010;
w.p.y = 790;
run(w, 135);
assert.equal(w.crashes, 1);
e.hp = 900;
e.cycle = 2;
e.cd = 0;
e.stun = 0;
w.step();
assert.equal(e.cast?.kind, "sky");
const h = w.p.hp;
run(w, 48);
w.press(3);
run(w, 16);
assert.equal(w.p.hp, h);
w = new Room(0);
w.bag.push(item(1, 10), item(1, 11), item(1, 1));
w.equip(0);
assert.equal(w.s.cut, 1.2);
w.equip(0);
assert.equal(w.s.cut, 0);
assert.equal(w.s.steal, 7);
w.equip(0);
assert.equal(w.s.pierce, 22);
w.p.hp = 220;
w.hit(w.enemies[0], 2);
assert.ok(w.p.hp > 220);
const low = new Room(0);
low.p.hp = 1;
low.bag.push(item(1, 5));
low.equip(0);
assert.ok(low.p.hp >= 1);
console.log("Abilities, guard, charge, lightning, evasion, equipment OK");
function trial(job: number, seed: number, smart: boolean) {
  const g = new Room(job, seed);
  let i = 0;
  for (; i < 60 * 150 && g.active; i++) {
    const t = g.target,
      p = g.p;
    if (!t) continueStep(g);
    else {
      const d = dist(p, t);
      g.direction =
        d > (job === 0 ? 82 : 230) || !clear(p, t)
          ? seek(p, t)
          : { x: 0, y: 0 };
      const risk = g.enemies.find((a) => a.cast && a.cast.t < 0.15);
      if (smart && risk && !g.cd[3]) {
        const u = dir(risk, p);
        g.direction = { x: -u.y, y: u.x };
        g.press(3);
      } else if (p.hp < p.max * 0.5 && g.pots && !g.cd[4]) g.press(4);
      else if (!g.cd[2] && (job !== 0 || d < 210)) g.press(2);
      else if (
        !g.cd[1] &&
        (job !== 3 || p.hp < p.max * 0.75 || g.mate!.hp < 300)
      )
        g.press(1);
      else g.held = true;
      g.step();
    }
  }
  return [
    job,
    seed,
    smart,
    g.win,
    Math.round(i / 6) / 10,
    g.p.hp,
    g.kills,
    g.crashes,
    g.pots,
  ].join(",");
}
function continueStep(g: Room) {
  g.direction = { x: 0, y: 0 };
  g.step();
}
let records = ["职业序号,种子,预判闪避,通关,秒数,剩余生命,击杀,撞柱,剩药"];
const start = performance.now();
for (let j = 0; j < 4; j++)
  for (const b of [true, false]) {
    let rows = Array.from({ length: 20 }, (_, i) => trial(j, i + 500, b));
    console.log(
      j,
      b,
      rows.filter((r) => r.split(",")[3] === "true").length,
      rows[0],
    );
    records.push(...rows);
  }
fs.writeFileSync("验证/战斗模拟.csv", "\ufeff" + records.join("\r\n"));
console.log("160 trials ms", Math.round(performance.now() - start));
