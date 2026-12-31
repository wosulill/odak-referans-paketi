const { chromium } = require("playwright-core"),
  path = require("node:path"),
  fs = require("node:fs"),
  { pathToFileURL } = require("node:url");
const target = path.resolve(process.argv[2] || "camp/index.html"),
  dest = path.resolve(process.argv[3] || "cekimler");
if (fs.existsSync(dest) && fs.readdirSync(dest).length)
  throw Error("Boş bir çıktı klasörü seç");
fs.mkdirSync(dest, { recursive: true });
(async () => {
  const b = await chromium.launch({
    channel: process.env.CHANNEL || "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const village = [
      [0, -2, -4],
      [1, 1, -4],
      [4, 4, -2],
      [2, 4, 1],
      [3, 2, 4],
    ];
    for (const [name, list, pending] of [
      ["kamp", [], []],
      ["koy", village, []],
      ["is", [[1, 3.6, 0]], [0]],
    ]) {
      const p = await b.newPage({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        offline: true,
      });
      p.on("pageerror", (err) => {
        console.error(err);
        process.exitCode = 1;
      });
      await p.addInitScript(
        ({ list, pending }) => {
          let state = 7001;
          Math.random = () =>
            (state = (state * 16807) % 2147483647) / 2147483647;
          localStorage.setItem(
            "odakCamp1true",
            JSON.stringify({ ms: 0, list, pending, initial: 400 }),
          );
          window.requestAnimationFrame = () => 0;
        },
        { list, pending },
      );
      await p.goto(pathToFileURL(target).href + "#deneme");
      await p.evaluate(() => {
        phase = 1;
        light.textContent = "☀";
        draw(0);
      });
      async function shot(
        file,
        ms,
        zoomFactor = 1,
        dx = 0,
        dz = 0,
        night = false,
      ) {
        const info = await p.evaluate(
          ({ ms, zoomFactor, dx, dz, night }) => {
            while (last + 50 < ms) tick(last + 50);
            phase = night ? 2 : 1;
            light.textContent = night ? "☾" : "☀";
            cam.position.set(9 + dx, 21, 27 + dz);
            zoom(zoomFactor / scale);
            draw(ms);
            return {
              emek: money(),
              calls: r.info.render.calls,
              triangles: r.info.render.triangles,
              pending: [...data.pending],
              time: jobs[0]?.t,
            };
          },
          { ms, zoomFactor, dx, dz, night },
        );
        console.log(file, info);
        await p.screenshot({ path: path.join(dest, file + ".png") });
      }
      if (name === "kamp") {
        await shot("01-kamp", 1000);
        await shot("02-kiyi", 1000, 2, -3, 0);
      }
      if (name === "koy") {
        await shot("03-koy", 5000);
        await shot("04-gece", 5000, 1, 0, 0, true);
        await shot("05-tarla", 5000, 2.2, 2, 0);
      }
      if (name === "is") {
        for (const [i, t] of [500, 3500, 8500].entries())
          await shot("0" + (6 + i) + "-ev", t, 2.2, 2, 0);
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
