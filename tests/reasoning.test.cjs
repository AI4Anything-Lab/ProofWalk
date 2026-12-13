const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../docs/core.js');
const M = require('../docs/reasoning.js');
const frames = require('../docs/derivations.js');
const tours = require('../content/tours.json');

test('each derivation has a bilingual prompt and a bounded reference inside its pinned node', () => {
  for (const tour of tours) {
    const walk = frames[tour.id];
    assert.deepEqual(
      Object.keys(walk),
      tour.nodes.map((n) => n.id)
    );
    const ids = new Set();
    for (const n of tour.nodes) {
      assert.ok(walk[n.id].length > 0 && walk[n.id].length <= 9);
      for (const [i, frame] of walk[n.id].entries()) {
        assert.ok(!ids.has(frame.id));
        ids.add(frame.id);
        const [a, b] = frame.lines;
        assert.ok(a >= n.lines[0] && b >= a && b <= n.lines[1], frame.id);
        for (const pair of [frame.title, frame.why]) {
          assert.equal(pair.length, 2);
          assert.match(pair[1], /[\u4e00-\u9fff]/);
          assert.match(pair[0], /[A-Za-z]/);
        }
        const url = C.hash({ id: tour.proof, node: n.id, frame: i + 1 });
        assert.equal(C.route(url).frame ?? 1, i + 1);
      }
    }
  }
  for (const raw of ['0', '1', '-1', '1.2', '00', '100', 'x'])
    assert.equal(C.route('#a?frame=' + raw).frame, undefined);
});
test('both conditions are necessary, with cross-products checked against factorials', () => {
  const fact = (n) => {
    let f = 1n;
    for (let i = 2n; i <= BigInt(n); i++) f *= i;
    return f;
  };
  const B = (n) => fact(2 * n) / fact(n) ** 2n;
  const product = (s) => s.reduce((v, n) => v * B(n), 1n);
  for (let a = 1; a <= 8; a++) {
    for (const off of [0, 1]) {
      const w = M.family(a, off);
      assert.equal(w.c, 8 * a * a + 8 * a + 1 + off);
      assert.equal(w.top - w.bottom, -off || 0);
      assert.equal(w.equal, off === 0);
      assert.equal(w.distinct, a >= 2);
      assert.ok(w.bottom > 0);
      assert.equal(product(w.left) * BigInt(w.bottom), product(w.right) * BigInt(w.top));
      assert.equal(w.left[0], a);
      for (const n of [...w.left, ...w.right]) {
        assert.equal(B(n + 1) * BigInt(n + 1), B(n) * BigInt(2 * (2 * n + 1)));
      }
    }
  }
  assert.throws(() => M.family(0));
});
test('removing h removes both constraints, and reflection exchanges the bounds', () => {
  for (let i = 0; i <= 100; i++) {
    const p = M.bounds(i),
      q = M.bounds(100 - i);
    assert.equal(p.x, q.mirror);
    assert.equal(p.upper, q.lower);
    assert.equal(p.upper && p.lower, i === 50);
    assert.equal(M.bounds(i, false).upper, null);
    assert.equal(M.bounds(i, false).lower, null);
  }
  assert.throws(() => M.bounds(110));
});
test('each split is a partition into translates, and the two size tests single out one width', () => {
  for (const size of [4, 5, 8, 9]) {
    const start = M.cover(size);
    const h = start.span.length;
    const K = start.sums.length / size;
    assert.ok(h <= K ** 11 * size && size <= K ** 11 * h);
    assert.ok(1 <= K ** 6.5 * Math.sqrt(size / h));
    if (size === 4) assert.equal(h, size);
    for (let q = 1; q <= h; q *= 2) {
      const w = M.cover(size, q);
      assert.equal(w.cheap && w.fits, q === start.best);
      assert.equal(w.blocks.length * q, h);
      assert.deepEqual(new Set(w.blocks.flat()), new Set(w.span));
      for (const block of w.blocks) {
        assert.equal(block.length, q);
        for (const u of block) for (const v of block) assert.ok(w.subspace.includes(u ^ v));
      }
      for (const a of w.members) assert.equal(w.blocks.filter((b) => b.includes(a)).length, 1);
      if (q === start.best) {
        const cost = K ** 6.5 * Math.sqrt(size / h) * (h / q);
        assert.ok(cost < 2 * K ** 6.5 * Math.sqrt(h / size));
        assert.ok(cost < 2 * K ** 12);
      }
    }
  }
  assert.throws(() => M.cover(5, 3));
});
