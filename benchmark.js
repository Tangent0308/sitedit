// IF-Bench leaderboard. Manuscript values; rank is fixed by mean JointPass.
(function () {
  const ROWS = [
    { name: 'SITEdit-2.1', group: 'SITEdit', ours: true, up: 80.4, jp: 49.9, s1: 50.5, s2p: 55.5, s2b: 56.4, s2m: 54.4, s3p: 39.1, s3b: 46.8, s3m: 45.5, s4r: 55.3, s4n: 45.4, s5: 50.3 },
    { name: 'SITEdit-2511', group: 'SITEdit', ours: true, up: 69.1, jp: 30.4, s1: 33.5, s2p: 36.6, s2b: 37.6, s2m: 37.5, s3p: 20.2, s3b: 23.4, s3m: 23.7, s4r: 38.6, s4n: 22.8, s5: 30.1 },
    { name: 'Qwen-Image-2.1', group: 'General-purpose editors', up: 64.0, jp: 29.4, s1: 44.3, s2p: 33.9, s2b: 54.5, s2m: 42.9, s3p: 5.6, s3b: 25.8, s3m: 21.3, s4r: 33.5, s4n: 10.6, s5: 21.7 },
    { name: 'FLUX.3 Klein', group: 'General-purpose editors', up: 42.6, jp: 15.9, s1: 38.0, s2p: 26.9, s2b: 26.4, s2m: 29.3, s3p: 0.8, s3b: 1.9, s3m: 1.4, s4r: 26.0, s4n: 1.5, s5: 7.1 },
    { name: 'MIRAGE', group: 'Region-control methods', up: 42.5, jp: 12.8, s1: 19.0, s2p: 20.5, s2b: 22.1, s2m: 20.9, s3p: 3.4, s3b: 4.3, s3m: 4.5, s4r: 19.9, s4n: 4.2, s5: 9.2 },
    { name: 'MICE', group: 'Region-control methods', up: 46.5, jp: 11.0, s1: 15.0, s2p: 12.4, s2b: 20.4, s2m: 12.4, s3p: 2.0, s3b: 9.2, s3m: 9.2, s4r: 14.7, s4n: 4.9, s5: 9.7 },
    { name: 'FLUX.2 Klein-9B', group: 'General-purpose editors', up: 41.7, jp: 10.5, s1: 22.7, s2p: 17.4, s2b: 19.6, s2m: 19.3, s3p: 0.9, s3b: 0.6, s3m: 1.4, s4r: 16.7, s4n: 1.1, s5: 5.5 },
    { name: 'Qwen-Image-Edit-2511', group: 'General-purpose editors', up: 38.3, jp: 10.1, s1: 24.2, s2p: 15.2, s2b: 17.8, s2m: 16.6, s3p: 1.1, s3b: 2.1, s3m: 1.4, s4r: 16.1, s4n: 1.0, s5: 5.4 },
    { name: 'RePlan', group: 'Region-control methods', up: 33.1, jp: 6.2, s1: 9.4, s2p: 8.5, s2b: 12.4, s2m: 11.3, s3p: 1.3, s3b: 2.6, s3m: 1.4, s4r: 9.5, s4n: 1.5, s5: 4.2 }
  ];

  const VIEWS = [
    { id: 'mean', tab: 'Mean', label: 'Over ten sub-settings', cols: [{ key: 'jp', label: 'JP' }, { key: 'up', label: 'UP' }] },
    { id: 'S1', tab: 'S1', label: 'Language only', cols: [{ key: 's1', label: 'Text' }] },
    { id: 'S2', tab: 'S2', label: 'Text-driven · cue varies', cols: [{ key: 's2p', label: 'Point' }, { key: 's2b', label: 'Box' }, { key: 's2m', label: 'Mask' }] },
    { id: 'S3', tab: 'S3', label: 'Region-driven · no description', cols: [{ key: 's3p', label: 'Point' }, { key: 's3b', label: 'Box' }, { key: 's3m', label: 'Mask' }] },
    { id: 'S4', tab: 'S4', label: 'Mixed spatial forms', cols: [{ key: 's4r', label: 'With desc.' }, { key: 's4n', label: 'No desc.' }] },
    { id: 'S5', tab: 'S5', label: 'Mixed input types', cols: [{ key: 's5', label: 'Mixed' }] }
  ];

  const tabs = document.getElementById('bench-tabs');
  const table = document.getElementById('bench-table');
  const note = document.getElementById('bench-note');
  if (!tabs || !table) return;

  const ordered = ROWS.slice().sort((a, b) => b.jp - a.jp);

  function bestOf(key) {
    return ROWS.reduce((best, row) => (row[key] > best ? row[key] : best), -Infinity);
  }

  function render(view) {
    const cols = view.cols;
    table.replaceChildren();
    const thead = document.createElement('thead');
    const row = document.createElement('tr');
    [['Rank', 'rank'], ['Model', 'model'], [view.id === 'mean' ? 'JP' : 'Mean JP', 'jp']].forEach(([label, cls]) => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.className = cls === 'model' ? 'method-head' : (cls === 'rank' ? 'rank-head' : 'num');
      th.textContent = label + (cls === 'jp' ? ' ↑' : '');
      row.append(th);
    });
    cols.forEach(col => {
      if (col.key === 'jp') return;
      const th = document.createElement('th');
      th.scope = 'col';
      th.className = 'num';
      th.textContent = col.label + ' ↑';
      row.append(th);
    });
    thead.append(row);
    table.append(thead);

    const bests = {};
    ['jp', 'up'].concat(cols.map(c => c.key)).forEach(key => { bests[key] = bestOf(key); });

    const body = document.createElement('tbody');
    ordered.forEach((entry, index) => {
      const tr = document.createElement('tr');
      if (entry.ours) tr.className = 'ours-row';
      const rank = document.createElement('td');
      rank.className = 'rank';
      rank.textContent = index + 1;
      tr.append(rank);
      const model = document.createElement('th');
      model.scope = 'row';
      model.className = 'method-cell';
      const name = document.createElement('span');
      name.className = 'method-name';
      name.textContent = entry.name;
      model.append(name);
      tr.append(model);
      const jp = document.createElement('td');
      jp.className = 'num jp-value' + (entry.jp === bests.jp ? ' is-best' : '');
      jp.textContent = entry.jp.toFixed(1);
      tr.append(jp);
      if (view.id === 'mean') {
        const up = document.createElement('td');
        up.className = 'num' + (entry.up === bests.up ? ' is-best' : '');
        up.textContent = entry.up.toFixed(1);
        tr.append(up);
      } else {
        cols.forEach(col => {
          if (col.key === 'jp') return;
          const td = document.createElement('td');
          td.className = 'num' + (entry[col.key] === bests[col.key] ? ' is-best' : '');
          td.textContent = entry[col.key].toFixed(1);
          tr.append(td);
        });
      }
      body.append(tr);
    });
    table.append(body);

    if (note) {
      note.textContent = view.id === 'mean'
        ? 'Ranked by mean JP over the ten equally weighted sub-settings; UP reported alongside.'
        : 'Ranks stay fixed at mean JP. Selected column reports JP for ' + view.tab + ' (' + view.label + ').';
    }

    Array.from(tabs.querySelectorAll('button')).forEach(button => {
      const active = button.dataset.view === view.id;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
  }

  VIEWS.forEach(view => {
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'tab';
    button.setAttribute('aria-controls', 'bench-panel');
    button.dataset.view = view.id;
    button.textContent = view.tab;
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = ' ' + view.label;
    button.append(label);
    button.addEventListener('click', () => render(view));
    button.addEventListener('keydown', event => {
      const list = Array.from(tabs.querySelectorAll('button'));
      const index = list.indexOf(button);
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % list.length;
      if (event.key === 'ArrowLeft') next = (index + list.length - 1) % list.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = list.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        list[next].focus();
        render(VIEWS[next]);
      }
    });
    tabs.append(button);
  });

  render(VIEWS[0]);
})();
