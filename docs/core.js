/* Pure, dependency-free helpers shared by the website and the test suite. */
(function (root) {
  'use strict';
  function route(hash) {
    const value = hash.replace(/^#/, '');
    const split = value.indexOf('?');
    let id;
    try {
      id = decodeURIComponent(split < 0 ? value : value.slice(0, split));
    } catch {
      id = '';
    }
    const query = new URLSearchParams(split < 0 ? '' : value.slice(split + 1));
    return {
      id: id || 'library',
      ...(id === 'library' && ['critical', 'erdos', 'pfr'].includes(query.get('scene'))
        ? { scene: query.get('scene') }
        : {}),
      ...(query.has('example') ? { example: query.get('example') } : {}),
      ...(query.has('trial') && query.get('trial').length <= 240 ? { trial: query.get('trial') } : {}),
      ...(/^[2-9]$/.test(query.get('frame')) ? { frame: Number(query.get('frame')) } : {}),
      node: query.get('node'),
      view: query.get('view') === 'source' ? 'source' : 'tour',
      tab: query.get('tab') === 'lean' ? 'lean' : 'idea',
      lang: ['en', 'zh'].includes(query.get('lang')) ? query.get('lang') : null,
    };
  }
  function hash(state) {
    const query = new URLSearchParams();
    if (state.node) query.set('node', state.node);
    if (state.view === 'source') query.set('view', 'source');
    if (state.tab === 'lean') query.set('tab', 'lean');
    if (state.lang) query.set('lang', state.lang);
    if (state.frame >= 2 && state.frame <= 9) query.set('frame', state.frame);
    if (state.scene) query.set('scene', state.scene);
    if (state.example) query.set('example', state.example);
    if (state.trial) query.set('trial', state.trial);
    return '#' + encodeURIComponent(state.id) + (query.size ? '?' + query.toString() : '');
  }
  const trialFields = {
    erdos: {
      a: [2, 5],
      edge: [0, 1],
      mask: [0, 7],
      miss: 'boolean',
      bump: [0, 1],
      test: [0, 2],
      start: [2, 8],
      expand: [0, 1],
      size: [4, 9],
      width: [1, 16],
      pick: [0, 8],
      point: [0, 15],
      rep: [0, 15],
      shift: [0, 15],
      branch: [4, 5],
      x: [0, 100],
      h: [0, 1],
    },
    critical: { x: [0, 100], h: [0, 1] },
    pfr: {
      size: [4, 9],
      width: [1, 16],
      pick: [0, 8],
      point: [0, 15],
      rep: [0, 15],
      shift: [0, 15],
      branch: [4, 5],
    },
  };
  const trialChoices = { start: [2, 5, 8], size: [4, 5, 8, 9], width: [1, 2, 4, 8, 16] };
  function validTrialValue(key, value, rule) {
    if (rule === 'boolean') return typeof value === 'boolean';
    return (
      Number.isInteger(value) &&
      (trialChoices[key] ? trialChoices[key].includes(value) : value >= rule[0] && value <= rule[1])
    );
  }
  function encodeTrial(id, state) {
    if (!trialFields[id] || !state || typeof state !== 'object') return null;
    const fields = trialFields[id],
      clean = {};
    for (const [key, value] of Object.entries(state)) {
      if (!(key in fields)) continue;
      const rule = fields[key];
      if (validTrialValue(key, value, rule)) clean[key] = value;
    }
    return Object.keys(clean).length ? JSON.stringify([id, clean]) : null;
  }
  function decodeTrial(id, token) {
    if (!trialFields[id] || typeof token !== 'string' || token.length > 240) return null;
    try {
      const [key, values] = JSON.parse(token);
      if (key !== id || !values || typeof values !== 'object' || Array.isArray(values)) return null;
      const fields = trialFields[id],
        clean = {};
      for (const [name, value] of Object.entries(values)) {
        const rule = fields[name];
        if (!rule) return null;
        if (!validTrialValue(name, value, rule)) return null;
        clean[name] = value;
      }
      return clean;
    } catch {
      return null;
    }
  }
  // A shared example contains only its mathematical inputs. Each hex digit
  // in a set stands for one four-bit vector, including 0.
  function exampleInputs(scene, token) {
    if (typeof token !== 'string') return null;
    if (scene === 'terrain' && /^t[1-3][0-9](?:\.[0-9]{1,16})?$/.test(token)) {
      const t = Number(token.slice(1));
      if (t >= 10 && t <= 35) return { t };
    }
    if (scene === 'reflection' && /^x(?:100|[1-9]?\d)$/.test(token))
      return { percent: Number(token.slice(1)) };
    if (scene === 'binomial' && /^a[2-8]-[01]$/.test(token))
      return { a: Number(token[1]), offset: Number(token[3]) };
    if (scene === 'doubling' && /^set-[0-9a-f]{1,16}$/.test(token)) {
      const vectors = [...token.slice(4)].map((v) => parseInt(v, 16));
      if (new Set(vectors).size === vectors.length) return { vectors };
    }
    return null;
  }
  function sourceURL(proof, start, end = start) {
    const base = proof.url.split('#')[0];
    const fragment = proof.url.includes('#file-') ? proof.url.slice(proof.url.indexOf('#')) + '-L' : '#L';
    return base + fragment + start + (end > start ? '-L' + end : '');
  }
  function related(nodes, edges, selected) {
    const ids = new Set(nodes.map((n) => n.id));
    const ancestors = new Set([selected]),
      descendants = new Set([selected]);
    function walk(set, backwards) {
      const queue = [selected];
      while (queue.length) {
        const current = queue.pop();
        for (const [a, b] of edges) {
          const next = backwards ? a : b;
          if ((backwards ? b : a) === current && ids.has(next) && !set.has(next)) {
            set.add(next);
            queue.push(next);
          }
        }
      }
    }
    walk(ancestors, true);
    walk(descendants, false);
    return { ancestors, descendants };
  }
  function sourceGraph(proof, imports = true) {
    const nodes = proof.nodes
      .filter((n) => imports || n.kind !== 'import')
      .map((n) => ({
        ...n,
        id: n.label,
        label: [n.label, n.label],
        formula: n.kind === 'import' ? 'import' : 'L' + n.line + '–' + n.endLine,
        kind: n.kind === 'theorem' ? 'conclusion' : n.kind === 'import' ? 'import' : 'lemma',
      }));
    const edges = [...(proof.edges || [])];
    const root = proof.nodes[0].label;
    for (const n of nodes) if (n.kind === 'import') edges.push([n.id, root, 'import']);
    const levels = new Map();
    function depth(id, seen = new Set()) {
      if (levels.has(id)) return levels.get(id);
      if (seen.has(id)) return 0;
      seen.add(id);
      const parents = edges.filter((e) => e[1] === id).map((e) => e[0]);
      const result = parents.length ? 1 + Math.max(...parents.map((p) => depth(p, new Set(seen)))) : 0;
      levels.set(id, result);
      return result;
    }
    nodes.forEach((n) => depth(n.id));
    const buckets = new Map();
    for (const n of nodes) {
      const d = levels.get(n.id);
      if (!buckets.has(d)) buckets.set(d, []);
      buckets.get(d).push(n);
    }
    const rows = Math.max(1, ...Array.from(buckets.values(), (b) => b.length));
    for (const [d, bucket] of buckets)
      bucket.forEach((n, i) => {
        n.x = 35 + d * 315;
        n.y = 40 + i * 108 + (rows - bucket.length) * 54;
      });
    return {
      nodes,
      edges,
      width: Math.max(700, (Math.max(...levels.values()) + 1) * 315 + 35),
      height: rows * 108 + 80,
    };
  }
  // A page contains a single fan of incoming or outgoing arrows. Keep original
  // indices so the inspector, the full map and each detail page agree.
  function sourcePage(graph, selected, page = 0) {
    const indexed = new Map(graph.nodes.map((node, index) => [node.id, { ...node, index }]));
    const pages = [];
    for (const incoming of [true, false]) {
      const edges = graph.edges.filter((edge) => edge[incoming ? 1 : 0] === selected);
      const other = (edge) => indexed.get(edge[incoming ? 0 : 1]);
      edges.sort((a, b) => other(b).line - other(a).line);
      for (let start = 0; start < edges.length; start += 4) {
        pages.push({ incoming, edges: edges.slice(start, start + 4) });
      }
    }
    if (!pages.length) return null;
    const { incoming, edges } = pages[page];
    const focus = indexed.get(selected);
    focus.x = incoming ? 365 : 25;
    focus.y = 25 + (edges.length - 1) * 57;
    const nodes = edges.map((edge, i) => ({
      ...indexed.get(edge[incoming ? 0 : 1]),
      x: incoming ? 25 : 365,
      y: 25 + i * 114,
    }));
    return {
      nodes: [focus, ...nodes],
      edges,
      incoming,
      pages: pages.length,
      width: 650,
      height: 146 + (edges.length - 1) * 114,
    };
  }
  function centralBinomial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 100000)
      throw new RangeError('Expected an integer between 0 and 100000');
    let result = 1n;
    for (let k = 1; k <= n; k++) result = (result * BigInt(n + k)) / BigInt(k);
    return result;
  }
  function binomialExample(a, offset = 0) {
    if (![0, 1].includes(offset)) throw new RangeError('Expected offset 0 or 1');
    if (!Number.isInteger(a) || a < 2 || a > 12) throw new RangeError('Expected a between 2 and 12');
    const c = 8 * a * a + 8 * a + 1 + offset;
    const left = [a, 2 * a + 2, c],
      right = [a + 1, 2 * a, c + 1];
    const product = (list) => list.reduce((v, n) => v * centralBinomial(n), 1n);
    // B(a)/B(a+1), B(2a+2)/B(2a), B(c)/B(c+1).
    const ratios = [
      [a + 1, 2 * (2 * a + 1)],
      [2 * (4 * a + 3) * (4 * a + 1), (a + 1) * (2 * a + 1)],
      [c + 1, 2 * (2 * c + 1)],
    ];
    return {
      a,
      c,
      left,
      right,
      ratios,
      // With d = (2a+1)², the product of the three ratios is
      // (4d−1)(c+1) / (d(4c+2)). Its numerator minus denominator is 2d−1−c.
      d: (2 * a + 1) ** 2,
      lhs: product(left),
      rhs: product(right),
      distinct: new Set([...left, ...right]).size === 6,
    };
  }
  function sumset(elements) {
    return [...new Set(elements.flatMap((a) => elements.map((b) => a ^ b)))].sort((a, b) => a - b);
  }
  // Grow a nested chain of subspaces, recording H′ just before the size
  // would exceed |A|. Later basis directions give distinct cosets of H′.
  function splitSpan(elements) {
    const a = [...new Set(elements)].sort((x, y) => x - y);
    if (!a.length || a.some((v) => !Number.isInteger(v) || v < 0 || v >= 16))
      throw new RangeError('Expected a nonempty subset of F₂⁴');
    let span = [0];
    for (const v of a) {
      if (!span.includes(v)) span = span.concat(span.map((x) => x ^ v));
    }
    const width = 2 ** Math.floor(Math.log2(a.length));
    const cosets = [];
    for (let i = 0; i < span.length; i += width) cosets.push(span.slice(i, i + width));
    return { span, width, cosets };
  }
  function matches(proof, term) {
    const normalize = (value) =>
      value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[-#]/g, ' ');
    const haystack = normalize(
      [...proof.title, ...proof.area, ...proof.intro, proof.repo, ...proof.nodes.map((n) => n.label)].join(
        ' '
      )
    );
    return normalize(term)
      .trim()
      .split(/\s+/)
      .every((word) => haystack.includes(word));
  }
  const api = {
    route,
    hash,
    encodeTrial,
    decodeTrial,
    exampleInputs,
    sourceURL,
    related,
    sourceGraph,
    sourcePage,
    centralBinomial,
    binomialExample,
    sumset,
    splitSpan,
    matches,
  };
  root.ProofWalkCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
