// Renders brand-src/monid-launch.html to public/brand/monid-launch.png (1600x900) and @2x.
//   node brand-src/render-monid.js
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

(async () => {
  const mark = fs.readFileSync(path.join(__dirname, "..", "public", "icon.svg"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "monid-launch.html"), "utf8").replace("<!--MARK-->", mark);
  const tmp = path.join(__dirname, ".monid.render.html");
  fs.writeFileSync(tmp, html);
  const b = await chromium.launch();
  for (const [suffix, scale] of [["", 1], ["@2x", 2]]) {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: scale });
    await p.goto("file://" + tmp);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, "..", "public", "brand", `monid-launch${suffix}.png`) });
    await p.close();
  }
  await b.close();
  fs.unlinkSync(tmp);
  console.log("done");
})();
