/* Accessible SVG proof maps. Graph semantics come from the data, with no layout dependencies. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let serial = 0;
  function svg(tag, attributes = {}, text) {
    const el = document.createElementNS(NS, tag);
    Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function lines(text, limit) {
    const chars = Array.from(text),
      result = [];
    while (chars.length) {
      let size = Math.min(limit, chars.length);
      if (chars.length > limit && /^[\x00-\x7F]+$/.test(chars.slice(0, size).join(''))) {
        const space = chars.slice(0, size).lastIndexOf(' ');
        if (space > limit / 2) size = space + 1;
      }
      result.push(chars.splice(0, size).join('').trim());
    }
    return result;
  }
  function mount(host, graph, options = {}) {
    const lang = options.lang || 0,
      id = 'pw-arrow-' + ++serial,
      compact = !!options.compact;
    if (compact) {
      graph = { ...graph, nodes: graph.nodes.map((n) => ({ ...n, ...n.compact })), width: 476, height: 396 };
    }
    const width = graph.width || Math.max(...graph.nodes.map((n) => n.x)) + 300;
    const height = graph.height || Math.max(...graph.nodes.map((n) => n.y)) + 150;
    const nodeWidth = compact ? 202 : 260,
      nodeHeight = compact ? 72 : 96;
    const canvas = svg('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'group',
      'aria-label': options.label || (lang ? '交互式证明图' : 'Interactive proof map'),
      class: compact ? 'proof-map portrait' : 'proof-map',
    });
    const defs = svg('defs');
    const marker = svg('marker', {
      id,
      viewBox: '0 0 10 10',
      refX: 8,
      refY: 5,
      markerWidth: 5,
      markerHeight: 5,
      orient: 'auto-start-reverse',
    });
    marker.append(svg('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: 'context-stroke' }));
    defs.append(marker);
    canvas.append(defs);
    const background = svg('rect', { width, height, fill: 'transparent', class: 'map-background' });
    const layer = svg('g', { class: 'map-layer' });
    canvas.append(background, layer);
    const lookup = new Map(graph.nodes.map((n) => [n.id, n]));
    const paths = [],
      groups = new Map();
    graph.edges.forEach(([a, b, kind]) => {
      const from = lookup.get(a),
        to = lookup.get(b);
      if (!from || !to) return;
      let x = from.x + nodeWidth,
        y = from.y + nodeHeight / 2,
        u = to.x,
        v = to.y + nodeHeight / 2;
      let d;
      if (compact && a === 'zero' && b === 'upper') {
        d = 'M220 48 Q238 48 238 65 V192 Q238 201 254 201 H294 Q309 201 309 212';
      } else if (compact && a === 'bound' && b === 'lower') {
        d = 'M304 184 C304 202 172 194 172 212';
      } else if (compact && a === 'family' && b === 'injective') {
        d = 'M458 48 Q470 48 470 62 V234 Q470 248 458 248';
      } else if (!compact && a === 'zero' && b === 'upper') {
        d = 'M295 298 Q322 298 322 269 V218 Q322 202 338 202 H616 Q641 202 641 176 V128 Q641 115 670 115';
      } else if (compact ? from.y !== to.y : Math.abs(from.x - to.x) < nodeWidth / 2) {
        x = from.x + nodeWidth / 2;
        y = from.y + nodeHeight;
        u = to.x + nodeWidth / 2;
        v = to.y;
        if (to.y < from.y) {
          y = from.y;
          v = to.y + nodeHeight;
        }
        d = `M${x},${y} C${x},${(y + v) / 2} ${u},${(y + v) / 2} ${u},${v}`;
      } else {
        const offset = Math.abs(u - x) / 2;
        d = `M${x},${y} C${x + offset},${y} ${u - offset},${v} ${u},${v}`;
      }
      const path = svg('path', {
        pathLength: 1,
        d,
        fill: 'none',
        'marker-end': `url(#${id})`,
        class: 'map-edge' + (kind === 'import' ? ' is-import' : ''),
        'aria-hidden': 'true',
      });
      layer.append(path);
      paths.push({ path, a, b });
    });
    graph.nodes.forEach((n, index) => {
      const number = (n.index ?? index) + 1;
      const group = svg('g', {
        transform: `translate(${n.x} ${n.y})`,
        role: 'button',
        tabindex: '0',
        'aria-label': `${number}. ${n.label[lang]}. ${n.formula}`,
        'aria-pressed': 'false',
        'data-node': n.id,
        class: 'map-node kind-' + n.kind,
      });
      group.append(svg('title', {}, n.label[lang] + ' · ' + n.formula));
      group.append(svg('rect', { width: nodeWidth, height: nodeHeight, rx: 9 }));
      group.append(svg('text', { x: 13, y: 25, class: 'node-index' }, String(number).padStart(2, '0')));
      const name = lines(n.label[lang], compact ? 20 : /[一-龥]/.test(n.label[lang]) ? 12 : 23);
      if (name.length > 2) name[1] = name[1].slice(0, -1) + '…';
      name
        .slice(0, 2)
        .forEach((line, i) =>
          group.append(svg('text', { x: compact ? 40 : 44, y: 25 + i * 19, class: 'node-name' }, line))
        );
      const formulas = lines(n.formula, compact ? 25 : 32);
      if (n.id === 'identity' && !compact)
        formulas.splice(0, formulas.length, 'B(a) B(2a+2) B(c)', '= B(a+1) B(2a) B(c+1)');
      formulas
        .slice(0, 2)
        .forEach((line, i) =>
          group.append(
            svg(
              'text',
              { x: 14, y: nodeHeight - (formulas.length > 1 ? 26 : 19) + i * 17, class: 'node-formula' },
              line
            )
          )
        );
      function activate() {
        options.onSelect?.(n.id);
      }
      group.addEventListener('focus', () => {
        if (options.static) return;
        const target = group.getBoundingClientRect(),
          frame = canvas.getBoundingClientRect();
        if (
          target.right < frame.left ||
          target.left > frame.right ||
          target.bottom < frame.top ||
          target.top > frame.bottom
        )
          center(n.id);
      });
      group.addEventListener('click', (event) => {
        if (!dragged) {
          event.stopPropagation();
          activate();
        }
      });
      group.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
        if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(event.key)) {
          event.preventDefault();
          event.stopPropagation();
          const direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
          const next = graph.nodes[(index + direction + graph.nodes.length) % graph.nodes.length];
          groups.get(next.id)?.focus();
          options.onSelect?.(next.id);
        }
      });
      layer.append(group);
      groups.set(n.id, group);
    });
    host.replaceChildren(canvas);
    // Measure after insertion so Latin, CJK and mathematical glyphs fit with system fonts.
    for (const line of canvas.querySelectorAll('.node-name,.node-formula')) {
      const available = nodeWidth - Number(line.getAttribute('x')) - 12;
      if (line.getComputedTextLength() > available) {
        line.setAttribute('textLength', available);
        line.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    }
    let zoom = 1,
      tx = 0,
      ty = 0,
      origin = null,
      dragged = false;
    function transform() {
      layer.setAttribute('transform', `translate(${tx} ${ty}) scale(${zoom})`);
    }
    function scale(factor) {
      const before = zoom;
      zoom = Math.max(0.45, Math.min(20, zoom * factor));
      tx = width / 2 - ((width / 2 - tx) * zoom) / before;
      ty = height / 2 - ((height / 2 - ty) * zoom) / before;
      transform();
    }
    function fit() {
      zoom = 1;
      tx = 0;
      ty = 0;
      transform();
    }
    function position(event) {
      const point = new DOMPoint(event.clientX, event.clientY);
      return point.matrixTransform(canvas.getScreenCTM().inverse());
    }
    if (!options.static) {
      canvas.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.target.closest('.map-node')) return;
        origin = position(event);
        origin.tx = tx;
        origin.ty = ty;
        dragged = false;
        canvas.setPointerCapture(event.pointerId);
        canvas.classList.add('dragging');
      });
      canvas.addEventListener('pointermove', (event) => {
        if (!origin) return;
        const at = position(event),
          dx = at.x - origin.x,
          dy = at.y - origin.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) dragged = true;
        tx = origin.tx + dx;
        ty = origin.ty + dy;
        transform();
      });
      function release() {
        origin = null;
        canvas.classList.remove('dragging');
        setTimeout(() => {
          dragged = false;
        }, 0);
      }
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', release);
      canvas.addEventListener(
        'wheel',
        (event) => {
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            scale(event.deltaY < 0 ? 1.13 : 0.88);
          }
        },
        { passive: false }
      );
    }
    function center(selected) {
      const node = lookup.get(selected);
      if (!node) return;
      const unit = Math.min(canvas.clientWidth / width, canvas.clientHeight / height);
      if (!unit) return;
      // On narrow screens reserve enough room for two entire columns and their margins.
      zoom = Math.max(1, Math.min(20, Math.min(0.93, canvas.clientWidth / 700) / unit));
      // Keep the full map in view on axes where it fits. At a boundary, reveal neighboring nodes.
      function offset(size, viewport, focus) {
        const travel = (size * zoom - viewport / unit) / 2;
        const centered = (size * (1 - zoom)) / 2;
        if (travel <= 0) return centered;
        return centered + Math.max(-travel, Math.min(travel, (size / 2 - focus) * zoom));
      }
      tx = offset(width, canvas.clientWidth, node.x + nodeWidth / 2);
      ty = offset(height, canvas.clientHeight, node.y + nodeHeight / 2);
      transform();
    }
    function select(selected) {
      const { ancestors, descendants } = ProofWalkCore.related(graph.nodes, graph.edges, selected);
      groups.forEach((g, key) => {
        g.setAttribute('aria-pressed', String(key === selected));
        g.classList.toggle('is-related', ancestors.has(key) || descendants.has(key));
        g.classList.toggle('is-dimmed', !(ancestors.has(key) || descendants.has(key)));
      });
      paths.forEach(({ path, a, b }) => {
        path.classList.toggle('is-active', ancestors.has(a) && ancestors.has(b));
        path.classList.toggle('is-forward', descendants.has(a) && descendants.has(b));
      });
    }
    function exportSVG(title, provenance) {
      const clone = canvas.cloneNode(true);
      clone.setAttribute('viewBox', `0 0 ${Math.max(660, width + 60)} ${height + 150}`);
      clone.setAttribute('width', Math.max(660, width + 60));
      clone.setAttribute('height', height + 150);
      clone.prepend(svg('rect', { width: Math.max(660, width + 60), height: height + 150, fill: '#f4f2eb' }));
      const style = svg(
        'style',
        {},
        '.map-edge{stroke:#adb9af;stroke-width:1.7}.map-edge.is-import{stroke-dasharray:.06 .05}.map-edge.is-active{stroke:#27745b;stroke-width:2.5}.map-edge.is-forward{stroke:#7a9d79}.map-node rect{fill:#fffef9;stroke:#b9c6bd;stroke-width:1.2}.map-node[aria-pressed=true] rect{fill:#173f35;stroke:#173f35}.map-node text{fill:#263d34;font-family:system-ui,sans-serif}.map-node[aria-pressed=true] text{fill:#f3f4dc}.node-index{font-size:11px}.node-name{font-size:16px;font-weight:600}.node-formula{font-size:14px}.map-node.kind-conclusion rect{stroke:#438368;stroke-width:2}.map-node.kind-input rect{stroke-dasharray:4 3}'
      );
      clone.prepend(style);
      clone.querySelector('.map-layer').setAttribute('transform', 'translate(30 80)');
      clone.append(
        svg('text', { x: 30, y: 35, 'font-family': 'Georgia,serif', 'font-size': 24, fill: '#173f35' }, title)
      );
      clone.append(
        svg(
          'text',
          { x: 30, y: height + 112, 'font-family': 'system-ui,sans-serif', 'font-size': 12, fill: '#486050' },
          provenance
        )
      );
      clone.append(
        svg(
          'text',
          { x: 30, y: height + 135, 'font-family': 'system-ui,sans-serif', 'font-size': 12, fill: '#486050' },
          lang
            ? 'ProofWalk · 固定版本源码 · 尚未独立重跑上游构建'
            : 'ProofWalk · Pinned source · Upstream build not independently rerun'
        )
      );
      clone.querySelectorAll('[tabindex]').forEach((n) => n.removeAttribute('tabindex'));
      return new XMLSerializer().serializeToString(clone);
    }
    return {
      select,
      center,
      fit,
      zoomIn: () => scale(1.3),
      zoomOut: () => scale(1 / 1.3),
      exportSVG,
      destroy() {
        host.replaceChildren();
      },
    };
  }
  root.ProofWalkGraph = { mount };
})(globalThis);
