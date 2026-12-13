/* One canvas, three question-driven experiments. Reuse the viewer in presentation mode. */
(function (root) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const C = ProofWalkCore,
    G = ProofWalkGeometry;
  const demos = ['critical', 'erdos', 'pfr'].map((id) => walkthroughs.find((w) => w.id === id));
  const states = demos.map((walk, index) => ({
    index,
    yaw: 0,
    tilt: 0,
    t: G.zeros[1],
    a: 4,
    offset: 0,
    vectors: [0, 1, 2, 4, 8],
  }));
  let current = 0,
    paused = null;
  function compute(s) {
    if (s.index === 1) {
      s.example = C.binomialExample(s.a, s.offset);
      s.flow = G.factorFlow(s.example);
    }
    if (s.index === 2) s.sums = C.sumset(s.vectors);
  }
  function make(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function icon(button, title, path) {
    button.title = title;
    button.setAttribute('aria-label', title);
    button.innerHTML =
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      path +
      '"/></svg>';
  }
  function mount(lang, onChange, shareLink) {
    const t = (en, zh) => (lang ? zh : en);
    const canvas = $('plot'),
      controls = $('plot-controls'),
      tabs = $('plot-tabs'),
      theater = $('theater'),
      nav = $('theater-nav');
    const titles = [
      t('The critical line', '黎曼临界线'),
      t('Erdős #397', 'Erdős #397'),
      t('The 4D cube', '四维超立方体'),
    ];
    const subtitles = [
      t('Riemann zeta function', '黎曼 ζ 函数'),
      t('Prime factor pairs', '素因子配对'),
      t('PFR and sumsets', 'PFR 与和集'),
    ];
    const legends = [
      t(
        'Drag to rotate. Peaks mark small |ζ|. Gold traces σ = ½. Numerical illustration only.',
        '拖动旋转。峰越高，|ζ| 越小。金线标出 σ = ½。图像仅作数值示意。'
      ),
      t(
        'Each thread pairs one prime factor. Red tips mark leftovers. B(n) = (2n choose n).',
        '每根线配对一个素因子。红点标记未配对项。B(n) 是从 2n 中选 n 的组合数。'
      ),
      t(
        'Drag to rotate. Toggle a vertex. Mint marks A, violet marks (A + A) ∖ A.',
        '拖动旋转，点击顶点。薄荷绿代表 A，紫色代表 (A + A) ∖ A。'
      ),
    ];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (paused === null || motion.matches) paused = motion.matches;
    const { scene, example } = C.route(location.hash);
    if (scene) {
      current = demos.findIndex((w) => w.id === scene);
      const initial = C.exampleInputs(current === 0 ? 'terrain' : demos[current].scene, example);
      if (initial) Object.assign(states[current], initial);
    }
    let s = states[current],
      time = 0,
      last = null,
      frame = 0,
      visible = false,
      drag = null,
      marks = [],
      output,
      input,
      action,
      token,
      description;
    const destroyFilm = ProofWalkFilm.mount(lang, (state, at) => {
      // Pick up the same camera, time and mathematical inputs from the live frame.
      states[state.index] = state;
      choose(state.index, true, at);
    });
    $('film-dismiss').setAttribute('aria-label', t('Close', '关闭'));
    const abort = new AbortController();
    const listen = (item, event, fn) => item.addEventListener(event, fn, { signal: abort.signal });
    function draw() {
      marks = ProofWalkPlots.draw(canvas, s, time);
    }
    function resize() {
      const width = canvas.clientWidth;
      if (!width) return;
      s.narrow = width < 550;
      canvas.width = Math.min(2200, Math.round(width * Math.min(2, Math.max(1.35, devicePixelRatio))));
      canvas.height = Math.round(canvas.width * 0.6);
      draw();
    }
    function tick(now) {
      if (last === null || now - last >= 1000 / 30 - 1) {
        if (last !== null) time += Math.min(0.08, (now - last) / 1000);
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      last = null;
      if (visible && !document.hidden && !paused && !drag && !$('film').open)
        frame = requestAnimationFrame(tick);
      icon(
        $('plot-play'),
        paused ? t('Play motion', '播放动画') : t('Pause motion', '暂停动画'),
        paused ? 'M6 4l13 8-13 8Z' : 'M8 5v14M16 5v14'
      );
    }
    const visibility = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      schedule();
    });
    const size = new ResizeObserver(resize);
    visibility.observe(canvas);
    size.observe(canvas);
    listen($('watch-film'), 'click', schedule);
    listen($('film'), 'close', schedule);
    listen(document, 'visibilitychange', schedule);
    listen(motion, 'change', () => {
      paused = motion.matches;
      schedule();
    });
    listen($('plot-play'), 'click', () => {
      paused = !paused;
      schedule();
    });
    icon($('plot-reset'), t('Reset view', '重置视角'), 'M4 10a8 8 0 1 1 1 7M4 4v6h6');
    listen($('plot-reset'), 'click', () => {
      s.yaw = 0;
      s.tilt = 0;
      time = 0;
      draw();
    });
    icon(
      $('plot-share'),
      t('Copy link to this experiment', '复制当前实验链接'),
      'M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'
    );
    let shared = !!(scene && example);
    function plotURL() {
      const hash = C.hash({
        id: 'library',
        lang: lang ? 'zh' : 'en',
        scene: demos[current].id,
        example: current === 0 ? 't' + s.t : token,
      });
      try {
        history.replaceState(null, '', hash);
      } catch {}
      return hash;
    }
    listen($('plot-share'), 'click', () => {
      shared = true;
      shareLink(plotURL(), controls);
    });
    icon($('plot-export'), t('Save poster as PNG', '保存 PNG 海报'), 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
    listen($('plot-export'), 'click', () => {
      const poster = make('canvas'),
        art = make('canvas');
      poster.width = 1920;
      poster.height = 1080;
      art.width = 1600;
      art.height = 960;
      ProofWalkPlots.draw(art, { ...s, narrow: false }, time);
      const ctx = poster.getContext('2d');
      ctx.fillStyle = '#070b15';
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.drawImage(art, 160, 50);
      ctx.fillStyle = '#72f7d4';
      ctx.font = 'bold 39px Manrope, sans-serif';
      ctx.fillText('ProofWalk', 68, 79);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#eef6ff';
      ctx.fillText(titles[current], 1850, 79);
      ctx.textAlign = 'center';
      ctx.font = '30px monospace';
      ctx.fillText(description, 960, 982, 1740);
      ctx.fillStyle = '#acbcd5';
      ctx.font = '24px Manrope, sans-serif';
      ctx.fillText(
        legends[current].replace(/^Drag to rotate. (Toggle a vertex. )?|^拖动旋转[。，](点击顶点。)?/, '') +
          '   ·   github.com/AI4Anything-Lab/ProofWalk',
        960,
        1042,
        1760
      );
      const a = make('a');
      a.download = 'ProofWalk-' + demos[current].id + '.png';
      a.href = poster.toDataURL();
      a.click();
    });
    function collapse() {
      if (theater.open) theater.close();
      $('sky-stage').style.height = '';
      $('sky-stage').append($('observatory'));
      icon($('plot-expand'), t('Presentation mode', '演示模式'), 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6');
    }
    collapse();
    listen(theater, 'cancel', (event) => {
      event.preventDefault();
      collapse();
      $('plot-expand').focus();
    });
    listen($('plot-expand'), 'click', () => {
      if (theater.open) collapse();
      else {
        $('sky-stage').style.height = $('sky-stage').offsetHeight + 'px';
        theater.append($('observatory'));
        theater.showModal();
        icon($('plot-expand'), t('Exit presentation', '退出演示'), 'M5 5l14 14M5 19 19 5');
        resize();
      }
      $('plot-expand').focus({ preventScroll: true });
    });
    function update() {
      compute(s);
      if (current === 0) {
        token = null;
        description = 't = ' + s.t.toFixed(5) + '     |ζ(½ + it)| ≈ ' + G.zetaAbs(0.5, s.t).toFixed(6);
        output.textContent = 't = ' + s.t.toFixed(5);
        input.value = s.t;
        input.setAttribute('aria-valuetext', description);
      } else if (current === 1) {
        token = 'a' + s.a + '-' + s.offset;
        const { lhs, rhs, left, right } = s.example;
        const expr = (list) => list.map((n) => 'B(' + n + ')').join(' ');
        description = expr(left) + (lhs === rhs ? ' = ' : ' ≠ ') + expr(right);
        output.textContent = 'a = ' + s.a;
        input.value = s.a;
        action.textContent = s.offset ? t('Restore', '复原') : t('Break it +1', '打破等式 +1');
        action.setAttribute('aria-pressed', String(!!s.offset));
        $('plot-equation').textContent = description;
      } else {
        token = 'set-' + s.vectors.map((v) => v.toString(16)).join('');
        description =
          '|A| = ' +
          s.vectors.length +
          '    |A + A| = ' +
          s.sums.length +
          '    K ≈ ' +
          (s.sums.length / s.vectors.length).toFixed(2);
        output.textContent = description;
        Array.from($('plot-vectors').children).forEach((button, i) => {
          button.setAttribute('aria-pressed', String(s.vectors.includes(i)));
          button.disabled = s.vectors.length === 1 && s.vectors[0] === i;
          button.classList.toggle('sum', s.sums.includes(i));
        });
      }
      controls.querySelector('#share-fallback')?.remove();
      if (shared) plotURL();
      canvas.setAttribute('aria-label', titles[current] + '. ' + description);
      onChange(demos[current], token);
      draw();
    }
    function toggle(i) {
      if (s.vectors.includes(i)) {
        if (s.vectors.length === 1) return;
        s.vectors = s.vectors.filter((v) => v !== i);
      } else s.vectors.push(i);
      s.vectors.sort((a, b) => a - b);
      update();
    }
    function choose(i, user = true, at = 0) {
      if (user) {
        shared = false;
        try {
          history.replaceState(
            null,
            '',
            C.hash({ id: 'library', lang: lang ? 'zh' : 'en', scene: demos[i].id })
          );
        } catch {}
      }
      current = i;
      s = states[i];
      time = at;
      for (const parent of [tabs, nav])
        Array.from(parent.children).forEach((item, n) => item.setAttribute('aria-pressed', String(n === i)));
      $('plot-title').textContent = ['ζ(σ + it)', 'B(n) = C(2n, n)', 'A + A   ⊆   𝔽₂⁴'][i];
      $('plot-note').textContent = legends[i];
      $('observatory').dataset.scene = demos[i].id;
      output = make('output');
      action = make('button');
      action.id = 'plot-action';
      controls.replaceChildren(output);
      if (i < 2) {
        input = make('input');
        input.type = 'range';
        input.id = 'plot-slider';
        input.min = i ? 2 : 10;
        input.max = i ? 8 : 35;
        input.step = i ? 1 : 0.00001;
        input.setAttribute(
          'aria-label',
          i ? t('Construction parameter a', '构造参数 a') : t('Imaginary part t', '虚部 t')
        );
        input.oninput = () => {
          if (i) s.a = +input.value;
          else s.t = +input.value;
          update();
        };
        controls.append(input, action);
        if (!i) {
          action.textContent = t('Next zero →', '下一零点 →');
          action.onclick = () => {
            s.t = G.zeros.find((z) => z > s.t + 0.000005) ?? G.zeros[0];
            update();
          };
        } else {
          const equation = make('span');
          equation.id = 'plot-equation';
          equation.setAttribute('aria-live', 'polite');
          controls.append(equation);
          action.onclick = () => {
            s.offset = 1 - s.offset;
            update();
          };
        }
      } else {
        const row = make('div');
        row.id = 'plot-vectors';
        for (let j = 0; j < 16; j++) {
          const b = make('button', j.toString(16).toUpperCase());
          b.title = b.ariaLabel = j.toString(2).padStart(4, '0');
          b.onclick = () => toggle(j);
          row.append(b);
        }
        action.textContent = t('Subspace', '子空间');
        action.onclick = () => {
          s.vectors = [0, 1, 2, 3];
          update();
        };
        controls.append(action, row);
      }
      update();
      resize();
      if (!motion.matches)
        canvas.animate(
          [
            { opacity: 0.45, transform: 'scale(.965)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 370, easing: 'ease-out' }
        );
    }
    tabs.setAttribute('aria-label', t('Choose a visualization', '选择可视化'));
    tabs.replaceChildren();
    nav.replaceChildren();
    states.forEach((state, i) => {
      compute(state);
      const thumb = make('canvas');
      thumb.width = 320;
      thumb.height = 192;
      thumb.setAttribute('aria-hidden', 'true');
      ProofWalkPlots.draw(thumb, state, 0, true);
      const tab = make('button'),
        navButton = make('button', titles[i]),
        copy = make('span');
      copy.append(make('small', '0' + (i + 1) + '   /   ' + subtitles[i]), make('strong', titles[i]));
      tab.append(thumb, copy, make('i'));
      tab.onclick = navButton.onclick = () => choose(i);
      tabs.append(tab);
      nav.append(navButton);
    });
    function rotate(yaw, tilt) {
      s.yaw = current === 0 ? Math.max(-1.05, Math.min(0.32, yaw)) : yaw;
      s.tilt = Math.max(-0.18, Math.min(0.18, tilt));
      draw();
    }
    listen(canvas, 'keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      rotate(
        s.yaw + (e.key === 'ArrowLeft' ? -0.1 : e.key === 'ArrowRight' ? 0.1 : 0),
        s.tilt + (e.key === 'ArrowDown' ? 0.04 : e.key === 'ArrowUp' ? -0.04 : 0)
      );
    });
    listen(canvas, 'pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: s.yaw, tilt: s.tilt, moved: false };
      schedule();
    });
    listen(canvas, 'pointermove', (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (drag.moved) rotate(drag.yaw + dx * 0.006, drag.tilt + dy * 0.003);
    });
    listen(canvas, 'pointerup', (e) => {
      if (drag?.id !== e.pointerId || drag.moved) return;
      const box = canvas.getBoundingClientRect(),
        x = ((e.clientX - box.left) * 800) / box.width,
        y = ((e.clientY - box.top) * 480) / box.height;
      const distances = marks.map(([X, Y]) => Math.hypot(x - X, y - Y));
      const i = distances.indexOf(Math.min(...distances));
      if (i < 0 || distances[i] > Math.max(22, 13000 / box.width)) return;
      if (current === 2) toggle(i);
      else if (current === 0) {
        s.t = G.zeros[i];
        update();
      }
    });
    listen(canvas, 'lostpointercapture', () => {
      drag = null;
      schedule();
    });
    choose(current, false);
    schedule();
    return {
      destroy() {
        destroyFilm();
        abort.abort();
        visibility.disconnect();
        size.disconnect();
        cancelAnimationFrame(frame);
        if (theater.open) collapse();
      },
    };
  }
  root.ProofWalkObservatory = { mount };
})(globalThis);
