// Renders brand-src/x-header.html into public/brand/montraid-x-header*.png.
//   node brand-src/render.js
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

(async () => {
  const dir = __dirname;
  const mark = fs.readFileSync(path.join(dir, "..", "public", "icon.svg"), "utf8");
  const html = fs.readFileSync(path.join(dir, "x-header.html"), "utf8").replace("<!--MARK-->", mark);
  const tmp = path.join(dir, ".x-header.render.html");
  fs.writeFileSync(tmp, html);
  const b = await chromium.launch();
  for (const [suffix, light, scale] of [["", false, 1], ["@2x", false, 2], ["-light", true, 1]]) {
    const p = await b.newPage({ viewport: { width: 1500, height: 500 }, deviceScaleFactor: scale });
    await p.goto("file://" + tmp);
    if (light) await p.evaluate(() => document.body.classList.add("light"));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(dir, "..", "public", "brand", `montraid-x-header${suffix}.png`) });
    await p.close();
  }
  await b.close();
  fs.unlinkSync(tmp);
  console.log("done");
})();
