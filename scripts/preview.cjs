// Capture the live site from disk. GIF encoding needs Pillow.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const base = pathToFileURL(path.resolve('docs/index.html')).href;
async function generate() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'proofwalk-'));
  const browser = await chromium.launch({ executablePath: process.env.PW_BROWSER });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 768 }, reducedMotion: 'reduce' });
    const proof = 'erdos-397-infinite_solutions';
    const frames = [];
    const settle = () =>
      page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
    async function capture(duration) {
      await settle();
      const filename = path.join(temp, frames.length + '.png');
      await page.screenshot({ path: filename });
      frames.push({ filename, duration });
    }
    await page.goto(base + '#library?lang=en');
    await capture(850);
    // Move a single marker, then let the cube and prime pairs turn on the same
    // deterministic timeline as the player. Keep the visible controls in sync.
    for (let i = 1; i <= 21; i++) {
      const t = await page.evaluate((i) => {
        const [a, b] = ProofWalkGeometry.zeros.slice(1, 3);
        return (a + (b - a) * ProofWalkFilm.ease(i / 21)).toFixed(5);
      }, i);
      await page.fill('#plot-slider', t);
      await capture(i === 21 ? 700 : 70);
    }
    async function liveFrame(sec, duration) {
      await page.evaluate((sec) => {
        const { state, t } = ProofWalkFilm.sample(sec, 0);
        state.narrow = false;
        ProofWalkPlots.draw(document.getElementById('plot'), state, t * 1.15);
      }, sec);
      await capture(duration);
    }
    await page.click('#plot-tabs button:nth-child(3)');
    await page.click('#plot-action');
    for (let i = 0; i < 30; i++) {
      if (i === 9) await page.click('#plot-vectors button:nth-child(5)');
      if (i === 17) await page.click('#plot-vectors button:nth-child(9)');
      await liveFrame(12 + i / 5, i === 29 ? 450 : 90);
    }
    await page.click('#plot-tabs button:nth-child(2)');
    for (let i = 0; i < 24; i++) {
      if (i === 9 || i === 18) await page.click('#plot-action');
      await liveFrame(6 + i / 4, i === 23 ? 570 : 110);
    }
    const visual = page.locator('#visual-proof');
    async function openProof(route) {
      await page.goto(base + '#' + route);
      await visual.waitFor();
      await settle();
      await visual.evaluate((el) => el.scrollIntoView({ block: 'start' }));
    }
    const choose = (key, value) =>
      visual.locator('[data-set="' + key + '"][data-value="' + value + '"]').click();
    await openProof(proof + '?node=identity&lang=en&frame=4');
    await capture(1500);
    await choose('match', 1);
    await capture(850);
    await choose('match', 2);
    await capture(2200);
    await page.click('#proof-next');
    await capture(2500);
    await page.click('#proof-next');
    await capture(1000);
    await choose('bump', 1);
    await capture(1600);
    await page.click('#proof-next');
    await choose('test', 1);
    await capture(1500);
    await choose('test', 2);
    await capture(1500);
    await choose('test', 0);
    await page.click('#proof-source');
    await visual.evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await capture(2200);
    execFileSync('python3', [
      '-c',
      `
import json,sys
from PIL import Image
items=json.loads(sys.argv[1])
# Keep a common palette across frames to avoid color shimmer and allow
# the GIF encoder to store just the pixels that changed.
samples=Image.new('RGB',(324,194*len(items)))
for i,frame in enumerate(items):
    with Image.open(frame['filename']) as im:
        samples.paste(im.convert('RGB').resize((324,194)),(0,194*i))
palette=samples.quantize(256,method=Image.Quantize.MEDIANCUT)
images=[]
for frame in items:
    with Image.open(frame['filename']) as im:
        rgb=im.convert('RGB').resize((1080,648),Image.Resampling.LANCZOS)
        images.append(rgb.quantize(palette=palette,dither=Image.Dither.NONE))
images[0].save('docs/assets/walk.gif', save_all=True, append_images=images[1:], optimize=True, duration=[f['duration'] for f in items], loop=0)
`,
      JSON.stringify(frames),
    ]);
    await openProof(proof + '?node=identity&lang=zh&frame=4');
    await choose('match', 1);
    await choose('match', 2);
    await visual.screenshot({ path: 'docs/assets/proof-zh.png' });
    await page.evaluate(() => localStorage.removeItem('proofwalk.last'));
    await page.setViewportSize({ width: 1440, height: 870 });
    await page.goto(base + '?preview#library?lang=zh&scene=critical');
    await settle();
    await page.screenshot({ path: 'docs/assets/walk-zh.png' });
    await openProof(proof + '?node=identity&lang=en&frame=4');
    await choose('match', 1);
    await choose('match', 2);
    const proofShot = await visual.screenshot({ type: 'png', animations: 'disabled' });
    const manrope = fs.readFileSync('docs/assets/manrope-latin-wght-normal.woff2').toString('base64');
    const serif = fs.readFileSync('docs/assets/instrument-serif-latin-400-italic.woff2').toString('base64');
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
      @font-face{font-family:M;src:url(data:font/woff2;base64,${manrope});font-weight:200 800}
      @font-face{font-family:I;src:url(data:font/woff2;base64,${serif});font-style:italic}
      *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;background:radial-gradient(ellipse at 78% 45%,#173247 0%,#0a1323 39%,#070b15 76%);color:#eff5ff;font-family:M,system-ui,sans-serif}
      .top{height:72px;padding:0 40px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #243149;color:#91a5c3;font:600 13px M,sans-serif;letter-spacing:2px}
      .brand{color:#73f8d3;font-size:18px;letter-spacing:0}.mark{font-size:24px;margin-right:8px}
      main{height:500px;display:grid;grid-template-columns:414px 1fr;gap:28px;align-items:center;padding:20px 35px 14px 42px}
      .eyebrow{color:#73f8d3;font:600 11px M,sans-serif;letter-spacing:2px;text-transform:uppercase}
      h1{font-size:49px;line-height:1.08;letter-spacing:-2.4px;margin:20px 0 16px;font-weight:750}
      h1 em{font:italic 52px/1.08 I,Georgia,serif;letter-spacing:-1px;background:linear-gradient(90deg,#73f8d3,#8cd9ff,#c4b3ff);background-clip:text;color:transparent}
      p{font-size:16px;line-height:1.65;color:#aebed5;margin:0 0 18px;max-width:390px}
      .formula{font:500 16px/1.5 Georgia,serif;color:#edf4ff;background:#101d2b;border:1px solid #33455c;border-radius:10px;padding:13px 14px;white-space:nowrap}
      .formula b{color:#73f8d3;font-weight:500}.formula i{font-style:normal;color:#c4b3ff}
      .frame{padding:7px;border:1px solid #34435f;border-radius:14px;background:#0d1524;box-shadow:0 18px 65px #0008;transform:rotate(.3deg)}
      .frame img{display:block;width:100%;height:418px;object-fit:contain;border-radius:9px}
      footer{height:58px;padding:0 40px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid #243149;color:#a5b5cc;font:12px M,sans-serif}
      .tag{color:#73f8d3;font:600 11px M,sans-serif;letter-spacing:1.7px}
    </style></head><body><header class="top"><span class="brand"><span class="mark">∴</span>ProofWalk</span><span>BIG PROOFS, STEP BY STEP</span></header>
    <main><section><div class="eyebrow">An interactive proof</div><h1>One equality.<br><em>Infinite solutions.</em></h1><p>Why do these six different indices balance? Cancel the ratios, derive the missing number, and test the conditions.</p><div class="formula"><b>B(2) · B(6) · B(49)</b> = <i>B(3) · B(4) · B(50)</i></div></section>
    <div class="frame"><img alt="Fractions in the Erdős #397 proof with matching factors crossed out" src="data:image/png;base64,${proofShot.toString('base64')}"></div></main>
    <footer><span class="tag">MATH YOU CAN FOLLOW</span><span>36 visual steps · English + 中文 · exact Lean source</span></footer></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: 'docs/assets/social-card.png' });
  } finally {
    await browser.close();
    fs.rmSync(temp, { recursive: true });
  }
}
generate().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
