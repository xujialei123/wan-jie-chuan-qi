import {
  dist,
  dir,
  move,
  unit,
  plus,
  seek,
  segment,
  clear,
  pillars,
  chest,
  type Pt,
} from "./ground.ts";
import {
  stats,
  roll,
  item,
  extra,
  damage,
  colors,
  rng,
  type Gear,
} from "./loot.ts";
import { jobs, mobs, waves, tick as dt } from "./data.ts";
import { think } from "./think.ts";
export class Actor {
  hp: number;
  face = 1;
  moving = false;
  stun = 0;
  air = 0;
  flash = 0;
  ward = 0;
  shield = 0;
  cd = 0;
  active = false;
  pose = 0;
  cast: Telegraph | null = null;
  cycle = 0;
  charge = 0;
  aim = { x: 1, y: 0 };
  struck = new Set<Actor>();
  breakTime = 0;
  constructor(
    public i: number,
    public x: number,
    public y: number,
    public max: number,
    public r: number,
  ) {
    this.hp = max;
  }
}
export type Telegraph = {
  kind: string;
  from: Pt;
  to: Pt;
  r: number;
  t: number;
  total: number;
};
const point = (p: Pt) => ({ x: p.x, y: p.y });
type Fx = Pt & {
  type: string;
  color: string;
  time: number;
  total: number;
  r: number;
  end: Pt;
  label: string;
};
type Fight = {
  k: number;
  aim: Pt;
  spot: Pt;
  target: Actor | undefined;
  t: number;
};
export class Room {
  p: Actor;
  mate?: Actor;
  life = 0;
  enemies: Actor[] = [];
  drops: (Pt & { g: Gear })[] = [];
  fx: Fx[] = [];
  phase = 0;
  elapsed = 0;
  waveDelay = 0;
  chest = false;
  win = false;
  kills = 0;
  crashes = 0;
  pots = 3;
  direction = { x: 0, y: 0 };
  dash = { x: 0, y: 0 };
  blink = 0;
  immune = 0;
  cd = [0, 0, 0, 0, 0];
  recover = 0;
  grace = 0;
  swing: Fight | null = null;
  pose = 0;
  last = 0;
  queued = -1;
  queueTime = 0;
  held = false;
  started = false;
  lock?: Actor;
  field?: Pt & { time: number; next: number };
  cutcd = 0;
  drain = 0;
  period = 0;
  notice = "";
  noteTime = 0;
  bag: Gear[] = [];
  gear: (Gear | null)[] = Array(10).fill(null);
  gold = 0;
  mat = 0;
  rand: () => number;
  constructor(
    public job: number,
    seed = Date.now(),
    prev?: Room,
  ) {
    this.rand = rng(seed);
    if (prev) {
      this.bag = prev.bag.slice();
      this.gear = prev.gear.slice();
      this.gold = prev.gold;
      this.mat = prev.mat;
    } else this.gear[0] = item(0, 0);
    this.p = new Actor(-1, 353, 932, this.s.max, 21);
    if (job === 3) this.mate = new Actor(-2, 262, 1110, 475, 23);
    this.spawn(0);
  }
  get s() {
    return stats(this.job, this.gear);
  }
  get allies() {
    return this.mate && this.mate.hp > 0 ? [this.p, this.mate] : [this.p];
  }
  get active() {
    return this.p.hp > 0 && !this.win;
  }
  spawn(phase: number) {
    this.phase = phase;
    this.enemies = waves[phase].map(([i, x, y]) => {
      const a = new Actor(i, x, y, mobs[i][0], mobs[i][7]);
      a.face = -1;
      a.cd = 0.75;
      return a;
    });
    this.lock = undefined;
    this.note(
      [
        "清除五只守兽  ·  右上角藏有遗匣",
        "双煞现身  ·  先引开镇岳将",
        "穷奇降临  ·  引它冲撞石灯柱",
      ][phase],
    );
  }
  note(t: string) {
    this.notice = t;
    this.noteTime = 2.6;
  }
  effect(
    type: string,
    p: Pt,
    color: string,
    r = 0,
    d = 0.36,
    end: Pt = p,
    label = "",
  ) {
    this.fx.push({
      ...point(p),
      type,
      color,
      r,
      total: d,
      time: d,
      end: point(end),
      label,
    });
  }
  float(a: Pt, s: string, c = "#fff3c2") {
    this.effect("text", a, c, 0, 0.78, a, s);
  }
  equip(n: number) {
    const g = this.bag[n];
    if (!g) return;
    const old = this.gear[g.slot];
    this.bag.splice(n, 1);
    if (old) this.bag.push(old);
    this.gear[g.slot] = g;
    const p = this.p,
      max = this.s.max;
    p.hp = Math.max(
      p.hp > 0 ? 1 : 0,
      Math.min(max, Math.floor((p.hp * max) / p.max + 1e-8)),
    );
    p.max = max;
  }
  pick() {
    if (!this.chest && dist(chest, this.p) < 100) {
      this.chest = true;
      this.bag.push(item(1, this.job === 3 ? 3 : 10));
      this.note("开启遗匣  ·  获得中级装备");
    }
    this.drops = this.drops.filter((d) => {
      if (dist(d, this.p) > 118 && !this.win) return true;
      this.bag.push(d.g);
      this.float(d, "＋" + d.g.name, colors[d.g.q]);
      this.note("已拾取  " + d.g.name + "  ·  打开行囊换装");
      return false;
    });
  }
  nearest(a: Actor = this.p) {
    return this.enemies
      .filter((e) => e.hp > 0)
      .sort((b, c) => dist(a, b) - dist(a, c))[0] as Actor | undefined;
  }
  get target() {
    return this.lock && this.lock.hp > 0 ? this.lock : this.nearest();
  }
  cycle() {
    const live = this.enemies.filter((e) => e.hp > 0);
    this.lock = live[(live.indexOf(this.target!) + 1) % live.length];
  }
  heal(a: Actor, v: number) {
    const n = Math.min(a.max - a.hp, Math.round(v));
    if (n > 0 && a.hp > 0) {
      a.hp += n;
      this.float(a, "+" + n, "#83ffad");
    }
  }
  press(k: number) {
    if (!this.active) return;
    if (k === 5) {
      this.cycle();
      return;
    }
    this.started = true;
    this.queued = k;
    this.queueTime = 0.28;
  }
  begin(k: number) {
    const p = this.p,
      j = jobs[this.job],
      s = this.s,
      t = this.target;
    if (this.cd[k] > 0 || p.stun > 0) return false;
    if (k === 4) {
      if (this.pots && p.hp < p.max) {
        this.pots--;
        this.cd[k] = 8;
        this.heal(p, p.max * 0.35);
      } else this.note(this.pots ? "气血已满" : "丹药已用尽");
      return true;
    }
    if (k === 3) {
      this.dash = Math.hypot(this.direction.x, this.direction.y)
        ? unit(this.direction.x, this.direction.y)
        : { x: p.face, y: 0 };
      this.blink = 0.2;
      this.immune = 0.27;
      this.cd[3] = 2.2;
      this.recover = 0.24;
      this.swing = null;
      p.pose = 0;
      return true;
    }
    if (this.recover > 0 || this.swing) return false;
    const self = (k === 2 && this.job !== 1) || (k === 1 && this.job === 3);
    if (
      !self &&
      (!t || dist(p, t) > (k ? (this.job === 0 ? 365 : 520) : j.reach + t.r))
    ) {
      if (this.noteTime <= 0) this.note("靠近目标后再出招");
      return true;
    }
    if (!self && t && (this.job !== 1 || k === 0) && !clear(p, t)) {
      if (this.noteTime <= 0) this.note("石柱阻挡了攻击");
      return true;
    }
    const aim = t ? dir(p, t) : { x: p.face, y: 0 };
    if (aim.x) p.face = Math.sign(aim.x);
    const wind = k === 0 ? 0.14 : k === 2 && this.job === 1 ? 0.54 : 0.22;
    this.swing = { k, aim, spot: point(self ? p : t!), target: t, t: wind };
    this.last = k;
    this.cd[k] =
      j.cd[k] * (k === 0 ? 1 / (1 + s.speed / 100) : 1 - s.cdr / 100);
    this.recover = wind + (k ? 0.24 : 0.18);
    return true;
  }
  resolve(f: Fight) {
    const p = this.p,
      j = this.job,
      c = jobs[j].color,
      t = f.target;
    p.pose = 0.24;
    if (!f.k && j !== 0) {
      if (t && t.hp > 0 && dist(p, t) <= jobs[j].reach + t.r && clear(p, t)) {
        this.effect("ray", p, c, 0, 0.21, t);
        this.hit(t, j === 3 ? 0.89 : 1);
      }
      return;
    }
    if (j === 0) {
      const start = point(p);
      if (f.k === 1)
        move(p, f.aim, Math.max(0, Math.min(295, dist(p, f.spot) - 35)), false);
      this.effect(
        f.k === 1 ? "ray" : "arc",
        start,
        c,
        f.k === 2 ? 205 : 142,
        0.28,
        plus(start, f.aim, Math.max(142, dist(start, p))),
      );
      for (const e of this.enemies) {
        const d = dist(e, p),
          u = dir(p, e);
        if (!clear(p, e)) continue;
        if (!f.k && d < 125 + e.r && u.x * f.aim.x + u.y * f.aim.y > -0.08)
          this.hit(e, 1);
        if (f.k === 1 && segment(start, p, e) < 92 + e.r) this.hit(e, 1.85);
        if (f.k === 2 && d < 205 + e.r) {
          this.hit(e, e.hp / e.max < 0.32 ? 4.5 : 2.9);
          if (e.i < 7) {
            move(e, u, 63);
            e.air = 0.38;
            e.stun = 0.55;
            e.cast = null;
            e.charge = 0;
          }
        }
      }
    } else if (j === 1) {
      const r = f.k === 1 ? 150 : 225;
      this.effect("ring", f.spot, c, r, 0.5);
      for (const e of this.enemies)
        if (dist(e, f.spot) < r + e.r) {
          this.hit(e, f.k === 1 ? 1.55 : 3.75);
          if (f.k === 1 && e.i < 7) {
            e.stun = e.i >= 5 ? 0.65 : 1.55;
            e.cast = null;
            e.charge = 0;
          }
        }
    } else if (j === 2) {
      if (f.k === 1) this.field = { ...f.spot, time: 4, next: 0 };
      else {
        this.mate = new Actor(-3, p.x, p.y, 240, 16);
        this.life = 7;
        this.effect("ring", p, c, 115);
      }
    } else {
      this.effect("ring", p, c, 350, 0.65);
      for (const a of this.allies)
        if (dist(a, p) <= 350) {
          const boost = 1 + this.s.heal / 100;
          if (f.k === 1) this.heal(a, (a === p ? 78 : 120) * boost);
          else {
            a.shield = Math.max(
              a.shield,
              Math.round((a === p ? 70 : 100) * boost),
            );
            a.ward = 5;
            this.float(a, "莲华护盾", c);
          }
        }
      if (f.k === 2)
        for (const e of this.enemies) if (dist(e, p) <= 350) this.hit(e, 2.7);
      if (this.mate && this.mate.hp > 0 && dist(this.mate, p) > 350)
        this.note("护卫不在范围内  ·  靠近后施法");
    }
  }
  hit(e: Actor, m: number, pet = false) {
    if (e.hp <= 0) return;
    const s = this.s,
      crit = !pet && this.rand() * 100 < s.crit;
    const aff = (k: number) => this.gear.some((g) => g?.affix === k);
    if (e.breakTime > 0) m *= 1.6;
    if (e.hp === e.max && aff(0)) m *= 1.25;
    if (e.stun > 0 && aff(1)) m *= 1.2;
    const raw = damage(s, mobs[e.i][1], m, crit, e.i === 7);
    const cut =
      !pet && this.cutcd <= 0
        ? Math.floor(
            extra(
              s,
              e.max,
              e.i === 7 ? 0.85 : e.i >= 5 ? 0.5 : e.i === 3 ? 0.3 : 0,
            ),
          )
        : 0;
    if (cut) this.cutcd = 0.8;
    if (!pet && s.steal) {
      const gain = Math.floor(
        Math.min(
          this.p.max * 0.04 - this.drain,
          (Math.min(raw, e.hp) * s.steal) / 100,
        ),
      );
      if (gain > 0) {
        this.heal(this.p, gain);
        this.drain += gain;
      }
    }
    e.active = true;
    e.flash = 0.11;
    e.hp = Math.max(0, e.hp - raw - cut);
    this.float(
      e,
      (crit ? "暴 " : "") + (raw + cut) + (cut ? " 斩" : ""),
      crit ? "#ffbf43" : pet ? "#abf7ea" : "#fff8df",
    );
    this.effect("spark", e, crit ? "#ffd267" : "#eaffff", 43, 0.22);
    if (!e.hp) {
      this.kills++;
      this.effect("death", e, "#ffe7aa", e.i, 0.48);
      if (aff(2)) this.heal(this.p, this.p.max * 0.03);
      const d = roll(e.i, this.rand);
      this.gold += d.gold;
      this.mat += d.mat;
      d.gear.forEach((g, i) =>
        this.drops.push({
          x: e.x + (i - (d.gear.length - 1) / 2) * 47,
          y: e.y,
          g,
        }),
      );
    }
  }
  hurt(a: Actor, e: Actor, base: number, knock = false) {
    if (a.hp <= 0) return;
    if (a === this.p && this.immune > 0) {
      this.float(a, "闪避", "#9cffff");
      return;
    }
    let dmg = Math.round(
      (base * 100) / (100 + (a === this.p ? this.s.def : 12)),
    );
    const absorb = Math.min(a.shield, dmg);
    a.shield -= absorb;
    dmg -= absorb;
    this.float(a, dmg ? "−" + dmg : "格挡", dmg ? "#ff9783" : "#abffdc");
    a.hp = Math.max(0, a.hp - dmg);
    if (!dmg) return;
    a.flash = 0.13;
    if (knock) move(a, dir(e, a), 75);
    if (a === this.p && this.grace <= 0) {
      a.stun = knock ? 0.21 : 0.07;
      this.grace = 0.75;
      if (knock) this.swing = null;
    }
  }
  companion() {
    const a = this.mate;
    if (!a || !a.hp) return;
    if (a.i === -2 && dist(a, this.p) < 100) move(a, dir(this.p, a), 2.4);
    if (a.i === -3 && (this.life -= dt) <= 0) {
      this.mate = undefined;
      return;
    }
    const t = this.nearest(a),
      d = dist(a, this.p);
    const goal = t && t.active && d < 430 ? t : this.p;
    const range = goal === this.p ? 132 : a.i === -3 ? 270 : 105;
    if (dist(a, goal) > range || !clear(a, goal)) {
      const u = seek(a, goal);
      move(a, u, 218 * dt);
      a.moving = true;
      if (u.x) a.face = Math.sign(u.x);
    } else if (t && goal === t && a.cd <= 0) {
      a.face = t.x > a.x ? 1 : -1;
      a.cd = 0.87;
      a.pose = 0.25;
      this.effect("ray", a, "#8effc9", 0, 0.22, t);
      this.hit(t, a.i === -3 ? 0.94 : 0.8, true);
    }
  }
  step() {
    if (!this.active) return;
    if (!this.started) {
      if (this.direction.x || this.direction.y || this.held)
        this.started = true;
      else return;
    }
    this.elapsed += dt;
    for (const a of [...this.allies, ...this.enemies]) {
      a.moving = false;
      a.cd -= dt;
      a.flash -= dt;
      a.pose -= dt;
      a.stun -= dt;
      a.air -= dt;
      a.breakTime -= dt;
      if ((a.ward -= dt) <= 0) a.shield = 0;
    }
    for (const f of this.fx) f.time -= dt;
    this.fx = this.fx.filter((f) => f.time > 0);
    this.noteTime -= dt;
    this.recover -= dt;
    this.immune -= dt;
    this.grace -= dt;
    this.cutcd -= dt;
    if ((this.period -= dt) <= 0) {
      this.period = 1;
      this.drain = 0;
    }
    this.cd = this.cd.map((c) => Math.max(0, c - dt));
    if (this.queueTime > 0) {
      this.queueTime -= dt;
      if (this.begin(this.queued)) this.queueTime = 0;
    } else if (this.held) this.begin(0);
    const p = this.p,
      u = this.direction;
    if (this.blink > 0) {
      move(p, this.dash, 730 * dt, false);
      this.blink -= dt;
      if (Math.floor(this.elapsed * 60) % 3 === 0)
        this.effect("spark", p, "#9bffff", 27, 0.18);
    } else if (p.stun <= 0 && (u.x || u.y)) {
      move(
        p,
        unit(u.x, u.y),
        dt * 256 * (1 + this.s.stride / 100) * (this.swing ? 0.48 : 1),
      );
      p.moving = true;
      if (!this.swing && p.pose <= 0 && u.x) p.face = Math.sign(u.x);
    }
    if (this.swing && (this.swing.t -= dt) <= 0) {
      this.resolve(this.swing);
      this.swing = null;
    }
    const z = this.field;
    if (z) {
      if ((z.next -= dt) <= 0) {
        z.next = 0.5;
        this.effect("ring", z, "#ffd174", 175);
        for (const e of this.enemies)
          if (dist(e, z) < 175 + e.r) this.hit(e, 0.53);
      }
      if ((z.time -= dt) <= 0) this.field = undefined;
    }
    this.companion();
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    for (const e of this.enemies) think(this, e);
    this.pick();
    if (!p.hp) return;
    if (!this.enemies.length) {
      if (this.phase === 2) {
        this.win = true;
        this.pick();
      } else if (!this.waveDelay) this.waveDelay = 2.5;
      else if ((this.waveDelay -= dt) <= 0) {
        this.waveDelay = 0;
        this.spawn(this.phase + 1);
      }
    }
  }
}
