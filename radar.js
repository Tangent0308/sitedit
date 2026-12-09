// IF-Bench leaderboard overview: live radar drawn from the same manuscript values as the teaser.
(function () {
  // Palette taken from the teaser radar so the overview reads like the paper figure.
  const MODELS = [
    { key: 'sit21', name: 'SITEdit-2.1', color: '#e64b3c', ours: true, rank: 1, jp: 49.9, up: 80.4,
      values: [50.5, 55.5, 56.4, 54.4, 39.1, 46.8, 45.5, 55.3, 45.4, 50.3],
      note: 'JP +20.5 pp over Qwen-Image-2.1' },
    { key: 'sit2511', name: 'SITEdit-2511', color: '#332288', ours: true, rank: 2, jp: 30.4, up: 69.1,
      values: [33.5, 36.6, 37.6, 37.5, 20.2, 23.4, 23.7, 38.6, 22.8, 30.1],
      note: 'JP +20.3 pp over Qwen-Image-Edit-2511' },
    { key: 'qwen21', name: 'Qwen-Image-2.1', color: '#44aa99', rank: 3, jp: 29.4, up: 64.0,
      values: [44.3, 33.9, 54.5, 42.9, 5.6, 25.8, 21.3, 33.5, 10.6, 21.7] },
    { key: 'flux3', name: 'FLUX.3 Klein', color: '#999933', rank: 4, jp: 15.9, up: 42.6,
      values: [38.0, 26.9, 26.4, 29.3, 0.8, 1.9, 1.4, 26.0, 1.5, 7.1] },
    { key: 'mirage', name: 'MIRAGE', color: '#117733', rank: 5, jp: 12.8, up: 42.5,
      values: [19.0, 20.5, 22.1, 20.9, 3.4, 4.3, 4.5, 19.9, 4.2, 9.2] },
    { key: 'qwen2511', name: 'Qwen-Image-Edit-2511', color: '#ddcc77', rank: 8, jp: 10.1, up: 38.3,
      values: [24.2, 15.2, 17.8, 16.6, 1.1, 2.1, 1.4, 16.1, 1.0, 5.4] }
  ];

  const CUE = [
    ['S1', 'Text'], ['S2', 'Point'], ['S2', 'Box'], ['S2', 'Mask'],
    ['S3', 'Point'], ['S3', 'Box'], ['S3', 'Mask'],
    ['S4', 'Named'], ['S4', 'Unnamed'], ['S5', 'Mixed']
  ];
  const W = 620, H = 532, CX = 310, CY = 266, R = 176, MAX = 60;
  const R_OUT = R + 19, LABEL_GAP = 14, LINE_GAP = 21, VIEW_PAD = 10;
  const host = document.getElementById('ifbench-radar');
  if (!host) return;

  const NS = 'http://www.w3.org/2000/svg';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,1,.36,1)';

  const point = (index, value) => {
    const angle = (-90 + 36 * index) * Math.PI / 180;
    const r = R * Math.min(value, MAX) / MAX;
    return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)];
  };

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (parent) parent.append(node);
    return node;
  }

  const svg = svgEl('svg', {
    viewBox: `0 0 ${W} ${H}`, role: 'img',
    'aria-label': 'IF-Bench JointPass radar over ten interaction sub-settings for six editors'
  }, host);

  const band = svgEl('g', { class: 'radar-band', 'aria-hidden': 'true' }, svg);
  const bandColors = ['#A9CDD5', '#B9B9CF', '#91B6C3', '#A7C8D0', '#F3D99D',
    '#C3DFD2', '#C8D7B8', '#EEA9AF', '#F0B7B2', '#A7CDBE'];
  const polar = (angle, r) => {
    const a = angle * Math.PI / 180;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)].join(',');
  };
  bandColors.forEach((color, i) => {
    const start = -108 + 36 * i, end = start + 36;
    const outer = R + 19, inner = R + 9;
    svgEl('path', {
      d: `M ${polar(start, outer)} A ${outer},${outer} 0 0 1 ${polar(end, outer)} L ${polar(end, inner)} A ${inner},${inner} 0 0 0 ${polar(start, inner)} Z`,
      fill: color, stroke: '#fff', 'stroke-width': 1
    }, band);
  });

  const grid = svgEl('g', { class: 'radar-grid' }, svg);
  [15, 30, 45, 60].forEach((tick, i) => {
    svgEl('circle', {
      cx: CX, cy: CY, r: R * tick / MAX,
      class: 'radar-ring' + (i === 3 ? ' is-outer' : '')
    }, grid);
  });

  const spokes = svgEl('g', { class: 'radar-spokes' }, svg);
  CUE.forEach((_, i) => {
    const angle = (-90 + 36 * i) * Math.PI / 180;
    svgEl('line', {
      x1: CX, y1: CY,
      x2: CX + R * Math.cos(angle), y2: CY + R * Math.sin(angle),
      class: 'radar-spoke'
    }, spokes);
  });

  const tickLabels = svgEl('g', { class: 'radar-ticks' }, svg);
  [30, 45, 60].forEach(tick => {
    const t = svgEl('text', {
      x: CX + 9, y: CY - R * tick / MAX + 4, class: 'radar-tick'
    }, tickLabels);
    t.textContent = tick;
  });

  const cueLabels = svgEl('g', { class: 'radar-cues' }, svg);
  const cueNodes = CUE.map(([id, cue], i) => {
    const angle = (-90 + 36 * i) * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const anchor = cos > 0.25 ? 'start' : (cos < -0.25 ? 'end' : 'middle');
    const vMode = sin < -0.6 ? 'top' : (sin > 0.6 ? 'bottom' : 'middle');
    const initR = vMode === 'middle' ? R_OUT + LABEL_GAP + 6 : R_OUT + LABEL_GAP;
    const lx = CX + initR * cos, ly = CY + initR * sin;
    const initY = vMode === 'top' ? ly - 25 : (vMode === 'bottom' ? ly + 15.5 : ly - 5);
    const text = svgEl('text', { x: lx.toFixed(2), y: initY.toFixed(2), class: 'radar-cue', 'text-anchor': anchor }, cueLabels);
    const head = svgEl('tspan', { class: 'radar-cue-id', x: lx.toFixed(2), dy: 0 }, text);
    head.textContent = id;
    const body = svgEl('tspan', { class: 'radar-cue-name', x: lx.toFixed(2), dy: LINE_GAP }, text);
    body.textContent = cue;
    return { text, head, body, cos, sin, vMode };
  });

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let lastLayoutKey = '';
  function layoutCueLabels(force = false) {
    if (!svg.getBoundingClientRect().width) return;
    const styleKey = `${getComputedStyle(cueNodes[0].head).fontSize}:${getComputedStyle(cueNodes[0].body).fontSize}`;
    if (!force && styleKey === lastLayoutKey) return;

    let maxAbsX = W / 2 - VIEW_PAD;
    let maxAbsY = H / 2 - VIEW_PAD;
    let measured = 0;

    cueNodes.forEach(item => {
      const box = item.text.getBBox();
      if (!box.width || !box.height) return;
      measured++;
      const curX = parseFloat(item.text.getAttribute('x'));
      const curY = parseFloat(item.text.getAttribute('y'));
      const dxLeft = box.x - curX;
      const dyTop = box.y - curY;
      const bw = box.width, bh = box.height;

      const boundsAt = r => {
        const ax = CX + r * item.cos;
        const ay = CY + r * item.sin;
        const x0 = ax + dxLeft;
        const y0 = item.vMode === 'top' ? ay - bh : (item.vMode === 'bottom' ? ay : ay - bh / 2);
        return { ax, x0, y0, x1: x0 + bw, y1: y0 + bh };
      };

      let lo = R_OUT, hi = R_OUT + 120;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        const b = boundsAt(mid);
        const dist = Math.hypot(clamp(CX, b.x0, b.x1) - CX, clamp(CY, b.y0, b.y1) - CY);
        if (dist < R_OUT + LABEL_GAP) lo = mid;
        else hi = mid;
      }

      const placed = boundsAt(hi);
      const sx = placed.ax.toFixed(2);
      const sy = (placed.y0 - dyTop).toFixed(2);
      item.text.setAttribute('x', sx);
      item.text.setAttribute('y', sy);
      item.head.setAttribute('x', sx);
      item.body.setAttribute('x', sx);

      maxAbsX = Math.max(maxAbsX, Math.abs(placed.x0 - CX), Math.abs(placed.x1 - CX));
      maxAbsY = Math.max(maxAbsY, Math.abs(placed.y0 - CY), Math.abs(placed.y1 - CY));
    });

    if (measured === cueNodes.length) {
      lastLayoutKey = styleKey;
      const halfW = Math.max(W / 2, Math.ceil(maxAbsX + VIEW_PAD));
      const halfH = Math.max(H / 2, Math.ceil(maxAbsY + VIEW_PAD));
      svg.setAttribute('viewBox', `${CX - halfW} ${CY - halfH} ${halfW * 2} ${halfH * 2}`);
    }
  }

  const series = svgEl('g', { class: 'radar-series' }, svg);
  // Draw the weakest model first so SITEdit-2.1 stays on top.
  MODELS.slice().sort((a, b) => b.rank - a.rank).forEach(model => {
    const g = svgEl('g', { class: 'radar-model' + (model.ours ? ' is-ours' : ''), 'data-key': model.key }, series);
    const poly = svgEl('polygon', {
      points: model.values.map((v, i) => point(i, v).join(',')).join(' '),
      fill: model.color, stroke: model.color
    }, g);
    model.values.forEach((v, i) => {
      const [x, y] = point(i, v);
      svgEl('circle', {
        cx: x, cy: y, r: model.ours ? 3.8 : 2.9,
        fill: model.color, stroke: '#fff', 'stroke-width': .9, class: 'radar-dot'
      }, g);
    });
    g.dataset.polygon = '1';
  });

  const groups = [...series.querySelectorAll('.radar-model')];

  // Legend chips double as the model selector for the score card.
  const legend = document.getElementById('radar-legend');
  const chips = MODELS.map(model => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'radar-chip';
    chip.dataset.key = model.key;
    chip.setAttribute('aria-pressed', 'false');
    const dot = document.createElement('span');
    dot.className = 'chip-dot';
    dot.style.background = model.color;
    chip.style.setProperty('--chip-color', model.color);
    const name = document.createElement('span');
    name.className = 'chip-name';
    name.textContent = model.name;
    chip.append(dot, name);
    chip.addEventListener('pointerenter', () => focus(model.key, false));
    chip.addEventListener('pointerleave', () => focus(selected, false));
    chip.addEventListener('focus', () => focus(model.key, false));
    chip.addEventListener('blur', () => focus(selected, false));
    chip.addEventListener('click', () => select(model.key));
    legend.append(chip);
    return chip;
  });

  let selected = MODELS[0].key;
  const card = document.getElementById('leaderboard-score');
  const field = { name: document.getElementById('score-name'), rank: document.getElementById('score-rank'),
    jp: document.getElementById('score-jp'), jpBar: document.getElementById('score-jp-bar'),
    up: document.getElementById('score-up'), upBar: document.getElementById('score-up-bar'),
    note: document.getElementById('score-delta'), dot: document.getElementById('score-dot') };

  function focus(key, keep) {
    series.dataset.mode = keep ? 'select' : 'focus';
    groups.forEach(g => g.classList.toggle('is-focus', g.dataset.key === key));
  }

  function paint(key) {
    const model = MODELS.find(m => m.key === key);
    card.style.setProperty('--score-color', model.color);
    field.dot.style.background = model.color;
    field.name.textContent = model.name;
    field.rank.textContent = 'Rank ' + model.rank + ' of 9';
    field.note.textContent = model.note || ('JP −' + (49.9 - model.jp).toFixed(1) + ' pp vs SITEdit-2.1');
    field.jpBar.style.width = model.jp + '%';
    field.upBar.style.width = model.up + '%';
  }

  let numberFrame = 0, shownJp = MODELS[0].jp, shownUp = MODELS[0].up;
  function countMetrics(toJp, toUp, animateNumber = true) {
    cancelAnimationFrame(numberFrame);
    numberFrame = 0;
    if (!animateNumber || reducedMotion.matches) {
      shownJp = toJp; shownUp = toUp;
      field.jp.textContent = toJp.toFixed(1);
      field.up.textContent = toUp.toFixed(1);
      return;
    }
    const fromJp = shownJp, fromUp = shownUp;
    const start = performance.now(), span = 420;
    function step(now) {
      const t = Math.min((now - start) / span, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      shownJp = fromJp + (toJp - fromJp) * eased;
      shownUp = fromUp + (toUp - fromUp) * eased;
      field.jp.textContent = shownJp.toFixed(1);
      field.up.textContent = shownUp.toFixed(1);
      if (t < 1) numberFrame = requestAnimationFrame(step);
      else { numberFrame = 0; shownJp = toJp; shownUp = toUp; }
    }
    numberFrame = requestAnimationFrame(step);
  }

  function select(key, animateNumber = true) {
    const model = MODELS.find(m => m.key === key);
    selected = key;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.key === key)));
    paint(key);
    countMetrics(model.jp, model.up, animateNumber);
    focus(key, true);
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      const model = MODELS.find(m => m.key === selected);
      if (model) countMetrics(model.jp, model.up, false);
    }
  });

  // Staggered draw-in, revealed once the chart enters the viewport.
  function play() {
    if (reducedMotion.matches) return;
    const rings = [...grid.querySelectorAll('.radar-ring')];
    rings.forEach((ring, i) => ring.animate(
      [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 720, delay: i * 90, easing: ease, fill: 'backwards' }
    ));
    spokes.querySelectorAll('line').forEach((line, i) => {
      line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 220 + i * 30, easing: ease, fill: 'backwards' });
    });
    [...series.querySelectorAll('.radar-model')].forEach((g, i) => g.animate(
      [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 760, delay: 340 + i * 85, easing: ease, fill: 'backwards' }
    ));
    chipIn();
  }
  function chipIn() {
    chips.forEach((chip, i) => chip.animate(
      [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 480, delay: 700 + i * 55, easing: ease, fill: 'backwards' }
    ));
  }

  const watcher = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { play(); watcher.disconnect(); }
  }, { rootMargin: '0px 0px -12% 0px' });
  watcher.observe(host);

  select(MODELS[0].key, false);

  layoutCueLabels(true);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => layoutCueLabels(true));
  }
  if (typeof ResizeObserver === 'function') {
    let layoutFrame = 0;
    new ResizeObserver(() => {
      if (layoutFrame) return;
      layoutFrame = requestAnimationFrame(() => { layoutFrame = 0; layoutCueLabels(false); });
    }).observe(host);
  }

  const opener = document.getElementById('radar-open');
  if (opener) opener.addEventListener('click', () => {
    if (typeof openImage === 'function') {
      openImage(asset('ifbench_radar.svg'), 'IF-Bench JointPass radar from the teaser, with ten labelled sub-settings');
    }
  });


})();
