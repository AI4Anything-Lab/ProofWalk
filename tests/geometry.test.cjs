const { test } = require('node:test');
const assert = require('node:assert/strict');
const G = require('../docs/geometry.js');
const C = require('../docs/core.js');
test('Euler–Maclaurin samples agree with independently evaluated zeta moduli', () => {
  for (const t of G.zeros) assert.ok(G.zetaAbs(0.5, t) < 1e-10);
  // Reference values from abs(mpmath.zeta(complex(sigma,t))).
  for (const [sigma, t, want] of [
    [0.5, 20, 1.1478424121852],
    [2, 30, 0.868594660673084],
    [-1.5, 35, 37.0125176412596],
    [1, 18, 1.84946709159992],
  ]) {
    assert.ok(Math.abs(G.zetaAbs(sigma, t) - want) < 1e-8);
  }
});
test('Prime threads reconstruct all six inputs independently and detect every broken pair', () => {
  for (let a = 2; a <= 8; a++)
    for (const offset of [0, 1]) {
      const example = C.binomialExample(a, offset);
      const { flows, totals } = G.factorFlow(example);
      const values = [...example.left, ...example.right].map(C.centralBinomial);
      const endpoints = values.map(() => []);
      for (const { p, from, to, start, end } of flows) {
        if (from !== null) endpoints[from][start] = BigInt(p);
        if (to !== null) endpoints[to][end] = BigInt(p);
      }
      assert.deepEqual(
        endpoints.map((e) => e.length),
        totals
      );
      assert.deepEqual(
        endpoints.map((e) => e.reduce((a, b) => a * b, 1n)),
        values
      );
      assert.equal(
        flows.every((e) => e.from !== null && e.to !== null),
        example.lhs === example.rhs
      );
    }
});
test('Hypercube projection keeps all vertices finite through a rotation', () => {
  for (let i = 0; i < 200; i++) {
    const points = G.hypercube(i / 30, 0.6 + 0.3 * Math.sin(i / 25));
    assert.equal(points.length, 16);
    assert.ok(points.every((p) => p.scale > 0 && Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
});
test('Only named interactive scenes are accepted on landing page links', () => {
  for (const scene of ['critical', 'erdos', 'pfr'])
    assert.equal(C.route(C.hash({ id: 'library', scene })).scene, scene);
  assert.equal(C.route('#library?scene=unknown').scene, undefined);
  assert.equal(C.route('#unknown?scene=critical').scene, undefined);
});
test('Shared zeta samples preserve the selected double inside the plotting range', () => {
  for (const t of [10, 35, 23.45678, ...G.zeros])
    assert.deepEqual(C.exampleInputs('terrain', 't' + t), { t });
  for (const token of ['t35.1', 't9', 't11e9', 'tNaN', 'x22', 't', 'set-1234'])
    assert.equal(C.exampleInputs('terrain', token), null);
});
