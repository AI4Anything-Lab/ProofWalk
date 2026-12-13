const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const C = require('../docs/core.js');
function data(path, name) {
  const raw = fs.readFileSync(path, 'utf8').trim();
  assert.ok(raw.startsWith('const ' + name + ' = '));
  return JSON.parse(raw.slice(raw.indexOf('=') + 1, -1));
}
const proofs = data('docs/catalog.js', 'collection');
const tours = data('docs/tours.js', 'walkthroughs');
const sourceTours = require('../content/tours.json');
const pins = require('../sources.lock.json');
const hashes = require('../content/source-hashes.json');

test('legacy anchors and deep links preserve selected Lean step, language, and special characters', () => {
  for (const { id } of proofs) {
    assert.equal(C.route('#' + encodeURI(id)).id, id);
    const state = { id, node: 'ζ / x? &+', lang: 'zh', view: 'source', tab: 'lean' };
    assert.deepEqual(C.route(C.hash(state)), state);
  }
  assert.deepEqual(C.route('#%xx?lang=fr&tab=notreal'), {
    id: 'library',
    node: null,
    lang: null,
    view: 'tour',
    tab: 'idea',
  });
});
test('GitHub and Gist fragments use the pinned file', () => {
  const [zero, erdos] = proofs;
  assert.ok(C.sourceURL(erdos, 46, 73).endsWith(erdos.sha + '#file-397-lean-L46-L73'));
  assert.ok(C.sourceURL(zero, 65).endsWith(zero.sha + '/' + zero.path + '#L65'));
  assert.ok(C.sourceURL(zero, 61, 62).endsWith('#L61-L62'));
});
test('the library searches both languages, theorem names, and accent-free spelling', () => {
  for (const term of ['erdos 397', 'Erdős #397', 'infinite_solutions', '组合数学 六个'])
    assert.ok(C.matches(proofs[1], term), term);
  assert.ok(!C.matches(proofs[0], 'PFR'));
});
function assertGraph(g, root) {
  const ids = new Set(g.nodes.map((n) => n.id));
  assert.equal(ids.size, g.nodes.length);
  for (const [u, v] of g.edges) {
    assert.ok(ids.has(u) && ids.has(v));
    assert.ok(!C.related(g.nodes, g.edges, v).descendants.has(u), 'cycles through ' + u);
  }
  assert.equal(C.related(g.nodes, g.edges, root).ancestors.size, g.nodes.length);
}
test('all source trees use unique nodes, valid bounded excerpts, correct pins and typed import edges', () => {
  assert.equal(new Set(proofs.map((p) => p.id)).size, proofs.length);
  assert.equal(new Set(proofs.map((p) => p.repo)).size, Object.keys(pins).length);
  for (const p of proofs) {
    const h = hashes[p.repo + '/' + p.path];
    assert.equal(p.sha, pins[p.repo].commit);
    assert.equal(h.revision, p.sha);
    assert.match(h.sha256, /^[a-f0-9]{64}$/);
    assert.ok(p.url.includes(p.sha));
    assert.equal(p.nodes[0].kind, 'theorem');
    for (const n of p.nodes) {
      assert.ok(n.line >= 1 && n.endLine <= p.lineCount);
      assert.equal(n.endLine - n.line + 1, n.code.split('\n').length);
      assert.ok(n.code.split('\n').length <= 64);
    }
    for (const imports of [true, false]) {
      const graph = C.sourceGraph(p, imports);
      assertGraph(graph, p.nodes[0].label);
      const n = imports ? p.nodes.filter((n) => n.kind === 'import').length : 0;
      assert.equal(graph.edges.filter((e) => e[2] === 'import').length, n);
      assert.equal(graph.nodes.filter((v) => v.kind === 'import').length, n);
    }
  }
});
test('tour metadata is fresh, bilingual, source-linked and topologically ordered', () => {
  assert.equal(tours.length, sourceTours.length);
  tours.forEach((w, i) => {
    const p = proofs.find((p) => p.id === w.proof);
    assert.ok(p);
    assertGraph(w, w.nodes.at(-1).id);
    const ids = w.nodes.map((n) => n.id);
    for (const [a, b] of w.edges) assert.ok(ids.indexOf(a) < ids.indexOf(b));
    const nodes = w.nodes.map(({ code, ...n }) => {
      for (const pair of [n.label, n.idea, n.why, n.compact.label]) {
        assert.equal(pair.length, 2);
        assert.ok(pair.every((s) => s.trim().length > 0));
      }
      const [start, end] = n.lines;
      assert.ok(start > 0 && end <= p.lineCount);
      assert.equal(code.split('\n').length, end - start + 1);
      for (const source of p.nodes) {
        if (start >= source.line && end <= source.endLine) {
          assert.equal(
            code,
            source.code
              .split('\n')
              .slice(start - source.line, end - source.line + 1)
              .join('\n')
          );
        }
      }
      return n;
    });
    assert.deepEqual({ ...w, nodes }, sourceTours[i]);
  });
});
test('a selected branch highlights only ancestors and descendants', () => {
  const w = tours.find((w) => w.id === 'erdos');
  const { ancestors, descendants } = C.related(w.nodes, w.edges, 'identity');
  assert.deepEqual([...ancestors].sort(), ['family', 'identity', 'parameter']);
  assert.deepEqual([...descendants].sort(), ['finish', 'identity', 'valid']);
});
test('exact products, ratio cancellation and one-step perturbation agree for every parameter', () => {
  assert.equal(C.centralBinomial(0), 1n);
  assert.equal(C.centralBinomial(5), 252n);
  assert.throws(() => C.binomialExample(1), RangeError);
  assert.throws(() => C.centralBinomial(0.5), RangeError);
  for (let a = 2; a <= 12; a++)
    for (const offset of [0, 1]) {
      const e = C.binomialExample(a, offset);
      assert.ok(e.distinct);
      assert.equal(e.lhs === e.rhs, !offset);
      for (let i = 0; i < 3; i++) {
        const [n, d] = e.ratios[i];
        assert.equal(C.centralBinomial(e.left[i]) * BigInt(d), C.centralBinomial(e.right[i]) * BigInt(n));
      }
    }
});
test('pairwise F₂ sums are exact and deduplicated', () => {
  assert.deepEqual(C.sumset([0, 1, 4, 5]), [0, 1, 4, 5]);
  assert.equal(C.sumset([0, 1, 2, 4, 8]).length, 11);
  assert.deepEqual(C.sumset([15]), [0]);
});
test('critical module parents precede children at the preceding depth', () => {
  const modules = JSON.parse(fs.readFileSync('docs/critical-map.js', 'utf8').split(';')[0].split('=')[1]);
  assert.equal(modules[0][2], -1);
  assert.equal(new Set(modules.map((m) => m[3])).size, modules.length);
  modules.forEach(([depth, , parent], i) => {
    if (i) assert.ok(parent >= 0 && parent < i && modules[parent][0] === depth - 1);
  });
});

