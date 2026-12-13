// Mathematical witnesses for the authored derivations. The examples are finite.
(function (root) {
  'use strict';
  const C = typeof module === 'object' ? require('./core.js') : root.ProofWalkCore;
  function family(a, offset = 0) {
    if (!Number.isInteger(a) || a < 1 || a > 12 || ![0, 1].includes(offset))
      throw new RangeError('Invalid family example');
    const d = (2 * a + 1) ** 2,
      c = 2 * d - 1 + offset;
    const left = [a, 2 * a + 2, c],
      right = [a + 1, 2 * a, c + 1];
    const top = (4 * d - 1) * (c + 1),
      bottom = d * (4 * c + 2);
    return {
      a,
      d,
      c,
      left,
      right,
      top,
      bottom,
      distinct: new Set([...left, ...right]).size === 6,
      equal: top === bottom,
    };
  }
  // Positions are hypothetical real projections in hundredths. Compare integers
  // so that 1/2 is an exact endpoint for both tests.
  function bounds(percent, h = true) {
    if (!Number.isInteger(percent) || percent < 0 || percent > 100)
      throw new RangeError('Invalid projection');
    return {
      x: percent / 100,
      mirror: (100 - percent) / 100,
      upper: h ? percent <= 50 : null,
      lower: h ? percent >= 50 : null,
    };
  }
  function cover(size = 5, width) {
    if (![4, 5, 8, 9].includes(size)) throw new RangeError('Invalid set size');
    const members = size === 4 ? [0, 1, 2, 3] : [0, 1, 2, 4, 8, 3, 5, 6, 9].slice(0, size);
    const { span, width: best } = C.splitSpan(members);
    width = width ?? best;
    if (![1, 2, 4, 8, 16].includes(width) || width > span.length)
      throw new RangeError('Invalid subspace size');
    const subspace = span.slice(0, width);
    const reps = span.filter((_, i) => i % width === 0);
    const blocks = reps.map((u) => subspace.map((x) => x ^ u));
    return {
      members,
      span,
      subspace,
      reps,
      blocks,
      best,
      sums: C.sumset(members),
      fits: width <= size,
      cheap: 2 * width > size,
    };
  }
  const api = { family, bounds, cover };
  root.ProofWalkReasoning = api;
  if (typeof module === 'object') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
