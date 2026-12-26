import {wornSets,grants} from './sets.ts'
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const slots = "武器 头冠 衣甲 项链 手镯 戒指 腰带 靴子 护符 法宝".split(
  " ",
);
export const quality = ["凡品", "中级", "高级", "极品", "神话"];
export const colors = ["#eee5d3", "#83daff", "#e79cff", "#ffcc5d", "#ff7179"];
export const mythNames="烬天戈 镇渊刃 晦明冠 望舒簪 归戈铠 拢月衣 照骨珠 雁回链 逐日镯 听潮环 破军戒 定魂戒 天枢带 衡天带 泽鳞履 越川靴 渡夜符 摄星符 碧落莲 司命印".split(" ")
export const labels = {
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
  heal: "治疗增效",
};
export type Stats = typeof zero;
const zero = {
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
  heal: 0,
};
export type Key = keyof Stats;
const bases: [string, Partial<Stats>, string, Partial<Stats>][] = [
  ["折风刃", { atk: 9 }, "裂玉锋", { atk: 5, pierce: 22 }],
  ["流光冠", { crit: 12 }, "明心簪", { heal: 24, cdr: 6 }],
  ["玄铁甲", { def: 17 }, "白虹衣", { max: 90 }],
  ["破军链", { pierce: 25 }, "引泉珠", { steal: 6 }],
  ["疾雨镯", { speed: 18 }, "逐星镯", { crit: 9, atk: 3 }],
  ["断岳戒", { cut: 1.2 }, "饮血戒", { steal: 7 }],
  ["松纹带", { max: 80 }, "伏虎带", { boss: 16 }],
  ["踏云靴", { stride: 16 }, "听潮靴", { cdr: 10 }],
  ["金乌符", { cut: 1.2 }, "长明符", { atk: 6, crit: 5 }],
  ["净世莲", { heal: 20, max: 40 }, "引雷印", { cdr: 14 }],
];
export const traits = ["开锋", "缚妖", "归元","剑魂","逐风","护心","照影","雷鸣","猎兽"];
export const desc = [
  "首击满血敌人增伤 25%",
  "对受控目标增伤 20%",
  "击杀时回复 3% 生命",
  "直击有 12% 几率追击，间隔 2 秒",
  "击败后移速提高 18%，持续 2 秒",
  "血量跌破 30% 时获得护盾，冷却 30 秒",
  "连续闪避两次伤害，下次直击必暴",
  "直击有 10% 几率电击邻敌，间隔 3 秒",
  "攻击兽类目标提高 12% 伤害",
];
export function item(q: number, id: number, affix = -1) {
  const slot = Math.floor(id / 2),
    b = bases[slot],
    stat: Partial<Stats> = {};
  const v = id % 2 ? b[3] : b[1];
  for (const k of Object.keys(v) as Key[])
    stat[k] = Math.round(v[k]! * [0.5, 1, 1.3, 1.6, 1.86][q] * 10) / 10;
  return { slot, q, id, stat, name: q===4?mythNames[id]:id % 2 ? b[2] : b[0], affix };
}
export type Gear = ReturnType<typeof item>;
export function stats(job: number, gear: (Gear | null)[]) {
  let s = {
    ...zero,
    max: [460, 365, 385, 385,535,380,395][job],
    atk: [43, 42, 37, 32,40,36,39][job],
    def: [19, 9, 13, 12,25,11,14][job],
    crit: 8,
  };
  for (const g of gear)
    if (g) for (const k of Object.keys(g.stat) as Key[]) s[k] += g.stat[k]!;
  const bonuses=grants(wornSets(gear))
  for(const key of Object.keys(bonuses) as Key[])s[key]+=bonuses[key]!
  for (const [k, v] of Object.entries({
    crit: 60,
    pierce: 60,
    cut: 3,
    steal: 12,
    cdr: 30,
    speed: 50,
  }))
    s[k as Key] = Math.min(v, s[k as Key]);
  return s;
}
export function line(s: Partial<Stats>) {
  return (Object.keys(s) as Key[])
    .map(
      (k) =>
        labels[k] +
        " +" +
        s[k] +
        (["max", "atk", "def"].includes(k) ? "" : "%"),
    )
    .join("   ");
}
export const names = [
  "焰狼",
  "铁豕",
  "雪鹤",
  "玉傀",
  "幽魂",
  "镇岳将",
  "青丘灵狐",
  "穷奇",
  "赤螯兵","鲛歌使","驮阙龟","远古蛟龙","九尾天狐","玄甲魔将","霜麒麟",
  "饕餮","相柳","幽冥鬼王",
];
export const pools = [
  [80, 30, 18, 6, 0, 0.1],
  [85, 30, 18, 7, 0, 0.1],
  [80, 35, 16, 8, 0, 0.1],
  [90, 45, 15, 10, 0, 0.15],
  [80, 40, 15, 9, 0, 0.15],
  [100, 100, 0, 55, 15, 1],
  [100, 100, 0, 50, 20, 1.5],
  [100, 100, 0, 100, 100, 8],
  [88,40,15,12,0,.2],[80,40,13,13,0,.2],[100,100,0,45,24,1.8],
  [100,100,0,100,100,12],[100,100,0,100,100,11],[100,100,0,100,100,15],[100,100,0,100,100,14],
  [100,100,0,100,100,14],[100,100,0,100,100,15],[100,100,0,100,100,18],
];
export const riskRates=[1,1,1.25,1.5,1.5,2]
export const ancients:Record<number,{resource:string,id:number,myth:number,lore:number,wisp:number}>={
 15:{resource:'tooth',id:4,myth:4,lore:0,wisp:0},
 16:{resource:'venom',id:14,myth:5,lore:0,wisp:0},
 17:{resource:'wick',id:16,myth:8,lore:9,wisp:6}
}
export const richPools=pools.map(row=>row.map((v,i)=>Math.min(100,v*riskRates[i])))
export function roll(i: number, rand: () => number,free=false) {
  const draws = (free?richPools:pools)[i].map((p) => rand() * 100 < p),
    gear: Gear[] = [];
  draws.slice(2).forEach((hit, q) => {
    if (hit)
      gear.push(
        item(q, Math.floor(rand() * 20), q >= 2 ? Math.floor(rand() * 9) : -1),
      );
  });
  return { gold: draws[0] ? i + 2 : 0, mat: +draws[1], gear };
}
export function damage(
  s: Stats,
  armor: number,
  mult: number,
  crit: boolean,
  boss: boolean,
) {
  return Math.round(
    ((s.atk * mult * 100) / (100 + armor * (1 - s.pierce / 100))) *
      (crit ? 1.6 : 1) *
      (boss ? 1 + s.boss / 100 : 1),
  );
}
export function extra(s: Stats, max: number, resist: number) {
  return Math.min(((max * s.cut) / 100) * (1 - resist), s.atk * 0.65);
}
