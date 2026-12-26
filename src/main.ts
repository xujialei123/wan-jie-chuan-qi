import { Room } from "./room.ts";
import { tick } from "./data.ts";
import { paths } from "./assets.ts";
import { menu, inventory, result } from "./menus.ts";
import { controls, arena, cam, zoom } from "./view.ts";
import {
  init,
  pics,
  rect,
  text,
  button,
  frame,
  bar,
  gold,
  white,
  jade,
} from "./paint.ts";
import { unit, dist } from "./ground.ts";
declare const wx: any;
const mini = typeof wx !== "undefined";
const canvas: HTMLCanvasElement = mini
  ? wx.createCanvas()
  : document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
init(ctx);
let sx = 1,
  ox = 0,
  oy = 0,
  loaded = 0,
  error = "",
  ready = false;
function fit() {
  let width: number, height: number, pixelRatio: number;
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
type Cue = "sfx" | "magic" | "hurt";
let muted = false;
const sound = new Map<Cue, HTMLAudioElement>();
function play(id: Cue) {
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
    a.play()?.catch(() => {});
  } catch {
    /* Audio is optional when system playback is unavailable. */
  }
}
const list = Object.keys(paths) as (keyof typeof paths)[];
for (const id of list) {
  const im: HTMLImageElement = mini ? wx.createImage() : new Image();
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
type Mode = "menu" | "battle" | "bag" | "pause" | "end";
let mode: Mode = "menu",
  choice = 0,
  w: Room,
  n = 0,
  page = 0,
  stick = -1,
  attack = -1;
let ux = 0,
  uy = 0;
const keys = new Set<string>();
function switchTo(v: Mode) {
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
function down(id: number, px: number, py: number) {
  if (!ready) return;
  const x = (px - ox) / sx,
    y = (py - oy) / sx;
  const inside = (a: number, b: number, width: number, h: number) =>
    x >= a && x <= a + width && y >= b && y <= b + h;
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
      const k =
        Math.floor((x - 487) / 96) +
        Math.floor((y - 217) / 102) * 7 +
        page * 14;
      if (w.bag[k]) n = k;
    } else if (inside(886, 153, 269, 64) && w.bag.length > 14) {
      page = Math.max(
        0,
        Math.min(
          page + (x < 1020 ? -1 : 1),
          Math.floor((w.bag.length - 1) / 14),
        ),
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
      ([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + 9,
    );
    if (k >= 0) {
      w.press(k);
      if (k === 0) attack = id;
      return;
    }
    const z = cam(w.p);
    const a = w.enemies.find(
      (a) =>
        Math.hypot((a.x - z.x) * zoom - x, (a.y * 0.6 - z.y - 52) * zoom - y) <
        (a.i === 7 ? 105 : 67),
    );
    if (a) w.lock = a;
  }
}
function drag(id: number, x: number, y: number) {
  if (id !== stick) return;
  ux = (x - ox) / sx - 158;
  uy = (y - oy) / sx - 565;
  if (Math.hypot(ux, uy) < 11) ux = uy = 0;
}
function up(id: number) {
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
  const touches = (fn: Function) => (e: any) => {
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
          "Tab",
        ].indexOf(k);
        if (j >= 0) w.press(Math.min(j, 5));
      }
    } else if (mode === "end") {
      if (k === "Enter") start();
      if (k === "Escape") switchTo("menu");
    } else if (k === "Escape" || k === "KeyB") switchTo("battle");
  });
}
let last = 0,
  debt = 0,
  time = 0;
function next(now: number) {
  const elapsed = Math.max(0, Math.min(0.1, (now - last) / 1000));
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
      const on = (a: string, b: string) => +(keys.has(a) || keys.has(b));
      w.direction = unit(
        ux + on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"),
        uy + on("KeyS", "ArrowDown") - on("KeyW", "ArrowUp"),
      );
      w.held = keys.has("KeyJ") || attack >= 0;
      debt += elapsed;
      while (debt >= tick) {
        const pose = w.p.pose,
          hp = w.p.hp;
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
