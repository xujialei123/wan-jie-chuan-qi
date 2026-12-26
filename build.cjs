const esbuild = require("esbuild"),
  fs = require("fs");
const code = esbuild.buildSync({
  entryPoints: ["src/main.ts"],
  format: "iife",
  target: "es2019",
  bundle: true,
  write: false,
  charset: "utf8",
}).outputFiles[0].text;
for (const [, file] of code.matchAll(/"(assets\/[^"]+\.webp)"/g)) {
  const buf = fs.readFileSync("微信工程/" + file);
  if (buf.toString("ascii", 8, 12) !== "WEBP") throw Error(file);
}
fs.writeFileSync("微信工程/game.js", code);
const html =
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1,user-scalable=no,viewport-fit=cover"><title>万界传奇 · 归羽台</title><style>html,body{margin:0;overflow:hidden;background:#041621}canvas{display:block;width:100vw;height:100vh;touch-action:none;user-select:none}aside{display:none}@media(orientation:portrait){aside{display:block;position:fixed;top:10%;color:wheat;width:100%;text-align:center;font:20px serif}}</style><canvas></canvas><aside>请横屏进入归羽台</aside><script src="微信工程/game.js"></script></html>';
const data = (f) =>
  "data:" +
  (f.endsWith(".wav") ? "audio/wav" : "image/webp") +
  ";base64," +
  fs.readFileSync("微信工程/" + f).toString("base64");
const sounds = Object.fromEntries(
  ["sfx", "magic", "hurt"].map((id) => [
    id,
    data("assets/audio/" + id + ".wav"),
  ]),
);
const packed = code
  .replace(/"(assets\/[^"]+\.webp)"/g, (_, f) => JSON.stringify(data(f)))
  .replace(
    /"assets\/audio\/" \+ id \+ "\.wav"/g,
    () => JSON.stringify(sounds) + "[id]",
  );
if (!packed.includes("data:audio/wav") || packed.includes('"assets/'))
  throw Error("Missing local assets");
fs.writeFileSync(
  "开始游戏.html",
  html.replace(
    '<script src="微信工程/game.js"></script>',
    () => "<script>" + packed + "</script>",
  ),
);
console.log("Bundle", Buffer.byteLength(code), "bytes");
