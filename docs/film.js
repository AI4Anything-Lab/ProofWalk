/* Shared by the live introduction and the offline vertical video. */
(function (root) {
  'use strict';
  const G = ProofWalkGeometry,
    C = ProofWalkCore;
  const pairs = [0, 1].map((offset) => {
    const example = C.binomialExample(4, offset);
    return { example, flow: G.factorFlow(example) };
  });
  const ease = (x) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, x)))) / 2;
  function sample(sec, lang) {
    sec = Math.min(17.999, Math.max(0, sec));
    const index = Math.floor(sec / 6),
      t = sec % 6;
    const state = { index, yaw: 0, tilt: 0, narrow: true };
    let title, question, answer, readout, note;
    if (index === 0) {
      const k = Math.floor(t / 2);
      state.t = G.zeros[k] + (G.zeros[k + 1] - G.zeros[k]) * ease(((t % 2) - 0.65) / 1.25);
      state.yaw = -0.52 * ease(t / 5);
      state.tilt = 0.09 * Math.sin(t);
      title = '黎曼 ζ 函数';
      question = '为什么这里有山峰？';
      answer = '|ζ| 越小，曲面越高。';
      readout = 't = ' + state.t.toFixed(5) + '     |ζ| ≈ ' + G.zetaAbs(0.5, state.t).toFixed(6);
      note = '金线的实部固定为 ½。数值图仅作示意。';
    } else if (index === 1) {
      const broken = t > 2.2 && t < 4.45;
      Object.assign(state, { a: 4, offset: Number(broken) }, pairs[Number(broken)]);
      state.yaw = 0.45 * Math.sin(t);
      title = 'Erdős #397';
      question = '六个下标，乘积相等？';
      readout =
        'B(4) B(10) B(' +
        state.example.c +
        ') ' +
        (broken ? '≠' : '=') +
        ' B(5) B(8) B(' +
        (state.example.c + 1) +
        ')';
      answer = broken
        ? '末项下标同时加一，配对断了。'
        : t > 4.45
          ? '复原，等式又成立了。'
          : '两边的素因子恰好配对。';
      note = 'B(n) 是从 2n 个元素中选 n 个的组合数。';
    } else {
      state.vectors = t < 1.7 ? [0, 1, 2, 3] : t < 3.4 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 8];
      state.sums = C.sumset(state.vectors);
      title = '四维超立方体';
      question = '逐个加点，会怎样？';
      answer = '和集从 4 个点长到 ' + state.sums.length + ' 个。';
      if (t < 1.7) answer = '从一个四点子空间出发。';
      readout =
        '|A| = ' +
        state.vectors.length +
        '     |A + A| = ' +
        state.sums.length +
        '     K ≈ ' +
        (state.sums.length / state.vectors.length).toFixed(2);
      note = '绿色为所选向量，紫色为和集中的其余向量。';
    }

    if (!lang) {
      if (index === 0) {
        title = 'Riemann zeta function';
        question = 'Why the peaks?';
        answer = 'Smaller |ζ| gives a higher peak.';
        note = 'Gold marks σ = ½. Numerical illustration only.';
      } else if (index === 1) {
        question = 'Can six indices all differ?';
        answer =
          state.example.lhs !== state.example.rhs
            ? 'Shift both final indices. Pairs break.'
            : t > 4.45
              ? 'Undo the shift. Equality returns.'
              : 'Each thread pairs equal primes.';
        note = 'B(n) counts ways to choose n objects from 2n.';
      } else {
        title = 'The 4D cube';
        question = 'Add another point?';
        answer =
          t < 1.7
            ? 'Start with a four-point subspace.'
            : 'The sumset grows from 4 points to ' + state.sums.length + '.';
        note = 'Mint marks A. Violet marks the remaining sums.';
      }
    }
    return { state, title, question, answer, readout, note, index, t };
  }
  function mount(lang, explore) {
    const $ = (id) => document.getElementById(id);
    const dialog = $('film'),
      canvas = $('film-canvas'),
      control = $('film-toggle'),
      seek = $('film-seek');
    const launch = $('watch-film'),
      close = $('film-close');
    const t = (en, zh) => (lang ? zh : en);
    let frame,
      previous,
      position = 0,
      running = false;
    const abort = new AbortController();
    const listen = (node, event, fn) => node.addEventListener(event, fn, { signal: abort.signal });
    function draw() {
      const shot = sample(position, lang);
      const { state, title, question, answer, note, readout, t } = shot;
      state.narrow = canvas.clientWidth < 550;
      ProofWalkPlots.draw(canvas, state, t * 1.15);
      dialog.dataset.shot = state.index;
      for (const [id, text] of Object.entries({ title, question, answer, note, readout })) {
        const el = $('film-' + id);
        if (el.textContent !== text) el.textContent = text;
      }
      $('film-time').textContent = String(Math.floor(position)).padStart(2, '0') + ' / 18 s';
      seek.value = position;
    }
    function tick(now) {
      if (!dialog.open) return;
      if (previous === null || now - previous >= 32) {
        if (previous !== null) position = Math.min(18, position + (now - previous) / 1000);
        previous = now;
        draw();
        if (position >= 18) {
          play(false);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function play(on) {
      cancelAnimationFrame(frame);
      running = on;
      previous = null;
      if (on) {
        if (position >= 18) position = 0;
        frame = requestAnimationFrame(tick);
      }
      control.textContent = on
        ? t('Pause', '暂停')
        : position >= 18
          ? t('Replay', '重播')
          : t('Play', '播放');
    }
    launch.textContent = t('18s demo', '18 秒演示');
    close.textContent = t('Explore ↗', '亲手试试 ↗');
    seek.setAttribute('aria-label', t('Time in seconds', '播放时间（秒）'));
    listen(launch, 'click', () => {
      position = 0;
      dialog.showModal();
      draw();
      play(true);
      control.focus();
    });
    listen(control, 'click', () => play(!running));
    listen(dialog, 'keydown', (event) => {
      if (event.code === 'Space' && event.target.tagName !== 'BUTTON') {
        event.preventDefault();
        if (!event.repeat) play(!running);
      }
    });
    listen(seek, 'input', () => {
      position = +seek.value;
      play(false);
      draw();
    });
    listen(dialog, 'close', () => {
      if (!dialog.open) play(false);
    });
    listen(document, 'visibilitychange', () => {
      if (document.hidden) play(false);
    });
    listen(close, 'click', () => {
      dialog.close();
      const { state, t } = sample(position, lang);
      explore(state, t * 1.15);
      $('sky-stage').scrollIntoView({ block: 'center' });
      $('plot').focus({ preventScroll: true });
    });
    const size = new ResizeObserver(() => {
      if (dialog.open) draw();
    });
    size.observe(canvas);
    return () => {
      play(false);
      size.disconnect();
      abort.abort();
      dialog.close();
    };
  }
  root.ProofWalkFilm = { sample, mount, ease };
})(globalThis);
