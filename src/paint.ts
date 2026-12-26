import { paths } from "./assets.ts";
export const pics = {} as Record<keyof typeof paths, HTMLImageElement>;
export let c: CanvasRenderingContext2D;
export const gold = "#efcf90",
  white = "#fff6df",
  jade = "#8ef4dc",
  ink = "#0b1b26",
  pi = Math.PI;
export function init(ctx: CanvasRenderingContext2D) {
  c = ctx;
}
export function text(
  s: string | number,
  x: number,
  y: number,
  n = 21,
  col = white,
  align: CanvasTextAlign = "center",
  serif = false,
) {
  c.save();
  c.fillStyle = col;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.font =
    (serif ? "bold " : "500 ") +
    n +
    "px " +
    (serif ? "KaiTi, STKaiti, SimSun, serif" : '"Microsoft YaHei",sans-serif');
  c.shadowColor = "#000d";
  c.shadowBlur = 4;
  c.shadowOffsetY = 1;
  c.fillText(String(s), x, y);
  c.restore();
}
export function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
export function fade(
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[],
  vertical = false,
) {
  const g = c.createLinearGradient(
    x,
    y,
    x + (vertical ? 0 : w),
    y + (vertical ? h : 0),
  );
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  rect(x, y, w, h, g);
}
export function oval(
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = "",
  line = 1,
  ry = r,
) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, pi * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = line;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
export function path(points: number[][], color: string, lw = 2, fill = "") {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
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
export function frame(
  x: number,
  y: number,
  w: number,
  h: number,
  bg = ink,
  col = "#ac905e",
  a = 10,
) {
  path(
    [
      [x + a, y],
      [x + w - a, y],
      [x + w, y + a],
      [x + w, y + h - a],
      [x + w - a, y + h],
      [x + a, y + h],
      [x, y + h - a],
      [x, y + a],
    ],
    col,
    1.4,
    bg,
  );
}
export function gem(x: number, y: number, r = 5, color = gold) {
  path(
    [
      [x - r, y],
      [x, y - r],
      [x + r, y],
      [x, y + r],
    ],
    color,
    1,
    color,
  );
}
export function rule(x: number, y: number, w: number) {
  fade(x, y, w, 1, ["#ddb56b00", gold, "#ddb56b00"]);
  gem(x + w * 0.5, y);
}
export function button(
  x: number,
  y: number,
  w: number,
  h: number,
  s: string,
  prime = false,
) {
  frame(x, y, w, h, prime ? "#803324" : "#0d2b37", gold, 12);
  frame(
    x + 4,
    y + 4,
    w - 8,
    h - 8,
    prime ? "#a1432a" : "#143a46",
    "#d3ac6877",
    9,
  );
  gem(x + 19, y + h / 2, 4);
  gem(x + w - 19, y + h / 2, 4);
  text(s, x + w / 2, y + h / 2, prime ? 29 : 23, white, "center", true);
}
export function icon(i: number, x: number, y: number, r: number, col = gold) {
  oval(x, y, r + 3, "#102632", col, 1.6);
  c.save();
  oval(x, y, r, "#071323");
  c.clip();
  c.drawImage(
    pics.icons,
    (i % 4) * 200,
    Math.floor(i / 4) * 200,
    200,
    200,
    x - r,
    y - r,
    2 * r,
    2 * r,
  );
  c.restore();
}
export function portrait(
  i: number,
  x: number,
  y: number,
  r: number,
  sel = false,
) {
  const [sx, sy, n] = [
    [300, 0, 425],
    [91, 0, 316],
    [622, 0, 301],
    [1180, 0, 322],
  ][i];
  oval(x, y, r + 5, "#162733", sel ? gold : "#988460", sel ? 3 : 1);
  c.save();
  oval(x, y, r, sel ? "#967957" : "#34505b");
  c.clip();
  const ratio = i ? 1 : 810 / 1024;
  c.drawImage(
    i ? pics.team : pics.main,
    sx * ratio,
    sy * ratio,
    n * ratio,
    n * ratio,
    x - r,
    y - r,
    2 * r,
    2 * r,
  );
  c.restore();
  if (sel) {
    gem(x, y + r + 5, 7);
    gem(x, y - r - 5, 6);
  }
}
export function full(i: number, x: number, bottom: number, h: number) {
  const [sx, w] = [
      [0, 810],
      [0, 540],
      [550, 551],
      [1116, 556],
    ][i],
    im = i ? pics.team : pics.main;
  const wid = (w * h) / im.height;
  c.drawImage(im, sx, 0, w, im.height, x - wid / 2, bottom - h, wid, h);
}
export function bar(
  x: number,
  y: number,
  w: number,
  h: number,
  v: number,
  col: string,
) {
  rect(x - 1, y - 1, w + 2, h + 2, "#ae986e");
  rect(x, y, w, h, "#201e27");
  if (v > 0) fade(x, y, w * Math.min(1, v), h, [col, "#ffffffaa", col], true);
}
type Sheet = "units" | "atk" | "hero" | "casts" | "props" | "steps";
const grids: Record<Sheet, number[][]> = {
  units: [
    [0, 424, 835, 1254],
    [0, 380, 766, 1209],
  ],
  atk: [
    [0, 407, 826, 1254],
    [0, 395, 796, 1210],
  ],
  hero: [
    [0, 394, 833, 1254],
    [0, 406, 819, 1215],
  ],
  casts: [
    [0, 383, 839, 1254],
    [0, 394, 820, 1244],
  ],
  steps: [
    [0, 397, 841, 1254],
    [0, 418, 826, 1254],
  ],
  props: [
    [0, 510, 1024, 1536],
    [0, 497, 1024],
  ],
};
export function sprite(
  key: Sheet,
  i: number,
  x: number,
  y: number,
  w: number,
  face = -1,
) {
  const [xs, ys] = grids[key],
    col = i % 3,
    row = Math.floor(i / 3);
  let a = xs[col],
    b = ys[row],
    sw = xs[col + 1] - a,
    sh = ys[row + 1] - b;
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
    -w / 2,
    (-w * sh) / sw,
    w,
    (w * sh) / sw,
  );
  c.restore();
}
