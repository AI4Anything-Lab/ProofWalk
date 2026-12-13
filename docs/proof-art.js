// All markup here is authored locally. Numeric inputs come from bounded controls.
// The algebra is always visible alongside any finite witness.
(function (root) {
  'use strict';
  const M = ProofWalkReasoning;
  const div = (name, body) => `<div class="${name}">${body}</div>`;
  const row = (...items) => div('pw-equation', items.map((x) => `<span>${x}</span>`).join(''));
  const tone = (body, name = 'mint') => `<span class="pw-${name}">${body}</span>`;
  const frac = (top, bottom) =>
    `<span class="pw-frac"><span>${top}</span><span class="pw-sr"> / </span><span>${bottom}</span></span>`;
  const note = (x) => div('pw-annotation', x);
  const result = (x, good = true) => div('pw-result ' + (good ? '' : 'pw-error'), x);
  const card = (value, caption, color = 'mint') =>
    div('pw-chip pw-' + color, `<strong>${value}</strong><small>${caption}</small>`);
  const group = (...items) => div('pw-tiles', items.join(''));
  const control = (key, value, label, pressed) =>
    `<button type="button" data-set="${key}" data-value="${value}" ${pressed === undefined ? '' : 'aria-pressed="' + pressed + '"'}>${label}</button>`;
  const options = (key, values, current, prefix = '') =>
    values.map((n) => control(key, n, prefix + n, n === current)).join('');
  const scene = (art, controls = '', feedback = '') => ({ art, controls, feedback });
  const arrows = `<span class="pw-arrow" aria-hidden="true">→</span>`;
  const down = div('pw-arrow', '↓');
  const k13 = 'K<sup>13/2</sup>',
    k11 = 'K<sup>11/2</sup>';
  function erdos(id, state, t) {
    const a = state.a,
      f = M.family(a),
      c = f.c;
    const choose = options('a', [2, 3, 4, 5], a, 'a = ');
    const left = ['a', '2a+2', 'c'],
      right = ['a+1', '2a', 'c+1'];
    const cols = (asB = false) =>
      group(
        ...left.map((l, i) =>
          div(
            'pw-pair',
            card(asB ? 'B(' + l + ')' : l, asB ? 'B(' + f.left[i] + ')' : f.left[i]) +
              div('pw-delta', asB ? '↓' : ['+1', '−2', '+1'][i] + ' ↓') +
              card(
                asB ? 'B(' + right[i] + ')' : right[i],
                asB ? 'B(' + f.right[i] + ')' : f.right[i],
                'violet'
              )
          )
        )
      );
    switch (id) {
      case 'seed': {
        const B = (n) => Number(ProofWalkCore.centralBinomial(n));
        const pascal = Array.from({ length: 2 * a + 1 }, (_, j) => {
          let v = 1;
          return div(
            'pw-pascal-row',
            Array.from({ length: j + 1 }, (_, i) => {
              if (i) v = (v * (j - i + 1)) / i;
              return `<span class="${2 * i === j ? 'middle' : ''} ${j === 2 * a && i === a ? 'chosen' : ''}">${v}</span>`;
            }).join('')
          );
        }).join('');
        return scene(
          row('B(n) =', frac('(2n)!', '(n!)²'), tone('B(' + a + ') = ' + B(a))) +
            div('pw-pascal', pascal) +
            note(
              t('Middle of row ', '杨辉三角第 ') +
                2 * a +
                t(' of Pascal’s triangle, counting from row 0', ' 行的正中间，从第 0 行数起')
            ) +
            result('c = 8a² + 8a + 1 = ' + c),
          choose,
          t('Try an index a. It also fixes c.', '改变 a，观察 c 如何跟着变。')
        );
      }
      case 'pairs':
      case 'target':
        return scene(
          note('a = ' + a + '　·　c = ' + c) +
            cols(id === 'target') +
            (id === 'pairs'
              ? row(
                  tone('M = (' + f.left.join(', ') + ')'),
                  tone('N = (' + f.right.join(', ') + ')', 'violet')
                )
              : row(
                  tone('B(' + f.left.join(') · B(') + ')'),
                  '≟',
                  tone('B(' + f.right.join(') · B(') + ')', 'violet')
                ) + note(t('Six distinct indices  ∧  equal products', '六个下标互异  ∧  两排乘积相等'))),
          choose
        );
      case 'order':
      case 'collision': {
        const x = id === 'collision' && state.edge ? 1 : a;
        const w = M.family(x),
          numbers = [x, x + 1, 2 * x, 2 * x + 2, w.c, w.c + 1];
        const gaps = numbers.slice(1).map((n, i) => n - numbers[i]);
        const chain = ['a', 'a+1', '2a', '2a+2', 'c', 'c+1']
          .map((n, i) =>
            card(
              n,
              numbers[i],
              !w.distinct && [1, 2].includes(i) ? 'coral' : [0, 3, 4].includes(i) ? 'mint' : 'violet'
            )
          )
          .join('');
        return scene(
          div('pw-order', chain) +
            note(t('Five consecutive gaps', '五个相邻间距')) +
            div(
              'pw-gaps',
              ['1', 'a−1', '2', '8a²+6a−1', '1']
                .map((v, i) =>
                  tone(v + (i === 1 || i === 3 ? ' = ' + gaps[i] : ''), gaps[i] ? 'mint' : 'coral')
                )
                .join('')
            ) +
            result(
              w.distinct
                ? 'a < a+1 < 2a < 2a+2 < c < c+1'
                : t('Collision!  a+1 = 2a = 2', '出现重复！ a+1 = 2a = 2'),
              w.distinct
            ),
          id === 'collision'
            ? control('edge', 1, t('Try a = 1', '试试 a = 1'), !!state.edge) +
                control('edge', 0, 'a = ' + a, !state.edge)
            : choose,
          t('Mint and purple mark the two lists.', '绿色和紫色分别标出两组下标。')
        );
      }
      case 'divide':
        return scene(
          note(t('Top product ÷ bottom product', '上排乘积 ÷ 下排乘积')) +
            div(
              'pw-ratios',
              left
                .map((n, i) => frac(tone('B(' + n + ')'), tone('B(' + right[i] + ')', 'violet')))
                .join(' × ')
            ) +
            down +
            row(tone('1/R(a)'), '×', tone('R(2a) · R(2a+1)', 'gold'), '×', tone('1/R(c)')) +
            result('R(n) = B(n+1) / B(n)'),
          '',
          t('Read the first and last columns in reverse.', '第一列和最后一列取倒数。')
        );
      case 'factorial': {
        const mark = (v) => `<span class="pw-violet ${state.expand ? 'pw-cut' : ''}">${v}</span>`;
        return scene(
          row(frac('B(n+1)', 'B(n)'), '=', frac('(2n+2)!', '((n+1)!)²'), '×', frac('(n!)²', '(2n)!')) +
            down +
            row(
              frac('(2n+2)(2n+1)' + mark('(2n)!'), '(n+1)²' + mark('(n!)²')),
              '×',
              frac(mark('(n!)²'), mark('(2n)!'))
            ) +
            (state.expand
              ? result('R(n) = ' + frac('2(2n+1)', 'n+1'))
              : note(t('Find the repeated factorials in purple.', '找出紫色的重复阶乘。'))),
          control(
            'expand',
            +!state.expand,
            state.expand ? t('Restore factors', '还原因子') : t('Cancel factorials', '约去阶乘')
          )
        );
      }
      case 'twice': {
        const mid = `<span class="pw-cut pw-violet">B(2a+1)</span>`;
        return scene(
          row(frac('B(2a+2)', mid), '×', frac(mid, 'B(2a)')) +
            down +
            row(frac('2(4a+3)', '2a+2'), '×', frac('2(4a+1)', '2a+1')) +
            result(frac('2(4a+3)(4a+1)', '(a+1)(2a+1)')),
          '',
          'R(n) = 2(2n+1) / (n+1)'
        );
      }
      case 'cancel': {
        const mark = (v, bit, color) =>
          `<span class="pw-match pw-${color} ${state.mask & bit ? 'pw-cut' : ''}">${v}</span>`;
        const u = mark('(a+1)', 1, 'mint'),
          v = mark('2', 2, 'violet');
        const done = state.mask === 3;
        const den = state.miss ? tone('(2a+1)', 'coral') : '(2a+1)';
        const remaining =
          (state.mask & 2 ? '' : tone('2', 'violet') + ' · ') + (state.mask & 1 ? '' : tone('(a+1)') + ' · ');
        return scene(
          note(t('Columns 1 and 2', '前两列')) +
            row(frac(u, v + den), '×', frac(v + '(4a+3)(4a+1)', u + den)) +
            down +
            (done
              ? row(frac('(4a+3)(4a+1)', '(2a+1)²'), '=', tone(frac('4d−1', 'd'), 'gold'), 'd = (2a+1)²') +
                result(frac('4d−1', 'd') + ' × ' + frac('c+1', '4c+2') + ' = 1 ?')
              : row(frac(remaining + '(4a+3)(4a+1)', remaining + den + '²')) +
                note(t('Pairs cancelled', '已约去的因子对数') + '　' + (state.mask ? 1 : 0) + ' / 2')),
          [1, 2, 4]
            .map((bit, i) => control('match', bit, ['a+1', '2', '2a+1'][i], !!(state.mask & bit)))
            .join(''),
          state.miss
            ? t(
                'Both copies of 2a+1 are downstairs. They multiply to d.',
                '两个 2a+1 都在分母，乘起来正好是 d。'
              )
            : done
              ? t('Now bring back column 3.', '再乘回第三列。')
              : t('Select a common factor to cross out both copies.', '选择公因子，同时划掉两处。')
        );
      }
      case 'solve': {
        const struck = `<span class="pw-cut pw-violet">4dc</span>`;
        return scene(
          note('d = (2a+1)²　·　(4a+3)(4a+1) = 4d−1') +
            row(frac('4d−1', 'd'), '×', frac('c+1', '4c+2'), '= 1') +
            row(tone('(4d−1)(c+1)'), '−', tone('d(4c+2)', 'violet'), '= 0') +
            down +
            row('(' + struck + ' + 4d − c − 1)', '−', '(' + struck + ' + 2d)') +
            row('2d − 1 − c = 0') +
            result('c = 2(2a+1)² − 1 = 8a²+8a+1'),
          '',
          t('Discovery step · Lean verifies the chosen c.', '倒推构造 · 对应的 Lean 代码验证选好的 c。')
        );
      }
      case 'balance': {
        const w = M.family(a, state.bump);
        return scene(
          row(
            frac(tone('(4d−1)(c+1)'), tone('d(4c+2)', 'violet')),
            '=',
            frac(w.top, w.bottom),
            w.equal ? '= 1' : '≠ 1'
          ) +
            div(
              'pw-bars',
              [
                [w.top, 'mint'],
                [w.bottom, 'violet'],
              ]
                .map(([v, col], i) =>
                  div(
                    'pw-bar pw-' + col,
                    `<span style="width:${(100 * (v - w.top + 1)) / 2}%"></span>` +
                      (i ? t('Denominator', '分母') : t('Numerator', '分子')) +
                      '  ' +
                      v
                  )
                )
                .join('')
            ) +
            note(t('Bars start at ', '条形起点为 ') + (w.top - 1)) +
            result('2d − 1 − c = ' + (w.top - w.bottom), w.equal),
          control('bump', 0, 'c = ' + c, !state.bump) + control('bump', 1, 'c = ' + (c + 1), !!state.bump),
          'a = ' + a + '　·　d = ' + f.d
        );
      }
      case 'both': {
        const w = M.family(state.test === 1 ? 1 : a, +(state.test === 2));
        const gate = (ok, label, math) => card((ok ? '✓ ' : '× ') + label, math, ok ? 'mint' : 'coral');
        return scene(
          row('a = ' + w.a, 'c = ' + w.c) +
            row(tone('(' + w.left.join(', ') + ')'), tone('(' + w.right.join(', ') + ')', 'violet')) +
            group(
              gate(w.distinct, t('Distinct', '下标互异'), w.distinct ? '6 / 6' : '5 / 6'),
              '<b>∧</b>',
              gate(w.equal, t('Equal', '乘积相等'), w.top + ' / ' + w.bottom)
            ) +
            down +
            result(
              w.equal && w.distinct
                ? t('Valid solution', '满足解的定义')
                : t('Fails the definition', '不满足解的定义'),
              w.equal && w.distinct
            ),
          [t('Original', '原构造'), 'a = 1', 'c ↦ c+1']
            .map((v, i) => control('test', i, v, state.test === i))
            .join('')
        );
      }
      case 'recover':
      case 'infinite': {
        const n = state.start;
        return scene(
          note(t('Look at the first entry of each left list.', '只看每个左列表中的第一项。')) +
            div(
              'pw-stream',
              [n, n + 1, n + 2]
                .map((x) => {
                  const w = M.family(x);
                  return row(
                    tone('F(' + x + ')'),
                    arrows,
                    '([' + tone(x) + ', ' + w.left.slice(1).join(', ') + '], [' + w.right.join(', ') + '])'
                  );
                })
                .join('')
            ) +
            note('⋮') +
            result(
              id === 'recover'
                ? 'F(a) = F(b)　⇒　a = b'
                : t('ℕ ↪ { F(a) ∣ a ≥ 2 } ⊆ Solutions', 'ℕ ↪ { F(a) ∣ a ≥ 2 } ⊆ 全部解')
            ),
          options('start', [2, 5, 8], n, 'a ≥ '),
          t(
            'Three sample rows · the argument applies to every integer a ≥ 2.',
            '只展示三行，一般论证对每个整数 a ≥ 2 都成立。'
          )
        );
      }
    }
  }
  // Set y to a fixed illustrative height. The two real projections have
  // midpoint 1/2 even while dragging x through the centre.
  function complexPlane(percent, t) {
    const zero = 90,
      one = 390;
    const p = zero + ((one - zero) * percent) / 100,
      q = zero + one - p;
    const point = (cx, cy, color, name) => `
      <g class="pw-${color}" fill="currentColor">
        <path d="M${cx},${cy} V120" stroke="currentColor" stroke-dasharray="4 5" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="15" opacity=".14"/>
        <circle cx="${cx}" cy="${cy}" r="7"/>
        <circle cx="${cx}" cy="120" r="4"/>
        <text x="${cx}" y="${cy < 120 ? 30 : 224}">${name}</text>
      </g>`;
    return `<svg viewBox="0 0 480 240" data-x1="${zero}" data-x2="${one}" class="pw-complex" role="img" aria-label="${t(
      'A half-turn carries x+iy to (1−x)−iy. Dashed lines project to the real axis.',
      '绕 ½ 旋转半圈，x+iy 变成 (1−x)−iy。虚线投影至实轴。'
    )}">
      <path d="M28 120H457l-8 -5m8 5-8 5M90 196V40l-5 8m5-8 5 8M390 115v10" fill="none" stroke="#8899b8" stroke-width="1.6"/>
      <g fill="#b8c6dc"><text x="65" y="52">Im</text><text x="447" y="106">Re</text>
        <text x="76" y="144">0</text><text x="405" y="144">1</text></g>
      <path d="M240 15V225" stroke="#ffda88" stroke-dasharray="2 6" stroke-opacity=".65"/>
      <line class="pw-diameter" x1="${p}" y1="60" x2="${q}" y2="180" stroke="#99b9d9" stroke-width="2"/>
      ${point(p, 60, 'mint', 's = x+iy')}
      ${point(q, 180, 'violet', '1−s = (1−x)−iy')}
      <circle cx="240" cy="120" r="6" fill="#ffda88"/>
      <text x="${p < 240 ? 263 : 217}" y="108" fill="#ffda88">½</text>
    </svg>`;
  }
  function critical(id, state, t) {
    if (id === 'exclude')
      return scene(
        row('ζ(s) = 0', '·', 'x ≔ Re s') +
          group(
            ...['…', '−6', '−4', '−2', '0', '1'].map((x, i) =>
              card(
                '× ' + x,
                i < 4 ? t('trivial', '平凡零点') : i === 4 ? 'ζ(0) ≠ 0' : t('excluded', '已排除'),
                'coral'
              )
            )
          ) +
          result('s ≠ 0　⇒　1−s ≠ 1'),
        '',
        t('Conditional lemma · assumes h', '有条件的引理 · 依赖前提 h')
      );
    if (id === 'complete')
      return scene(
        note(t('All possible poles of the factor were excluded.', '伽马因子的所有潜在极点都已排除。')) +
          group(card('Γℝ(s)', '≠ 0', 'violet'), '×', card('ζ(s)', '= 0'), arrows, card('Λ(s)', '= 0')) +
          result('Λ(1−s) = Λ(s) = 0')
      );
    const { x, mirror, upper, lower } = M.bounds(state.x, !!state.h);
    const symmetry = id === 'mirror',
      h = !symmetry && !!state.h;
    const axis = (side, percent, caption, color, ok) => {
      const limit = h ? side : 'none';
      return div(
        'pw-track pw-' + color,
        `<div class="pw-track-label">${caption} ${ok === null ? '' : ok ? '✓' : '×'}</div><div class="pw-axis ${limit}"><i></i><b style="left:${10 + 0.8 * percent}%;" class="${ok === false ? 'rejected' : ''}"></b><small>−∞</small><small>½</small><small>+∞</small></div>`
      );
    };
    const original = axis('left', state.x, 'x = ' + x.toFixed(2), 'mint', symmetry ? null : upper);
    const reflected = axis(
      'left',
      100 - state.x,
      '1−x = ' + mirror.toFixed(2),
      'violet',
      symmetry ? null : lower
    );
    const converted = axis('right', state.x, 'x = ' + x.toFixed(2), 'violet', lower);
    let body, conclusion;
    switch (id) {
      case 'mirror':
        body = row(tone('ζ(s) = 0'), arrows, tone('ζ(1−s) = 0', 'violet')) + complexPlane(state.x, t);
        conclusion = tone('x = ' + x.toFixed(2)) + '　' + tone('1−x = ' + mirror.toFixed(2), 'violet');
        break;
      case 'assume':
      case 'contradict':
        body =
          row('Re z > ½', '∧', 'z ≠ 1', arrows, 'ζ(z) ≠ 0') +
          axis('left', state.x, 'Re z = ' + x.toFixed(2), 'mint', upper);
        conclusion =
          id === 'assume'
            ? t('h excludes zeros strictly to the right', 'h 排除右侧开半平面中的零点')
            : 'ζ(z) = 0　∧　z ≠ 1　⇒　Re z ≤ ½';
        break;
      case 'left':
        body = row('ζ(s) = 0', '∧', 's ≠ 1') + original;
        conclusion = 'x ∈ (−∞, ½]';
        break;
      case 'flip':
        body = row('ζ(1−s) = 0', '∧', '1−s ≠ 1') + reflected;
        conclusion = '1−x ≤ ½';
        break;
      case 'right':
        body = reflected + row('1−x ≤ ½', arrows, '−x ≤ −½', arrows, 'x ≥ ½') + converted;
        conclusion = 'x ∈ [½, +∞)';
        break;
      case 'intersect':
        body = original + converted + div('pw-meet', tone('x ≤ ½') + '　∧　' + tone('x ≥ ½', 'violet'));
        conclusion = '(−∞, ½] ∩ [½, +∞) = {½}';
        break;
    }
    if (!symmetry && !h) body = row('ζ(s) = ζ(1−s) = 0') + original + reflected;
    const verdict = symmetry
      ? t('Drag either trial point. Watch the midpoint.', '左右拖动任一试探点，观察中点。')
      : !h
        ? t('Symmetry alone still allows this pair.', '单凭对称性仍允许这对位置。')
        : (id === 'intersect' ? !upper || !lower : ['flip', 'right'].includes(id) ? !lower : !upper)
          ? t('This trial position is excluded.', '此试探位置被排除。')
          : t('This position passes the displayed test.', '此位置通过图中约束。');
    return scene(
      body +
        result(
          !symmetry && !h
            ? t('Without h, neither bound follows.', '关闭 h 后，两个界都无法推出。')
            : conclusion,
          symmetry || h
        ),
      `<label>${t('Trial', '试探')} <input type="range" min="0" max="100" value="${state.x}" data-range="x" aria-label="${t('Hypothetical real part in hundredths', '假设的实部，以百分之一为单位')}"></label>` +
        control('x', 50, '½') +
        (symmetry ? '' : control('h', +!state.h, h ? t('Remove h', '关闭 h') : t('Restore h', '恢复 h'), h)),
      verdict + t(' No ζ values computed.', ' 未计算 ζ 值。')
    );
  }
  function pfr(id, state, t) {
    const size = id === 'keep' ? 4 : id === 'fork' ? state.branch : state.size;
    const { members, span, subspace, reps, blocks, best, sums, fits, cheap } = M.cover(
      size,
      id === 'choose' ? state.width : undefined
    );
    const q = subspace.length,
      h = span.length;
    const digit = (x) => x.toString(2).padStart(4, '0');
    const tile = (x, inA, extra = '') =>
      id === 'choose'
        ? '<button type="button" data-set="point" data-value="' +
          x +
          '" aria-pressed="' +
          (x === state.point) +
          '" class="' +
          (inA ? 'active' : '') +
          '">' +
          digit(x) +
          '</button>'
        : `<span class="${inA ? 'active' : ''} ${extra}">${digit(x)}</span>`;
    const grid = (list, highlight) => div('pw-set', list.map((x) => tile(x, highlight.includes(x))).join(''));
    const groups = div(
      'pw-blocks',
      blocks
        .map((block, i) => div('pw-block', `<b>${digit(reps[i])} + H′</b>` + grid(block, members)))
        .join('')
    );
    const label = t('Green tiles belong to A.', '绿色底的点属于 A。');
    const m = options('size', [5, 8, 9], size, 'm = ');
    const bound = k13 + ' √(m/h)';
    switch (id) {
      case 'xor': {
        const v = members[state.pick % members.length],
          subset = members.map((x) => x ^ v);
        return scene(
          note(t('Pick a row element to see all its sums.', '任选一个元素，查看它与整行的和。')) +
            div('pw-set pw-picks', members.map((x, i) => control('pick', i, digit(x), v === x)).join('')) +
            row(digit(v) + ' ⊕ A', arrows, tone(subset.map(digit).join(' · '))) +
            grid(sums, subset) +
            result('|A+A| = ' + sums.length + '　·　K ≥ ' + sums.length + '/' + size),
          m,
          t(
            'The grid contains all distinct sums. The selected row lights up.',
            '下方列出所有不同的和，高亮当前这一行。'
          )
        );
      }
      case 'goal':
        return scene(
          row('A ⊆ c + H') + groups + result('|H| ≤ |A|　∧　|c| < 2K¹²'),
          m,
          t('Example with H′ as the target subspace. ', '以 H′ 为目标子空间的示例。') + label
        );
      case 'span':
        return scene(
          note('A ⊆ G′ = span(A) ⊆ G') +
            grid(span, members) +
            row('|A| = ' + size, '|A+A| = ' + sums.length) +
            result('|G′| = ' + span.length + ' ≤ 2<sup>' + size + '</sup>'),
          m,
          label
        );
      case 'lift':
        return scene(
          row('G′', arrows, 'G') +
            row('ι(t + y) =', tone('ι(t)'), ' + ', tone('ι(y)', 'violet')) +
            group(card('A′', '|A′| = |A|'), arrows, card('ι(A′) = A', 'ι(c′) + ι(H′)', 'violet')) +
            result('A ⊆ ι(c′) + ι(H′)')
        );
      case 'aux':
        return scene(
          note('PFR_conjecture_aux') +
            row('A ⊆ c + H') +
            row('|c| ≤ ' + bound) +
            group(
              card('m ≤ K¹¹h', t('used if h ≤ m', '用于 h ≤ m')),
              card('h ≤ K¹¹m', t('used if h > m', '用于 h > m'), 'violet')
            ),
          '',
          t('Imported result · m = |A|, h = |H|', '引用引理 · m = |A|，h = |H|')
        );
      case 'fork':
        return scene(
          row('m = ' + size, 'h = ' + h) +
            grid(span, members) +
            group(
              card('h ≤ m', t('keep H', '保留 H'), h <= size ? 'mint' : 'muted'),
              t('or', '或'),
              card('h > m', t('split H', '拆分 H'), h > size ? 'violet' : 'muted')
            ) +
            result(h <= size ? 'H' : 'H = u + H′'),
          options('branch', [4, 5], size, 'm = '),
          label
        );
      case 'keep':
        return scene(
          row('m ≤ K¹¹h', arrows, tone('m/h ≤ K¹¹')) +
            note(t('Use the supplied upper bound on m/h.', '代入结构引理给出的 m/h 上界。')) +
            row('|c| ≤ ' + bound) +
            row('≤ ' + k13 + ' · ' + tone(k11)) +
            result('K<sup>(13+11)/2</sup> = K¹² < 2K¹²'),
          '',
          t('Case 1 · m = |A|, h = |H|', '情形一 · m = |A|，h = |H|')
        );
      case 'choose':
        return scene(
          note(label) +
            row('m = ' + size, 'h = ' + h, 'q = ' + q) +
            groups +
            result(
              cheap && fits
                ? size + '/2 < ' + q + ' ≤ ' + size + '　✓'
                : fits
                  ? q + ' ≤ ' + size + '/2　·　' + t('Too many pieces', '切得太碎')
                  : q + ' > ' + size + '　·　' + t('Piece too large', '每块太大'),
              fits && cheap
            ),
          options('width', [2, 4, 8, 16], q, 'q = '),
          t('Pick a point and vary q. ', '选一个点，再改动 q。') +
            digit(state.point) +
            ' ∈ ' +
            digit(reps[blocks.findIndex((b) => b.includes(state.point))]) +
            ' + H′'
        );
      case 'split':
        return scene(
          row('H = u + H′', '|H′| = ' + best) +
            groups +
            result('|u| = h/q = ' + h + '/' + q + ' = ' + reps.length),
          m,
          t('Each heading gives a representative. ', '每块上方标出代表元。') + label
        );
      case 'translate': {
        const i = state.rep % reps.length,
          r = reps[i],
          v = subspace[1],
          shift = state.shift;
        const y = r ^ v,
          newShift = shift ^ r;
        return scene(
          row(
            't + (' + tone('r') + ' + ' + tone('v', 'violet') + ')',
            arrows,
            '(t + ' + tone('r') + ') + ' + tone('v', 'violet')
          ) +
            row(digit(shift) + ' ⊕ (' + tone(digit(r)) + ' ⊕ ' + tone(digit(v), 'violet') + ')') +
            grid(blocks[i], [y]) +
            note('↓　' + t('Translate the entire coset by t = ', '把整块平移 t = ') + digit(shift)) +
            grid(
              blocks[i].map((z) => z ^ shift),
              [shift ^ y]
            ) +
            row(tone(digit(newShift)) + ' ⊕ ' + tone(digit(v), 'violet') + ' = ' + digit(newShift ^ v)) +
            result('A ⊆ c + (u + H′) = (c + u) + H′'),
          reps.map((v, i) => control('rep', i, 'r = ' + digit(v), r === v)).join('') +
            [0, 5].map((v) => control('shift', v, 't = ' + digit(v), shift === v)).join(''),
          t('Track v = 0001. The new shift is t + r = ', '跟踪 v = 0001。新平移为 t + r = ') + digit(newShift)
        );
      }
      case 'cost':
        return scene(
          row('|c+u| ≤', tone('|c|'), '×', tone('|u|', 'violet')) +
            group(
              card(bound, t('old shifts', '原平移数')),
              '×',
              card('h/q', t('pieces per shift', '每份拆出的块数'), 'violet')
            ) +
            result('|c+u| ≤ ' + bound + ' · h/q'),
          '',
          t('m = |A|, h = |H|, q = |H′|', 'm = |A|，h = |H|，q = |H′|')
        );
      case 'strict':
        return scene(
          row('q > m/2', arrows, tone('h/q < 2h/m')) +
            row('√(m/h) × ' + frac('h', 'q'), '<', '√(m/h) × ' + frac('2h', 'm')) +
            row('√(m/h) × (h/m) = √(h/m)') +
            result('|c+u| < 2' + k13 + ' √(h/m)'),
          '',
          'm = |A|　·　h = |H|　·　q = |H′|'
        );
      case 'power':
        return scene(
          row('h/m ≤ K¹¹', arrows, tone('√(h/m) ≤ ' + k11)) +
            row('|c+u| < 2' + k13 + ' √(h/m)') +
            row('≤ 2 · ' + k13 + ' · ' + tone(k11), '= 2K¹²') +
            group(card('h ≤ m', '|c| < 2K¹²'), t('or', '或'), card('h > m', '|c+u| < 2K¹²', 'violet')),
          '',
          t('Either case gives a subspace of size at most m.', '两种情形的最终子空间大小都不超过 m。')
        );
    }
  }
  root.ProofWalkArt = { erdos, critical, pfr };
})(globalThis);
