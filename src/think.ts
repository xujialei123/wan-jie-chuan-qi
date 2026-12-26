import type { Room, Actor } from "./room.ts";
import { mobs, tick as dt } from "./data.ts";
import {
  dir,
  move,
  seek,
  plus,
  dist,
  segment,
  clear,
  pillars,
} from "./ground.ts";
export function think(w: Room, e: Actor) {
  if (e.stun > 0) return;
  const [, , speed, reach, wind, rest, power, , aggro] = mobs[e.i];
  const boss = e.i === 7,
    rage = boss && e.hp / e.max < 0.2,
    half = boss && e.hp / e.max <= 0.5;
  const a = w.allies.sort((x, y) => dist(e, x) - dist(e, y))[0],
    d = dist(a, e);
  if (d < aggro || (w.elapsed > 32 && w.phase === 0)) e.active = true;
  if (!e.active) return;
  if (e.charge > 0) {
    const n = Math.min(e.charge, dt * (boss ? 835 : 615));
    const ok = move(e, e.aim, n, false);
    e.charge -= n;
    e.moving = true;
    for (const t of w.allies)
      if (!e.struck.has(t) && dist(e, t) < e.r + t.r + 14) {
        w.hurt(t, e, power * (boss ? 1.65 : 1), true);
        e.struck.add(t);
      }
    if (!ok || e.charge <= 0) {
      if (!ok && pillars.some((p) => dist(p, e) < p.r + e.r + 8)) {
        e.stun = e.breakTime = boss ? 2.35 : 1.35;
        w.effect("ring", e, "#ffe599", 144);
        w.float(e, "破绽！", "#ffdc78");
        if (boss) {
          w.crashes++;
          w.note("撞柱眩晕  ·  伤害提升 60%");
        }
      }
      e.charge = 0;
      e.cd = 0.78;
    }
    return;
  }
  const c = e.cast;
  if (c) {
    if ((c.t -= dt) > 0) return;
    e.cast = null;
    e.pose = 0.29;
    e.cd = rest * (rage ? 0.55 : 1);
    if (c.kind === "rush") {
      e.charge = dist(e, c.to);
      e.aim = dir(e, c.to);
      e.struck.clear();
      return;
    }
    const line = c.kind === "line",
      spell = c.kind === "sky";
    w.effect(
      line ? "ray" : "ring",
      line ? c.from : c.to,
      "#ff8154",
      c.r,
      0.33,
      c.to,
    );
    for (const t of w.allies) {
      const hit =
        (line ? segment(c.from, c.to, t) : dist(c.to, t)) <= c.r + t.r * 0.4;
      if (hit && (spell || clear(c.from, t)))
        w.hurt(
          t,
          e,
          power * (spell && boss ? 1.45 : 1),
          e.i === 5 || e.i === 3 || boss,
        );
    }
    return;
  }
  const special = boss && e.cycle % (half ? 3 : 2) === 0;
  const sky = e.i === 4 || e.i === 6 || (half && e.cycle % 3 === 2);
  const rush = e.i === 1 || special,
    line = e.i === 2;
  const ready =
    special || (sky && boss) || (d <= reach && (sky || clear(e, a)));
  if (!ready || (e.cd > 0 && d > reach * 0.74)) {
    const u = seek(e, a);
    move(e, u, speed * dt * (rage ? 1.28 : 1));
    e.moving = true;
    for (const m of w.enemies)
      if (e !== m && dist(e, m) < e.r + m.r + 5 && !m.charge)
        move(e, dir(m, e), 1.85);
  }
  e.face = a.x > e.x ? 1 : -1;
  if (e.cd > 0 || !ready) return;
  let time = special ? 1.05 : boss && sky ? 0.95 : wind;
  const from = { x: e.x, y: e.y },
    to =
      rush || line
        ? plus(e, dir(e, a), special ? 630 : reach + 70)
        : sky
          ? { x: a.x, y: a.y }
          : plus(e, dir(e, a), reach * 0.47);
  e.cast = {
    kind: rush ? "rush" : line ? "line" : sky ? "sky" : "claw",
    from,
    to,
    r: rush ? e.r + 22 : line ? 32 : sky ? (boss ? 135 : 96) : reach * 0.81,
    t: time,
    total: time,
  };
  e.cycle++;
  if (boss && sky) w.note("天雷越柱  ·  离开红圈");
}
