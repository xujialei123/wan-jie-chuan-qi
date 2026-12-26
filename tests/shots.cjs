const { chromium } = require("playwright-core");
const { pathToFileURL } = require("url");
const assert = require("assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("requestfailed", (r) => errors.push(r.url()));
    await p.goto(pathToFileURL(require("path").resolve("开始游戏.html")).href);
    const wait = (ms) => p.waitForTimeout(ms);
    const shot = async (n) => {
      await wait(250);
      await p.screenshot({ path: "验证/" + n + ".jpg", quality: 92 });
    };
    await wait(650);
    await shot("01-剑修");
    for (let j = 1; j <= 3; j++) {
      await p.touchscreen.tap(801 + j * 116, 170);
      await shot(["", "02-法修", "03-符修", "04-灵医"][j]);
    }
    await p.touchscreen.tap(956, 602);
    await shot("05-护卫");
    await p.keyboard.press("l");
    await wait(190);
    await shot("06-莲华");
    await p.keyboard.press("b");
    await shot("07-行囊");
    await p.keyboard.press("Escape");
    await wait(100);
    await p.keyboard.press("Escape");
    await wait(120);
    await p.mouse.click(434, 504);
    await wait(100);
    await p.keyboard.press("1");
    await p.keyboard.press("Enter");
    await shot("08-归羽台");
    const client = await p.context().newCDPSession(p);
    const touch = (type, touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [
      { x: 223, y: 565, id: 1 },
      { x: 1163, y: 596, id: 2 },
    ]);
    await wait(660);
    await touch("touchEnd", []);
    await shot("09-移动攻击");
    await p.setViewportSize({ width: 844, height: 390 });
    await shot("10-手机横屏");
    const sample = await p.evaluate(async () => {
      const delta = [];
      let prev = await new Promise(requestAnimationFrame);
      for (let i = 0; i < 120; i++) {
        const t = await new Promise(requestAnimationFrame);
        delta.push(t - prev);
        prev = t;
      }
      return {
        avg: delta.reduce((a, b) => a + b) / delta.length,
        p95: delta.sort((a, b) => a - b)[113],
      };
    });
    console.log("Chrome 844x390 frame interval ms", sample);
    // Isolate test hooks in a separate in-memory page. Release bundle stays untouched.
    const fs = require("fs");
    const base = "http://trial.test/";
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.route(base + "**", async (r) => {
      const f = r.request().url().slice(base.length);
      if (f === "")
        return r.fulfill({
          contentType: "text/html",
          body: '<meta charset="utf-8"><body style="margin:0"><canvas></canvas><script charset="utf-8" src="game.js"></script>',
        });
      if (f === "game.js") {
        const js = fs.readFileSync("微信工程/game.js", "utf8");
        return r.fulfill({
          contentType: "application/javascript",
          body: js.replace(
            "function next(now) {",
            "window.testRoom=()=>w;window.state=()=>[ready,mode,choice];function next(now) {",
          ),
        });
      }
      if (/^assets\/[a-z]+\/[a-z]+\.(webp|wav)$/.test(f))
        return r.fulfill({ path: "微信工程/" + f });
      return r.fulfill({ status: 404 });
    });
    await p.goto(base);
    await p.waitForFunction(() => window.state?.()[0]);
    await p.touchscreen.tap(1148, 163);
    await p.touchscreen.tap(922, 606);
    assert.deepEqual(await p.evaluate(() => state()), [true, "battle", 3]);
    assert.equal(await p.evaluate(() => testRoom().gear[0].name), "折风刃");
    await touch("touchStart", [
      { x: 223, y: 565, id: 1 },
      { x: 1163, y: 596, id: 2 },
    ]);
    await wait(400);
    await touch("touchEnd", []);
    assert.ok(
      await p.evaluate(
        () => testRoom().p.x > 370 && testRoom().enemies[0].hp < 135,
      ),
    );
    await p.evaluate(() => {
      let w = testRoom();
      w.p.x = 1560;
      w.p.y = 420;
      w.pick();
    });
    await p.keyboard.press("b");
    await shot("11-中装比较");
    assert.equal(await p.evaluate(() => testRoom().bag.length), 1);
    await p.touchscreen.tap(1060, 569);
    assert.equal(await p.evaluate(() => testRoom().s.heal), 24);
    await p.keyboard.press("b");
    await p.evaluate(() => {
      let w = testRoom();
      w.spawn(2);
      w.mate = undefined;
      w.p.x = 942;
      w.p.y = 790;
      let e = w.enemies[0];
      e.x = 515;
      e.y = 790;
      e.cd = 0;
    });
    await shot("12-穷奇冲锋");
    await p.waitForFunction(() => testRoom().crashes === 1, null, {
      timeout: 3500,
    });
    await shot("13-撞柱破绽");
    await p.evaluate(() => {
      let w = testRoom(),
        e = w.enemies[0];
      e.hp = 910;
      e.cycle = 2;
      e.stun = 0;
      e.breakTime = 0;
      e.cd = 0;
    });
    await shot("14-越障落雷");
    assert.equal(
      await p.evaluate(() => testRoom().enemies[0].cast?.kind),
      "sky",
    );
    // Exercise the wx branch with an API double, not a simulator or physical device.
    await p.addInitScript(() => {
      const hooks = {};
      window.hooks = hooks;
      window.wx = {
        createCanvas: () => document.querySelector("canvas"),
        createImage: () => new Image(),
        createInnerAudioContext: () => new Audio(),
        getWindowInfo: () => ({
          windowWidth: 1280,
          windowHeight: 720,
          pixelRatio: 1,
        }),
        onTouchStart: (f) => (hooks.start = f),
        onTouchMove: (f) => (hooks.move = f),
        onTouchEnd: (f) => (hooks.end = f),
        onTouchCancel: (f) => (hooks.cancel = f),
        onHide: (f) => (hooks.hide = f),
      };
    });
    await p.reload();
    await p.waitForFunction(() => window.state?.()[0]);
    await p.evaluate(() => {
      const start = (x, y) =>
        hooks.start({
          changedTouches: [{ identifier: 4, clientX: x, clientY: y }],
        });
      start(1033, 183);
      start(970, 618);
      start(230, 563);
    });
    await wait(270);
    assert.deepEqual(await p.evaluate(() => state()), [true, "battle", 2]);
    assert.ok(await p.evaluate(() => testRoom().p.x > 370));
    await p.evaluate(() => hooks.hide());
    assert.equal(await p.evaluate(() => state()[1]), "pause");
    console.log("Mock wx input and hide OK");
    assert.deepEqual(errors, []);
    console.log("Verified touch controls, chest, equip, rush, stun, sky");
  } finally {
    await b.close();
  }
})();
