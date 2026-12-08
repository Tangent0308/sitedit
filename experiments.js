// Public-benchmark scores transcribed from the SITEdit manuscript.
(function () {
  const data = {
    mira: {
      scope: 'Joint multi-instruction editing',
      metrics: [[{ key: 'pf', label: 'PF ↑', decimals: 3 }, { key: 'cons', label: 'Cons ↑', decimals: 3 }, { key: 'pq', label: 'PQ ↑', decimals: 3 }]],
      rows: [
        { name: 'RePlan', pf: 4.593, cons: 6.442, pq: 6.923 },
        { name: 'MIRAGE', pf: 7.730, cons: 7.182, pq: 4.336 },
        { name: 'MICE', pf: 6.519, cons: 6.310, pq: 6.988 },
        { name: 'Qwen-Image-2.1', pf: 7.443, cons: 7.760, pq: 7.276 },
        { name: 'SITEdit-2.1', ours: true, pf: 7.881, cons: 7.830, pq: 7.190 }
      ],
      takeaway: 'SITEdit leads in instruction fulfillment and within-region preservation. Qwen-Image-2.1 retains the highest image-quality score.'
    },
    magicbrush: {
      scope: 'Independent single-turn editing',
      metricLabels: ['Pixel error', 'Feature similarity'],
      metrics: [[{ key: 'l1', label: 'L1 ↓', decimals: 4, lower: true }, { key: 'l2', label: 'L2 ↓', decimals: 4, lower: true }], [{ key: 'clipi', label: 'CLIP-I ↑', decimals: 4 }, { key: 'dino', label: 'DINO ↑', decimals: 4 }, { key: 'clipt', label: 'CLIP-T ↑', decimals: 4 }]],
      rows: [
        { name: 'IP2P-MB', l1: .0622, l2: .0199, clipi: .9336, dino: .9010, clipt: .2776 },
        { name: 'RePlan', l1: .0669, l2: .0248, clipi: .9257, dino: .8851, clipt: .2841 },
        { name: 'MICE', l1: .0800, l2: .0257, clipi: .9216, dino: .8625, clipt: .2903 },
        { name: 'Qwen-Image-2.1', l1: .0647, l2: .0222, clipi: .9297, dino: .8834, clipt: .2885 },
        { name: 'SITEdit-2.1', ours: true, l1: .0576, l2: .0216, clipi: .9314, dino: .8709, clipt: .2883 }
      ],
      takeaway: 'SITEdit achieves the lowest L1 error and improves L1, L2 and CLIP-I over its backbone; it does not lead every metric.'
    },
    compbench: {
      scope: 'Local, compositional, and iterative editing',
      metricLabels: ['Edited-region alignment', 'Background preservation'],
      metrics: [[{ key: 'lct', label: 'LC-T ↑', decimals: 3 }, { key: 'lci', label: 'LC-I ↑', decimals: 4 }], [{ key: 'psnr', label: 'PSNR ↑', decimals: 3 }, { key: 'ssim', label: 'SSIM ↑', decimals: 4 }, { key: 'lpips', label: 'LPIPS ↓', decimals: 4, lower: true }]],
      tasks: [
        { name: 'Local editing', base: [21.033, .8140, 27.004, .8833, .0532], ours: [21.608, .8217, 28.295, .9516, .0419] },
        { name: 'Multi-object editing', base: [20.282, .8569, 26.863, .8851, .0584], ours: [20.929, .8760, 28.119, .9428, .0526] },
        { name: 'Implicit reasoning', base: [18.237, .8073, 28.634, .8922, .0511], ours: [20.331, .8740, 32.683, .9755, .0184] },
        { name: 'Iterative turn 1', base: [20.881, .8257, 27.879, .8975, .0506], ours: [21.594, .8427, 29.668, .9567, .0396] },
        { name: 'Iterative turn 2', base: [20.322, .7807, 18.458, .5084, .2764], ours: [21.129, .8355, 24.250, .8865, .0982] }
      ],
      takeaway: 'SITEdit improves edited-region alignment and background preservation over Qwen-Image-2.1 in every reported task group.'
    }
  };
  const tabs = Array.from(document.querySelectorAll('[data-external]'));
  const table = document.getElementById('external-table');
  if (!table || !tabs.length) return;
  const metric = document.getElementById('external-metric');
  const task = document.getElementById('external-task');
  let current = 'mira';
  function cell(tag, text, scope) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (scope) el.scope = scope;
    return el;
  }
  function renderScores() {
    const entry = data[current];
    const cols = entry.metrics[Number(metric.value) || 0];
    let rows = entry.rows;
    if (entry.tasks) {
      const chosen = entry.tasks[Number(task.value) || 0];
      const keys = ['lct', 'lci', 'psnr', 'ssim', 'lpips'];
      rows = [{ name: 'Qwen-Image-2.1', values: chosen.base }, { name: 'SITEdit-2.1', ours: true, values: chosen.ours }].map(row => {
        keys.forEach((key, i) => { row[key] = row.values[i]; });
        return row;
      });
    }
    table.replaceChildren();
    const head = document.createElement('thead');
    const hr = document.createElement('tr');
    hr.append(cell('th', 'Method', 'col'));
    cols.forEach(col => hr.append(cell('th', col.label, 'col')));
    head.append(hr);
    const body = document.createElement('tbody');
    rows.forEach(row => {
      const tr = document.createElement('tr');
      if (row.ours) tr.className = 'ours-row';
      tr.append(cell('th', row.name, 'row'));
      cols.forEach(col => {
        const td = cell('td', row[col.key].toFixed(col.decimals));
        const best = (col.lower ? Math.min : Math.max)(...rows.map(r => r[col.key]));
        if (row[col.key] === best) td.className = 'is-best';
        tr.append(td);
      });
      body.append(tr);
    });
    table.append(head, body);
    document.getElementById('external-description').textContent = entry.takeaway;
  }
  function choose(key) {
    current = key;
    const entry = data[key];
    tabs.forEach(tab => {
      const selected = tab.dataset.external === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    document.getElementById('external-panel').setAttribute('aria-labelledby', 'external-tab-' + key);
    document.getElementById('external-scope').textContent = entry.scope;
    metric.replaceChildren();
    (entry.metricLabels || ['All metrics']).forEach((label, i) => {
      const option = cell('option', label); option.value = i; metric.append(option);
    });
    document.getElementById('external-metric-label').hidden = entry.metrics.length === 1;
    task.replaceChildren();
    (entry.tasks || []).forEach((t, i) => { const option = cell('option', t.name); option.value = i; task.append(option); });
    document.getElementById('external-task-label').hidden = !entry.tasks;
    renderScores();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => choose(tab.dataset.external));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault(); choose(tabs[next].dataset.external); tabs[next].focus();
    });
  });
  metric.addEventListener('change', renderScores);
  task.addEventListener('change', renderScores);
  choose('mira');
})();
