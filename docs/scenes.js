/* Mathematical examples, computed locally. Every scene states its explanatory scope. */
(function (root) {
  'use strict';
  const C = ProofWalkCore;
  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function mount(host, type, lang, initial) {
    const t = (en, zh) => (lang ? zh : en);
    host.replaceChildren();
    host.className = 'math-scene scene-' + type;
    const head = el('div', undefined, 'scene-heading');
    head.append(
      el('span', t('TRY THE MATHEMATICS', '亲手探索数学'), 'eyebrow'),
      el('span', t('Interactive example', '交互示例'), 'pill')
    );
    host.append(head);
    if (type === 'reflection') {
      host.append(el('h3', t('One bound. Two directions.', '同一个界，两个方向。')));
      const ns = 'http://www.w3.org/2000/svg';
      function s(tag, attrs, text) {
        const n = document.createElementNS(ns, tag);
        Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
        if (text !== undefined) n.textContent = text;
        return n;
      }
      const plot = s('svg', {
        viewBox: '0 0 650 180',
        role: 'img',
        'aria-label': t('Real parts of a hypothetical zero and its reflection', '假设零点与镜像的实部'),
      });
      plot.append(
        s('rect', { x: 325, y: 24, width: 265, height: 110, fill: '#402435', rx: 4 }),
        s('line', { x1: 60, y1: 125, x2: 590, y2: 125, stroke: '#93a5cc' }),
        s('line', {
          x1: 325,
          y1: 20,
          x2: 325,
          y2: 135,
          stroke: '#9afce9',
          'stroke-width': 2,
          'stroke-dasharray': '5 4',
        })
      );
      plot.append(
        s('text', { x: 325, y: 157, 'text-anchor': 'middle', class: 'axis-label' }, '½'),
        s('text', { x: 60, y: 157, 'text-anchor': 'middle', class: 'axis-label' }, '0'),
        s('text', { x: 590, y: 157, 'text-anchor': 'middle', class: 'axis-label' }, '1')
      );
      plot.append(
        s(
          'text',
          { x: 450, y: 44, 'text-anchor': 'middle', class: 'axis-label' },
          t('Excluded by h', '被 h 排除')
        )
      );
      const wire = s('path', {
        fill: 'none',
        stroke: '#ffb798',
        'stroke-width': 1.8,
        'stroke-dasharray': '4 4',
      });
      const point = s('circle', { cy: 100, r: 8, fill: '#59ffd7' }),
        mirror = s('circle', { cy: 100, r: 8, fill: '#ffab96' });
      const label = s('text', { y: 83, 'text-anchor': 'middle', class: 'axis-label' }),
        refLabel = s('text', { y: 83, 'text-anchor': 'middle', class: 'axis-label' });
      plot.append(wire, point, mirror, label, refLabel);
      host.append(plot);
      const controls = el('div', undefined, 'scene-controls'),
        input = el('input');
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.step = '1';
      input.value = initial?.percent ?? 22;
      input.setAttribute('aria-label', t('Hypothetical real part of s', 's 的假设实部'));
      const reset = el('button', t('Move to ½', '移到 ½'), 'small-button');
      reset.onclick = () => {
        input.value = '50';
        update();
      };
      controls.append(input, reset);
      host.append(controls);
      const status = el('p', undefined, 'scene-result');
      status.setAttribute('aria-live', 'polite');
      host.append(status);
      host.append(
        el(
          'p',
          t(
            'Hypothetical positions illustrate the closing lemma. The diagram does not evaluate ζ or locate its zeros.',
            '点的位置用于说明收尾引理。此图没有计算 ζ 函数，也没有定位实际零点。'
          ),
          'scene-note'
        )
      );
      function update() {
        const x = +input.value / 100,
          px = 60 + 530 * x,
          mx = 60 + 530 * (1 - x);
        point.setAttribute('cx', px);
        mirror.setAttribute('cx', mx);
        label.setAttribute('x', px);
        refLabel.setAttribute('x', Math.min(573, Math.max(77, mx)));
        refLabel.setAttribute('y', Math.abs(px - mx) < 145 ? 61 : 83);
        label.textContent = 'Re(s) = ' + x.toFixed(2);
        refLabel.textContent = x === 0.5 ? '' : '1 − Re(s) = ' + (1 - x).toFixed(2);
        wire.setAttribute('d', `M ${px} 100 Q 325 0 ${mx} 100`);
        status.textContent =
          x === 0.5
            ? t('Both bounds hold together only at Re(s) = ½.', '只有 Re(s) = ½ 时，两个上界才能同时满足。')
            : x < 0.5
              ? t(
                  'The reflection lies to the right of ½, contradicting h.',
                  '镜像位于 ½ 右侧，与前提 h 矛盾。'
                )
              : t(
                  'The original zero lies to the right of ½, contradicting h.',
                  '原零点位于 ½ 右侧，与前提 h 矛盾。'
                );
      }
      input.oninput = update;
      update();
      return () => 'x' + input.value;
    } else if (type === 'binomial') {
      host.append(el('h3', t('Make two enormous products agree.', '让两个巨大的乘积恰好相等。')));
      const controls = el('div', undefined, 'scene-controls'),
        label = el('label', t('Choose a', '选择 a')),
        input = el('input');
      input.id = 'binomial-a';
      input.type = 'range';
      input.min = 2;
      input.max = 8;
      input.value = initial?.a ?? 2;
      input.step = 1;
      label.htmlFor = input.id;
      const value = el('output');
      value.htmlFor = input.id;
      controls.append(label, input, value);
      host.append(controls);
      const perturb = el('button', t('Try c(a) + 1', '试试 c(a) + 1'), 'small-button perturb');
      let offset = initial?.offset ?? 0;
      perturb.onclick = () => {
        offset = 1 - offset;
        update();
      };
      controls.append(perturb);
      const triples = el('div', undefined, 'binomial-triples'),
        result = el('p', undefined, 'scene-result'),
        details = el('details'),
        summary = el('summary'),
        full = el('code');
      const ratios = el('div', undefined, 'ratios');
      const derivation = el('details', undefined, 'derivation');
      const balance = el('p', undefined, 'balance');
      derivation.append(
        el('summary', t('Where does 8a² + 8a + 1 come from?', '为什么偏偏取 8a² + 8a + 1？')),
        el(
          'p',
          t(
            'Write d = (2a + 1)². The first two fractions multiply to (4d − 1)/d. The last fraction is (c + 1)/(4c + 2). To make the product equal one, set the numerator equal to the denominator.',
            '令 d = (2a + 1)²。前两项相乘得到 (4d − 1)/d，最后一项是 (c + 1)/(4c + 2)。要让总乘积为 1，分子和分母必须相等。'
          )
        ),
        el('p', '(4d − 1)(c + 1) − d(4c + 2) = 2d − 1 − c', 'balance'),
        el(
          'p',
          t(
            'The terms containing dc cancel. Solving for c gives 2d − 1 = 8a² + 8a + 1. Lean checks the forward calculation with field_simp and ring on lines 69–71.',
            '含 dc 的两项正好抵消。令差为 0，就得到 c = 2d − 1 = 8a² + 8a + 1。Lean 在第 69–71 行用 field_simp 和 ring 正向验证这一点。'
          )
        ),
        balance
      );
      details.append(summary, full);
      result.setAttribute('aria-live', 'polite');
      host.append(
        triples,
        el(
          'p',
          t(
            'Divide each left factor by its partner on the right. Do the three ratios cancel?',
            '用左边每一项除以右边对应项。三个比值相乘，能恰好约成 1 吗？'
          ),
          'ratio-label'
        ),
        ratios,
        result,
        derivation,
        details,
        el(
          'p',
          t(
            'B(n) = choose(2n,n). We compute each product independently with BigInt. Change c by one to test why that polynomial matters. The general identity and infinitude come from the proof.',
            'B(n) = choose(2n,n)。两边乘积由 BigInt 独立计算。把 c 改动 1，看看为什么要选这个多项式。一般恒等式和无穷性由证明建立。'
          ),
          'scene-note'
        )
      );
      function update() {
        perturb.setAttribute('aria-pressed', String(!!offset));
        perturb.textContent = offset ? t('Restore c(a)', '恢复 c(a)') : t('Try c(a) + 1', '试试 c(a) + 1');
        const sample = C.binomialExample(+input.value, offset),
          equal = sample.lhs === sample.rhs;
        value.textContent = 'a = ' + sample.a + ' · c = ' + sample.c;
        balance.textContent =
          t('Here ', '当前 ') +
          'd = ' +
          sample.d +
          ',  2 × ' +
          sample.d +
          ' − 1 − ' +
          sample.c +
          ' = ' +
          (2 * sample.d - 1 - sample.c);
        triples.replaceChildren();
        for (const [list, side] of [
          [sample.left, t('LEFT INDICES', '左侧下标')],
          [sample.right, t('RIGHT INDICES', '右侧下标')],
        ]) {
          const row = el('div');
          row.append(el('span', side, 'eyebrow'));
          const chips = el('div', undefined, 'number-chips');
          list.forEach((n) => chips.append(el('span', String(n))));
          row.append(chips);
          triples.append(row);
        }
        ratios.replaceChildren();
        sample.ratios.forEach(([num, den], i) => {
          if (i) ratios.append('×');
          const pair = el('span', undefined, 'ratio');
          pair.setAttribute('role', 'img');
          pair.setAttribute('aria-label', num + ' / ' + den);
          pair.append(el('span', num), el('span', den));
          ratios.append(pair);
        });
        ratios.append(equal ? '= 1' : '≠ 1');
        result.classList.toggle('mismatch', !equal);
        result.textContent = equal
          ? t(
              '✓ Equal products · Six distinct indices · ' + String(sample.lhs).length + ' digits',
              '✓ 乘积相等 · 六个互异下标 · ' + String(sample.lhs).length + ' 位整数'
            )
          : t(
              'Still six distinct indices, but the products now differ. Only the last ratio changed.',
              '六个下标依然互异，乘积却不再相等。改变的只有最后一个比值。'
            );
        summary.textContent = equal
          ? t('See the exact integer', '查看精确整数')
          : t('Compare the exact products', '比较两个精确乘积');
        full.textContent = equal ? String(sample.lhs) : sample.lhs + ' ≠ ' + sample.rhs;
      }
      input.oninput = update;
      update();
      return () => 'a' + input.value + '-' + offset;
    } else if (type === 'doubling') {
      host.append(el('h3', t('Add a set to itself in F₂⁴.', '在 F₂⁴ 中把集合与自身相加。')));
      const hint = el(
        'p',
        t('Toggle a vector in A. Pairwise sums use bitwise XOR.', '点击 A 中的向量。两两相加对应按位异或。'),
        'scene-note'
      );
      host.append(hint);
      let selected = new Set(initial?.vectors ?? [0, 1, 4, 5]);
      const grids = el('div', undefined, 'vector-grids'),
        left = el('div'),
        right = el('div');
      left.append(el('span', 'A', 'math-label'));
      right.append(el('span', 'A + A', 'math-label'));
      const aGrid = el('div', undefined, 'vector-grid'),
        sumGrid = el('div', undefined, 'vector-grid');
      left.append(aGrid);
      right.append(sumGrid);
      grids.append(left, right);
      host.append(grids);
      const presets = el('div', undefined, 'scene-controls'),
        structured = el('button', t('A subspace', '子空间'), 'small-button'),
        scattered = el('button', t('A scattered set', '分散的集合'), 'small-button');
      presets.append(structured, scattered);
      host.append(presets);
      const result = el('p', undefined, 'scene-result');
      result.setAttribute('aria-live', 'polite');
      host.append(
        result,
        el(
          'p',
          t(
            'The 16 points are the binary vectors of F₂⁴. This finite example illustrates doubling. The general covering theorem is proved in the linked Lean source.',
            '这 16 个点是 F₂⁴ 的二进制向量。有限示例用于说明倍增，一般覆盖定理由链接的 Lean 源码证明。'
          ),
          'scene-note'
        )
      );
      const cover = el('section', undefined, 'cosets');
      const label = el('h4'),
        note = el('p'),
        partition = el('div', undefined, 'partition');
      const count = el('p', undefined, 'cover-count');
      count.setAttribute('aria-live', 'polite');
      cover.append(
        label,
        note,
        partition,
        count,
        el(
          'p',
          t(
            'For this example we start with H = span(A). Each row is one translate of H′. Filled cells belong to A. The proof obtains its starting cover and size estimates from a separate theorem.',
            '本例从 H = span(A) 出发。每行是 H′ 的一个平移，绿色格子属于 A。证明中，初始覆盖与大小估计来自另一个辅助定理。'
          ),
          'scene-note'
        )
      );
      host.append(cover);
      function renderCover() {
        const { span, width, cosets } = C.splitSpan(selected);
        const small = span.length <= selected.size;
        label.textContent = small
          ? t('Keep the subspace', '保留原子空间')
          : t('Split the subspace', '拆分子空间');
        note.textContent = small
          ? t('A is already a subspace. Take H′ = H.', 'A 本身就是子空间，取 H′ = H。')
          : t(
              'Choose H′ inside H so that |A|/2 < |H′| ≤ |A|. Each translate of H now splits into |H|/|H′| pieces.',
              '在 H 中选取满足 |A|/2 < |H′| ≤ |A| 的 H′。每个 H 的平移都拆成 |H|/|H′| 个小块。'
            );
        partition.replaceChildren();
        for (const coset of cosets) {
          const row = el('div', undefined, 'coset');
          const binary = (v) => v.toString(2).padStart(4, '0');
          row.append(el('span', binary(coset[0]) + ' + H′'));
          const cells = el('div');
          for (const v of coset) {
            const cell = el('span', binary(v), selected.has(v) ? 'present' : '');
            cell.setAttribute('aria-label', binary(v) + (selected.has(v) ? ' ∈ A' : ' ∉ A'));
            cells.append(cell);
          }
          row.append(cells);
          partition.append(row);
        }
        count.textContent =
          '|H| / |H′| = ' +
          span.length +
          ' / ' +
          width +
          ' = ' +
          cosets.length +
          t(cosets.length === 1 ? ' translate' : ' translates', ' 个平移');
      }
      const buttons = [],
        sumCells = [];
      for (let i = 0; i < 16; i++) {
        const binary = i.toString(2).padStart(4, '0'),
          b = el('button', binary);
        b.setAttribute('aria-label', t('Toggle vector ', '切换向量 ') + binary);
        b.onclick = () => {
          if (selected.has(i) && selected.size === 1) {
            result.textContent = t('Keep A nonempty.', '请保持 A 非空。');
            return;
          }
          selected.has(i) ? selected.delete(i) : selected.add(i);
          update();
        };
        aGrid.append(b);
        buttons.push(b);
        const cell = el('span', binary);
        sumGrid.append(cell);
        sumCells.push(cell);
      }
      function update() {
        renderCover();
        const sums = C.sumset([...selected]);
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(selected.has(i))));
        sumCells.forEach((s, i) => s.classList.toggle('present', sums.includes(i)));
        result.textContent = `|A| = ${selected.size}     |A + A| = ${sums.length}     K ${(sums.length * 100) % selected.size === 0 ? '=' : '≈'} ${(sums.length / selected.size).toFixed(2)}`;
      }
      structured.onclick = () => {
        selected = new Set([0, 1, 4, 5]);
        update();
      };
      scattered.onclick = () => {
        selected = new Set([0, 1, 2, 4, 8]);
        update();
      };
      update();
      return () =>
        'set-' +
        [...selected]
          .sort((a, b) => a - b)
          .map((v) => v.toString(16))
          .join('');
    }
  }
  root.ProofWalkScenes = { mount };
})(globalThis);
