const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const url = pathToFileURL(
  path.resolve(process.argv[2] || "camp/index.html"),
).href;
(async () => {
  const b = await chromium.launch({
    channel: process.env.CHANNEL || "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      offline: true,
      viewport: { width: 1100, height: 740 },
      hasTouch: true,
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.simNow = 500000;
      Date.now = () => window.simNow;
    });
    await p.goto(url);
    assert.equal(await p.evaluate(() => data.ms), 0);
    await p.click("#start");
    let sample = await p.evaluate(() => {
      window.simNow += 59999;
      let first = money();
      window.simNow++;
      let second = money();
      start.click();
      window.simNow += 120000;
      return [first, second, money()];
    });
    console.log("K02", sample);
    assert.deepEqual(sample, [0, 1, 1], "K02 dakika sınırı veya mola");
    await p.evaluate(() =>
      localStorage.setItem(
        "odakCamp1true",
        JSON.stringify({ ms: 0, list: [[3, 4, -1]] }),
      ),
    );
    await p.click("#mode");
    await p.waitForFunction(() => typeof demo !== "undefined" && demo);
    assert.equal(await p.evaluate(() => money()), 305);
    const pos = await p.evaluate(() => {
      const v = new THREE.Vector3(4, 0.64, -1).project(cam);
      return [((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
    });
    await p.touchscreen.tap(...pos);
    const remove = p.getByRole("button", { name: "Kaldır", exact: true });
    p.once("dialog", (d) => d.dismiss());
    await remove.click();
    assert.equal(await p.evaluate(() => money()), 305);
    p.once("dialog", (d) => d.accept());
    await remove.click();
    await p.reload();
    let after = await p.evaluate(() => [money(), data.list.length]);
    console.log("K06", after);
    assert.deepEqual(after, [327, 0], "K06 iptal ve tek iade");
    p.once("dialog", (d) => d.accept());
    await Promise.all([
      p.waitForEvent("load"),
      p.getByRole("button", { name: "Sıfırla" }).click(),
    ]);
    assert.equal(await p.evaluate(() => money()), 400);
    await p.click("#mode");
    await p.waitForFunction(() => typeof demo !== "undefined" && !demo);
    assert.equal(await p.evaluate(() => money()), 1);
    assert.deepEqual(errors, []);
    console.log(
      "K03 eski deneme tabanı, sıfırlama ve ana köy ayrımı doğrulandı",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
