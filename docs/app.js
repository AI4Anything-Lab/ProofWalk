'use strict';
(() => {
  const C = ProofWalkCore,
    $ = (id) => document.getElementById(id);
  const translations = {
    skip: ['Skip to content', '跳到正文'],
    library: ['Library', '证明库'],
    about: ['How it works', '阅读方式'],
    eyebrow: ['INTERACTIVE PROOF ATLAS', '交互式数学证明图集'],
    hero: ['Big proofs.<br><em>In motion.</em>', '让数学证明<br><em>动起来。</em>'],
    heroIntro: [
      'Try the mathematics. Cancel factors, test assumptions and follow each step back to Lean.',
      '亲手约去因子，试着撤掉一个前提。看清每一步为什么成立，再对照背后的 Lean 原文。',
    ],
    start: ['Walk the proof  →', '走进证明  →'],

    liveMap: ['INSIDE THE PROOF', '走进推理过程'],
    openWalk: ['Read this step ↗', '细读这一步 ↗'],
    collectionKicker: ['CHOOSE YOUR NEXT QUESTION', '选择下一个问题'],
    collectionTitle: ['Which proof will you explore?', '从哪个问题开始？'],
    all: ['All proofs', '全部证明'],
    guided: ['Guided walks', '逐步导览'],
    saved: ['Saved', '已收藏'],
    collectionNote: [
      'Every entry links to a fixed source revision. Walkthroughs are authored explanations. Upstream builds have not been independently rerun here.',
      '每个入口都链接固定版本的源码。导览为人工编排的讲解，本项目尚未独立重跑上游的完整构建。',
    ],
    aboutKicker: ['FROM CURIOSITY TO SOURCE', '从好奇走向源码'],
    aboutTitle: ['Keep asking<br><em>“why this step?”</em>', '继续追问<br><em>“为什么是这一步？”</em>'],
    aboutIntro: [
      'Built for readers who know Lean exists and want to understand what a result actually says, even outside their own field.',
      '为知道 Lean、愿意读代码的人而做。即使跨出自己的领域，也能理解一个结果究竟说了什么。',
    ],
    method1: ['Start with the claim', '从结论开始'],
    method1p: [
      'Read the exact scope and the assumptions the argument needs.',
      '核对结论的准确范围，了解论证依赖的前提。',
    ],
    method2: ['Walk the reasoning', '沿着推理探索'],
    method2p: [
      'Select a branch, try a mathematical example, and see how the pieces meet.',
      '选择分支，操作数学示例，看不同思路如何汇合。',
    ],
    method3: ['Go all the way to Lean', '一直追到 Lean'],
    method3p: [
      'Every guided step carries an exact source span and a pinned upstream link.',
      '每个导览步骤都有精确的源码行区间与固定版本链接。',
    ],
    openSource: ['CONTRIBUTE TO PROOFWALK', '参与 ProofWalk'],
    contributeTitle: ['Make the next proof easier to enter.', '让下一个证明更容易走进去。'],
    contributeText: [
      'Add a walkthrough, improve a translation, or help check a source. Small, careful contributions make this atlas better.',
      '添加一条导览、改善一处翻译、核对一段源码。每一份细致的贡献，都能让图集更好。',
    ],
    contribute: ['Contribute a walk ↗', '贡献一条导览 ↗'],
    footer: [
      'An AI4Anything Lab project. Made for the joy of understanding.',
      'AI4Anything Lab 出品。享受理解的乐趣。',
    ],
    credits: ['Sources and credits', '源码与署名'],
    shortcuts: ['Keyboard shortcuts', '键盘快捷键'],
    missing: ['This proof isn’t in the atlas yet.', '图集中暂时还没有这个证明。'],
    back: ['← Back to the collection', '← 返回证明集'],
  };
  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem('proofwalk.' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem('proofwalk.' + key, JSON.stringify(value));
    } catch {}
  };
  let lang = 0;
  try {
    lang = localStorage.getItem('proofwalk.language') === 'zh' ? 1 : 0;
  } catch {}
  const stored = read('saved', []);
  const saved = new Set(
    Array.isArray(stored) ? stored.filter((id) => collection.some((p) => p.id === id)) : []
  );
  let progress = read('progress', {});
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) progress = {};
  let filter = 'all',
    active = null,
    tour = null,
    view = 'tour',
    tab = 'idea',
    selected = null;
  let graph = null,
    proofPlayer = null,
    observatory = null,
    heroGraph = null,
    moduleGraph = null,
    playing = null,
    toastTimer;
  let pageIndex = 0,
    fullMap = false,
    detailPage = null;
  let graphData,
    showImports = true;
  const t = (en, zh) => (lang ? zh : en);
  const text = (pair) => pair[lang];
  function el(tag, content, cls) {
    const item = document.createElement(tag);
    if (content !== undefined) item.textContent = content;
    if (cls) item.className = cls;
    return item;
  }
  function button(content, cls, action) {
    const b = el('button', content, cls);
    b.type = 'button';
    if (action) b.onclick = action;
    return b;
  }
  function link(proof, options = {}) {
    return C.hash({ id: proof.id, lang: lang ? 'zh' : 'en', ...options });
  }
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('visible');
    toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3500);
  }
  function stop() {
    clearInterval(playing);
    playing = null;
    const play = $('play');
    if (play) {
      play.textContent = t('Play walk', '播放导览');
      play.setAttribute('aria-pressed', 'false');
    }
  }
  function stateURL(example, trial) {
    return C.hash({
      id: active.id,
      node: selected,
      view,
      tab,
      lang: lang ? 'zh' : 'en',
      frame: !example && (proofPlayer?.part ?? 0) + 1,
      example,
      trial: !example && trial ? C.encodeTrial(tour.id, trial) : null,
    });
  }
  function remember() {
    const valid = Array.isArray(progress[active.id])
      ? progress[active.id].filter((n) => typeof n === 'string')
      : [];
    if (view === 'tour' && !valid.includes(selected)) valid.push(selected);
    progress[active.id] = valid;
    write('progress', progress);
    write('last', { id: active.id, node: selected, view, tab, frame: (proofPlayer?.part ?? 0) + 1 });
  }
  function syncURL(example, trial) {
    remember();
    try {
      history.replaceState(null, '', stateURL(example, trial));
    } catch {}
  }
  function miniMap(proof, walk) {
    const ns = 'http://www.w3.org/2000/svg',
      s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 400 120');
    s.setAttribute('aria-hidden', 'true');
    const data = walk ? { nodes: walk.nodes, edges: walk.edges } : C.sourceGraph(proof, true);
    const width = Math.max(...data.nodes.map((n) => n.x)) + 260,
      height = Math.max(...data.nodes.map((n) => n.y)) + 96;
    const pos = new Map(
      data.nodes.map((n) => [
        n.id,
        { x: 22 + ((n.x + 130) / width) * 350, y: 13 + ((n.y + 48) / height) * 93 },
      ])
    );
    for (const [a, b, kind] of data.edges) {
      const p = pos.get(a),
        q = pos.get(b);
      if (!p || !q) continue;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute(
        'd',
        `M${p.x},${p.y} C${(p.x + q.x) / 2},${p.y} ${(p.x + q.x) / 2},${q.y} ${q.x},${q.y}`
      );
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('opacity', '.35');
      if (kind === 'import') path.setAttribute('stroke-dasharray', '3 3');
      s.append(path);
    }
    for (const [id, p] of pos) {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', p.x);
      c.setAttribute('cy', p.y);
      c.setAttribute('r', id === data.nodes[data.nodes.length - 1].id ? 5 : 3.5);
      c.setAttribute('fill', 'currentColor');
      s.append(c);
    }
    return s;
  }
  function renderCards() {
    const term = $('search').value,
      field = $('field-filter').value;
    const result = collection.filter(
      (p) =>
        C.matches(p, term) &&
        (!field || p.area[0] === field) &&
        (filter !== 'guided' || walkthroughs.some((w) => w.proof === p.id)) &&
        (filter !== 'saved' || saved.has(p.id))
    );
    $('cards').replaceChildren();
    $('result-count').textContent = t(
      `${result.length} / ${collection.length} entries`,
      `${result.length} / ${collection.length} 个入口`
    );
    for (const p of result) {
      const walk = walkthroughs.find((w) => w.proof === p.id),
        card = el('article', undefined, 'proof-card' + (walk ? ' has-walk' : ''));
      card.dataset.repo = p.repo;
      const a = el('a');
      a.href = link(p);
      const top = el('div', undefined, 'card-top');
      top.append(
        el('span', p.area[lang], 'eyebrow'),
        el(
          'span',
          walk ? t(walk.minutes + ' MIN WALK', walk.minutes + ' 分钟导览') : t('SOURCE MAP', '源码图'),
          'card-format'
        )
      );
      a.append(top, miniMap(p, walk));
      const title = el('h3', walk ? text(walk.question) : p.title[lang]);
      a.append(title, el('p', walk ? text(walk.summary) : p.intro[lang], 'card-description'));
      const bottom = el('div', undefined, 'card-bottom');
      bottom.append(
        el('span', (saved.has(p.id) ? '♡ ' : '') + p.repo),
        el('span', walk ? t('Walk the proof ↗', '走进证明 ↗') : t('Open source map ↗', '打开源码图 ↗'))
      );
      a.append(bottom);
      card.append(a);
      $('cards').append(card);
    }
    if (!result.length) {
      const empty = el('div', undefined, 'empty-state');
      empty.append(
        el('span', '∅', 'empty-symbol'),
        el('h3', t('A different question, perhaps?', '换一个问题试试？')),
        el('p', t('Try a field, a theorem name, or a repository.', '试试领域、定理名或仓库名。')),
        button(t('Clear filters', '清除筛选'), 'small-button', () => {
          $('search').value = '';
          $('field-filter').value = '';
          setFilter('all');
        })
      );
      $('cards').append(empty);
    }
  }
  function setFilter(value) {
    filter = value;
    for (const mode of ['all', 'guided', 'saved']) {
      const b = $('filter-' + mode);
      b.classList.toggle('active', filter === mode);
      b.setAttribute('aria-pressed', String(filter === mode));
    }
    renderCards();
  }
  function renderLibrary() {
    $('hero-stats').replaceChildren();
    for (const [number, caption] of [
      [collection.length, t('reading entries', '阅读入口')],
      [new Set(collection.map((p) => p.repo)).size, t('pinned repositories', '固定版本仓库')],
      [walkthroughs.length, t('guided walks', '逐步导览')],
    ]) {
      const stat = el('div');
      stat.append(el('strong', String(number)), el('span', caption));
      $('hero-stats').append(stat);
    }
    const last = read('last', null),
      lastProof = last && collection.find((p) => p.id === last.id);
    $('resume').hidden = !lastProof || typeof last.node !== 'string';
    if (lastProof && typeof last.node === 'string') {
      $('resume').textContent = t('Continue reading — ', '继续阅读 — ') + lastProof.title[lang] + ' ↗';
      $('resume').href = link(lastProof, {
        node: last.node,
        view: last.view,
        tab: last.tab,
        frame: last.frame,
      });
    }
    const field = $('field-filter').value;
    $('field-filter').replaceChildren();
    const all = el('option', t('Every field', '全部领域'));
    all.value = '';
    $('field-filter').append(all);
    const fields = new Map(collection.map((p) => [p.area[0], p.area[lang]]));
    for (const [key, name] of fields) {
      const option = el('option', name);
      option.value = key;
      $('field-filter').append(option);
    }
    $('field-filter').value = field;
    $('search').placeholder = t('Search a theorem, field, or repo…', '搜索定理、领域或仓库…');
    $('search').setAttribute('aria-label', t('Search the collection', '搜索证明集'));
    $('field-filter').setAttribute('aria-label', t('Filter by field', '按领域筛选'));
    renderCards();
    observatory = ProofWalkObservatory.mount(lang, renderPreview, shareLink);
  }
  function renderPreview(data, token) {
    $('example-link').textContent =
      data.id === 'critical'
        ? t('Try reflection ↗', '试试镜像 ↗')
        : t('Try this example ↗', '试试这个例子 ↗');
    $('example-link').href = C.hash({ id: data.proof, lang: lang ? 'zh' : 'en', example: token ?? 'x22' });
    if (heroGraph?.walk === data) return;
    heroGraph?.destroy();
    $('demo-question').textContent = text(data.question);
    $('demo-scope').textContent = text(data.summary);
    $('start-walk').href = link(
      collection.find((p) => p.id === data.proof),
      { node: data.nodes[0].id }
    );
    function demoSelect(id) {
      heroGraph.select(id);
      document.querySelector('.demo-bottom a').href = C.hash({
        id: data.proof,
        node: id,
        lang: lang ? 'zh' : 'en',
      });
      const node = data.nodes.find((n) => n.id === id);
      $('hero-caption').replaceChildren(el('span', text(node.label)), el('p', text(node.idea)));
      document.querySelector('.demo-index').textContent =
        String(data.nodes.indexOf(node) + 1).padStart(2, '0') +
        ' — ' +
        String(data.nodes.length).padStart(2, '0');
    }
    heroGraph = ProofWalkGraph.mount($('hero-graph'), data, {
      lang,
      compact: true,
      static: true,
      onSelect: demoSelect,
    });
    heroGraph.walk = data;
    demoSelect(data.id === 'erdos' ? 'identity' : 'finish');
  }
  function scopeLabel(proof) {
    if (proof.repo === 'riemann-short') return t('Conditional argument', '有前提的论证');
    if (proof.repo === 'erh-totally-real') return t('External axioms declared', '引入外部公理');
    return t('Pinned upstream source', '固定版本上游源码');
  }
  function renderReader(initial = null, frame = 1, trial = null) {
    proofPlayer = null;
    graph?.destroy();
    moduleGraph?.destroy();
    moduleGraph = null;
    pageIndex = 0;
    fullMap = false;
    const reader = $('reader');
    reader.replaceChildren();
    const top = el('div', undefined, 'reader-top');
    const back = el('a', t('← The collection', '← 证明集'), 'text-link');
    back.href = '#collection';
    top.append(back, el('span', active.area[lang] + ' / ' + active.sha.slice(0, 8), 'eyebrow'));
    reader.append(top);
    const heading = el('div', undefined, 'reader-heading'),
      copy = el('div');
    const kick = el('div', undefined, 'reader-kicker');
    kick.append(
      el('span', scopeLabel(active), 'pill'),
      el('span', t('Build not independently rerun', '未独立重跑构建'), 'build-status')
    );
    copy.append(kick);
    const title = el('h1', active.title[lang]);
    title.id = 'proof-title';
    copy.append(title, el('p', active.intro[lang], 'proof-intro'));
    heading.append(copy);
    const actions = el('div', undefined, 'reader-actions');
    const save = button(
      saved.has(active.id) ? t('♥ Saved', '♥ 已收藏') : t('♡ Save', '♡ 收藏'),
      'small-button',
      () => {
        saved.has(active.id) ? saved.delete(active.id) : saved.add(active.id);
        write('saved', [...saved]);
        save.textContent = saved.has(active.id) ? t('♥ Saved', '♥ 已收藏') : t('♡ Save', '♡ 收藏');
        save.setAttribute('aria-pressed', String(saved.has(active.id)));
      }
    );
    save.setAttribute('aria-pressed', String(saved.has(active.id)));
    save.id = 'save-proof';
    actions.append(
      save,
      button(t('Share ↗', '分享 ↗'), 'small-button', () => share())
    );
    heading.append(actions);
    reader.append(heading);
    const scope = el('details', undefined, 'scope-note');
    scope.open = active.repo === 'riemann-short';
    scope.append(
      el('summary', t('Scope and assumptions', '范围与前提')),
      el(
        'p',
        tour
          ? text(tour.scope)
          : t(
              'This entry follows the upstream statement and its containing file. Full builds, imported axioms, and the wider mathematical claims need separate review.',
              '此入口展示上游陈述及其所在文件。完整构建、导入的公理与更广泛的数学主张仍需单独核查。'
            )
      )
    );
    reader.append(scope);
    const bar = el('div', undefined, 'reader-toolbar'),
      views = el('div', undefined, 'view-switch');
    if (tour) {
      const guided = button(t('Visual proof', '图解证明'), view === 'tour' ? 'active' : '', () =>
        switchView('tour')
      );
      guided.setAttribute('aria-pressed', String(view === 'tour'));
      views.append(guided);
    }
    const source = button(t('Source map', '源码关系图'), view === 'source' ? 'active' : '', () =>
      switchView('source')
    );
    source.setAttribute('aria-pressed', String(view === 'source'));
    views.append(source);
    bar.append(
      views,
      el(
        'span',
        view === 'tour'
          ? t('Authored reasoning · exact source spans', '编排的推理讲解 · 精确源码行区间')
          : t('Lexical references + file imports', '文本引用与所在文件的导入'),
        'map-method'
      )
    );
    reader.append(bar);
    if (view === 'source') {
      const note = el('div', undefined, 'source-map-note');
      note.append(
        el(
          'p',
          t(
            'Solid arrows show earlier same-file names mentioned in a declaration. Dashed arrows show imports of the containing file. This textual index has no elaborated proof-term or tactic-state data.',
            '实线表示声明中提及的同文件前置声明，虚线表示所在文件的导入。本索引基于文本，未提取 elaboration 后的证明项或 tactic 状态。'
          )
        )
      );
      const label = el('label'),
        input = el('input');
      input.type = 'checkbox';
      input.checked = showImports;
      input.id = 'show-imports';
      input.onchange = () => {
        showImports = input.checked;
        renderReader();
        syncURL();
        $('show-imports').focus({ preventScroll: true });
      };
      label.append(input, document.createTextNode(t('Show file imports', '显示文件导入')));
      note.append(label);
      reader.append(note);
    }
    const workspace = el('div', undefined, 'workspace'),
      mapPanel = el('section', undefined, 'map-panel');
    mapPanel.setAttribute('aria-label', t('Proof map', '证明图'));
    const mapControls = el('div', undefined, 'map-controls');
    mapControls.append(
      el(
        'span',
        view === 'tour' ? t('FOLLOW THE BRANCHES', '沿着分支探索') : t('FOLLOW THE SOURCE', '沿着源码探索'),
        'eyebrow'
      )
    );
    const tools = el('div', undefined, 'map-tools');
    for (const [caption, title, action] of [
      ['−', t('Zoom out', '缩小'), () => graph.zoomOut()],
      ['+', t('Zoom in', '放大'), () => graph.zoomIn()],
      ['⌖', t('Fit graph', '适应画面'), () => graph.fit()],
      [
        '⛶',
        t('Expand graph', '展开图谱'),
        () => {
          mapPanel.classList.toggle('expanded');
          mapPanel
            .querySelectorAll('.graph-tool')[3]
            .setAttribute('aria-pressed', String(mapPanel.classList.contains('expanded')));
          document.body.classList.toggle('map-expanded', mapPanel.classList.contains('expanded'));
        },
      ],
      ['↓ SVG', t('Download proof map as SVG', '下载 SVG 证明图'), download],
    ]) {
      const b = button(caption, 'graph-tool', action);
      if (caption === '⌖' || caption === '⛶') {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
          path = document.createElementNS(icon.namespaceURI, 'path');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('aria-hidden', 'true');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', '1.7');
        path.setAttribute(
          'd',
          caption === '⌖'
            ? 'M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 0-16 0a8 8 0 1 0 16 0'
            : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5'
        );
        icon.append(path);
        b.replaceChildren(icon);
      }
      b.setAttribute('aria-label', title);
      b.title = title;
      tools.append(b);
    }
    mapControls.append(tools);
    mapPanel.append(mapControls);
    const host = el('div', undefined, 'graph reader-graph');
    host.id = 'proof-graph';
    mapPanel.append(host);
    const legend = el('div', undefined, 'map-legend');
    legend.append(
      el('span', view === 'tour' ? t('◌ Input', '◌ 输入') : t('Dashed · file import', '虚线 · 文件导入')),
      el('span', t('● Selected', '● 已选')),
      el(
        'span',
        tour?.id === 'pfr' && view === 'tour'
          ? t('Branches are alternative cases', '分支表示不同情形')
          : view === 'tour'
            ? t('Arrows lead to conclusions', '箭头指向结论')
            : t('Solid · name reference', '实线 · 名字引用')
      )
    );
    mapPanel.append(legend);
    workspace.append(mapPanel);
    const inspector = el('section', undefined, 'inspector');
    inspector.id = 'inspector';
    inspector.setAttribute('aria-label', t('Selected step and source', '所选步骤与源码'));
    workspace.append(inspector);
    reader.append(workspace);
    graphData =
      view === 'tour' ? { nodes: tour.nodes, edges: tour.edges } : C.sourceGraph(active, showImports);
    if (!graphData.nodes.some((n) => n.id === selected)) selected = graphData.nodes[0].id;
    if (view === 'source') {
      const jump = el('select', undefined, 'source-jump');
      jump.id = 'source-jump';
      jump.setAttribute('aria-label', t('Locate a declaration or import', '定位声明或导入'));
      graphData.nodes.forEach((n) => {
        const option = el('option', 'L' + n.line + ' · ' + n.id);
        option.value = n.id;
        jump.append(option);
      });
      jump.onchange = () => select(jump.value);
      mapControls.replaceChild(jump, mapControls.firstChild);
    }
    if (view === 'source' && (graphData.width > 1550 || graphData.height > 730)) {
      const pager = el('div', undefined, 'source-pager');
      pager.id = 'source-pager';
      const caption = el('span');
      caption.setAttribute('aria-live', 'polite');
      const prev = button('←', 'small-button', () => changePage(-1));
      const next = button('→', 'small-button', () => changePage(1));
      prev.setAttribute('aria-label', t('Previous connections', '上一组关联'));
      next.setAttribute('aria-label', t('Next connections', '下一组关联'));
      const toggle = button('', 'small-button', () => {
        fullMap = !fullMap;
        pageIndex = 0;
        mountReaderMap();
      });
      function changePage(delta) {
        pageIndex += delta;
        mountReaderMap();
      }
      pager.append(caption, prev, next, toggle);
      mapControls.after(pager);
    }
    if (view === 'tour' && ProofWalkFrames[tour.id]) {
      const host = el('section');
      workspace.before(host);
      proofPlayer = ProofWalkPlayer.mount(host, {
        tour,
        proof: active,
        lang,
        trial,
        select,
        stop,
        highlight,
        share: (trialState) => {
          tab = 'idea';
          renderInspector(graphData.nodes.find((n) => n.id === selected));
          return share(undefined, trialState);
        },
      });
      const linkUp = button(t('Show this step visually ↑', '图解这一步 ↑'), 'text-link', () => {
        host.scrollIntoView({ block: 'start' });
        $('proof-chapter').focus({ preventScroll: true });
      });
      linkUp.id = 'proof-return';
      mapControls.firstChild.replaceWith(linkUp);
    }
    mountReaderMap();
    if (view === 'tour') {
      const player = el('div', undefined, 'walk-player'),
        prev = button(t('← Previous', '← 上一步'), 'small-button', () => {
          stop();
          move(-1);
        }),
        next = button(t('Next step →', '下一步 →'), 'button primary', () => {
          stop();
          move(1);
        });
      prev.id = 'previous';
      next.id = 'next';
      const dots = el('div', undefined, 'step-dots');
      dots.id = 'step-dots';
      tour.nodes.forEach((n, i) => {
        const b = button(String(i + 1), 'step-dot', () => {
          stop();
          select(n.id);
        });
        b.dataset.step = n.id;
        b.setAttribute('aria-label', `${i + 1}. ${text(n.label)}`);
        dots.append(b);
      });
      const play = button(t('Play walk', '播放导览'), 'text-button', togglePlay);
      play.id = 'play';
      play.setAttribute('aria-pressed', 'false');
      player.append(prev, dots, play, next);
      const stage = el('div', undefined, 'map-stage');
      workspace.prepend(stage);
      stage.append(mapPanel, player);
      const progressRow = el('p', undefined, 'walk-progress');
      progressRow.id = 'walk-progress';
      progressRow.setAttribute('aria-live', 'polite');
      stage.append(progressRow);
      const extra = el('div', undefined, 'explore-section'),
        scene = el('section'),
        takeaway = el('aside', undefined, 'takeaway');
      const snapshot = ProofWalkScenes.mount(scene, tour.scene, lang, initial);
      const shareExample = button(t('Share this example ↗', '分享这个实验 ↗'), 'small-button', () =>
        share(snapshot())
      );
      shareExample.id = 'share-example';
      const backToMap = button(t('Back to proof ↑', '回到证明图 ↑'), 'text-link', () => {
        syncURL();
        mapPanel.scrollIntoView({ block: 'start' });
        mapPanel.querySelector('[aria-pressed=true].map-node')?.focus({ preventScroll: true });
      });
      const exampleActions = el('div', undefined, 'example-actions');
      exampleActions.append(shareExample, backToMap);
      const rememberInputs = () => {
        stop();
        syncURL(snapshot());
      };
      scene.addEventListener('input', rememberInputs);
      scene.addEventListener('click', (event) => {
        if (event.target.closest('button')) rememberInputs();
      });
      if (initial) requestAnimationFrame(() => scene.scrollIntoView({ block: 'start' }));
      takeaway.append(
        el('p', t('THE IDEA TO TAKE WITH YOU', '带走一个思路'), 'eyebrow'),
        el('h2', text(tour.takeaway)),
        el(
          'p',
          t(
            'Share your inputs so someone else can reproduce this example. Return to the map to compare the result with the general argument.',
            '分享链接会保留当前参数，别人打开就能复现你的实验。回到证明图，看看一般情形是怎么证明的。'
          )
        ),
        exampleActions
      );
      extra.append(scene, takeaway);
      reader.append(extra);
    }
    renderProvenance(reader);
    if (active.repo === 'riemann-short') renderModules(reader);
    const related = collection.filter(
      (p) => p.id !== active.id && (p.repo === active.repo || p.area[0] === active.area[0])
    );
    const nextProof = related[0] || collection[(collection.indexOf(active) + 1) % collection.length];
    const nextLink = el('a', undefined, 'next-reading');
    nextLink.href = link(nextProof);
    nextLink.append(
      el('span', t('KEEP EXPLORING', '继续探索'), 'eyebrow'),
      el('h2', nextProof.title[lang] + ' ↗')
    );
    reader.append(nextLink);
    select(selected, false, frame - 1);
  }
  const portrait = matchMedia('(max-width: 1030px)');
  function mountReaderMap() {
    graph?.destroy();
    const pager = $('source-pager');
    detailPage = pager && C.sourcePage(graphData, selected, pageIndex);
    if (pager) {
      const [caption, prev, next, toggle] = pager.children;
      pager.hidden = !detailPage;
      if (detailPage) {
        const { incoming, pages } = detailPage;
        caption.textContent = fullMap
          ? t('All connections', '全部关联')
          : (incoming ? t('Inputs', '直接输入') : t('Used by', '后续引用')) +
            ' · ' +
            (pageIndex + 1) +
            ' / ' +
            pages;
        prev.hidden = next.hidden = fullMap || pages === 1;
        prev.disabled = !pageIndex;
        next.disabled = pageIndex === pages - 1;
        toggle.textContent = fullMap
          ? t('Direct links', '查看直接关联')
          : t('All ' + graphData.nodes.length + ' nodes', '全部 ' + graphData.nodes.length + ' 个节点');
      }
    }
    graph = ProofWalkGraph.mount($('proof-graph'), fullMap || !detailPage ? graphData : detailPage, {
      lang,
      compact: view === 'tour' && portrait.matches,
      onSelect: (id) => {
        stop();
        select(id);
      },
    });
    graph.select(selected);
    if (view === 'source' && !detailPage && portrait.matches) graph.center(selected);
  }
  portrait.addEventListener('change', () => {
    if (active) mountReaderMap();
  });
  function renderProvenance(reader) {
    const section = el('section', undefined, 'provenance');
    section.append(el('h2', t('A short path back to the source.', '沿着最短路径，回到源码。')));
    const meta = el('dl');
    for (const [key, value] of [
      [t('Repository', '仓库'), active.repo],
      [t('Revision', '固定版本'), active.sha],
      [t('File', '文件'), active.path],
      [
        t('Method', '生成方式'),
        tour
          ? t('Authored tour + textual source index', '编排导览与文本源码索引')
          : t('Textual source index', '文本源码索引'),
      ],
      [t('Build status', '构建状态'), t('Not independently rerun by ProofWalk', 'ProofWalk 尚未独立重跑')],
    ]) {
      meta.append(el('dt', key), el('dd', value));
    }
    section.append(meta);
    const a = el(
      'a',
      t('Read the full file at this revision ↗', '在固定版本中阅读完整文件 ↗'),
      'text-link'
    );
    a.href = active.url;
    a.target = '_blank';
    a.rel = 'noopener';
    section.append(a);
    const archive =
      active.repo === 'riemann-short'
        ? 'index'
        : active.repo === 'riemann-original'
          ? 'atlas'
          : active.repo === 'erdos-397'
            ? 'erdos'
            : null;
    if (archive) {
      const legacy = el('a', t('Earlier Chinese atlas ↗', '早期中文图谱 ↗'), 'text-link');
      legacy.href = 'archive/' + archive + '.html';
      section.append(legacy);
    }
    reader.append(section);
  }
  function select(id, updateURL = true, part = 0) {
    selected = id;
    const n = graphData.nodes.find((node) => node.id === id);
    if (!n) return;
    if (view === 'source') {
      $('source-jump').value = id;
      if (updateURL && detailPage && !fullMap) {
        const restoreFocus = $('proof-graph').contains(document.activeElement);
        pageIndex = 0;
        mountReaderMap();
        if (restoreFocus)
          $('proof-graph').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
      } else if (updateURL) graph.center(id);
    }
    graph.select(id);
    proofPlayer?.show(id, part);
    renderInspector(n);
    if (updateURL) syncURL();
    else remember();
    if (view === 'tour') {
      const i = tour.nodes.findIndex((n) => n.id === id);
      $('previous').disabled = i === 0;
      $('next').disabled = i === tour.nodes.length - 1;
      document.querySelectorAll('[data-step]').forEach((b) => {
        const current = b.dataset.step === id;
        b.classList.toggle('active', current);
        if (current) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
        b.classList.toggle('visited', (progress[active.id] || []).includes(b.dataset.step));
      });
      const count = tour.nodes.filter((n) => (progress[active.id] || []).includes(n.id)).length;
      $('walk-progress').textContent = t(
        `${count} of ${tour.nodes.length} steps explored · Progress stays on this device`,
        `${tour.nodes.length} 步中已探索 ${count} 步 · 进度保存在此设备`
      );
    }
  }
  function renderInspector(node) {
    const panel = $('inspector');
    panel.replaceChildren();
    const index = graphData.nodes.indexOf(node);
    const cap = el('div', undefined, 'inspector-top');
    cap.append(
      el('span', t('STEP ', '步骤 ') + String(index + 1).padStart(2, '0'), 'eyebrow'),
      el(
        'span',
        view === 'tour' ? t('SOURCE-LINKED', '关联源码') : t('SOURCE EXCERPT', '源码节选'),
        'eyebrow'
      )
    );
    panel.append(cap, el('h2', text(node.label)), el('div', node.formula, 'selected-formula'));
    const tabs = el('div', undefined, 'inspector-tabs');
    for (const [key, caption] of [
      ['idea', t('The idea', '思路')],
      ['lean', 'Lean'],
    ]) {
      const b = button(caption, key === tab ? 'active' : '', () => {
        stop();
        tab = key;
        renderInspector(node);
        panel.querySelector('.active').focus({ preventScroll: true });
        syncURL();
      });
      b.setAttribute('aria-pressed', String(key === tab));
      b.dataset.tab = key;
      tabs.append(b);
    }
    panel.append(tabs);
    const body = el('div', undefined, 'inspector-body');
    if (tab === 'idea') {
      if (view === 'tour') {
        body.append(el('p', text(node.idea), 'step-explanation'));
        const why = el('div', undefined, 'why-card');
        why.append(el('span', t('WHY THIS STEP?', '为什么需要这一步？'), 'eyebrow'), el('p', text(node.why)));
        body.append(why);
        const tryIt = button(t('Try the interactive example ↓', '动手试一试 ↓'), 'text-link', () => {
          stop();
          const scene = document.querySelector('.math-scene');
          scene.scrollIntoView({ block: 'center' });
          scene.querySelector('input,button')?.focus({ preventScroll: true });
        });
        body.append(tryIt);
      } else {
        const raw = active.nodes.find((n) => n.label === node.id);
        const description =
          raw.kind === 'import'
            ? t(
                'This module is imported by the containing file. The import line alone does not establish that this theorem uses every declaration in the module.',
                '所在文件导入了该模块。仅凭这一行，还无法确定此定理使用了模块中的哪些声明。'
              )
            : raw.kind === 'theorem'
              ? active.intro[lang]
              : t(
                  'This earlier declaration is mentioned by name in a reachable same-file declaration. Text matching can include a name without identifying its elaborated constant.',
                  '可达的同文件声明中提及了这个前置声明的名字。文本匹配可能包含同名词，无法确定 elaboration 后的具体常量。'
                );
        body.append(el('p', description, 'step-explanation'));
      }
      const parents = graphData.edges
        .filter((e) => e[1] === node.id)
        .map((e) => graphData.nodes.find((n) => n.id === e[0]))
        .filter(Boolean);
      if (parents.length) {
        body.append(
          el(
            'span',
            view === 'source'
              ? t('REFERENCES AND IMPORTS', '名字引用和文件导入')
              : tour.id === 'pfr' && node.id === 'finish'
                ? t('TWO CASES', '两种情形')
                : t('INPUTS TO THIS STEP', '这一步的输入'),
            'eyebrow'
          )
        );
        const list = el('div', undefined, 'premise-list');
        parents.forEach((n) =>
          list.append(
            button(text(n.label), 'premise', () => {
              stop();
              select(n.id);
            })
          )
        );
        if (parents.length > 6) {
          const details = el('details', undefined, 'all-premises');
          details.append(
            el('summary', t('Browse all ', '查看全部 ') + parents.length + t(' connections', ' 条关联')),
            list
          );
          body.append(details);
        } else body.append(list);
      }
      body.append(
        button(t('Inspect the Lean →', '核对 Lean 原文 →'), 'text-link', () => {
          stop();
          tab = 'lean';
          renderInspector(node);
          syncURL();
        })
      );
    } else {
      const start = view === 'tour' ? node.lines[0] : node.line;
      const pre = el('pre', undefined, 'lean-source'),
        code = el('code');
      node.code.split('\n').forEach((line, i) => {
        const row = el('span', undefined, 'code-line');
        const number = el('span', String(start + i), 'line-number');
        number.setAttribute('aria-hidden', 'true');
        const content = el('span', undefined, 'line-code');
        highlight(content, line);
        row.append(number, content);
        code.append(row);
      });
      pre.append(code);
      body.append(pre);
      if (node.truncated)
        body.append(
          el(
            'p',
            t(
              'Excerpt truncated. The pinned file contains the full declaration.',
              '节选已截断，完整声明位于固定版本文件中。'
            ),
            'scene-note'
          )
        );
      body.append(button(t('Copy source', '复制源码'), 'small-button', () => copy(node.code)));
    }
    const start = view === 'tour' ? node.lines[0] : node.line,
      end = view === 'tour' ? node.lines[1] : node.endLine,
      source = el(
        'a',
        `L${start}${end > start ? '–' + end : ''} · ${t('Pinned Lean source ↗', '固定版本 Lean 源码 ↗')}`,
        'source-link'
      );
    source.href = C.sourceURL(active, start, end);
    source.target = '_blank';
    source.rel = 'noopener';
    body.append(source, el('p', active.path, 'source-path'));
    panel.append(body);
  }
  function highlight(host, line) {
    const regex =
      /(--.*$|\b(?:theorem|lemma|def|abbrev|by|have|exact|intro|refine|rw|simp|simpa|linarith|omega|constructor|obtain|fun|if|then|else|import|variable|include|noncomputable|private)\b|[∀∃ℕℝℂℚ≤≥∧→↦≠]|\b\d+\b)/g;
    let cursor = 0;
    for (const match of line.matchAll(regex)) {
      host.append(document.createTextNode(line.slice(cursor, match.index)));
      host.append(
        el(
          'span',
          match[0],
          match[0].startsWith('--')
            ? 'token-comment'
            : /^\d/.test(match[0])
              ? 'token-number'
              : 'token-keyword'
        )
      );
      cursor = match.index + match[0].length;
    }
    host.append(document.createTextNode(line.slice(cursor)));
  }
  function switchView(mode) {
    stop();
    if (view === mode) return;
    view = mode;
    selected = null;
    tab = 'idea';
    renderReader();
    syncURL();
  }
  function move(delta) {
    if (view !== 'tour') return;
    const i = tour.nodes.findIndex((n) => n.id === selected),
      next = i + delta;
    if (next >= 0 && next < tour.nodes.length) select(tour.nodes[next].id);
    else stop();
  }
  function togglePlay() {
    if (playing) {
      stop();
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toast(t('Use Next step to advance at your own pace.', '可使用“下一步”按自己的节奏阅读。'));
      return;
    }
    if (selected === tour.nodes[tour.nodes.length - 1].id) select(tour.nodes[0].id);
    $('play').textContent = t('Pause', '暂停');
    $('play').setAttribute('aria-pressed', 'true');
    playing = setInterval(() => {
      move(1);
      if (selected === tour.nodes[tour.nodes.length - 1].id) stop();
    }, 6500);
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast(t('Copied to clipboard', '已复制到剪贴板'));
      return true;
    } catch {
      const area = el('textarea');
      area.value = value;
      area.className = 'copy-fallback';
      document.body.append(area);
      area.select();
      let done = false;
      try {
        done = document.execCommand('copy');
      } catch {}
      area.remove();
      if (done) {
        toast(t('Copied to clipboard', '已复制到剪贴板'));
        return true;
      }
      toast(t('Copy is unavailable in this browser.', '此浏览器暂时无法自动复制。'));
      return false;
    }
  }
  async function share(example, trial) {
    stop();
    syncURL(example, trial);
    return shareLink(
      stateURL(example, trial),
      document.querySelector(example ? '.example-actions' : '.reader-actions')
    );
  }
  async function shareLink(hash, container) {
    const localFile = location.protocol === 'file:';
    const base = localFile ? document.querySelector('link[rel=canonical]').href : location.href;
    const url = new URL(hash, base).href;
    if (await copy(url)) {
      if (localFile) toast(t('Copied the online link', '已复制线上版链接'));
      return;
    }
    let existing = $('share-fallback');
    if (!existing) {
      existing = el('input');
      existing.id = 'share-fallback';
      existing.readOnly = true;
      existing.setAttribute('aria-label', t('Share this URL', '分享此链接'));
    }
    container.append(existing);
    existing.value = url;
    existing.focus();
    existing.select();
  }
  function download() {
    const source = graph.exportSVG(
      active.title[lang],
      active.repo +
        ' / ' +
        active.sha.slice(0, 12) +
        ' / ' +
        (view === 'tour'
          ? tour.id === 'critical'
            ? t('Conditional on nonvanishing · poles excluded', '假设除极点外无零点')
            : t('Authored walkthrough', '编排的推理导览')
          : detailPage && !fullMap
            ? t('Direct links · page ', '直接关联 · 页 ') + (pageIndex + 1) + '/' + detailPage.pages
            : t('Textual references and file imports', '文本引用与文件导入'))
    );
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }));
    const a = el('a');
    a.href = url;
    a.download = 'proofwalk-' + active.repo + '-' + view + '.svg';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t('Proof map downloaded', '已下载证明图'));
  }
  function renderModules(reader) {
    const section = el('details', undefined, 'modules-section'),
      summary = el(
        'summary',
        t(
          `Explore the ${criticalMap.length} modules behind the hypothesis`,
          `探索此前提背后的 ${criticalMap.length} 个模块`
        )
      );
    section.append(
      summary,
      el(
        'p',
        t(
          'This view preserves one shortest import path per local module. It represents file imports. Module size and proof difficulty are not encoded.',
          '此视图保留每个本地模块的一条最短导入路径，表示文件导入关系。图中没有编码模块大小或证明难度。'
        ),
        'source-map-note'
      )
    );
    const input = el('input');
    input.type = 'search';
    input.placeholder = t('Find a module…', '查找模块…');
    input.setAttribute('aria-label', input.placeholder);
    input.id = 'module-search';
    const results = el('div', undefined, 'module-results'),
      host = el('div', undefined, 'graph module-graph'),
      info = el('div', undefined, 'module-info');
    section.append(input, results, host, info);
    reader.append(section);
    function show(i) {
      const current = criticalMap[i],
        parent = current[2],
        kids = criticalMap.flatMap((m, j) => (m[2] === i ? [j] : [])),
        near = [...(parent >= 0 ? [parent] : []), i, ...kids];
      const nodes = near.map((j) => ({
        id: String(j),
        label: [criticalMap[j][3], criticalMap[j][3]],
        formula:
          j === i
            ? t('Selected module', '所选模块')
            : j === parent
              ? t('Imports current', '导入当前模块')
              : t('Imported by current', '由当前模块导入'),
        kind: j === i ? 'conclusion' : 'import',
        x: j === i ? 350 : j === parent ? 665 : 35,
        y:
          j === i
            ? Math.max(30, (kids.length - 1) * 53)
            : j === parent
              ? Math.max(30, (kids.length - 1) * 53)
              : 30 + kids.indexOf(j) * 106,
      }));
      const edges = [
        ...(parent >= 0 ? [[String(i), String(parent), 'import']] : []),
        ...kids.map((j) => [String(j), String(i), 'import']),
      ];
      moduleGraph?.destroy();
      moduleGraph = ProofWalkGraph.mount(
        host,
        { nodes, edges, width: 965, height: Math.max(230, kids.length * 106 + 40) },
        { lang, onSelect: (id) => show(+id) }
      );
      moduleGraph.select(String(i));
      if (kids.length > 6 || portrait.matches) moduleGraph.center(String(i));
      info.replaceChildren(el('strong', current[3]));
      const a = el(
        'a',
        t('Open this module at the pinned revision ↗', '在固定版本中打开此模块 ↗'),
        'text-link'
      );
      a.href =
        active.url.split('/blob/')[0] +
        '/blob/' +
        active.sha +
        '/grh/src/' +
        current[3].replace(/\./g, '/') +
        '.lean';
      a.target = '_blank';
      a.rel = 'noopener';
      info.append(a);
    }
    input.oninput = () => {
      results.replaceChildren();
      const term = input.value.toLowerCase();
      if (!term) return;
      const matches = criticalMap.flatMap((m, i) => (m[3].toLowerCase().includes(term) ? [i] : []));
      if (!matches.length) results.append(el('p', t('No matching module.', '没有匹配的模块。')));
      matches.slice(0, 12).forEach((i) =>
        results.append(
          button(criticalMap[i][3], 'premise', () => {
            show(i);
            results.replaceChildren();
            input.value = '';
          })
        )
      );
    };
    section.addEventListener('toggle', () => {
      if (section.isConnected && section.open && !moduleGraph) show(0);
    });
  }
  function render() {
    stop();
    proofPlayer = null;
    observatory?.destroy();
    observatory = null;
    graph?.destroy();
    heroGraph?.destroy();
    moduleGraph?.destroy();
    graph = null;
    heroGraph = null;
    moduleGraph = null;
    document.body.classList.remove('map-expanded');
    const route = C.route(location.hash);
    if (route.lang) lang = route.lang === 'zh' ? 1 : 0;
    document.documentElement.lang = lang ? 'zh-CN' : 'en';
    try {
      localStorage.setItem('proofwalk.language', lang ? 'zh' : 'en');
    } catch {}
    for (const node of document.querySelectorAll('[data-i18n]')) {
      const pair = translations[node.dataset.i18n];
      if (!pair) continue;
      if (['hero', 'aboutTitle'].includes(node.dataset.i18n)) node.innerHTML = pair[lang];
      else node.textContent = pair[lang];
    }
    $('language').textContent = t('中文', 'English');
    $('language').setAttribute('aria-label', t('Switch to Chinese', '切换到英文'));
    for (const [query, caption] of [
      ['.site-header .brand', t('ProofWalk home', 'ProofWalk 首页')],
      ['.site-header nav', t('Main navigation', '主导航')],
      ['.filter-tabs', t('Reading format', '阅读方式')],
      ['.dialog-close', t('Close', '关闭')],
    ])
      document.querySelector(query).setAttribute('aria-label', caption);
    active = collection.find((p) => p.id === route.id) || null;
    const library = ['library', 'collection', 'about'].includes(route.id);
    $('library').hidden = !library;
    $('reader').hidden = !active;
    $('not-found').hidden = !!active || library;
    document.body.classList.toggle('reading', !!active);
    if (active) {
      showImports = true;
      tour = walkthroughs.find((w) => w.proof === active.id);
      view = tour ? route.view : 'source';
      tab = route.tab;
      selected = route.node;
      document.title = active.title[lang] + ' · ProofWalk';
      renderReader(
        view === 'tour' ? C.exampleInputs(tour.scene, route.example) : null,
        route.frame,
        tour && !route.example ? C.decodeTrial(tour.id, route.trial) : null
      );
      if (proofPlayer && route.node && !route.example && tab === 'idea') {
        const host = $('visual-proof');
        requestAnimationFrame(() => {
          if (!host.isConnected) return;
          host.scrollIntoView({ block: 'start' });
          host.focus({ preventScroll: true });
        });
      }
    } else if (library) {
      document.title = t('ProofWalk · Big proofs in motion.', 'ProofWalk · 让数学证明动起来');
      renderLibrary();
      if (route.id !== 'library') requestAnimationFrame(() => $(route.id)?.scrollIntoView());
    } else document.title = t('Proof not found · ProofWalk', '未找到证明 · ProofWalk');
  }
  document.querySelector('.skip').onclick = (e) => {
    e.preventDefault();
    $('main').focus();
  };
  $('language').onclick = () => {
    lang = 1 - lang;
    try {
      const route = C.route(location.hash);
      history.replaceState(null, '', C.hash({ ...route, lang: lang ? 'zh' : 'en' }));
    } catch {}
    render();
  };
  $('search').oninput = renderCards;
  $('field-filter').onchange = renderCards;
  for (const mode of ['all', 'guided', 'saved']) $('filter-' + mode).onclick = () => setFilter(mode);
  const help = () => {
    const box = $('shortcut-list');
    box.replaceChildren();
    for (const [keys, caption] of [
      ['/', t('Search the collection', '搜索证明集')],
      [
        '← / →',
        t('Move by frame in the visual proof, by step on the map', '图解中切换画面，证明图中切换步骤'),
      ],
      ['L', t('Show or hide the related Lean source', '展开或收起对应的 Lean 原文')],
      ['?', t('Keyboard shortcuts', '键盘快捷键')],
      ['Esc', t('Close dialog or expanded map', '关闭弹窗或展开图谱')],
    ]) {
      const row = el('p');
      row.append(el('kbd', keys), el('span', caption));
      box.append(row);
    }
    $('help-dialog').showModal();
  };
  $('shortcuts').onclick = help;
  document.addEventListener('keydown', (event) => {
    if ($('theater').open || $('film').open) return;
    if (event.key === 'Escape') {
      stop();
      document.querySelector('.map-panel.expanded .graph-tool[aria-pressed=true]')?.click();
      document.body.classList.remove('map-expanded');
    }
    if (
      /input|textarea|select/i.test(event.target.tagName) ||
      event.target.isContentEditable ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    if (event.key === '/' && !active && !$('library').hidden && !$('help-dialog').open) {
      event.preventDefault();
      $('search').focus();
      $('search').scrollIntoView({ block: 'center' });
    }
    if (event.key === '?' && !$('help-dialog').open) {
      event.preventDefault();
      help();
    }
    if (active && !$('help-dialog').open) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stop();
        if (proofPlayer && event.target.closest('#visual-proof')) proofPlayer.move(1);
        else move(1);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stop();
        if (proofPlayer && event.target.closest('#visual-proof')) proofPlayer.move(-1);
        else move(-1);
      }
      if (event.key.toLowerCase() === 'l') {
        stop();
        if (proofPlayer && event.target.closest('#visual-proof')) {
          $('proof-source').click();
          return;
        }
        tab = tab === 'lean' ? 'idea' : 'lean';
        renderInspector(graphData.nodes.find((n) => n.id === selected));
        syncURL();
      }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('hashchange', () => {
    render();
    if (active || C.route(location.hash).id === 'library') window.scrollTo(0, 0);
  });
  render();
})();