test('direct-link pages partition every incident edge, preserving original node labels and numbers', () => {
  for (const p of proofs)
    for (const imports of [true, false]) {
      const g = C.sourceGraph(p, imports);
      for (const node of g.nodes) {
        const incident = g.edges.filter(([a, b]) => a === node.id || b === node.id);
        const count = C.sourcePage(g, node.id)?.pages || 0;
        const seen = [];
        for (let page = 0; page < count; page++) {
          const part = C.sourcePage(g, node.id, page);
          assert.equal(part.nodes[0].id, node.id);
          assert.ok(part.nodes.length <= 5);
          for (const n of part.nodes) assert.equal(g.nodes[n.index].id, n.id);
          for (const edge of part.edges) assert.equal(edge[part.incoming ? 1 : 0], node.id);
          seen.push(...part.edges);
        }
        assert.deepEqual(seen.sort(), incident.sort());
      }
    }
});

test('solving the three-ratio balance recovers c for every interactive example', () => {
  for (let a = 2; a <= 12; a++)
    for (const x of [0, 1]) {
      const { d, c, ratios } = C.binomialExample(a, x);
      const numerator = (4 * d - 1) * (c + 1),
        denominator = d * (4 * c + 2);
      assert.equal(numerator - denominator, 2 * d - 1 - c);
      assert.equal(2 * d - 1, 8 * a * a + 8 * a + 1);
      assert.equal(
        numerator * ratios.reduce((p, r) => p * r[1], 1),
        denominator * ratios.reduce((p, r) => p * r[0], 1)
      );
    }
});

