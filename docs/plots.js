// The scene renderers use an 800 × 480 drawing space, shared by previews, the viewer and PNG export.
(function (root) {
  'use strict';
  const { zeros, zetaAbs, hypercube } = ProofWalkGeometry;
  const tau = Math.PI * 2,
    mint = '#58ffe3',
    gold = '#ffd589',
    violet = '#aa98ff',
    coral = '#ff7997';
  const mono = 'Consolas, "Liberation Mono", monospace';
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
  function line(c, x, y, X, Y, color, width = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function dot(c, x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  function glow(c, x, y, r, color, power = 0.5) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.save();
    c.globalAlpha = power;
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function star(c, x, y, r, color) {
    glow(c, x, y, r * 4, color, 0.3);
    glow(c, x, y, r * 1.75, color, 0.72);
    c.beginPath();
    c.moveTo(x, y - r * 2);
    for (let i = 1; i <= 8; i++) {
      const d = i % 2 ? r * 0.2 : i % 4 ? r * 1.45 : r * 2;
      c.lineTo(x + Math.sin((tau * i) / 8) * d, y - Math.cos((tau * i) / 8) * d);
    }
    c.fillStyle = '#fff';
    c.fill();
  }
  function label(c, s, x, y, color, size = 14, align = 'center') {
    c.font = size + 'px ' + mono;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  function sky(c, seconds) {
    // Fixed seed so the decorative backdrop stays still when the camera moves.
    let seed = 237;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 520; i++) {
      const x = random() * 794,
        y = random() * 468,
        r = random() ** 4;
      c.globalAlpha = (0.32 + Math.sin(seconds * 1.2 + i) * 0.19) * Math.sin((x / 800) * Math.PI);
      dot(c, x, y, 0.43 + 1.1 * r, i % 3 ? '#9ebfff' : '#faffff');
    }
    c.globalAlpha = 1;
  }
  const height = (abs) => (268 * Math.log1p(2 / (0.47 + abs))) / Math.log1p(2 / 0.47);
  let mesh;
  function sample() {
    const times = Array.from({ length: 251 }, (_, i) => 10 + i * 0.1)
      .concat(zeros)
      .sort((a, b) => a - b);
    const rows = Array.from({ length: 81 }, (_, j) => {
      const sigma = 0.5 + (2 * Math.sinh((j - 40) / 25)) / Math.sinh(1.6);
      return { sigma, h: times.map((t) => height(zetaAbs(sigma, t))) };
    });
    return { times, rows };
  }
  function terrain(c, s, time, small) {
    if (!mesh) mesh = sample();
    const { rows, times } = mesh;
    const angle = clamp(0.38 + s.yaw + Math.sin(time * 0.34) * 0.105, -0.78, 0.78);
    const tilt = clamp(0.44 + s.tilt + 0.035 * Math.sin(time * 0.53), 0.23, 0.66);
    // Fit the far corners and all five critical-line peaks throughout a drag.
    const rise = Math.abs(Math.sin(angle)) * tilt;
    const extent = (331.25 * Math.abs(Math.sin(angle)) + 174 * Math.cos(angle)) * tilt;
    const top = 268 * (1.07 - tilt * 0.27) + rise * (angle < 0 ? 277 : 222);
    const scale = Math.min(1, 394 / (top + extent));
    const base = 48 + scale * top;
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const project = (t, sigma, h = 0) => {
      const a = (t - 22.5) * 26.5,
        b = (sigma - 0.5) * 87;
      return [
        400 + a * cos - b * sin,
        base + scale * ((a * sin + b * cos) * tilt - h * (1.07 - tilt * 0.27)),
      ];
    };
    glow(c, 377, 230, 255, '#326afb', 0.17);
    glow(c, 212, 183, 165, '#0becd9', 0.1);
    glow(c, 625, 266, 192, '#794aff', 0.15);
    // A projected coordinate plane behind the sampled surface.
    for (let j = 0; j <= 8; j++)
      line(c, ...project(10, j / 2 - 1.5), ...project(35, j / 2 - 1.5), '#86c1ff39', 0.85);
    for (let t = 10; t <= 35; t++) {
      line(c, ...project(t, -1.5), ...project(t, 2.5), t % 5 ? '#79b9ee20' : '#9cd8ff63', 0.85);
      if (!small && t % 5 === 0) {
        const [x, y] = project(t, 2.5);
        label(c, t, x, y + 18, '#a5bbd6', 13);
      }
    }
    if (!small) {
      const [x, y] = project(35, 2.5);
      label(c, 't', Math.min(x + 27, 791), y + 8, '#afc4de', 18);
      const [u, v] = project(10, 0.5);
      label(c, 'σ', u - 25, v - 1, '#b2d0ec', 18);
    }
    const cells = rows.map(({ sigma, h }) => h.map((z, i) => project(times[i], sigma, z)));
    const gradient = c.createLinearGradient(80, 0, 720, 0);
    ['#51ffb7', '#44ffed', '#55caff', '#6287ff', '#a579ff', '#e897ff'].forEach((col, i) =>
      gradient.addColorStop(i / 5, col)
    );
    c.lineJoin = 'round';
    // Paint ribbons from back to front. The light transmittance preserves the interior contours.
    for (let j = 0; j < rows.length; j++) {
      const row = cells[j];
      c.beginPath();
      for (const [x, y] of row) c.lineTo(x, y);
      c.strokeStyle = gradient;
      c.globalAlpha = j === 40 ? 1 : 0.38 + 0.45 * Math.sin((j / 80) * Math.PI);
      c.lineWidth = small ? 1.8 : j % 5 === 0 ? 1.3 : 0.84;
      c.stroke();
      if (j === rows.length - 1) break;
      const next = cells[j + 1];
      for (let i = next.length - 1; i >= 0; i--) c.lineTo(...next[i]);
      c.globalAlpha = 0.44;
      c.fillStyle = '#09132a';
      c.fill();
      c.globalAlpha = 0.075;
      c.fillStyle = gradient;
      c.fill();
    }
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = gradient;
    for (let i = 0; i < times.length; i += 2) {
      c.beginPath();
      for (const row of cells) c.lineTo(...row[i]);
      c.globalAlpha = i % 6 === 0 ? 0.47 : 0.23;
      c.lineWidth = small ? 1.7 : 0.86;
      c.stroke();
    }
    for (let j = 0; j < rows.length; j += 2) {
      c.globalAlpha = 0.65;
      c.fillStyle = gradient;
      for (let i = j % 4; i < times.length; i += 4) {
        const [x, y] = cells[j][i];
        c.fillRect(x - 0.86, y - 0.86, 1.72, 1.72);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.beginPath();
    for (const point of cells[40]) c.lineTo(...point);
    c.strokeStyle = '#fff2be';
    c.lineWidth = small ? 2.9 : 1.55;
    c.stroke();
    const markers = zeros.map((t) => project(t, 0.5, height(zetaAbs(0.5, t))));
    markers.forEach(([x, y], i) => {
      glow(c, x, y, Math.min(y, 76), i < 2 ? mint : violet, 0.24);
      star(c, x, y, 4.5 + 1.3 * Math.sin(time * 2 + i), gold);
    });
    if (!small) {
      const value = zetaAbs(0.5, s.t);
      const [x, y] = project(s.t, 0.5, height(value));
      const [u, v] = project(s.t, 0.5);
      c.setLineDash([3, 5]);
      line(c, x, y, u, v, '#ffda9aab', 1.4);
      c.setLineDash([]);
      dot(c, u, v, 3.5, gold);
      star(c, x, y, 9, gold);
      const size = s.narrow ? 23 : 16;
      const width = 15 * size * 0.6 + 22;
      const X = clamp(u, width / 2 + 12, 788 - width / 2);
      const Y = clamp(v, 320, 438);
      line(c, u, v, X, Y, gold, 0.9);
      c.fillStyle = '#080f20ef';
      c.strokeStyle = '#f7d9a183';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(X - width / 2, Y - 17, width, 34, 7);
      c.fill();
      c.stroke();
      label(c, '|ζ| ≈ ' + value.toFixed(6), X, Y + size * 0.34, gold, size);
    }
    return markers;
  }

  function chords(c, s, time, small) {
    const { flows, totals } = s.flow,
      radius = 187;
    const colors = ['#ffd690', '#ff9868', '#f66aa1', '#5af9f3', '#78abff', '#bf99ff'];
    const polar = (a, r) => [400 + r * Math.cos(a), 239 + r * Math.sin(a)];
    const arc = (id, t) => {
      const step = Math.PI * 0.286;
      const distance = ((id % 3) - 1) * 0.995 + (t - 0.5) * step;
      return id < 3 ? Math.PI - distance : distance;
    };
    glow(c, 290, 240, 230, '#fe4381', 0.1);
    glow(c, 530, 235, 225, '#7261ff', 0.16);
    for (let i = 0; i < 120; i++) {
      const a = (i * tau) / 120;
      line(c, ...polar(a, 207), ...polar(a, i % 5 ? 211 : 217), '#bbadf16b');
    }
    c.lineCap = 'round';
    for (let id = 0; id < 6; id++) {
      const color = colors[id];
      c.beginPath();
      c.arc(400, 239, radius + 7, arc(id, 0), arc(id, 1), id < 3);
      c.lineWidth = 5;
      c.strokeStyle = color;
      c.stroke();
      const [x, y] = polar(arc(id, 0.5), 211);
      const n = [...s.example.left, ...s.example.right][id];
      if (!small)
        label(
          c,
          'B(' + n + ')',
          x + (id < 3 ? -22 : 22),
          y + 5,
          color,
          s.narrow ? 23 : 17,
          id < 3 ? 'right' : 'left'
        );
    }
    c.globalCompositeOperation = 'lighter';
    const unmatched = [];
    for (const [i, flow] of flows.entries()) {
      const { from, to, start, end, p } = flow;
      if (from === null || to === null) {
        const id = from ?? to,
          a = arc(id, ((start ?? end) + 0.5) / totals[id]);
        unmatched.push({ a, p });
        continue;
      }
      const a = arc(from, (start + 0.5) / totals[from]),
        b = arc(to, (end + 0.5) / totals[to]);
      const [x, y] = polar(a, radius),
        [X, Y] = polar(b, radius);
      const grad = c.createLinearGradient(x, y, X, Y);
      grad.addColorStop(0, colors[from]);
      grad.addColorStop(1, colors[to]);
      const offset = Math.sin(Math.log(p) * 4 + s.yaw) * 65;
      const m = y * 0.65 + 84 + offset,
        n = Y * 0.65 + 84 - offset;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(400, m, 400, n, X, Y);
      c.strokeStyle = grad;
      c.globalAlpha = Math.min(0.54, 38 / flows.length);
      c.lineWidth = small ? 3 : 1.65;
      c.stroke();
      c.globalAlpha = 0.85;
      dot(c, x, y, 2, colors[from]);
      dot(c, X, Y, 2, colors[to]);
      const u = (i * 0.618 + time * 0.18) % 1,
        v = 1 - u;
      dot(
        c,
        x * v ** 3 + 1200 * u * v + X * u ** 3,
        y * v ** 3 + 3 * m * v * v * u + 3 * n * v * u * u + Y * u ** 3,
        1.75,
        '#ffe9cc'
      );
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    const labels = [];
    unmatched.forEach(({ a, p }) => {
      const [x, y] = polar(a, radius);
      line(c, x, y, ...polar(a, 145), coral, 3);
      star(c, x, y, 9, coral);
      if (!small) {
        for (let radius = 127; radius > 62; radius -= 24) {
          const [u, v] = polar(a, radius);
          if (labels.some(([x, y]) => Math.abs(u - x) < 47 && Math.abs(v - y) < 23)) continue;
          labels.push([u, v]);
          c.fillStyle = '#271224';
          c.fillRect(u - 21, v - 15, 42, 20);
          label(c, p, u, v, '#ffadc2', 18);
          break;
        }
      }
    });
    dot(c, 400, 239, 32, '#0c1026');
    label(c, unmatched.length ? '≠' : '=', 400, 252, unmatched.length ? coral : mint, 42);
    return [];
  }

  function cube(c, s, time, small) {
    const points = hypercube(2.37 + s.yaw + time * 0.26, 0.6 + s.tilt + 0.2 * Math.sin(time * 0.3));
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    const width = Math.max(...xs) - Math.min(...xs),
      height = Math.max(...ys) - Math.min(...ys);
    const scale = Math.min(550 / width, 372 / height);
    const vertices = points.map((p) => [
      400 + (p.x - Math.min(...xs) - width / 2) * scale,
      240 + (p.y - Math.min(...ys) - height / 2) * scale,
    ]);
    glow(c, 390, 218, 218, '#934aff', 0.24);
    const color = (i) => (s.vectors.includes(i) ? mint : s.sums.includes(i) ? '#cf95ff' : '#7186b6');
    for (let i = 0; i < 16; i++)
      for (const d of [1, 2, 4, 8]) {
        if (i & d) continue;
        const [x, y] = vertices[i],
          [X, Y] = vertices[i + d];
        const gradient = c.createLinearGradient(x, y, X, Y);
        gradient.addColorStop(0, color(i));
        gradient.addColorStop(1, color(i + d));
        line(c, x, y, X, Y, gradient, small ? 4 : 1.65);
        c.globalAlpha = 0.1;
        line(c, x, y, X, Y, gradient, 7);
        c.globalAlpha = 1;
        const t = (i * 0.73 + time * 0.29) % 1;
        dot(c, x + (X - x) * t, y + (Y - y) * t, 2, '#dbeaff');
      }
    vertices.forEach(([x, y], i) => {
      const r = s.vectors.includes(i) ? 8 : 4;
      glow(c, x, y, 6 * r, color(i), 0.42);
      dot(c, x, y, r + 3, '#0c0d23');
      dot(c, x, y, r, color(i));
      dot(c, x - 1, y - 1, r * 0.42, '#fff');
    });
    // Allocate label positions after drawing the points. Projected vertices can overlap.
    if (!small) {
      const taken = [],
        font = s.narrow ? 21 : 15;
      vertices.forEach(([x, y], i) => {
        const offsets = [
          [0, -22],
          [0, 24],
          [2.5 * font, 0],
          [-2.5 * font, 0],
          [2 * font, -28],
          [-2 * font, 28],
          [0, -48],
          [0, 48],
        ];
        for (const [dx, dy] of offsets) {
          const u = x + dx,
            v = y + dy;
          if (
            v < 12 ||
            v > 467 ||
            vertices.some(([a, b]) => Math.abs(a - u) < font * 1.3 + 10 && Math.abs(b - v) < font / 2 + 10)
          )
            continue;
          if (taken.some(([a, b]) => Math.abs(a - u) < font * 2.8 && Math.abs(b - v) < font * 1.3)) continue;
          taken.push([u, v]);
          if (Math.hypot(dx, dy) > 27) line(c, x, y, u, v, '#bbbbff80');
          c.fillStyle = '#09142cce';
          c.fillRect(u - font * 1.34, v - font * 0.58, font * 2.68, font * 1.2);
          label(c, i.toString(2).padStart(4, '0'), u, v + font * 0.34, '#eef2ff', font);
          break;
        }
      });
    }
    return vertices;
  }
  function draw(canvas, s, time = 0, small = false) {
    const c = canvas.getContext('2d');
    c.save();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.scale(canvas.width / 800, canvas.height / 480);
    if (!small) sky(c, time);
    const marks = [terrain, chords, cube][s.index](c, s, time, small);
    c.restore();
    return marks;
  }
  root.ProofWalkPlots = { draw };
})(globalThis);
