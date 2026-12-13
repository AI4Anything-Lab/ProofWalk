/* Numerical layers for the three atlas illustrations. No Lean results depend on these. */
(function (root) {
  'use strict';
  const zeros = [
    14.134725141734694, 21.022039638771556, 25.01085758014569, 30.424876125859512, 32.93506158773919,
  ];
  const N = 32;
  const logs = Array.from({ length: N + 1 }, (_, i) => Math.log(i));
  // Euler–Maclaurin continuation, through B_12. We only plot -1.5 <= sigma <= 2.5, 10 <= t <= 35.
  const coefficients = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000];
  function zetaAbs(sigma, t) {
    let re = 0,
      im = 0;
    for (let k = 1; k < N; k++) {
      const magnitude = Math.exp(-sigma * logs[k]),
        phase = t * logs[k];
      re += magnitude * Math.cos(phase);
      im -= magnitude * Math.sin(phase);
    }
    const norm = (sigma - 1) ** 2 + t * t;
    let a = 0.5 + (N * (sigma - 1)) / norm,
      b = (-N * t) / norm;
    let x = 1,
      y = 0;
    for (let j = 0; j < 2 * coefficients.length - 1; j++) {
      const real = (x * (sigma + j) - y * t) / N;
      y = (y * (sigma + j) + x * t) / N;
      x = real;
      if (j % 2 === 0) {
        a += coefficients[j / 2] * x;
        b += coefficients[j / 2] * y;
      }
    }
    const phase = t * logs[N],
      magnitude = Math.exp(-sigma * logs[N]);
    return Math.hypot(
      re + magnitude * (a * Math.cos(phase) + b * Math.sin(phase)),
      im + magnitude * (b * Math.cos(phase) - a * Math.sin(phase))
    );
  }

  // Legendre's formula gives v_p(B(n)). Match prime copies within the two triples.
  function factorFlow({ left, right }) {
    const limit = 2 * Math.max(...left, ...right);
    const composite = new Uint8Array(limit + 1),
      flows = [];
    const totals = [0, 0, 0, 0, 0, 0];
    for (let p = 2; p <= limit; p++) {
      if (composite[p]) continue;
      for (let k = p * p; k <= limit; k += p) composite[k] = 1;
      const copies = (triple) =>
        triple.flatMap((n, i) => {
          let e = 0;
          for (let q = p; q <= 2 * n; q *= p) e += Math.floor((2 * n) / q) - 2 * Math.floor(n / q);
          return Array(e).fill(i);
        });
      const l = copies(left),
        r = copies(right);
      for (let j = 0; j < Math.max(l.length, r.length); j++) {
        const from = l[j] ?? null,
          to = r[j] === undefined ? null : r[j] + 3;
        flows.push({
          p,
          from,
          to,
          start: from === null ? null : totals[from]++,
          end: to === null ? null : totals[to]++,
        });
      }
    }
    return { flows, totals };
  }

  // Rotate in two planes of R^4 and project twice, first to 3D, then to the screen.
  function hypercube(angle, tilt) {
    const points = [];
    for (let i = 0; i < 16; i++) {
      const [x, y, z, w] = [1, 2, 4, 8].map((bit) => (i & bit ? 1 : -1));
      const u = x * Math.cos(angle) - w * Math.sin(angle),
        v = x * Math.sin(angle) + w * Math.cos(angle);
      const a = angle * 0.43 + 0.55;
      const X = u * Math.cos(a) - z * Math.sin(a),
        Z = u * Math.sin(a) + z * Math.cos(a);
      const Y = y * Math.cos(tilt) - Z * Math.sin(tilt),
        depth = y * Math.sin(tilt) + Z * Math.cos(tilt);
      const scale = 1 / (1 - v / 3.55 - depth / 7);
      points.push({ x: X * scale, y: Y * scale, scale });
    }
    return points;
  }
  const api = { zeros, zetaAbs, factorFlow, hypercube };
  root.ProofWalkGeometry = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
