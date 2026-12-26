"use strict";
(() => {
  // src/ground.ts
  var pillars = [
    { x: 757, y: 790, r: 55 },
    { x: 1163, y: 1020, r: 55 }
  ];
  var chest = { x: 1560, y: 420 };
  var clamp = (n2, a, b) => Math.max(a, Math.min(n2, b));
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var plus = (a, u, k) => ({
    x: a.x + u.x * k,
    y: a.y + u.y * k
  });
  function unit(x, y) {
    let n2 = Math.hypot(x, y) || 1;
    return { x: x / n2, y: y / n2 };
  }
  var dir = (a, b) => unit(b.x - a.x, b.y - a.y);
  function segment(a, b, p) {
    const dx = b.x - a.x, dy = b.y - a.y;
    return dist(
      p,
      plus(
        a,
        { x: dx, y: dy },
        clamp(
          ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
          0,
          1
        )
      )
    );
  }
  var clear = (a, b, r = 0) => pillars.every((p) => segment(a, b, p) >= p.r + r - 1e-3);
  function valid(a, r) {
    return a.x >= 155 + r && a.x <= 1765 - r && a.y >= 268 + r && a.y <= 1582 - r && clear(a, a, r);
  }
  function move(a, u, amount, slide = true) {
    let steps = Math.ceil(Math.abs(amount) / 6);
    for (let i = 0; i < steps; i++) {
      const b = plus(a, u, amount / steps);
      if (valid(b, a.r)) {
        a.x = b.x;
        a.y = b.y;
      } else if (!slide) return false;
      else if (valid({ x: b.x, y: a.y }, a.r)) a.x = b.x;
      else if (valid({ x: a.x, y: b.y }, a.r)) a.y = b.y;
      else return false;
    }
    return true;
  }
  var graphs = /* @__PURE__ */ new Map();
  function graph(r) {
    if (!graphs.has(r)) {
      const pts = pillars.flatMap(
        (p) => Array.from(
          { length: 12 },
          (_, i) => plus(
            p,
            { x: Math.cos(i * Math.PI / 6), y: Math.sin(i * Math.PI / 6) },
            (p.r + r) * 1.05 + 3
          )
        )
      );
      const edges = pts.map(
        (p) => pts.map((q, i) => clear(p, q, r) ? i : -1).filter((i) => i >= 0)
      );
      graphs.set(r, { pts, edges });
    }
    return graphs.get(r);
  }
  function seek(a, b) {
    if (clear(a, b, a.r)) return dir(a, b);
    const { pts, edges } = graph(a.r);
    const goal = { ...b };
    for (const p of pillars)
      if (dist(p, goal) < p.r + a.r)
        Object.assign(goal, plus(p, dir(p, goal), p.r + a.r + 1));
    const cost = pts.map((p) => clear(p, goal, a.r) ? dist(p, goal) : Infinity), seen = /* @__PURE__ */ new Set();
    let best = Infinity, way = goal;
    for (; ; ) {
      let j = -1, m = best;
      cost.forEach((v, i) => {
        if (v < m && !seen.has(i)) {
          m = v;
          j = i;
        }
      });
      if (j < 0) break;
      seen.add(j);
      const d = dist(a, pts[j]);
      if (d + m < best && clear(a, pts[j], a.r)) {
        best = d + m;
        way = pts[j];
      }
      for (const k of edges[j])
        cost[k] = Math.min(cost[k], m + dist(pts[k], pts[j]));
    }
    return dir(a, way);
  }

  // src/loot.ts
  function rng(seed) {
    return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  }
  var slots = "武器 头冠 衣甲 项链 手镯 戒指 腰带 靴子 护符 法宝".split(
    " "
  );
  var quality = ["凡品", "中级", "高级", "极品"];
  var colors = ["#eee5d3", "#83daff", "#e79cff", "#ffcc5d"];
  var labels = {
    atk: "攻击",
    def: "防御",
    max: "生命",
    crit: "暴击",
    pierce: "穿甲",
    cut: "切割",
    steal: "吸血",
    speed: "攻速",
    cdr: "减冷",
    stride: "移速",
    boss: "首领增伤",
    heal: "治疗增效"
  };
  var zero = {
    atk: 0,
    def: 0,
    max: 0,
    crit: 0,
    pierce: 0,
    cut: 0,
    steal: 0,
    speed: 0,
    cdr: 0,
    stride: 0,
    boss: 0,
    heal: 0
  };
  var bases = [
    ["折风刃", { atk: 9 }, "裂玉锋", { atk: 5, pierce: 22 }],
    ["流光冠", { crit: 12 }, "明心簪", { heal: 24, cdr: 6 }],
    ["玄铁甲", { def: 17 }, "白虹衣", { max: 90 }],
    ["破军链", { pierce: 25 }, "引泉珠", { steal: 6 }],
    ["疾雨镯", { speed: 18 }, "逐星镯", { crit: 9, atk: 3 }],
    ["断岳戒", { cut: 1.2 }, "饮血戒", { steal: 7 }],
    ["松纹带", { max: 80 }, "伏虎带", { boss: 16 }],
    ["踏云靴", { stride: 16 }, "听潮靴", { cdr: 10 }],
    ["金乌符", { cut: 1.2 }, "长明符", { atk: 6, crit: 5 }],
    ["净世莲", { heal: 20, max: 40 }, "引雷印", { cdr: 14 }]
  ];
  var traits = ["开锋", "缚妖", "归元"];
  var desc = [
    "首击满血敌人增伤 25%",
    "对受控目标增伤 20%",
    "击杀时回复 3% 生命"
  ];
  function item(q, id, affix = -1) {
    const slot = Math.floor(id / 2), b = bases[slot], stat = {};
    const v = id % 2 ? b[3] : b[1];
    for (const k of Object.keys(v))
      stat[k] = Math.round(v[k] * [0.5, 1, 1.3, 1.6][q] * 10) / 10;
    return { slot, q, id, stat, name: id % 2 ? b[2] : b[0], affix };
  }
  function stats(job, gear) {
    let s = {
      ...zero,
      max: [460, 365, 385, 385][job],
      atk: [43, 42, 37, 32][job],
      def: [19, 9, 13, 12][job],
      crit: 8
    };
    for (const g of gear)
      if (g) for (const k of Object.keys(g.stat)) s[k] += g.stat[k];
    for (const [k, v] of Object.entries({
      crit: 60,
      pierce: 60,
      cut: 3,
      steal: 12,
      cdr: 30,
      speed: 50
    }))
      s[k] = Math.min(v, s[k]);
    return s;
  }
  function line(s) {
    return Object.keys(s).map(
      (k) => labels[k] + " +" + s[k] + (["max", "atk", "def"].includes(k) ? "" : "%")
    ).join("   ");
  }
  var names = [
    "焰狼",
    "铁豕",
    "雪鹤",
    "玉傀",
    "幽魂",
    "镇岳将",
    "青丘灵狐",
    "穷奇"
  ];
  var pools = [
    [80, 30, 18, 6, 0, 0.1],
    [85, 30, 18, 7, 0, 0.1],
    [80, 35, 16, 8, 0, 0.1],
    [90, 45, 15, 10, 0, 0.15],
    [80, 40, 15, 9, 0, 0.15],
    [100, 100, 0, 55, 15, 1],
    [100, 100, 0, 50, 20, 1.5],
    [100, 100, 0, 100, 100, 8]
  ];
  function roll(i, rand) {
    const draws = pools[i].map((p) => rand() * 100 < p), gear = [];
    draws.slice(2).forEach((hit, q) => {
      if (hit)
        gear.push(
          item(q, Math.floor(rand() * 20), q >= 2 ? Math.floor(rand() * 3) : -1)
        );
    });
    return { gold: draws[0] ? i + 2 : 0, mat: +draws[1], gear };
  }
  function damage(s, armor, mult, crit, boss) {
    return Math.round(
      s.atk * mult * 100 / (100 + armor * (1 - s.pierce / 100)) * (crit ? 1.6 : 1) * (boss ? 1 + s.boss / 100 : 1)
    );
  }
  function extra(s, max, resist) {
    return Math.min(max * s.cut / 100 * (1 - resist), s.atk * 0.65);
  }

  // src/data.ts
  var jobs = [
    {
      name: "剑修",
      title: "踏风破阵",
      role: "近战  /  爆发",
      color: "#9af6e0",
      skills: ["挥剑", "穿云", "断岳"],
      icons: [0, 12, 14],
      reach: 125,
      cd: [0.5, 3.2, 6],
      info: ["向敌人突进，斩击沿途目标", "震飞周身群敌，对残血目标追斩"]
    },
    {
      name: "法修",
      title: "霜落千山",
      role: "远程  /  控场",
      color: "#92dfff",
      skills: ["冰弹", "凝霜", "天陨"],
      icons: [13, 13, 14],
      reach: 455,
      cd: [0.64, 4.5, 7],
      info: ["冰封目标附近的敌人，阻断攻势", "短暂咏唱后，轰击大范围敌人"]
    },
    {
      name: "符修",
      title: "敕令玄灵",
      role: "符阵  /  召唤",
      color: "#e4b3ff",
      skills: ["飞符", "镇邪", "引灵"],
      icons: [8, 14, 9],
      reach: 395,
      cd: [0.59, 5, 10],
      info: ["布下镇邪符阵，持续灼伤阵内敌人", "召唤莲灵助战七秒，分担敌方火力"]
    },
    {
      name: "灵医",
      title: "青莲济世",
      role: "辅助  /  治愈",
      color: "#acffbd",
      skills: ["莲针", "回春", "莲华"],
      icons: [3, 9, 13],
      reach: 420,
      cd: [0.56, 7.5, 11],
      info: [
        "治疗自己与身边护卫，危急时救场",
        "为附近友方施盾，同时震伤周围敌人"
      ]
    }
  ];
  var mobs = [
    // health, armor, velocity, reach, windup, rest, damage, radius, aggression
    [135, 6, 145, 98, 0.45, 1.15, 32, 22, 360],
    [200, 16, 115, 230, 0.78, 1.65, 46, 26, 350],
    [128, 4, 125, 345, 0.7, 1.65, 35, 20, 440],
    [265, 48, 88, 118, 0.86, 1.55, 61, 30, 350],
    [150, 8, 105, 360, 0.86, 1.65, 40, 20, 440],
    [550, 32, 128, 134, 0.75, 1.35, 76, 32, 600],
    [430, 15, 145, 360, 0.85, 1.55, 57, 26, 580],
    [2450, 32, 164, 145, 0.55, 1.05, 84, 43, 3e3]
  ];
  var waves = [
    [
      [0, 515, 929],
      [1, 872, 540],
      [2, 1145, 1330],
      [3, 1360, 740],
      [4, 1490, 1110]
    ],
    [
      [5, 955, 940],
      [6, 1400, 580]
    ],
    [[7, 988, 620]]
  ];
  var tick = 1 / 60;

  // src/think.ts
  function think(w2, e) {
    if (e.stun > 0) return;
    const [, , speed, reach, wind, rest, power, , aggro] = mobs[e.i];
    const boss = e.i === 7, rage = boss && e.hp / e.max < 0.2, half = boss && e.hp / e.max <= 0.5;
    const a = w2.allies.sort((x, y) => dist(e, x) - dist(e, y))[0], d = dist(a, e);
    if (d < aggro || w2.elapsed > 32 && w2.phase === 0) e.active = true;
    if (!e.active) return;
    if (e.charge > 0) {
      const n2 = Math.min(e.charge, tick * (boss ? 835 : 615));
      const ok = move(e, e.aim, n2, false);
      e.charge -= n2;
      e.moving = true;
      for (const t of w2.allies)
        if (!e.struck.has(t) && dist(e, t) < e.r + t.r + 14) {
          w2.hurt(t, e, power * (boss ? 1.65 : 1), true);
          e.struck.add(t);
        }
      if (!ok || e.charge <= 0) {
        if (!ok && pillars.some((p) => dist(p, e) < p.r + e.r + 8)) {
          e.stun = e.breakTime = boss ? 2.35 : 1.35;
          w2.effect("ring", e, "#ffe599", 144);
          w2.float(e, "破绽！", "#ffdc78");
          if (boss) {
            w2.crashes++;
            w2.note("撞柱眩晕  ·  伤害提升 60%");
          }
        }
        e.charge = 0;
        e.cd = 0.78;
      }
      return;
    }
    const c2 = e.cast;
    if (c2) {
      if ((c2.t -= tick) > 0) return;
      e.cast = null;
      e.pose = 0.29;
      e.cd = rest * (rage ? 0.55 : 1);
      if (c2.kind === "rush") {
        e.charge = dist(e, c2.to);
        e.aim = dir(e, c2.to);
        e.struck.clear();
        return;
      }
      const line3 = c2.kind === "line", spell = c2.kind === "sky";
      w2.effect(
        line3 ? "ray" : "ring",
        line3 ? c2.from : c2.to,
        "#ff8154",
        c2.r,
        0.33,
        c2.to
      );
      for (const t of w2.allies) {
        const hit = (line3 ? segment(c2.from, c2.to, t) : dist(c2.to, t)) <= c2.r + t.r * 0.4;
        if (hit && (spell || clear(c2.from, t)))
          w2.hurt(
            t,
            e,
            power * (spell && boss ? 1.45 : 1),
            e.i === 5 || e.i === 3 || boss
          );
      }
      return;
    }
    const special = boss && e.cycle % (half ? 3 : 2) === 0;
    const sky = e.i === 4 || e.i === 6 || half && e.cycle % 3 === 2;
    const rush = e.i === 1 || special, line2 = e.i === 2;
    const ready2 = special || sky && boss || d <= reach && (sky || clear(e, a));
    if (!ready2 || e.cd > 0 && d > reach * 0.74) {
      const u = seek(e, a);
      move(e, u, speed * tick * (rage ? 1.28 : 1));
      e.moving = true;
      for (const m of w2.enemies)
        if (e !== m && dist(e, m) < e.r + m.r + 5 && !m.charge)
          move(e, dir(m, e), 1.85);
    }
    e.face = a.x > e.x ? 1 : -1;
    if (e.cd > 0 || !ready2) return;
    let time2 = special ? 1.05 : boss && sky ? 0.95 : wind;
    const from = { x: e.x, y: e.y }, to = rush || line2 ? plus(e, dir(e, a), special ? 630 : reach + 70) : sky ? { x: a.x, y: a.y } : plus(e, dir(e, a), reach * 0.47);
    e.cast = {
      kind: rush ? "rush" : line2 ? "line" : sky ? "sky" : "claw",
      from,
      to,
      r: rush ? e.r + 22 : line2 ? 32 : sky ? boss ? 135 : 96 : reach * 0.81,
      t: time2,
      total: time2
    };
    e.cycle++;
    if (boss && sky) w2.note("天雷越柱  ·  离开红圈");
  }

  // src/room.ts
  var Actor = class {
    constructor(i, x, y, max, r) {
      this.i = i;
      this.x = x;
      this.y = y;
      this.max = max;
      this.r = r;
      this.face = 1;
      this.moving = false;
      this.stun = 0;
      this.air = 0;
      this.flash = 0;
      this.ward = 0;
      this.shield = 0;
      this.cd = 0;
      this.active = false;
      this.pose = 0;
      this.cast = null;
      this.cycle = 0;
      this.charge = 0;
      this.aim = { x: 1, y: 0 };
      this.struck = /* @__PURE__ */ new Set();
      this.breakTime = 0;
      this.hp = max;
    }
  };
  var point = (p) => ({ x: p.x, y: p.y });
  var Room = class {
    constructor(job, seed = Date.now(), prev) {
      this.job = job;
      this.life = 0;
      this.enemies = [];
      this.drops = [];
      this.fx = [];
      this.phase = 0;
      this.elapsed = 0;
      this.waveDelay = 0;
      this.chest = false;
      this.win = false;
      this.kills = 0;
      this.crashes = 0;
      this.pots = 3;
      this.direction = { x: 0, y: 0 };
      this.dash = { x: 0, y: 0 };
      this.blink = 0;
      this.immune = 0;
      this.cd = [0, 0, 0, 0, 0];
      this.recover = 0;
      this.grace = 0;
      this.swing = null;
      this.pose = 0;
      this.last = 0;
      this.queued = -1;
      this.queueTime = 0;
      this.held = false;
      this.started = false;
      this.cutcd = 0;
      this.drain = 0;
      this.period = 0;
      this.notice = "";
      this.noteTime = 0;
      this.bag = [];
      this.gear = Array(10).fill(null);
      this.gold = 0;
      this.mat = 0;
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
    spawn(phase) {
      this.phase = phase;
      this.enemies = waves[phase].map(([i, x, y]) => {
        const a = new Actor(i, x, y, mobs[i][0], mobs[i][7]);
        a.face = -1;
        a.cd = 0.75;
        return a;
      });
      this.lock = void 0;
      this.note(
        [
          "清除五只守兽  ·  右上角藏有遗匣",
          "双煞现身  ·  先引开镇岳将",
          "穷奇降临  ·  引它冲撞石灯柱"
        ][phase]
      );
    }
    note(t) {
      this.notice = t;
      this.noteTime = 2.6;
    }
    effect(type, p, color, r = 0, d = 0.36, end = p, label = "") {
      this.fx.push({
        ...point(p),
        type,
        color,
        r,
        total: d,
        time: d,
        end: point(end),
        label
      });
    }
    float(a, s, c2 = "#fff3c2") {
      this.effect("text", a, c2, 0, 0.78, a, s);
    }
    equip(n2) {
      const g = this.bag[n2];
      if (!g) return;
      const old = this.gear[g.slot];
      this.bag.splice(n2, 1);
      if (old) this.bag.push(old);
      this.gear[g.slot] = g;
      const p = this.p, max = this.s.max;
      p.hp = Math.max(
        p.hp > 0 ? 1 : 0,
        Math.min(max, Math.floor(p.hp * max / p.max + 1e-8))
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
    nearest(a = this.p) {
      return this.enemies.filter((e) => e.hp > 0).sort((b, c2) => dist(a, b) - dist(a, c2))[0];
    }
    get target() {
      return this.lock && this.lock.hp > 0 ? this.lock : this.nearest();
    }
    cycle() {
      const live = this.enemies.filter((e) => e.hp > 0);
      this.lock = live[(live.indexOf(this.target) + 1) % live.length];
    }
    heal(a, v) {
      const n2 = Math.min(a.max - a.hp, Math.round(v));
      if (n2 > 0 && a.hp > 0) {
        a.hp += n2;
        this.float(a, "+" + n2, "#83ffad");
      }
    }
    press(k) {
      if (!this.active) return;
      if (k === 5) {
        this.cycle();
        return;
      }
      this.started = true;
      this.queued = k;
      this.queueTime = 0.28;
    }
    begin(k) {
      const p = this.p, j = jobs[this.job], s = this.s, t = this.target;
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
        this.dash = Math.hypot(this.direction.x, this.direction.y) ? unit(this.direction.x, this.direction.y) : { x: p.face, y: 0 };
        this.blink = 0.2;
        this.immune = 0.27;
        this.cd[3] = 2.2;
        this.recover = 0.24;
        this.swing = null;
        p.pose = 0;
        return true;
      }
      if (this.recover > 0 || this.swing) return false;
      const self = k === 2 && this.job !== 1 || k === 1 && this.job === 3;
      if (!self && (!t || dist(p, t) > (k ? this.job === 0 ? 365 : 520 : j.reach + t.r))) {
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
      this.swing = { k, aim, spot: point(self ? p : t), target: t, t: wind };
      this.last = k;
      this.cd[k] = j.cd[k] * (k === 0 ? 1 / (1 + s.speed / 100) : 1 - s.cdr / 100);
      this.recover = wind + (k ? 0.24 : 0.18);
      return true;
    }
    resolve(f) {
      const p = this.p, j = this.job, c2 = jobs[j].color, t = f.target;
      p.pose = 0.24;
      if (!f.k && j !== 0) {
        if (t && t.hp > 0 && dist(p, t) <= jobs[j].reach + t.r && clear(p, t)) {
          this.effect("ray", p, c2, 0, 0.21, t);
          this.hit(t, j === 3 ? 0.89 : 1);
        }
        return;
      }
      if (j === 0) {
        const start2 = point(p);
        if (f.k === 1)
          move(p, f.aim, Math.max(0, Math.min(295, dist(p, f.spot) - 35)), false);
        this.effect(
          f.k === 1 ? "ray" : "arc",
          start2,
          c2,
          f.k === 2 ? 205 : 142,
          0.28,
          plus(start2, f.aim, Math.max(142, dist(start2, p)))
        );
        for (const e of this.enemies) {
          const d = dist(e, p), u = dir(p, e);
          if (!clear(p, e)) continue;
          if (!f.k && d < 125 + e.r && u.x * f.aim.x + u.y * f.aim.y > -0.08)
            this.hit(e, 1);
          if (f.k === 1 && segment(start2, p, e) < 92 + e.r) this.hit(e, 1.85);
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
        this.effect("ring", f.spot, c2, r, 0.5);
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
          this.effect("ring", p, c2, 115);
        }
      } else {
        this.effect("ring", p, c2, 350, 0.65);
        for (const a of this.allies)
          if (dist(a, p) <= 350) {
            const boost = 1 + this.s.heal / 100;
            if (f.k === 1) this.heal(a, (a === p ? 78 : 120) * boost);
            else {
              a.shield = Math.max(
                a.shield,
                Math.round((a === p ? 70 : 100) * boost)
              );
              a.ward = 5;
              this.float(a, "莲华护盾", c2);
            }
          }
        if (f.k === 2) {
          for (const e of this.enemies) if (dist(e, p) <= 350) this.hit(e, 2.7);
        }
        if (this.mate && this.mate.hp > 0 && dist(this.mate, p) > 350)
          this.note("护卫不在范围内  ·  靠近后施法");
      }
    }
    hit(e, m, pet = false) {
      if (e.hp <= 0) return;
      const s = this.s, crit = !pet && this.rand() * 100 < s.crit;
      const aff = (k) => this.gear.some((g) => (g == null ? void 0 : g.affix) === k);
      if (e.breakTime > 0) m *= 1.6;
      if (e.hp === e.max && aff(0)) m *= 1.25;
      if (e.stun > 0 && aff(1)) m *= 1.2;
      const raw = damage(s, mobs[e.i][1], m, crit, e.i === 7);
      const cut = !pet && this.cutcd <= 0 ? Math.floor(
        extra(
          s,
          e.max,
          e.i === 7 ? 0.85 : e.i >= 5 ? 0.5 : e.i === 3 ? 0.3 : 0
        )
      ) : 0;
      if (cut) this.cutcd = 0.8;
      if (!pet && s.steal) {
        const gain = Math.floor(
          Math.min(
            this.p.max * 0.04 - this.drain,
            Math.min(raw, e.hp) * s.steal / 100
          )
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
        crit ? "#ffbf43" : pet ? "#abf7ea" : "#fff8df"
      );
      this.effect("spark", e, crit ? "#ffd267" : "#eaffff", 43, 0.22);
      if (!e.hp) {
        this.kills++;
        this.effect("death", e, "#ffe7aa", e.i, 0.48);
        if (aff(2)) this.heal(this.p, this.p.max * 0.03);
        const d = roll(e.i, this.rand);
        this.gold += d.gold;
        this.mat += d.mat;
        d.gear.forEach(
          (g, i) => this.drops.push({
            x: e.x + (i - (d.gear.length - 1) / 2) * 47,
            y: e.y,
            g
          })
        );
      }
    }
    hurt(a, e, base, knock = false) {
      if (a.hp <= 0) return;
      if (a === this.p && this.immune > 0) {
        this.float(a, "闪避", "#9cffff");
        return;
      }
      let dmg = Math.round(
        base * 100 / (100 + (a === this.p ? this.s.def : 12))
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
      if (a.i === -3 && (this.life -= tick) <= 0) {
        this.mate = void 0;
        return;
      }
      const t = this.nearest(a), d = dist(a, this.p);
      const goal = t && t.active && d < 430 ? t : this.p;
      const range = goal === this.p ? 132 : a.i === -3 ? 270 : 105;
      if (dist(a, goal) > range || !clear(a, goal)) {
        const u = seek(a, goal);
        move(a, u, 218 * tick);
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
      this.elapsed += tick;
      for (const a of [...this.allies, ...this.enemies]) {
        a.moving = false;
        a.cd -= tick;
        a.flash -= tick;
        a.pose -= tick;
        a.stun -= tick;
        a.air -= tick;
        a.breakTime -= tick;
        if ((a.ward -= tick) <= 0) a.shield = 0;
      }
      for (const f of this.fx) f.time -= tick;
      this.fx = this.fx.filter((f) => f.time > 0);
      this.noteTime -= tick;
      this.recover -= tick;
      this.immune -= tick;
      this.grace -= tick;
      this.cutcd -= tick;
      if ((this.period -= tick) <= 0) {
        this.period = 1;
        this.drain = 0;
      }
      this.cd = this.cd.map((c2) => Math.max(0, c2 - tick));
      if (this.queueTime > 0) {
        this.queueTime -= tick;
        if (this.begin(this.queued)) this.queueTime = 0;
      } else if (this.held) this.begin(0);
      const p = this.p, u = this.direction;
      if (this.blink > 0) {
        move(p, this.dash, 730 * tick, false);
        this.blink -= tick;
        if (Math.floor(this.elapsed * 60) % 3 === 0)
          this.effect("spark", p, "#9bffff", 27, 0.18);
      } else if (p.stun <= 0 && (u.x || u.y)) {
        move(
          p,
          unit(u.x, u.y),
          tick * 256 * (1 + this.s.stride / 100) * (this.swing ? 0.48 : 1)
        );
        p.moving = true;
        if (!this.swing && p.pose <= 0 && u.x) p.face = Math.sign(u.x);
      }
      if (this.swing && (this.swing.t -= tick) <= 0) {
        this.resolve(this.swing);
        this.swing = null;
      }
      const z = this.field;
      if (z) {
        if ((z.next -= tick) <= 0) {
          z.next = 0.5;
          this.effect("ring", z, "#ffd174", 175);
          for (const e of this.enemies)
            if (dist(e, z) < 175 + e.r) this.hit(e, 0.53);
        }
        if ((z.time -= tick) <= 0) this.field = void 0;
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
        else if ((this.waveDelay -= tick) <= 0) {
          this.waveDelay = 0;
          this.spawn(this.phase + 1);
        }
      }
    }
  };

  // src/assets.ts
  var paths = {
    map: "assets/maps/terrace.webp",
    bg: "assets/ui/sunrise.webp",
    main: "assets/characters/jian.webp",
    team: "assets/characters/team.webp",
    units: "assets/monsters/idle.webp",
    atk: "assets/monsters/strike.webp",
    hero: "assets/animations/blade.webp",
    casts: "assets/animations/cast.webp",
    props: "assets/bosses/qiongqi.webp",
    icons: "assets/icons/jade.webp",
    steps: "assets/animations/steps.webp"
  };

  // src/paint.ts
  var pics = {};
  var c;
  var gold = "#efcf90";
  var white = "#fff6df";
  var jade = "#8ef4dc";
  var ink = "#0b1b26";
  var pi = Math.PI;
  function init(ctx2) {
    c = ctx2;
  }
  function text(s, x, y, n2 = 21, col = white, align = "center", serif = false) {
    c.save();
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.font = (serif ? "bold " : "500 ") + n2 + "px " + (serif ? "KaiTi, STKaiti, SimSun, serif" : '"Microsoft YaHei",sans-serif');
    c.shadowColor = "#000d";
    c.shadowBlur = 4;
    c.shadowOffsetY = 1;
    c.fillText(String(s), x, y);
    c.restore();
  }
  function rect(x, y, w2, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w2, h);
  }
  function fade(x, y, w2, h, colors2, vertical = false) {
    const g = c.createLinearGradient(
      x,
      y,
      x + (vertical ? 0 : w2),
      y + (vertical ? h : 0)
    );
    colors2.forEach((v, i) => g.addColorStop(i / (colors2.length - 1), v));
    rect(x, y, w2, h, g);
  }
  function oval(x, y, r, fill, stroke = "", line2 = 1, ry = r) {
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, pi * 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.lineWidth = line2;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function path(points, color, lw = 2, fill = "") {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (color) {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function frame(x, y, w2, h, bg = ink, col = "#ac905e", a = 10) {
    path(
      [
        [x + a, y],
        [x + w2 - a, y],
        [x + w2, y + a],
        [x + w2, y + h - a],
        [x + w2 - a, y + h],
        [x + a, y + h],
        [x, y + h - a],
        [x, y + a]
      ],
      col,
      1.4,
      bg
    );
  }
  function gem(x, y, r = 5, color = gold) {
    path(
      [
        [x - r, y],
        [x, y - r],
        [x + r, y],
        [x, y + r]
      ],
      color,
      1,
      color
    );
  }
  function rule(x, y, w2) {
    fade(x, y, w2, 1, ["#ddb56b00", gold, "#ddb56b00"]);
    gem(x + w2 * 0.5, y);
  }
  function button(x, y, w2, h, s, prime = false) {
    frame(x, y, w2, h, prime ? "#803324" : "#0d2b37", gold, 12);
    frame(
      x + 4,
      y + 4,
      w2 - 8,
      h - 8,
      prime ? "#a1432a" : "#143a46",
      "#d3ac6877",
      9
    );
    gem(x + 19, y + h / 2, 4);
    gem(x + w2 - 19, y + h / 2, 4);
    text(s, x + w2 / 2, y + h / 2, prime ? 29 : 23, white, "center", true);
  }
  function icon(i, x, y, r, col = gold) {
    oval(x, y, r + 3, "#102632", col, 1.6);
    c.save();
    oval(x, y, r, "#071323");
    c.clip();
    c.drawImage(
      pics.icons,
      i % 4 * 200,
      Math.floor(i / 4) * 200,
      200,
      200,
      x - r,
      y - r,
      2 * r,
      2 * r
    );
    c.restore();
  }
  function portrait(i, x, y, r, sel = false) {
    const [sx2, sy, n2] = [
      [300, 0, 425],
      [91, 0, 316],
      [622, 0, 301],
      [1180, 0, 322]
    ][i];
    oval(x, y, r + 5, "#162733", sel ? gold : "#988460", sel ? 3 : 1);
    c.save();
    oval(x, y, r, sel ? "#967957" : "#34505b");
    c.clip();
    const ratio = i ? 1 : 810 / 1024;
    c.drawImage(
      i ? pics.team : pics.main,
      sx2 * ratio,
      sy * ratio,
      n2 * ratio,
      n2 * ratio,
      x - r,
      y - r,
      2 * r,
      2 * r
    );
    c.restore();
    if (sel) {
      gem(x, y + r + 5, 7);
      gem(x, y - r - 5, 6);
    }
  }
  function full(i, x, bottom, h) {
    const [sx2, w2] = [
      [0, 810],
      [0, 540],
      [550, 551],
      [1116, 556]
    ][i], im = i ? pics.team : pics.main;
    const wid = w2 * h / im.height;
    c.drawImage(im, sx2, 0, w2, im.height, x - wid / 2, bottom - h, wid, h);
  }
  function bar(x, y, w2, h, v, col) {
    rect(x - 1, y - 1, w2 + 2, h + 2, "#ae986e");
    rect(x, y, w2, h, "#201e27");
    if (v > 0) fade(x, y, w2 * Math.min(1, v), h, [col, "#ffffffaa", col], true);
  }
  var grids = {
    units: [
      [0, 424, 835, 1254],
      [0, 380, 766, 1209]
    ],
    atk: [
      [0, 407, 826, 1254],
      [0, 395, 796, 1210]
    ],
    hero: [
      [0, 394, 833, 1254],
      [0, 406, 819, 1215]
    ],
    casts: [
      [0, 383, 839, 1254],
      [0, 394, 820, 1244]
    ],
    steps: [
      [0, 397, 841, 1254],
      [0, 418, 826, 1254]
    ],
    props: [
      [0, 510, 1024, 1536],
      [0, 497, 1024]
    ]
  };
  function sprite(key, i, x, y, w2, face = -1) {
    const [xs, ys] = grids[key], col = i % 3, row = Math.floor(i / 3);
    let a = xs[col], b = ys[row], sw = xs[col + 1] - a, sh = ys[row + 1] - b;
    if (key === "props" && i < 3) sh = 438;
    if (key === "hero" && i === 1) {
      a = 436;
      sw = 377;
    }
    if (key === "hero" && i === 2) {
      a = 855;
      sw = 399;
    }
    if (key === "units" && i === 8) {
      b = 777;
      sh = 430;
    }
    c.save();
    c.translate(x, y);
    if (face > 0) c.scale(-1, 1);
    const scale = pics[key].width / (key === "props" ? 1536 : 1254);
    c.drawImage(
      pics[key],
      a * scale,
      b * scale,
      sw * scale,
      sh * scale,
      -w2 / 2,
      -w2 * sh / sw,
      w2,
      w2 * sh / sw
    );
    c.restore();
  }

  // src/menus.ts
  function menu(j, t) {
    const job = jobs[j];
    c.drawImage(pics.bg, 0, 0, 1280, 720);
    fade(0, 0, 1280, 720, [
      "#061e2988",
      "#09243100",
      "#0a1e2d33",
      "#071c2bfa",
      "#061926ee"
    ]);
    fade(0, 470, 1280, 250, ["#04182500", "#041825df"], true);
    for (let i = 0; i < 34; i++) {
      const y = (i * 113 + 23 * t) % 760;
      oval(
        (i * 73 + Math.sin(y * 9e-3 + i) * 65 + 1400) % 1280,
        y,
        1 + i % 3,
        "#fff1a3ae"
      );
    }
    full(j, 470, 698, 675);
    [..."万界传奇"].forEach(
      (ch, i) => text(
        ch,
        109,
        120 + i * 73,
        80,
        i === 2 ? "#ffda88" : white,
        "center",
        true
      )
    );
    frame(82, 425, 52, 126, "#872d20cc", "#ffde97", 5);
    [..."归羽台"].forEach(
      (ch, i) => text(ch, 108, 449 + i * 37, 26, white, "center", true)
    );
    const x = 975;
    text("择  一  道   ·   入  万  界", x, 73, 23, gold, "center", true);
    rule(754, 101, 442);
    jobs.forEach((v, i) => {
      const u = 801 + i * 116;
      portrait(i, u, 171, 43, i === j);
      text(v.name, u, 248, 23, i === j ? gold : "#c6d4d7", "center", true);
    });
    text(job.title, x, 325, 51, white, "center", true);
    text(job.role, x, 376, 22, job.color);
    job.info.forEach((s, i) => {
      const y = 447 + i * 66;
      icon(job.icons[i + 1], 776, y, 25);
      text(job.skills[i + 1], 819, y, 23, gold, "left", true);
      text(s, 886, y, 18, white, "left");
    });
    button(811, 575, 330, 74, "入  山  试  炼", true);
    text("点选头像换职业    ·    回车入场", x, 680, 17, "#c1d1d2");
    text("第一章   ·   借山一剑", 55, 664, 22, gold, "left", true);
  }
  function inventory(w2, n2, page2) {
    rect(0, 0, 1280, 720, "#030e16bc");
    frame(62, 36, 1156, 648, "#0a1b28fa");
    frame(70, 44, 1140, 632, "#0c2330", "#93754c", 15);
    const job = jobs[w2.job];
    text("行 囊", 122, 98, 38, gold, "left", true);
    text("灵石  " + w2.gold + "     灵材  " + w2.mat, 298, 100, 20, white, "left");
    button(989, 68, 181, 58, "返回  B");
    rule(87, 144, 1100);
    fade(450, 165, 1, 478, ["#edd59900", gold, "#edd59900"], true);
    portrait(w2.job, 164, 215, 42, true);
    text(job.name, 236, 202, 33, white, "left", true);
    text("气血  " + w2.p.hp + " / " + w2.p.max, 236, 242, 19, jade, "left");
    const g = w2.bag[n2], cur = g ? w2.gear[g.slot] : null;
    const s = w2.s, after = g ? stats(
      w2.job,
      w2.gear.map((v, i) => i === g.slot ? g : v)
    ) : s;
    Object.keys(labels).forEach((k, i) => {
      const x = 105 + i % 2 * 170, y = 302 + Math.floor(i / 2) * 32, d = +(after[k] - s[k]).toFixed(1);
      text(labels[k], x, y, 16, "#a4bac4", "left");
      text(+s[k].toFixed(1) + (i < 3 ? "" : "%"), x + 76, y, 17, white, "left");
      if (d)
        text(
          (d > 0 ? "+" : "") + d,
          x + 121,
          y,
          15,
          d > 0 ? jade : "#ff9283",
          "left"
        );
    });
    w2.gear.forEach((a, i) => {
      const x = 134 + i % 5 * 65, y = 523 + Math.floor(i / 5) * 80;
      c.save();
      if (!a) c.globalAlpha = 0.29;
      icon(i, x, y, 23, a ? colors[a.q] : gold);
      c.restore();
      text(slots[i], x, y + 39, 15, a ? colors[a.q] : "#8497a2");
    });
    text("随身装备   " + w2.bag.length, 492, 190, 25, gold, "left", true);
    w2.bag.slice(page2 * 14, page2 * 14 + 14).forEach((v, i) => {
      const x = 535 + i % 7 * 96, y = 260 + Math.floor(i / 7) * 100;
      if (n2 === i + page2 * 14) frame(x - 44, y - 39, 88, 103, "#25505a", gold);
      icon(v.slot, x, y, 30, colors[v.q]);
      text(v.name, x, y + 47, 17, colors[v.q]);
    });
    if (!w2.bag.length)
      text("靠近掉落装备拾取，或去东北角寻找遗匣", 825, 310, 22, "#bbd2d7");
    if (w2.bag.length > 14) {
      button(895, 162, 112, 48, "上页");
      button(1030, 162, 112, 48, "下页");
    }
    rule(478, 439, 700);
    if (g) {
      text(
        quality[g.q] + " · " + g.name + "    " + slots[g.slot] + (g.affix >= 0 ? "    「" + traits[g.affix] + "」" : ""),
        496,
        478,
        25,
        colors[g.q],
        "left",
        true
      );
      text(line(g.stat), 496, 523, 20, white, "left");
      if (g.affix >= 0) text(desc[g.affix], 496, 559, 19, jade, "left");
      text(
        "当前  " + (cur ? cur.name + "   " + line(cur.stat) : "未穿戴"),
        496,
        612,
        18,
        "#b4cbd3",
        "left"
      );
      button(974, 529, 180, 69, "穿 戴", true);
    }
  }
  function result(w2) {
    rect(0, 0, 1280, 720, "#02121b9f");
    frame(299, 118, 682, 490, "#091f2cf7", gold, 26);
    text(
      w2.win ? "日 羽 归 位" : "再 试 一 剑",
      640,
      200,
      52,
      gold,
      "center",
      true
    );
    rule(375, 250, 530);
    text(
      "击败  " + w2.kills + "     ·     诱撞  " + w2.crashes + "     ·     用时  " + Math.round(w2.elapsed) + " 秒",
      640,
      300,
      24
    );
    text(
      w2.win ? "穷奇吐出一枚铜羽。里面传来了失踪者的声音。" : "让石柱挡在冲锋路径上，看到雷圈及时闪避。",
      640,
      365,
      22,
      jade
    );
    text("本次会话保留已拾取装备，可换职再战", 640, 411, 19, "#c1d5d9");
    button(371, 481, 240, 73, "重选职业");
    button(666, 481, 240, 73, "再次入山", true);
  }

  // src/view.ts
  var controls = [
    [1161, 600, 74],
    [996, 632, 53],
    [1046, 495, 54],
    [1186, 420, 48],
    [864, 636, 42],
    [901, 506, 38]
  ];
  var zoom = 1.16;
  var cam = (p) => ({
    x: clamp(
      p.x - 640 / zoom,
      Math.min(0, p.x - 286),
      1920 - 1280 / zoom + Math.max(0, p.x - 1590)
    ),
    y: clamp(
      p.y * 0.6 - 390 / zoom,
      Math.min(0, p.y * 0.6 - 244),
      1080 - 720 / zoom + Math.max(0, p.y * 0.6 - 856)
    )
  });
  function segment2(a, b, color, width) {
    c.save();
    c.scale(1, 0.6);
    c.lineCap = "round";
    path(
      [
        [a.x, a.y],
        [b.x, b.y]
      ],
      color,
      width
    );
    c.restore();
  }
  function ring(a, r, col, fill = "#0000", width = 2) {
    oval(a.x, a.y * 0.6, r, fill, col, width, r * 0.6);
  }
  function warn(a) {
    const s = a.cast;
    if (!s) return;
    const k = 1 - s.t / s.total;
    if (s.kind === "line" || s.kind === "rush") {
      segment2(s.from, s.to, "#ffb18bd9", s.r * 2 + 4);
      segment2(s.from, s.to, "#b7311eef", s.r * 2);
      segment2(s.from, s.to, "#ff7b4555", s.r * 2 * (1 - k));
      segment2(s.from, s.to, "#ffd595", 2);
    } else {
      ring(s.to, s.r, "#ffb17a", "#b6131980", 3);
      ring(s.to, k * s.r, "#fff6bb", "#ff4e204d");
      if (s.kind === "sky") ring(s.to, s.r - 9, "#ff7056");
    }
  }
  function actor(w2, a, t) {
    const x = a.x, y = a.y * 0.6, i = a.i, p = w2.p;
    const stride = Math.sin(t * 16), lift = a.air > 0 ? Math.sin(a.air / 0.38 * pi) * 51 : 0;
    const b = y + 6 - lift - (a.moving ? Math.abs(stride) * 6 : Math.sin(t * 3 + i) * 1.5);
    oval(x, y, a.r + 9, "#02151a70", "", 0, (a.r + 9) * 0.39);
    if (a === p) ring(a, 35, jade, "#62f2dc22");
    if (w2.target === a) {
      ring(a, a.r + 11, "#ffb266", "#ff582015");
      ring(a, a.r + 15, "#ffdf9a75");
    }
    c.save();
    if (a.flash > 0) c.globalAlpha = 0.6;
    if (a === p) {
      const u = w2.swing;
      if (!w2.job) {
        const f = !p.hp || p.stun > 0 ? 8 : w2.blink > 0 ? 7 : u ? u.k === 2 ? 6 : 3 : p.pose > 0 ? p.pose > 0.12 ? 4 : 5 : p.moving ? stride > 0 ? 1 : 2 : 0;
        sprite("hero", f, x, b, f === 0 ? 122 : 128, p.face);
      } else if (!p.hp || p.stun > 0 || w2.blink > 0 || p.moving && !u && p.pose <= 0 && stride > 0) {
        sprite(
          "steps",
          (w2.job - 1) * 3 + (!p.hp || p.stun > 0 ? 2 : w2.blink > 0 ? 1 : 0),
          x,
          b,
          124,
          p.face
        );
      } else if (!p.moving && !u && p.pose <= 0 && w2.blink <= 0) {
        c.save();
        c.translate(x, b);
        if (a.face > 0) c.scale(-1, 1);
        full(w2.job, 0, 0, 118);
        c.restore();
      } else
        sprite(
          "casts",
          (w2.job - 1) * 3 + (u || p.pose > 0 ? w2.last === 0 ? 1 : 2 : 0),
          x,
          b,
          128,
          p.face
        );
    } else if (i === -3) sprite("props", 5, x, b, 88);
    else if (i === -2) sprite("units", 0, x, b, 99, a.face);
    else if (i === 7 && (a.charge > 0 || a.stun > 0 || a.pose > 0 || a.cast))
      sprite("props", a.stun > 0 ? 2 : a.charge > 0 ? 0 : 1, x, b, 194, a.face);
    else
      sprite(
        a.pose > 0 || a.charge > 0 ? "atk" : "units",
        i + 1,
        x,
        b,
        [85, 94, 98, 107, 94, 135, 138, 198][i],
        a.face
      );
    c.restore();
    const top = y - ([83, 86, 98, 105, 98, 132, 142, 191][i] || 122) - lift;
    if (i >= 0 && i !== 7) {
      bar(x - 35, top, 70, 6, a.hp / a.max, "#c7442f");
      text(names[i], x, top - 14, 17, i >= 5 ? gold : white);
    }
    if (i < 0 && a !== p && dist(a, p) > 130) {
      bar(x - 37, y - 99, 74, 6, a.hp / a.max, "#24af91");
      text(i === -2 ? "护卫" : "莲灵", x, y - 113, 16, jade);
    }
    if (a.shield) oval(x, b - 55, 58, "#89ffde20", "#94fff2", 2, 71);
    if (a.stun > 0 && i >= 0)
      text(
        a.breakTime > 0 ? "破绽" : "定身",
        x,
        b - 60,
        22,
        gold,
        "center",
        true
      );
    if (a.cast && i >= 5)
      text(
        a.cast.kind === "rush" ? "裂 山" : a.cast.kind === "sky" ? "落 雷" : "震 击",
        x,
        y - 58,
        23,
        "#ffe178",
        "center",
        true
      );
  }
  function arena(w2, t) {
    const p = w2.p, z = cam(p), job = jobs[w2.job];
    if (z.x < 0 || z.y < 0 || z.x > 1920 - 1280 / zoom || z.y > 1080 - 720 / zoom) {
      c.drawImage(pics.bg, 0, 0, 1280, 720);
      rect(0, 0, 1280, 720, "#061b27bf");
    }
    c.save();
    c.scale(zoom, zoom);
    c.translate(-z.x, -z.y);
    c.drawImage(pics.map, 0, 0, 1920, 1080);
    if (z.x < 0)
      fade(z.x, 0, 86 - z.x, 1080, ["#061b2700", "#061b27ff", "#061b2700"]);
    if (z.y < 0)
      fade(0, z.y, 1920, 79 - z.y, ["#061b2700", "#061b27ff", "#061b2700"], true);
    if (z.x > 1920 - 1280 / zoom)
      fade(1840, 0, 160, 1080, ["#061b2700", "#061b27ff", "#061b2700"]);
    if (z.y > 1080 - 720 / zoom)
      fade(0, 1e3, 1920, 160, ["#061b2700", "#061b27ff", "#061b2700"], true);
    if (w2.field) {
      ring(w2.field, 175, gold, "#e894285e", 3);
      for (let i = 0; i < 8; i++)
        gem(
          w2.field.x + Math.cos(i * pi / 4 + t) * 157,
          w2.field.y * 0.6 + Math.sin(i * pi / 4 + t) * 96,
          8
        );
    }
    for (const a of w2.enemies) warn(a);
    for (const d of w2.drops) {
      const col = colors[d.g.q];
      fade(d.x - 6, d.y * 0.6 - 130, 12, 126, [col + "00", col], true);
      icon(d.g.slot, d.x, d.y * 0.6 - 15, 19, col);
      text(d.g.name, d.x, d.y * 0.6 + 21, 17, col);
    }
    if (!w2.chest) {
      sprite("props", 4, chest.x, chest.y * 0.6, 110);
      text("遗 匣", chest.x, chest.y * 0.6 - 96, 19, gold);
    }
    const list2 = [...w2.allies, ...w2.enemies, ...pillars].sort(
      (a, b) => a.y - b.y
    );
    for (const a of list2) {
      if ("hp" in a) actor(w2, a, t);
      else {
        c.save();
        if (Math.abs(a.x - p.x) < 89 && a.y > p.y && a.y - p.y < 342)
          c.globalAlpha = 0.38;
        oval(a.x, a.y * 0.6, 61, "#00131b66", "", 0, 28);
        sprite("props", 3, a.x, a.y * 0.6 + 28, 222);
        c.restore();
      }
    }
    for (const f of w2.fx) {
      const k = 1 - f.time / f.total, x = f.x, y = f.y * 0.6;
      c.save();
      c.globalAlpha = Math.min(1, (1 - k) * 1.9);
      if (f.type === "text")
        text(
          f.label,
          x + Math.sin(x) * 14,
          y - 78 - 84 * k,
          23,
          f.color,
          "center",
          true
        );
      if (f.type === "ring") {
        ring(f, f.r * (0.4 + k * 0.6), f.color, f.color + "25", 5);
        ring(f, f.r * (0.3 + k * 0.6), "#fffce7");
      }
      if (f.type === "death")
        sprite("atk", f.r + 1, x, y + 14 * k, f.r === 7 ? 176 : 96);
      if (f.type === "ray") {
        const a = { x, y: f.y - 87 }, b = { x: f.end.x, y: f.end.y - 84 };
        segment2(a, b, f.color + "77", 21);
        segment2(a, b, f.color, 7);
        segment2(a, b, white, 2);
      }
      if (f.type === "arc") {
        c.translate(x, y - 48);
        c.scale(1, 0.6);
        c.rotate(Math.atan2(f.end.y - f.y, f.end.x - x) + k * 2 - 1);
        for (let l = 0; l < 3; l++) {
          c.strokeStyle = l === 1 ? "#ffffff" : f.color;
          c.lineWidth = l === 0 ? 14 : 3;
          c.beginPath();
          c.arc(
            0,
            0,
            f.r * (0.72 + 0.24 * k) - l * 6,
            -1.48,
            f.r > 150 ? 4.7 : 1.48
          );
          c.stroke();
        }
      }
      if (f.type === "spark")
        for (let j = 0; j < 9; j++) {
          const a = pi * 2 * j / 9, b = f.r * k;
          path(
            [
              [x + b * Math.cos(a), y - 41 + b * Math.sin(a)],
              [x + 1.4 * b * Math.cos(a), y - 41 + 1.4 * b * Math.sin(a)]
            ],
            f.color,
            3
          );
        }
      c.restore();
    }
    c.restore();
    const target = w2.target;
    if (target) {
      const x = (target.x - z.x) * zoom, y = (target.y * 0.6 - z.y) * zoom;
      if (x < 85 || x > 1190 || y < 110 || y > 663 || x > 885 && y > 430) {
        const u2 = clamp(x, 127, 1140), v = clamp(y, 182, 367);
        c.save();
        c.translate(u2, v);
        c.rotate(Math.atan2(y - v, x - u2));
        path(
          [
            [-10, -10],
            [12, 0],
            [-10, 10],
            [-5, 0]
          ],
          gold,
          2,
          "#962f19"
        );
        c.restore();
        text(names[target.i], u2, v + 26, 17, gold);
      }
    }
    fade(0, 0, 1280, 165, ["#031520ca", "#07192400"], true);
    fade(0, 583, 1280, 137, ["#03152000", "#07192490"], true);
    portrait(w2.job, 82, 74, 45, true);
    text(job.name, 145, 43, 26, white, "left", true);
    text("炼气", 216, 45, 17, gold, "left");
    bar(143, 66, 235, 17, p.hp / p.max, "#a52621");
    text(p.hp + " / " + p.max, 262, 74, 16);
    if (p.shield) bar(144, 86, 232, 5, p.shield / 130, jade);
    text("灵石  " + w2.gold + "    灵材  " + w2.mat, 144, 108, 17, gold, "left");
    if (w2.mate) {
      const a = w2.mate;
      text(
        (a.i === -2 ? "护卫" : "莲灵") + (a.hp ? "  " + a.hp : "  阵亡"),
        48,
        151,
        18,
        jade,
        "left"
      );
      bar(157, 146, 153, 9, a.hp / a.max, "#279c80");
      if (a.shield) bar(157, 158, 153, 4, a.shield / 130, jade);
    }
    if (w2.phase === 2 && target) {
      text(
        "穷  奇    ·    " + (target.hp / target.max < 0.2 ? "狂暴" : target.hp / target.max <= 0.5 ? "雷劫" : "裂山"),
        640,
        39,
        26,
        gold,
        "center",
        true
      );
      bar(428, 65, 424, 13, target.hp / target.max, "#bb3223");
      text(target.hp + " / " + target.max, 640, 72, 16);
    } else {
      text("归 羽 台", 640, 42, 30, gold, "center", true);
      text(
        w2.waveDelay > 0 ? "下一波   " + Math.ceil(w2.waveDelay) + " 秒" : (w2.phase ? "镇守双煞   " : "山中守兽   ") + w2.kills + " / " + (w2.phase ? 7 : 5),
        640,
        81,
        20
      );
    }
    if (w2.noteTime > 0) {
      fade(354, 107, 572, 43, ["#03152000", "#031520ca", "#03152000"]);
      text(w2.notice, 640, 128, 20, white);
    }
    text(
      "试炼  " + Math.floor(w2.elapsed / 60) + "′" + String(Math.floor(w2.elapsed) % 60).padStart(2, "0") + "″",
      962,
      52,
      19,
      gold
    );
    icon(11, 1101, 84, 34);
    text("行囊 B", 1101, 139, 17);
    if (w2.bag.length) {
      oval(1130, 57, 14, "#b8432b");
      text(w2.bag.length, 1130, 57, 15);
    }
    oval(1210, 91, 31, "#03151da6", gold, 2);
    rect(1200, 79, 6, 24, gold);
    rect(1214, 79, 6, 24, gold);
    oval(158, 565, 100, "#06182373", "#ffdc977e", 2);
    oval(158, 565, 82, "#02202f33", "#dfc38898", 1);
    for (let i = 0; i < 4; i++)
      gem(
        158 + 91 * Math.cos(i * pi / 2),
        565 + 91 * Math.sin(i * pi / 2),
        6
      );
    const u = w2.direction;
    oval(158 + u.x * 58, 565 + u.y * 58, 39, "#183943bd", gold, 2);
    oval(158 + u.x * 58, 565 + u.y * 58, 30, "#c9f1ea4b", jade);
    text("W A S D", 158, 687, 19, "#e8e4d7");
    controls.forEach(([x, y, r], k) => {
      icon([...job.icons, 15, 10, 5][k], x, y, r - 5, k === 0 ? gold : "#bfcfc7");
      const cd = w2.cd[k] || 0;
      if (cd > 0) {
        oval(x, y, r - 3, "#051220b9");
        text(cd.toFixed(1), x, y - 6, 26);
      }
      const label = [...job.skills, "闪避", "丹药×" + w2.pots, "切换"][k];
      fade(x - r - 6, y + r * 0.54 - 14, r * 2 + 12, 29, [
        "#06152000",
        "#061520df",
        "#06152000"
      ]);
      text(
        label + " " + ["J", "K", "L", "空格", "Q", "E"][k],
        x,
        y + r * 0.54,
        k === 0 ? 23 : 19,
        white
      );
    });
  }

  // src/main.ts
  var mini = typeof wx !== "undefined";
  var canvas = mini ? wx.createCanvas() : document.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  init(ctx);
  var sx = 1;
  var ox = 0;
  var oy = 0;
  var loaded = 0;
  var error = "";
  var ready = false;
  function fit() {
    let width, height, pixelRatio;
    if (mini) {
      const sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      width = sys.windowWidth;
      height = sys.windowHeight;
      pixelRatio = sys.pixelRatio;
    } else {
      width = innerWidth;
      height = innerHeight;
      pixelRatio = devicePixelRatio;
    }
    sx = Math.min(width / 1280, height / 720);
    ox = (width - 1280 * sx) / 2;
    oy = (height - 720 * sx) / 2;
    const dpr = Math.min(pixelRatio, 1.7 / sx);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr * sx, 0, 0, dpr * sx, dpr * ox, dpr * oy);
  }
  fit();
  var muted = false;
  var sound = /* @__PURE__ */ new Map();
  function play(id) {
    var _a;
    if (muted) return;
    try {
      let a = sound.get(id);
      if (!a) {
        a = mini ? wx.createInnerAudioContext() : new Audio();
        if (!a) return;
        a.src = "assets/audio/" + id + ".wav";
        a.volume = id === "hurt" ? 0.34 : 0.24;
        sound.set(id, a);
      }
      if (!mini) a.currentTime = 0;
      (_a = a.play()) == null ? void 0 : _a.catch(() => {
      });
    } catch {
    }
  }
  var list = Object.keys(paths);
  for (const id of list) {
    const im = mini ? wx.createImage() : new Image();
    pics[id] = im;
    im.onload = () => {
      loaded++;
      ready = loaded === list.length;
    };
    im.onerror = () => {
      error = "资源读取失败  " + paths[id];
    };
    im.src = paths[id];
  }
  var mode = "menu";
  var choice = 0;
  var w;
  var n = 0;
  var page = 0;
  var stick = -1;
  var attack = -1;
  var ux = 0;
  var uy = 0;
  var keys = /* @__PURE__ */ new Set();
  function switchTo(v) {
    keys.clear();
    stick = attack = -1;
    ux = uy = 0;
    if (w) {
      w.held = false;
      w.direction = { x: 0, y: 0 };
      w.queueTime = 0;
    }
    mode = v;
  }
  function start() {
    play("magic");
    w = new Room(choice, Date.now(), w);
    switchTo("battle");
  }
  function bag() {
    page = Math.max(0, Math.floor((w.bag.length - 1) / 14));
    n = Math.max(0, w.bag.length - 1);
    switchTo("bag");
  }
  function down(id, px, py) {
    if (!ready) return;
    const x = (px - ox) / sx, y = (py - oy) / sx;
    const inside = (a, b, width, h) => x >= a && x <= a + width && y >= b && y <= b + h;
    if (mode === "menu") {
      if (inside(745, 110, 464, 165)) {
        choice = Math.floor((x - 745) / 116) % 4;
        play("magic");
      }
      if (inside(790, 553, 376, 118)) start();
    } else if (mode === "end") {
      if (inside(370, 470, 250, 100)) switchTo("menu");
      else if (inside(660, 470, 260, 100)) start();
    } else if (mode === "pause") {
      if (inside(815, 155, 147, 82)) muted = !muted;
      else if (inside(660, 453, 264, 95)) switchTo("battle");
      else if (inside(359, 453, 254, 95)) switchTo("menu");
    } else if (mode === "bag") {
      if (inside(976, 57, 207, 82)) switchTo("battle");
      else if (inside(964, 516, 205, 98)) {
        w.equip(n);
        n = Math.max(0, Math.min(n, w.bag.length - 1));
        page = Math.floor(n / 14);
      } else if (inside(487, 217, 672, 204)) {
        const k = Math.floor((x - 487) / 96) + Math.floor((y - 217) / 102) * 7 + page * 14;
        if (w.bag[k]) n = k;
      } else if (inside(886, 153, 269, 64) && w.bag.length > 14) {
        page = Math.max(
          0,
          Math.min(
            page + (x < 1020 ? -1 : 1),
            Math.floor((w.bag.length - 1) / 14)
          )
        );
        n = page * 14;
      }
    } else {
      if (inside(1046, 27, 112, 137)) {
        bag();
        return;
      }
      if (inside(1165, 41, 95, 105)) {
        switchTo("pause");
        return;
      }
      if (x < 351 && y > 379 && stick < 0) {
        stick = id;
        drag(id, px, py);
        return;
      }
      const k = controls.findIndex(
        ([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + 9
      );
      if (k >= 0) {
        w.press(k);
        if (k === 0) attack = id;
        return;
      }
      const z = cam(w.p);
      const a = w.enemies.find(
        (a2) => Math.hypot((a2.x - z.x) * zoom - x, (a2.y * 0.6 - z.y - 52) * zoom - y) < (a2.i === 7 ? 105 : 67)
      );
      if (a) w.lock = a;
    }
  }
  function drag(id, x, y) {
    if (id !== stick) return;
    ux = (x - ox) / sx - 158;
    uy = (y - oy) / sx - 565;
    if (Math.hypot(ux, uy) < 11) ux = uy = 0;
  }
  function up(id) {
    if (id === stick) {
      stick = -1;
      ux = uy = 0;
    }
    if (id === attack) attack = -1;
  }
  function hide() {
    if (mode === "battle") switchTo("pause");
  }
  if (mini) {
    const touches = (fn) => (e) => {
      for (const t of e.changedTouches) fn(t.identifier, t.clientX, t.clientY);
    };
    wx.onTouchStart(touches(down));
    wx.onTouchMove(touches(drag));
    wx.onTouchEnd(touches(up));
    wx.onTouchCancel(touches(up));
    wx.onHide(hide);
    if (wx.onWindowResize) wx.onWindowResize(fit);
  } else {
    addEventListener("resize", fit);
    addEventListener("blur", hide);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hide();
    });
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      down(e.pointerId, e.clientX, e.clientY);
    };
    canvas.onpointermove = (e) => drag(e.pointerId, e.clientX, e.clientY);
    canvas.onpointerup = canvas.onpointercancel = (e) => up(e.pointerId);
    addEventListener("keyup", (e) => keys.delete(e.code));
    addEventListener("keydown", (e) => {
      if (!ready || e.repeat) return;
      const k = e.code;
      if (["Space", "Tab", "ArrowDown", "ArrowUp"].includes(k))
        e.preventDefault();
      if (mode === "menu") {
        if (/^Digit[1-4]$/.test(k)) choice = +k.slice(-1) - 1;
        if (k === "Enter") start();
      } else if (mode === "battle") {
        keys.add(k);
        if (k === "KeyB") bag();
        else if (k === "Escape") switchTo("pause");
        else {
          const j = [
            "KeyJ",
            "KeyK",
            "KeyL",
            "Space",
            "KeyQ",
            "KeyE",
            "Tab"
          ].indexOf(k);
          if (j >= 0) w.press(Math.min(j, 5));
        }
      } else if (mode === "end") {
        if (k === "Enter") start();
        if (k === "Escape") switchTo("menu");
      } else if (k === "Escape" || k === "KeyB") switchTo("battle");
    });
  }
  var last = 0;
  var debt = 0;
  var time = 0;
  function next(now) {
    const elapsed = Math.max(0, Math.min(0.1, (now - last) / 1e3));
    last = now;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1280, 720);
    ctx.clip();
    if (!ready) {
      rect(0, 0, 1280, 720, "#0c2330");
      text(error || "云 开 见 山", 640, 325, 32, gold, "center", true);
      bar(440, 395, 400, 5, loaded / list.length, jade);
    } else if (mode === "menu") {
      time += elapsed;
      menu(choice, time);
    } else {
      if (mode === "battle") {
        time += elapsed;
        const on = (a, b) => +(keys.has(a) || keys.has(b));
        w.direction = unit(
          ux + on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"),
          uy + on("KeyS", "ArrowDown") - on("KeyW", "ArrowUp")
        );
        w.held = keys.has("KeyJ") || attack >= 0;
        debt += elapsed;
        while (debt >= tick) {
          const pose = w.p.pose, hp = w.p.hp;
          w.step();
          debt -= tick;
          if (w.p.hp < hp) play("hurt");
          else if (w.p.pose > pose) play(w.job === 0 ? "sfx" : "magic");
        }
        if (!w.active) switchTo("end");
      }
      arena(w, time);
      if (mode === "bag") inventory(w, n, page);
      if (mode === "end") result(w);
      if (mode === "pause") {
        rect(0, 0, 1280, 720, "#031521ac");
        frame(298, 137, 684, 446, "#0c2431f7");
        button(819, 175, 131, 55, muted ? "静音" : "有声");
        text("试 炼 暂 停", 640, 207, 40, gold, "center", true);
        text("移动  WASD    ·    普攻  J    ·    招式  K / L", 640, 289, 23);
        text("闪避  空格    ·    丹药  Q    ·    切换目标  E", 640, 340, 23);
        text("重选将重新开始本轮，保留本次已拾取装备", 640, 403, 19, jade);
        button(364, 468, 242, 65, "重选职业");
        button(674, 468, 242, 65, "继续试炼", true);
      }
    }
    ctx.restore();
    requestAnimationFrame(next);
  }
  requestAnimationFrame(next);
})();
