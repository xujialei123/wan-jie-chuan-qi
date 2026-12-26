import { rng, roll, pools, names, extra, stats, item } from "../src/loot.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const rows = [
  "击杀数,种类,装备总件,凡品,中级,高级,极品,实测中级率%,理论中级率%,多装备击杀,击杀每分钟,实测中装每小时,期望极品分钟,实测极品分钟,95%首极品击杀数",
];
for (const n of [1000, 10000])
  for (let i = 0; i < 8; i++) {
    const r = rng(43950 + i),
      a = [0, 0, 0, 0];
    let multi = 0;
    for (let k = 0; k < n; k++) {
      const d = roll(i, r);
      if (d.gear.length > 1) multi++;
      for (const g of d.gear) a[g.q]++;
    }
    a.forEach((v, j) => {
      const p = pools[i][j + 2] / 100;
      assert.ok(Math.abs(v - n * p) <= 4 * Math.sqrt(n * p * (1 - p)) + 1e-8);
    });
    if (n === 10000) assert.ok(a[1] && multi);
    for (const speed of i < 5
      ? [6, 12, 24]
      : i === 7
        ? [0.2, 0.5, 1]
        : [1, 2, 4]) {
      const p = pools[i][5] / 100;
      rows.push(
        [
          n,
          names[i],
          a.reduce((x, y) => x + y),
          ...a,
          ((a[1] / n) * 100).toFixed(2),
          pools[i][3],
          multi,
          speed,
          ((a[1] * speed * 60) / n).toFixed(2),
          (1 / p / speed).toFixed(2),
          a[3] ? (n / a[3] / speed).toFixed(2) : "",
          Math.ceil(Math.log(0.05) / Math.log(1 - p)),
        ].join(","),
      );
    }
  }
fs.writeFileSync("验证/掉落模拟.csv", "\ufeff" + rows.join("\r\n"));
assert.equal(extra({ ...stats(0, []), atk: 40, cut: 2 }, 10000, 0.85), 26);
assert.equal(
  new Set(Array.from({ length: 20 }, (_, i) => item(1, i).name)).size,
  20,
);
console.log(
  "Loot OK",
  rows.filter((_, i) => i >= 26 && i <= 38 && i % 3 === 2),
);