test('every nonempty subset of F₂⁴ is covered by the displayed cosets of a correctly sized subspace', () => {
  assert.throws(() => C.splitSpan([]), RangeError);
  const space = Array.from({ length: 16 }, (_, i) => i);
  for (let mask = 1; mask < 65536; mask++) {
    const a = space.filter((v) => mask & (1 << v));
    const { span, width, cosets } = C.splitSpan(a);
    assert.ok(width <= a.length && width * 2 > a.length);
    assert.ok(a.every((x) => span.includes(x)));
    assert.equal(cosets.length * width, span.length);
    assert.equal(new Set(span).size, span.length);
    const h = cosets[0];
    assert.ok(h.includes(0) && h.every((x) => h.every((y) => h.includes(x ^ y))));
    for (const row of cosets) {
      assert.equal(row.length, width);
      assert.ok(h.every((x) => row.includes(row[0] ^ x)));
    }
    assert.deepEqual(cosets.flat(), span);
  }
});

test('shared examples preserve the inputs and reject out-of-range, repeated or unrelated values', () => {
  const state = { id: tours[0].proof, lang: 'zh', view: 'tour', tab: 'idea', node: 'reflect', example: 'x0' };
  assert.deepEqual(C.route(C.hash(state)), state);
  for (let x = 0; x <= 100; x++) assert.deepEqual(C.exampleInputs('reflection', 'x' + x), { percent: x });
  assert.deepEqual(C.exampleInputs('binomial', 'a8-1'), { a: 8, offset: 1 });
  assert.deepEqual(C.exampleInputs('doubling', 'set-0af'), { vectors: [0, 10, 15] });
  for (const scene of ['binomial', 'reflection', 'doubling'])
    for (const value of [
      'x101',
      'x-1',
      'a1-0',
      'a9-1',
      'a2-2',
      'set-',
      'set-00',
      'set-0z',
      null,
      undefined,
    ]) {
      assert.equal(C.exampleInputs(scene, value), null);
    }
  assert.equal(C.exampleInputs('doubling', 'x50'), null);
});

test('visual-proof links preserve validated interactive trials without accepting invalid values', () => {
  for (const [id, trial] of [
    ['erdos', { a: 5, bump: 1, test: 2 }],
    ['critical', { x: 73, h: 0 }],
    ['pfr', { size: 9, width: 4, point: 11, rep: 2 }],
  ]) {
    const token = C.encodeTrial(id, trial);
    const url = C.hash({ id: 'proof', node: 'node', frame: 3, lang: 'zh', trial: token });
    assert.deepEqual(C.decodeTrial(id, C.route(url).trial), trial);
    assert.equal(C.decodeTrial('other', token), null);
  }
  assert.equal(C.encodeTrial('pfr', { size: 6 }), null);
  assert.equal(C.decodeTrial('pfr', '["pfr",{"size":6}]'), null);
  assert.equal(C.decodeTrial('erdos', '["erdos",{"a":"4"}]'), null);
  assert.equal(C.decodeTrial('critical', 'x'.repeat(241)), null);
  assert.equal(C.route('#proof?trial=' + 'x'.repeat(241)).trial, undefined);
});
