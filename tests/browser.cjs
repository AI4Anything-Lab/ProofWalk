const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const docs = path.resolve('docs');
const server = http.createServer((req, res) => {
  const file = path.join(
    docs,
    req.url === '/' ? 'index.html' : new URL(req.url, 'http://localhost').pathname
  );
  if (!file.startsWith(docs + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    'Content-Type',
    {
      '.woff2': 'font/woff2',
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.svg': 'image/svg+xml',
    }[path.extname(file)] || 'application/octet-stream'
  );
  fs.createReadStream(file).pipe(res);
});

async function main() {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.PW_BROWSER });
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 970 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    page.setDefaultTimeout(4500);
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith(base)) errors.push(r.url());
    });
    page.on('response', (r) => {
      if (!r.ok()) errors.push(r.status() + ' ' + r.url());
    });
    const $ = (s) => page.locator(s);
    const click = (s) => $(s).click();
    const goto = async (hash) => {
      await page.goto(base + '#' + hash);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      );
    };
    await goto('library');
    const [critical, erdos, pfr] = await page.evaluate(() => walkthroughs.map((w) => w.proof));
    const entries = await page.evaluate(() => collection.map((p) => ({ id: p.id, title: p.title })));
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    async function audit() {
      const violations = await page.evaluate(async () => {
        await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
        const result = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
        return result.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
      });
      assert.deepEqual(violations, [], page.url() + ' ' + JSON.stringify(violations));
    }
    await audit();
    const friend = await browser.newPage({ reducedMotion: 'reduce' });
    async function sharePlot() {
      const expected = await $('#plot').getAttribute('aria-label');
      await click('#plot-share');
      await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
      const url = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(url.includes('&example='));
      await friend.goto(url);
      await friend.reload();
      assert.equal(await friend.locator('#plot').getAttribute('aria-label'), expected);
    }
    await click('#plot-play');
    const frame = () => page.evaluate(() => document.getElementById('plot').toDataURL('image/jpeg', 0.4));
    const pausedFrame = await frame();
    await page.waitForTimeout(120);
    assert.equal((await frame()) === pausedFrame, true, 'Paused scene should stay still');
    await page.focus('#plot');
    await page.keyboard.press('ArrowLeft');
    assert.notEqual((await frame()) === pausedFrame, true);
    await click('#plot-reset');
    await $('#plot-slider').fill('20');
    assert.match(await $('#plot').getAttribute('aria-label'), /1.147842/);
    await click('#plot-action');
    assert.match(await $('#plot-controls output').textContent(), /21.02204/);
    // Scrubbing pauses the introduction. Explore must preserve the exact shot.
    await click('#watch-film');
    await click('#film-toggle');
    assert.equal(await $('#film-toggle').textContent(), 'Play');
    await $('#film-seek').fill('3');
    assert.match(await $('#film-readout').textContent(), /21.74516/);
    await audit();
    await click('#film-close');
    assert.match(await $('#plot-controls output').textContent(), /21.74516/);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'plot');
    await sharePlot();
    await click('#watch-film');
    await $('#film-seek').fill('9');
    const broken = await $('#film-readout').textContent();
    assert.match(broken, /≠/);
    await click('#film-close');
    assert.equal(await $('#plot-equation').textContent(), broken);
    await sharePlot();
    await click('#plot-action');
    assert.match(await $('#plot-equation').textContent(), / = /);
    await click('#watch-film');
    await $('#film-seek').fill('17.95');
    await click('#film-toggle');
    await page.waitForFunction(() => document.getElementById('film-toggle').textContent === 'Replay');
    await click('#film-toggle');
    await page.waitForFunction(() => document.getElementById('film').dataset.shot === '0');
    await $('#film-seek').fill('16.5');
    await click('#film-close');
    assert.match(await $('#plot-controls output').textContent(), /13.*2.17/);
    await sharePlot();
    await friend.close();
    assert.equal(await $('#plot-vectors [aria-pressed=true]').count(), 6);
    await click('#watch-film');
    await page.keyboard.press('Escape');
    assert.ok(!(await $('#film').isVisible()));
    assert.equal(await $('#plot-vectors [aria-pressed=true]').count(), 6);
    await click('#plot-tabs button:first-child');
    await click('#plot-expand');
    await $('#theater[open] #plot').waitFor();
    await click('#theater-nav button:nth-child(2)');
    await $('#plot-slider').fill('5');
    await click('#plot-action');
    assert.match(await $('#plot-equation').textContent(), /≠/);
    assert.match(await $('#example-link').getAttribute('href'), /example=a5-1/);
    await audit();
    const [poster] = await Promise.all([page.waitForEvent('download'), click('#plot-export')]);
    const png = fs.readFileSync(await poster.path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1920, 1080]);
    await page.keyboard.press('Escape');
    assert.ok(await $('#sky-stage #plot').isVisible());
    await click('#plot-tabs button:nth-child(3)');
    await click('#plot-action');
    assert.equal(await $('#plot-vectors [aria-pressed=true]').count(), 4);
    await click('#plot-vectors button:nth-child(5)');
    assert.match(await $('#plot-controls output').textContent(), /1.60/);
    assert.match(await $('#example-link').getAttribute('href'), /set-01234/);
    assert.match(await $('#start-walk').getAttribute('href'), /pfr-PFR/);
    await audit();
    await click('#plot-tabs button:first-child');
    await click('#hero-graph [data-node="reflect"]');
    assert.match(await $('.demo-bottom a[data-i18n="openWalk"]').getAttribute('href'), /node=reflect/);
    await page.keyboard.press('/');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'search');
    await $('#search').fill('Erdos 397');
    assert.equal(await $('.proof-card').count(), 1);
    await $('#search').fill('');
    await click('#filter-guided');
    assert.equal(await $('.proof-card').count(), 3);
    await $('#field-filter').selectOption('Combinatorics');
    assert.equal(await $('.proof-card').count(), 1);
    await click('.proof-card a');
    await $('#proof-graph [data-node="identity"]').waitFor();
    await click('#save-proof');
    await click('#proof-graph [data-node="identity"]');
    await click('[data-tab="lean"]');
    assert.equal(await $('.line-number').first().textContent(), '46');
    await click('.reader-actions button:last-child');
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
    assert.match(page.url(), /node=identity&tab=lean&lang=en/);
    await page.reload();
    assert.match(await $('.lean-source').textContent(), /central_binom_identity/);
    await page.keyboard.press('l');
    await page.keyboard.press('ArrowRight');
    assert.match(page.url(), /node=valid/);
    await click('#language');
    assert.match(page.url(), /node=valid&lang=zh/);
    await click('.reader-top a');
    await click('#filter-saved');
    assert.equal(await $('.proof-card').count(), 1);
    await click('#resume');
    await $('#proof-graph [data-node="valid"][aria-pressed=true]').waitFor();
    await page.goBack();
    await $('#hero-graph svg').waitFor();
    await page.goForward();
    await $('#proof-graph svg').waitFor();
    await click('#play');
    assert.equal(await $('#play').getAttribute('aria-pressed'), 'true');
    await click('#play');
    await click('#next');
    await page.keyboard.press('?');
    assert.ok(await $('#help-dialog').isVisible());
    await page.keyboard.press('Escape');
    await $('#binomial-a').fill('8');
    assert.ok((await $('.math-scene code').textContent()).length > 300);
    await click('.derivation summary');
    assert.match(await $('.derivation .balance').last().textContent(), /= 0$/);
    await click('.perturb');
    assert.match(await $('.derivation .balance').last().textContent(), /= -1$/);
    assert.match(await $('.ratios').textContent(), /≠ 1/);
    await click('.perturb');
    assert.match(await $('.ratios').textContent(), /= 1/);
    await click('.graph-tool:nth-child(4)');
    assert.ok(await $('.map-panel.expanded').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await $('.map-panel.expanded').count(), 0);
    await click('.graph-tool:nth-child(2)');
    assert.match(await $('#proof-graph .map-layer').getAttribute('transform'), /scale\(1.3\)/);
    const [download] = await Promise.all([page.waitForEvent('download'), click('.graph-tool:last-child')]);
    const svg = fs.readFileSync(await download.path(), 'utf8');
    const info = await page.evaluate((raw) => {
      const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
      return [
        doc.querySelectorAll('parsererror').length,
        doc.querySelectorAll('.map-node').length,
        doc.querySelector('.map-layer')?.getAttribute('transform'),
      ];
    }, svg);
    assert.deepEqual(info, [0, 7, 'translate(30 80)']);
    assert.ok(svg.includes('0ce5a3ce059a'));
    await goto(critical + '?lang=en');
    await click('.scene-controls button');
    assert.match(await $('.scene-result').textContent(), /Both bounds/);
    for (const switcher of [
      '.view-switch button:last-child',
      '#show-imports',
      '.view-switch button:first-child',
    ]) {
      await click(switcher);
      await click('.modules-section summary');
      await $('.module-graph .map-node').first().waitFor();
      await $('#module-search').fill('MainInequality');
      await click('.module-results button:first-child');
      assert.match(await $('.module-info a').getAttribute('href'), /grh\/src\/.+\.lean$/);
    }
    await goto('formal-quantum-computation-correctness?lang=en');
    const pager = '#source-pager';
    assert.equal(await $('#proof-graph .map-node').count(), 5);
    await click(pager + ' button:nth-of-type(2)');
    assert.match(await $(pager).textContent(), /2 \/ 7/);
    await click(pager + ' button:last-child');
    assert.equal(await $('#proof-graph .map-node').count(), 69);
    await click(pager + ' button:last-child');
    const item = $('#proof-graph .map-node').nth(1);
    const target = await item.getAttribute('data-node');
    await item.click();
    assert.equal(await $('#inspector h2').textContent(), target);
    assert.equal(await $('#proof-graph [aria-pressed=true]').getAttribute('data-node'), target);
    await click('#show-imports');
    assert.equal(await $('#source-jump').inputValue(), target);
    await goto(pfr + '?lang=en');
    assert.equal(await $('.coset').count(), 1);
    await click('.scene-controls button:last-child');
    assert.match(await $('.scene-result').textContent(), /K = 2.20/);
    assert.equal(await $('.coset').count(), 4);
    assert.equal(await $('.coset .present').count(), 5);
    await click('.vector-grid button:first-child');
    assert.match(await $('.scene-result').textContent(), /\|A\| = 4/);
    // Open the copied URLs in a separate page with no in-memory scene state.
    const recipient = await browser.newPage();
    recipient.on('pageerror', (e) => errors.push(e.message));
    const replay = async (token) => {
      const expected = await $('.scene-result').textContent();
      const step = await $('#inspector h2').textContent();
      await click('#share-example');
      await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
      const url = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(url.endsWith('&example=' + token), url);
      await recipient.goto(url);
      await recipient.waitForFunction(
        () => document.querySelector('.math-scene')?.getBoundingClientRect().top < innerHeight / 3,
        null,
        { timeout: 4500 }
      );
      assert.equal(await recipient.locator('.scene-result').textContent(), expected);
      assert.equal(await recipient.locator('#inspector h2').textContent(), step);
    };
    await replay('set-1248');
    assert.equal(await recipient.locator('.vector-grid button[aria-pressed=true]').count(), 4);
    await goto(critical + '?node=reflect&lang=en');
    await $('.scene-controls input').fill('71');
    await replay('x71');
    assert.equal(await recipient.locator('.scene-controls input').inputValue(), '71');
    await goto(erdos + '?node=identity&lang=zh');
    await $('#binomial-a').fill('6');
    await click('.perturb');
    await replay('a6-1');
    assert.equal(await recipient.locator('#binomial-a').inputValue(), '6');
    assert.equal(await recipient.locator('.perturb').getAttribute('aria-pressed'), 'true');
    await recipient.click('.example-actions .text-link');
    assert.ok(!recipient.url().includes('example='));
    assert.equal(
      await recipient.evaluate(() => document.activeElement.getAttribute('data-node')),
      'identity'
    );
    await recipient.close();
    await goto(erdos + '?lang=zh&example=a999-1');
    assert.equal(await $('#binomial-a').inputValue(), '2');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await click('#play');
    assert.equal(await $('#play').getAttribute('aria-pressed'), 'false');
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 830 });
      for (const scene of ['critical', 'erdos', 'pfr']) {
        await goto('library?lang=zh&scene=' + scene);
        assert.equal(await $('#observatory').getAttribute('data-scene'), scene);
        assert.equal(await $('#plot-play').getAttribute('title'), '播放动画');
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          'Home ' + width + ' ' + scene
        );
        await click('#plot-expand');
        assert.ok(
          await page.evaluate(() => document.querySelector('#theater').scrollWidth <= innerWidth),
          'Expanded ' + width + ' ' + scene
        );
        await page.keyboard.press('Escape');
      }
    }
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [568, 320],
      [768, 1024],
      [1440, 870],
    ]) {
      await page.setViewportSize({ width, height });
      await goto('library?lang=' + (width === 390 ? 'zh' : 'en'));
      await click('#watch-film');
      for (const sec of ['2', '9', '16']) {
        await $('#film-seek').fill(sec);
        const fits = await $('#film').evaluate((d) => [
          d.scrollWidth - d.clientWidth,
          d.scrollHeight - d.clientHeight,
        ]);
        assert.deepEqual(fits, [0, 0], 'Film ' + width + ' at ' + sec);
      }
      await click('#film-dismiss');
    }
    // Traverse every frame using the same interactions as a reader. Check all
    // highlighted line ranges against the underlying pinned excerpts.
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      for (const id of [critical, erdos, pfr]) {
        await goto(id + '?lang=' + (width === 390 ? 'zh' : 'en'));
        const failures = await page.evaluate(() => {
          const errors = [];
          const $ = (s) => document.querySelector(s);
          const tour = walkthroughs.find((w) => w.proof === ProofWalkCore.route(location.hash).id);
          for (const n of tour.nodes)
            for (const f of ProofWalkFrames[tour.id][n.id]) {
              const host = $('#visual-proof');
              if (host.dataset.frame !== f.id) errors.push('navigation ' + f.id);
              if ($('#proof-graph [aria-pressed=true]').dataset.node !== n.id) errors.push('graph ' + f.id);
              if ($('#proof-chapter').value !== n.id) errors.push('chapter ' + f.id);
              const expected = n.code
                .split('\n')
                .slice(f.lines[0] - n.lines[0], f.lines[1] - n.lines[0] + 1)
                .join('\n');
              if ($('#proof-code code').textContent !== expected + '\n') errors.push('source ' + f.id);
              if (!$('.pw-art').innerText || host.innerText.includes('undefined'))
                errors.push('content ' + f.id);
              if (document.documentElement.scrollWidth > innerWidth) errors.push('width ' + f.id);
              $('#proof-next').click();
            }
          if (!$('#proof-back').disabled) errors.push('replay');
          return errors;
        });
        assert.deepEqual(failures, [], id + ' ' + width + ' ' + failures);
      }
    }
    await goto(erdos + '?node=identity&lang=zh&frame=4');
    const set = (k, v) => click('#visual-proof [data-set="' + k + '"][data-value="' + v + '"]');
    assert.doesNotMatch(await $('.pw-why').textContent(), /平方差/);
    await set('match', 4);
    assert.match(await $('.pw-feedback').textContent(), /分母/);
    assert.ok((await $('.pw-art .pw-coral').count()) >= 2);
    await set('match', 1);
    await set('match', 2);
    assert.equal(await $('.pw-cut').count(), 4);
    assert.match(await $('.pw-why').textContent(), /平方差/);
    await click('#proof-next');
    assert.match(page.url(), /frame=5/);
    await click('#proof-source');
    assert.match(await $('#proof-code code').textContent(), /field_simp/);
    await click('#proof-share');
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
    await page.reload();
    assert.equal(await $('#visual-proof').getAttribute('data-frame'), 'solve');
    await click('#language');
    assert.equal(await $('#visual-proof').getAttribute('data-frame'), 'solve');
    await click('#proof-next');
    await set('bump', 1);
    assert.match(await $('.pw-result').textContent(), /= -1/);
    await click('#proof-share');
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
    assert.match(page.url(), /trial=/);
    await page.reload();
    assert.match(await $('.pw-result').textContent(), /= -1/);
    assert.match(await $('.pw-kicker').textContent(), /Outside the construction/);
    await click('#language');
    assert.match(await $('.pw-result').textContent(), /= -1/);
    await click('#language');
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    await page.keyboard.press('ArrowRight');
    await set('test', 1);
    assert.match(await $('.pw-art').textContent(), /× Distinct.*✓ Equal/);
    await set('test', 2);
    assert.match(await $('.pw-art').textContent(), /✓ Distinct.*× Equal/);
    await click('.pw-map');
    await click('#proof-graph [data-node=injective]');
    await click('#proof-return');
    assert.equal(await $('#visual-proof').getAttribute('data-frame'), 'recover');
    await goto(critical + '?node=reflect&lang=zh&frame=2');
    await page.keyboard.press('l');
    assert.match(await $('#proof-code:visible code').textContent(), /completedRiemannZeta_one_sub/);
    await page.keyboard.press('l');
    const plane = await $('.pw-complex').boundingBox();
    for (const [x, y, expected] of [
      [156, 60, 75],
      [165, 180, 25],
    ]) {
      const spot = (x) => plane.x + (x / 480) * plane.width;
      const ordinate = plane.y + (y / 240) * plane.height;
      await page.mouse.move(spot(x), ordinate);
      await page.mouse.down();
      await page.mouse.move(spot(315), ordinate, { steps: 5 });
      await page.mouse.up();
      assert.equal(await $('.pw-tools input').inputValue(), String(expected));
      assert.equal(await $('.pw-diameter').evaluate((e) => e.x1.baseVal.value + e.x2.baseVal.value), 480);
    }
    await goto(critical + '?node=lower&lang=zh&frame=2');
    await set('h', 0);
    await click('#proof-next');
    assert.equal(await $('.pw-axis.none').count(), 2);
    assert.match(await $('.pw-result').textContent(), /无法推出/);
    await set('h', 1);
    await $('.pw-tools input').fill('94');
    assert.equal(await $('.pw-axis.left .rejected').count(), 1);
    await click('#proof-share');
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
    assert.match(page.url(), /trial=/);
    await page.reload();
    assert.equal(await $('.pw-tools input').inputValue(), '94');
    await set('x', 50);
    assert.equal(await $('.pw-axis .rejected').count(), 0);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    await audit();
    await goto(pfr + '?node=shrink&lang=zh');
    await set('point', 11);
    await set('width', 2);
    await click('#proof-share');
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) === location.href);
    assert.match(page.url(), /trial=/);
    await page.reload();
    assert.equal(await $('.pw-tools [aria-pressed=true]').textContent(), 'q = 2');
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    await audit();
    for (const q of [2, 8, 16, 4]) {
      await set('width', q);
      assert.equal(await $('.pw-block').count(), 16 / q);
      assert.equal(await $('.pw-error').count(), q === 4 ? 0 : 1);
      assert.equal(await $('.pw-set button[aria-pressed=true]').textContent(), '1011');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await audit();
    await click('#proof-next');
    await set('size', 9);
    await click('#proof-next');
    await set('rep', 1);
    assert.deepEqual(await $('.pw-set .active').allTextContents(), ['1001', '1100']);
    await set('shift', 0);
    assert.deepEqual(await $('.pw-set .active').allTextContents(), ['1001', '1001']);
    await click('#proof-back');
    await click('#proof-back');
    assert.equal(await $('.pw-tools [aria-pressed=true]').textContent(), 'q = 8');
    await $('.pw-progress button').last().click();
    await click('#proof-next');
    assert.equal(await $('.pw-tools [aria-pressed=true]').textContent(), 'm = 5');
    await goto(erdos + '?node=identity&lang=en&frame=9');
    assert.equal(await $('#visual-proof').getAttribute('data-frame'), 'divide');
    await click('#proof-next');
    await set('expand', 1);
    assert.equal(await $('.pw-cut').count(), 4);
    await click('#proof-source');
    await audit();

    await goto('unknown-proof');
    assert.ok(await $('#not-found').isVisible());
    await goto('%ZZ');
    assert.ok(await $('#library').isVisible());
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [index, lang] of ['en', 'zh'].entries())
        for (const p of entries) {
          await goto(p.id + '?lang=' + lang);
          assert.equal(await $('#proof-title').textContent(), p.title[index]);
          assert.equal(await $('#proof-graph .map-node[aria-pressed=true]').count(), 1);
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            p.id + ' ' + width + ' ' + lang
          );
          if ([critical, erdos, pfr, entries[3].id].includes(p.id) && (width === 390) === (lang === 'zh'))
            await audit();
          if (p.id === 'navier-stokes-navier_stokes_breakdown_R3') {
            const fits = await page.evaluate(() => {
              const box = document.querySelector('#proof-graph').getBoundingClientRect();
              return Array.from(document.querySelectorAll('#proof-graph .map-node')).every((node) => {
                const rect = node.getBoundingClientRect();
                return rect.left >= box.left && rect.right <= box.right;
              });
            });
            assert.ok(fits, 'Both columns of a small source map should be visible');
          }
          await click('[data-tab="lean"]');
          assert.ok(await $('.lean-source').isVisible());
          if (await $('#source-jump').count()) {
            await $('#source-jump').selectOption({ index: 1 });
            assert.equal(await $('#inspector h2').textContent(), await $('#source-jump').inputValue());
          }
        }
    }
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await page.goto(pathToFileURL(path.join(docs, 'index.html')).href + '#' + erdos);
    await click('#next');
    assert.match(await $('#inspector h2').textContent(), /Build two triples/);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.copiedText = text;
          },
        },
      });
    });
    await click('#share-example');
    const shared = await page.evaluate(() => window.copiedText);
    assert.ok(shared.startsWith('https://ai4anything-lab.github.io/ProofWalk/#' + erdos));
    assert.ok(shared.endsWith('example=a2-0'));
    await click('footer a[href="notices/index.html"]');
    assert.ok(await $('main.credits h1').isVisible());
    await click('a[href="../index.html"]');
    await $('#hero-graph svg').waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'Passed ' +
        entries.length * 4 +
        ' reader routes, interactions, example replay, SVG export, offline links, live intro, scene sharing, 36 visual proof frames at three widths, and 15 axe audits.'
    );
  } finally {
    await browser.close();
  }
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
