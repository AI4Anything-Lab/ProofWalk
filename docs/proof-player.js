'use strict';
(function (root) {
  function mount(host, { tour, proof, lang, select, stop, highlight, share, trial }) {
    const t = (en, zh) => (lang ? zh : en);
    const stages = ProofWalkFrames[tour.id];
    const list = tour.nodes.flatMap((node, i) =>
      stages[node.id].map((frame, part) => ({ ...frame, node, i, part }))
    );
    const $ = (s) => host.querySelector(s);
    const defaults = {
      a: 2,
      edge: 1,
      mask: 0,
      miss: false,
      bump: 0,
      test: 0,
      start: 2,
      x: 22,
      h: 1,
      expand: 0,
      size: 5,
      width: 4,
      pick: 0,
      point: 8,
      rep: 0,
      shift: 5,
      branch: 5,
    };
    let state = { ...defaults, ...(trial || {}) },
      index = -1;
    host.id = 'visual-proof';
    host.tabIndex = -1;
    host.setAttribute('aria-labelledby', 'proof-question');
    host.innerHTML = `<div class="pw-head">
   <span class="pw-brand">${t('VISUAL PROOF', '图解证明')}</span>
   <select id="proof-chapter" aria-label="${t('Choose a chapter', '选择证明步骤')}"></select>
   <button type="button" class="pw-map">${t('Proof map ↓', '证明图 ↓')}</button>
 </div>
 <div class="pw-layout">
  <div class="pw-lesson">
   <div class="pw-kicker"></div>
   <h2 id="proof-question" aria-live="polite"></h2>
   <p class="pw-why"></p>
   <div class="pw-links"><button type="button" id="proof-source" aria-controls="proof-code" aria-expanded="false"></button>
   <button type="button" id="proof-share">${t('Share this step ↗', '分享此步（含试探）↗')}</button></div>
  </div>
  <div class="pw-stage">
   <div class="pw-art"></div>
   <div class="pw-tools"></div>
   <div class="pw-feedback" role="status"></div>
  </div>
 </div>
 <div class="pw-foot">
  <button type="button" id="proof-back">${t('← Back', '← 上一帧')}</button>
  <div class="pw-timeline"><span></span><div class="pw-progress"></div></div>
  <button type="button" id="proof-next"></button>
 </div>
 <div id="proof-code" hidden><a target="_blank" rel="noopener"></a><pre tabindex="0"><code></code></pre></div>`;
    const chapter = $('#proof-chapter'),
      code = $('#proof-code'),
      source = $('#proof-source'),
      next = $('#proof-next'),
      back = $('#proof-back');
    for (const [i, n] of tour.nodes.entries())
      chapter.add(new Option(String(i + 1).padStart(2, '0') + '　' + n.label[lang], n.id));
    const ticks = list.map((f, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = i + 1 + '. ' + f.title[lang];
      btn.setAttribute('aria-label', btn.title);
      if (f.part === 0) btn.className = 'pw-divider';
      btn.onclick = () => jump(i);
      $('.pw-progress').append(btn);
      return btn;
    });
    const gotoTop = () => host.scrollIntoView({ block: 'start' });
    function jump(i) {
      if (!list[i]) return;
      stop();
      const { node, part } = list[i];
      select(node.id, true, part);
      const box = host.getBoundingClientRect();
      if (box.top < -15 || box.bottom > innerHeight + 8) gotoTop();
    }
    function move(delta) {
      jump(index + delta);
    }
    chapter.onchange = () => jump(list.findIndex((f) => f.node.id === chapter.value));
    back.onclick = () => move(-1);
    next.onclick = () => (index === list.length - 1 ? jump(0) : move(1));
    $('.pw-map').onclick = () => {
      const map = document.getElementById('proof-graph');
      map.closest('.workspace').scrollIntoView({ block: 'start' });
      map.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
    };
    $('#proof-share').onclick = () => share(currentTrial());
    source.onclick = () => {
      stop();
      code.hidden = !code.hidden;
      source.setAttribute('aria-expanded', String(!code.hidden));
      if (!code.hidden) code.scrollIntoView({ block: 'nearest' });
    };
    function draw(sliding = false) {
      const f = list[index];
      const previous = new Map();
      const trace = f.id === 'choose' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      const points = () => host.querySelectorAll('[data-set=point]');
      if (trace) for (const b of points()) previous.set(b.dataset.value, b.getBoundingClientRect());
      const { art, controls, feedback } = ProofWalkArt[tour.id](f.id, state, t);
      $('.pw-art').innerHTML = art;
      if (!sliding) $('.pw-tools').innerHTML = controls;
      $('.pw-feedback').textContent = feedback;
      if (trace)
        for (const b of points()) {
          const old = previous.get(b.dataset.value);
          if (!old) continue;
          const pos = b.getBoundingClientRect();
          b.animate(
            [
              { transform: 'translate(' + (old.left - pos.left) + 'px,' + (old.top - pos.top) + 'px)' },
              { transform: 'none' },
            ],
            { duration: 440, easing: 'ease-out' }
          );
        }
      const missing = tour.id === 'critical' && f.i >= 2 && !state.h;
      const failed =
        (f.id === 'choose' && state.width !== ProofWalkReasoning.cover(state.size).best) ||
        (f.id === 'balance' && state.bump) ||
        (f.id === 'both' && state.test) ||
        (f.id === 'collision' && state.edge);
      host.classList.toggle('pw-trial', !!(missing || failed));
      $('.pw-kicker').textContent =
        (missing
          ? t('Trial without h', '试验 · 已关闭前提 h')
          : failed
            ? t('Outside the construction', '试验 · 已改变原构造')
            : tour.id === 'critical'
              ? t('Conditional on h', '以 h 为前提')
              : tour.id === 'pfr'
                ? t('PFR · Covering argument', 'PFR · 覆盖论证')
                : t('Erdős #397', 'Erdős #397')) +
        '　/　' +
        (f.i + 1) +
        '.' +
        (f.part + 1);
      $('.pw-why').textContent =
        f.id === 'cancel' && state.mask !== 3
          ? t(
              'We want the first two columns to simplify to one fraction. A factor may cancel across a multiplication sign if one copy sits above a bar and the other below. Find both pairs. What stays in the denominator?',
              '先把前两列合并成一个分式。乘法允许跨列约分，但同一个因子必须在分子、分母各出现一次。试着找出两对能约掉的因子。分母里还剩什么？'
            )
          : f.id === 'balance' && state.bump
            ? t(
                'Increasing c by one subtracts one from 2d−1−c. Now the numerator is exactly one smaller than the denominator. The ratio is below 1, even though the six indices still differ.',
                '把 c 加一，2d−1−c 就减少一。现在分子恰好比分母小一，乘积比小于 1，六个下标依然互异。'
              )
            : missing
              ? t(
                  'The reflected pair survives as a consequence of symmetry. We no longer have a reason to exclude either point on the right. Restore h to follow the conditional proof.',
                  '对称性依然给出一对镜像点。关掉 h 后，就失去了排除右侧零点的依据。恢复 h 可继续查看原证明。'
                )
              : f.why[lang];
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-set]');
      if (!b) return;
      stop();
      const name = b.dataset.set,
        v = Number(b.dataset.value);
      if (name === 'match') {
        state.miss = v === 4;
        if (!state.miss) state.mask ^= v;
      } else state[name] = v;
      if (name === 'size') {
        state.pick = 0;
        state.width = ProofWalkReasoning.cover(v).best;
      }
      draw();
      const replacement =
        $('[data-set="' + name + '"][data-value="' + v + '"]') || $('[data-set="' + name + '"]');
      replacement?.focus({ preventScroll: true });
    });
    host.addEventListener('input', (e) => {
      if (e.target.dataset.range === 'x') {
        stop();
        state.x = Number(e.target.value);
        draw(true);
      }
    });
    // Keep capture on the stage because each redraw replaces the SVG.
    const art = $('.pw-art');
    let drag = null;
    function dragProjection(e) {
      if (!drag || e.pointerId !== drag.id || !$('.pw-complex')) return;
      const percent = Math.round((e.clientX - drag.zero) / drag.unit);
      state.x = Math.max(0, Math.min(100, drag.mirror ? 100 - percent : percent));
      $('[data-range=x]').value = state.x;
      draw(true);
    }
    art.onpointerdown = (e) => {
      const plane = e.target.closest('.pw-complex');
      if (!plane || !e.isPrimary || e.button !== 0) return;
      stop();
      const { left, top, width, height } = plane.getBoundingClientRect();
      const { x1, x2 } = plane.dataset;
      drag = {
        id: e.pointerId,
        zero: left + (width * Number(x1)) / plane.viewBox.baseVal.width,
        unit: (width * (Number(x2) - Number(x1))) / plane.viewBox.baseVal.width / 100,
        mirror: e.clientY > top + height / 2,
      };
      art.setPointerCapture(e.pointerId);
      dragProjection(e);
    };
    art.onpointermove = dragProjection;
    art.onlostpointercapture = () => {
      drag = null;
    };
    function show(id, part = 0) {
      drag = null;
      const base = list.findIndex((f) => f.node.id === id);
      index = base + (stages[id][part] ? part : 0);
      const f = list[index],
        node = f.node;
      if (!index && id === tour.nodes[0].id && part === 0 && host.dataset.frame === list.at(-1).id)
        state = { ...defaults };
      if (f.i < 2) state.h = 1;
      chapter.value = id;
      host.dataset.frame = f.id;
      $('#proof-question').textContent = f.title[lang];
      $('.pw-timeline span').textContent = String(index + 1).padStart(2, '0') + ' / ' + list.length;
      ticks.forEach((btn, i) => {
        btn.classList.toggle('past', i < index);
        if (index === i) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });
      back.disabled = index === 0;
      next.textContent =
        index === list.length - 1 ? t('Replay ↺', '重新演练 ↺') : t('Continue →', '继续推导 →');
      const [lo, hi] = f.lines;
      const span = 'L' + lo + (hi > lo ? '–' + hi : '');
      source.textContent = 'Lean · ' + span + '  ⌄';
      const link = $('#proof-code a');
      link.href = ProofWalkCore.sourceURL(proof, lo, hi);
      link.textContent =
        t('Related Lean source', '相关 Lean 原文') + ' · ' + proof.path.split('/').pop() + ' ' + span + ' ↗';
      const excerpt = $('#proof-code code');
      excerpt.replaceChildren();
      excerpt.parentElement.scrollTop = 0;
      const lines = node.code.split('\n');
      for (let i = lo; i <= hi; i++) {
        const line = document.createElement('span');
        line.className = 'pw-code-line';
        line.dataset.line = i;
        highlight(line, lines[i - node.lines[0]]);
        excerpt.append(line, document.createTextNode('\n'));
      }
      draw();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('.pw-art').animate(
          [
            { opacity: 0.4, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 240 }
        );
    }
    function currentTrial() {
      const byFrame = {
        erdos: {
          seed: ['a'],
          pairs: ['a'],
          target: ['a'],
          order: ['a'],
          collision: ['a', 'edge'],
          divide: ['a'],
          factorial: ['a', 'expand'],
          twice: ['a'],
          cancel: ['a', 'mask', 'miss'],
          solve: ['a'],
          balance: ['a', 'bump'],
          both: ['a', 'test'],
          recover: ['start'],
          infinite: ['start'],
        },
        critical: {
          mirror: ['x'],
          assume: ['x', 'h'],
          contradict: ['x', 'h'],
          left: ['x', 'h'],
          flip: ['x', 'h'],
          right: ['x', 'h'],
          intersect: ['x', 'h'],
        },
        pfr: {
          xor: ['size', 'pick'],
          goal: ['size'],
          span: ['size'],
          fork: ['branch'],
          choose: ['size', 'width', 'point'],
          split: ['size'],
          translate: ['size', 'rep', 'shift'],
        },
      };
      const keys = byFrame[tour.id]?.[list[index]?.id] || [];
      return Object.fromEntries(
        keys.filter((key) => state[key] !== defaults[key]).map((key) => [key, state[key]])
      );
    }
    return {
      show,
      move,
      currentTrial,
      get part() {
        return list[index]?.part || 0;
      },
    };
  }
  root.ProofWalkPlayer = { mount };
})(globalThis);
