export type Pt = { x: number; y: number };
export type Body = Pt & { r: number };
export const pillars = [
  { x: 757, y: 790, r: 55 },
  { x: 1163, y: 1020, r: 55 },
];
export const chest = { x: 1560, y: 420 };
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b));
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const plus = (a: Pt, u: Pt, k: number) => ({
  x: a.x + u.x * k,
  y: a.y + u.y * k,
});
export function unit(x: number, y: number) {
  let n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n };
}
export const dir = (a: Pt, b: Pt) => unit(b.x - a.x, b.y - a.y);
export function segment(a: Pt, b: Pt, p: Pt) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  return dist(
    p,
    plus(
      a,
      { x: dx, y: dy },
      clamp(
        ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
        0,
        1,
      ),
    ),
  );
}
export function terrain(pillars: Body[],bounds={left:155,right:1765,minY:268,maxY:1582}){
const clear = (a: Pt, b: Pt, r = 0) =>
  pillars.every((p) => segment(a, b, p) >= p.r + r - 0.001);
function valid(a: Pt, r: number) {
  return (
    a.x >= bounds.left + r &&
    a.x <= bounds.right - r &&
    a.y >= bounds.minY + r &&
    a.y <= bounds.maxY - r &&
    clear(a, a, r)
  );
}
// Fixed short substeps also cover displacement from attacks.
function move(a: Body, u: Pt, amount: number, slide = true) {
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
const graphs = new Map<number, { pts: Pt[]; edges: number[][] }>();
function graph(r: number) {
  if (!graphs.has(r)) {
    const pts = pillars.flatMap((p) =>
      Array.from({ length: 12 }, (_, i) =>
        plus(
          p,
          { x: Math.cos((i * Math.PI) / 6), y: Math.sin((i * Math.PI) / 6) },
          (p.r + r) * 1.05 + 3,
        ),
      ),
    );
    const edges = pts.map((p) =>
      pts.map((q, i) => (clear(p, q, r) ? i : -1)).filter((i) => i >= 0),
    );
    graphs.set(r, { pts, edges });
  }
  return graphs.get(r)!;
}
function seek(a: Body, b: Pt) {
  if (clear(a, b, a.r)) return dir(a, b);
  const { pts, edges } = graph(a.r);
  const goal = { ...b };
  for (const p of pillars)
    if (dist(p, goal) < p.r + a.r)
      Object.assign(goal, plus(p, dir(p, goal), p.r + a.r + 1));
  const cost = pts.map((p) => (clear(p, goal, a.r) ? dist(p, goal) : Infinity)),
    seen = new Set<number>();
  let best = Infinity,
    way = goal;
  for (;;) {
    let j = -1,
      m = best;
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
return {clear,move,seek,valid,pillars,bounds}
}
export const standard=terrain(pillars)
export const {clear,move,seek,valid}=standard
