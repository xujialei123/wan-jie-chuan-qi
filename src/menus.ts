import {
  c,
  pics,
  text,
  rect,
  fade,
  frame,
  bar,
  gem,
  rule,
  icon,
  portrait,
  full,
  button,
  oval,
  white,
  gold,
  jade,
} from "./paint.ts";
import { jobs } from "./data.ts";
import { type Room } from "./room.ts";
import {
  labels,
  slots,
  colors,
  quality,
  traits,
  desc,
  line,
  stats,
  type Key,
} from "./loot.ts";
export function menu(j: number, t: number) {
  const job = jobs[j];
  c.drawImage(pics.bg, 0, 0, 1280, 720);
  fade(0, 0, 1280, 720, [
    "#061e2988",
    "#09243100",
    "#0a1e2d33",
    "#071c2bfa",
    "#061926ee",
  ]);
  fade(0, 470, 1280, 250, ["#04182500", "#041825df"], true);
  for (let i = 0; i < 34; i++) {
    const y = (i * 113 + 23 * t) % 760;
    oval(
      (i * 73 + Math.sin(y * 0.009 + i) * 65 + 1400) % 1280,
      y,
      1 + (i % 3),
      "#fff1a3ae",
    );
  }
  full(j, 470, 698, 675);
  [..."万界传奇"].forEach((ch, i) =>
    text(
      ch,
      109,
      120 + i * 73,
      80,
      i === 2 ? "#ffda88" : white,
      "center",
      true,
    ),
  );
  frame(82, 425, 52, 126, "#872d20cc", "#ffde97", 5);
  [..."归羽台"].forEach((ch, i) =>
    text(ch, 108, 449 + i * 37, 26, white, "center", true),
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
export function inventory(w: Room, n: number, page: number) {
  rect(0, 0, 1280, 720, "#030e16bc");
  frame(62, 36, 1156, 648, "#0a1b28fa");
  frame(70, 44, 1140, 632, "#0c2330", "#93754c", 15);
  const job = jobs[w.job];
  text("行 囊", 122, 98, 38, gold, "left", true);
  text("灵石  " + w.gold + "     灵材  " + w.mat, 298, 100, 20, white, "left");
  button(989, 68, 181, 58, "返回  B");
  rule(87, 144, 1100);
  fade(450, 165, 1, 478, ["#edd59900", gold, "#edd59900"], true);
  portrait(w.job, 164, 215, 42, true);
  text(job.name, 236, 202, 33, white, "left", true);
  text("气血  " + w.p.hp + " / " + w.p.max, 236, 242, 19, jade, "left");
  const g = w.bag[n],
    cur = g ? w.gear[g.slot] : null;
  const s = w.s,
    after = g
      ? stats(
          w.job,
          w.gear.map((v, i) => (i === g.slot ? g : v)),
        )
      : s;
  (Object.keys(labels) as Key[]).forEach((k, i) => {
    const x = 105 + (i % 2) * 170,
      y = 302 + Math.floor(i / 2) * 32,
      d = +(after[k] - s[k]).toFixed(1);
    text(labels[k], x, y, 16, "#a4bac4", "left");
    text(+s[k].toFixed(1) + (i < 3 ? "" : "%"), x + 76, y, 17, white, "left");
    if (d)
      text(
        (d > 0 ? "+" : "") + d,
        x + 121,
        y,
        15,
        d > 0 ? jade : "#ff9283",
        "left",
      );
  });
  w.gear.forEach((a, i) => {
    const x = 134 + (i % 5) * 65,
      y = 523 + Math.floor(i / 5) * 80;
    c.save();
    if (!a) c.globalAlpha = 0.29;
    icon(i, x, y, 23, a ? colors[a.q] : gold);
    c.restore();
    text(slots[i], x, y + 39, 15, a ? colors[a.q] : "#8497a2");
  });
  text("随身装备   " + w.bag.length, 492, 190, 25, gold, "left", true);
  w.bag.slice(page * 14, page * 14 + 14).forEach((v, i) => {
    const x = 535 + (i % 7) * 96,
      y = 260 + Math.floor(i / 7) * 100;
    if (n === i + page * 14) frame(x - 44, y - 39, 88, 103, "#25505a", gold);
    icon(v.slot, x, y, 30, colors[v.q]);
    text(v.name, x, y + 47, 17, colors[v.q]);
  });
  if (!w.bag.length)
    text("靠近掉落装备拾取，或去东北角寻找遗匣", 825, 310, 22, "#bbd2d7");
  if (w.bag.length > 14) {
    button(895, 162, 112, 48, "上页");
    button(1030, 162, 112, 48, "下页");
  }
  rule(478, 439, 700);
  if (g) {
    text(
      quality[g.q] +
        " · " +
        g.name +
        "    " +
        slots[g.slot] +
        (g.affix >= 0 ? "    「" + traits[g.affix] + "」" : ""),
      496,
      478,
      25,
      colors[g.q],
      "left",
      true,
    );
    text(line(g.stat), 496, 523, 20, white, "left");
    if (g.affix >= 0) text(desc[g.affix], 496, 559, 19, jade, "left");
    text(
      "当前  " + (cur ? cur.name + "   " + line(cur.stat) : "未穿戴"),
      496,
      612,
      18,
      "#b4cbd3",
      "left",
    );
    button(974, 529, 180, 69, "穿 戴", true);
  }
}
export function result(w: Room) {
  rect(0, 0, 1280, 720, "#02121b9f");
  frame(299, 118, 682, 490, "#091f2cf7", gold, 26);
  text(
    w.win ? "日 羽 归 位" : "再 试 一 剑",
    640,
    200,
    52,
    gold,
    "center",
    true,
  );
  rule(375, 250, 530);
  text(
    "击败  " +
      w.kills +
      "     ·     诱撞  " +
      w.crashes +
      "     ·     用时  " +
      Math.round(w.elapsed) +
      " 秒",
    640,
    300,
    24,
  );
  text(
    w.win
      ? "穷奇吐出一枚铜羽。里面传来了失踪者的声音。"
      : "让石柱挡在冲锋路径上，看到雷圈及时闪避。",
    640,
    365,
    22,
    jade,
  );
  text("本次会话保留已拾取装备，可换职再战", 640, 411, 19, "#c1d5d9");
  button(371, 481, 240, 73, "重选职业");
  button(666, 481, 240, 73, "再次入山", true);
}
