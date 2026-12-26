import {
  c,
  pics,
  text,
  rect,
  fade,
  frame,
  bar,
  gem,
  path,
  icon,
  portrait,
  oval,
  white,
  gold,
  jade,
  pi,
  sprite,
  full,
} from "./paint.ts";
import { jobs } from "./data.ts";
import { type Room, type Actor } from "./room.ts";
import { colors, names } from "./loot.ts";
import { clamp, pillars, chest, dist, type Pt } from "./ground.ts";
export const controls = [
  [1161, 600, 74],
  [996, 632, 53],
  [1046, 495, 54],
  [1186, 420, 48],
  [864, 636, 42],
  [901, 506, 38],
];
export const zoom = 1.16;
export const cam = (p: Pt) => ({
  x: clamp(
    p.x - 640 / zoom,
    Math.min(0, p.x - 286),
    1920 - 1280 / zoom + Math.max(0, p.x - 1590),
  ),
  y: clamp(
    p.y * 0.6 - 390 / zoom,
    Math.min(0, p.y * 0.6 - 244),
    1080 - 720 / zoom + Math.max(0, p.y * 0.6 - 856),
  ),
});
function segment(a: Pt, b: Pt, color: string, width: number) {
  c.save();
  c.scale(1, 0.6);
  c.lineCap = "round";
  path(
    [
      [a.x, a.y],
      [b.x, b.y],
    ],
    color,
    width,
  );
  c.restore();
}
function ring(a: Pt, r: number, col: string, fill = "#0000", width = 2) {
  oval(a.x, a.y * 0.6, r, fill, col, width, r * 0.6);
}
function warn(a: Actor) {
  const s = a.cast;
  if (!s) return;
  const k = 1 - s.t / s.total;
  if (s.kind === "line" || s.kind === "rush") {
    segment(s.from, s.to, "#ffb18bd9", s.r * 2 + 4);
    segment(s.from, s.to, "#b7311eef", s.r * 2);
    segment(s.from, s.to, "#ff7b4555", s.r * 2 * (1 - k));
    segment(s.from, s.to, "#ffd595", 2);
  } else {
    ring(s.to, s.r, "#ffb17a", "#b6131980", 3);
    ring(s.to, k * s.r, "#fff6bb", "#ff4e204d");
    if (s.kind === "sky") ring(s.to, s.r - 9, "#ff7056");
  }
}
function actor(w: Room, a: Actor, t: number) {
  const x = a.x,
    y = a.y * 0.6,
    i = a.i,
    p = w.p;
  const stride = Math.sin(t * 16),
    lift = a.air > 0 ? Math.sin((a.air / 0.38) * pi) * 51 : 0;
  const b =
    y +
    6 -
    lift -
    (a.moving ? Math.abs(stride) * 6 : Math.sin(t * 3 + i) * 1.5);
  oval(x, y, a.r + 9, "#02151a70", "", 0, (a.r + 9) * 0.39);
  if (a === p) ring(a, 35, jade, "#62f2dc22");
  if (w.target === a) {
    ring(a, a.r + 11, "#ffb266", "#ff582015");
    ring(a, a.r + 15, "#ffdf9a75");
  }
  c.save();
  if (a.flash > 0) c.globalAlpha = 0.6;
  if (a === p) {
    const u = w.swing;
    if (!w.job) {
      const f =
        !p.hp || p.stun > 0
          ? 8
          : w.blink > 0
            ? 7
            : u
              ? u.k === 2
                ? 6
                : 3
              : p.pose > 0
                ? p.pose > 0.12
                  ? 4
                  : 5
                : p.moving
                  ? stride > 0
                    ? 1
                    : 2
                  : 0;
      sprite("hero", f, x, b, f === 0 ? 122 : 128, p.face);
    } else if (
      !p.hp ||
      p.stun > 0 ||
      w.blink > 0 ||
      (p.moving && !u && p.pose <= 0 && stride > 0)
    ) {
      sprite(
        "steps",
        (w.job - 1) * 3 + (!p.hp || p.stun > 0 ? 2 : w.blink > 0 ? 1 : 0),
        x,
        b,
        124,
        p.face,
      );
    } else if (!p.moving && !u && p.pose <= 0 && w.blink <= 0) {
      c.save();
      c.translate(x, b);
      if (a.face > 0) c.scale(-1, 1);
      full(w.job, 0, 0, 118);
      c.restore();
    } else
      sprite(
        "casts",
        (w.job - 1) * 3 + (u || p.pose > 0 ? (w.last === 0 ? 1 : 2) : 0),
        x,
        b,
        128,
        p.face,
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
      a.face,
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
      true,
    );
  if (a.cast && i >= 5)
    text(
      a.cast.kind === "rush"
        ? "裂 山"
        : a.cast.kind === "sky"
          ? "落 雷"
          : "震 击",
      x,
      y - 58,
      23,
      "#ffe178",
      "center",
      true,
    );
}
export function arena(w: Room, t: number) {
  const p = w.p,
    z = cam(p),
    job = jobs[w.job];
  if (
    z.x < 0 ||
    z.y < 0 ||
    z.x > 1920 - 1280 / zoom ||
    z.y > 1080 - 720 / zoom
  ) {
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
    fade(0, 1000, 1920, 160, ["#061b2700", "#061b27ff", "#061b2700"], true);
  if (w.field) {
    ring(w.field, 175, gold, "#e894285e", 3);
    for (let i = 0; i < 8; i++)
      gem(
        w.field.x + Math.cos((i * pi) / 4 + t) * 157,
        w.field.y * 0.6 + Math.sin((i * pi) / 4 + t) * 96,
        8,
      );
  }
  for (const a of w.enemies) warn(a);
  for (const d of w.drops) {
    const col = colors[d.g.q];
    fade(d.x - 6, d.y * 0.6 - 130, 12, 126, [col + "00", col], true);
    icon(d.g.slot, d.x, d.y * 0.6 - 15, 19, col);
    text(d.g.name, d.x, d.y * 0.6 + 21, 17, col);
  }
  if (!w.chest) {
    sprite("props", 4, chest.x, chest.y * 0.6, 110);
    text("遗 匣", chest.x, chest.y * 0.6 - 96, 19, gold);
  }
  const list = [...w.allies, ...w.enemies, ...pillars].sort(
    (a, b) => a.y - b.y,
  );
  for (const a of list) {
    if ("hp" in a) actor(w, a as Actor, t);
    else {
      c.save();
      if (Math.abs(a.x - p.x) < 89 && a.y > p.y && a.y - p.y < 342)
        c.globalAlpha = 0.38;
      oval(a.x, a.y * 0.6, 61, "#00131b66", "", 0, 28);
      sprite("props", 3, a.x, a.y * 0.6 + 28, 222);
      c.restore();
    }
  }
  for (const f of w.fx) {
    const k = 1 - f.time / f.total,
      x = f.x,
      y = f.y * 0.6;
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
        true,
      );
    if (f.type === "ring") {
      ring(f, f.r * (0.4 + k * 0.6), f.color, f.color + "25", 5);
      ring(f, f.r * (0.3 + k * 0.6), "#fffce7");
    }
    if (f.type === "death")
      sprite("atk", f.r + 1, x, y + 14 * k, f.r === 7 ? 176 : 96);
    if (f.type === "ray") {
      const a = { x, y: f.y - 87 },
        b = { x: f.end.x, y: f.end.y - 84 };
      segment(a, b, f.color + "77", 21);
      segment(a, b, f.color, 7);
      segment(a, b, white, 2);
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
          f.r > 150 ? 4.7 : 1.48,
        );
        c.stroke();
      }
    }
    if (f.type === "spark")
      for (let j = 0; j < 9; j++) {
        const a = (pi * 2 * j) / 9,
          b = f.r * k;
        path(
          [
            [x + b * Math.cos(a), y - 41 + b * Math.sin(a)],
            [x + 1.4 * b * Math.cos(a), y - 41 + 1.4 * b * Math.sin(a)],
          ],
          f.color,
          3,
        );
      }
    c.restore();
  }
  c.restore();
  // Navigation marker is tied to the selected enemy, independent of the attack radius.
  const target = w.target;
  if (target) {
    const x = (target.x - z.x) * zoom,
      y = (target.y * 0.6 - z.y) * zoom;
    if (x < 85 || x > 1190 || y < 110 || y > 663 || (x > 885 && y > 430)) {
      const u = clamp(x, 127, 1140),
        v = clamp(y, 182, 367);
      c.save();
      c.translate(u, v);
      c.rotate(Math.atan2(y - v, x - u));
      path(
        [
          [-10, -10],
          [12, 0],
          [-10, 10],
          [-5, 0],
        ],
        gold,
        2,
        "#962f19",
      );
      c.restore();
      text(names[target.i], u, v + 26, 17, gold);
    }
  }
  fade(0, 0, 1280, 165, ["#031520ca", "#07192400"], true);
  fade(0, 583, 1280, 137, ["#03152000", "#07192490"], true);
  portrait(w.job, 82, 74, 45, true);
  text(job.name, 145, 43, 26, white, "left", true);
  text("炼气", 216, 45, 17, gold, "left");
  bar(143, 66, 235, 17, p.hp / p.max, "#a52621");
  text(p.hp + " / " + p.max, 262, 74, 16);
  if (p.shield) bar(144, 86, 232, 5, p.shield / 130, jade);
  text("灵石  " + w.gold + "    灵材  " + w.mat, 144, 108, 17, gold, "left");
  if (w.mate) {
    const a = w.mate;
    text(
      (a.i === -2 ? "护卫" : "莲灵") + (a.hp ? "  " + a.hp : "  阵亡"),
      48,
      151,
      18,
      jade,
      "left",
    );
    bar(157, 146, 153, 9, a.hp / a.max, "#279c80");
    if (a.shield) bar(157, 158, 153, 4, a.shield / 130, jade);
  }
  if (w.phase === 2 && target) {
    text(
      "穷  奇    ·    " +
        (target.hp / target.max < 0.2
          ? "狂暴"
          : target.hp / target.max <= 0.5
            ? "雷劫"
            : "裂山"),
      640,
      39,
      26,
      gold,
      "center",
      true,
    );
    bar(428, 65, 424, 13, target.hp / target.max, "#bb3223");
    text(target.hp + " / " + target.max, 640, 72, 16);
  } else {
    text("归 羽 台", 640, 42, 30, gold, "center", true);
    text(
      w.waveDelay > 0
        ? "下一波   " + Math.ceil(w.waveDelay) + " 秒"
        : (w.phase ? "镇守双煞   " : "山中守兽   ") +
            w.kills +
            " / " +
            (w.phase ? 7 : 5),
      640,
      81,
      20,
    );
  }
  if (w.noteTime > 0) {
    fade(354, 107, 572, 43, ["#03152000", "#031520ca", "#03152000"]);
    text(w.notice, 640, 128, 20, white);
  }
  text(
    "试炼  " +
      Math.floor(w.elapsed / 60) +
      "′" +
      String(Math.floor(w.elapsed) % 60).padStart(2, "0") +
      "″",
    962,
    52,
    19,
    gold,
  );
  icon(11, 1101, 84, 34);
  text("行囊 B", 1101, 139, 17);
  if (w.bag.length) {
    oval(1130, 57, 14, "#b8432b");
    text(w.bag.length, 1130, 57, 15);
  }
  oval(1210, 91, 31, "#03151da6", gold, 2);
  rect(1200, 79, 6, 24, gold);
  rect(1214, 79, 6, 24, gold);
  oval(158, 565, 100, "#06182373", "#ffdc977e", 2);
  oval(158, 565, 82, "#02202f33", "#dfc38898", 1);
  for (let i = 0; i < 4; i++)
    gem(
      158 + 91 * Math.cos((i * pi) / 2),
      565 + 91 * Math.sin((i * pi) / 2),
      6,
    );
  const u = w.direction;
  oval(158 + u.x * 58, 565 + u.y * 58, 39, "#183943bd", gold, 2);
  oval(158 + u.x * 58, 565 + u.y * 58, 30, "#c9f1ea4b", jade);
  text("W A S D", 158, 687, 19, "#e8e4d7");
  controls.forEach(([x, y, r], k) => {
    icon([...job.icons, 15, 10, 5][k], x, y, r - 5, k === 0 ? gold : "#bfcfc7");
    const cd = w.cd[k] || 0;
    if (cd > 0) {
      oval(x, y, r - 3, "#051220b9");
      text(cd.toFixed(1), x, y - 6, 26);
    }
    const label = [...job.skills, "闪避", "丹药×" + w.pots, "切换"][k];
    fade(x - r - 6, y + r * 0.54 - 14, r * 2 + 12, 29, [
      "#06152000",
      "#061520df",
      "#06152000",
    ]);
    text(
      label + " " + ["J", "K", "L", "空格", "Q", "E"][k],
      x,
      y + r * 0.54,
      k === 0 ? 23 : 19,
      white,
    );
  });
}
