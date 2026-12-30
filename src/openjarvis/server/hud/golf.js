(() => {
  'use strict';
  const esc = (x) =>
    String(x ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const icons = {
    golf: 'M8 20V3l12 4-12 5 M5 17c-5 2-3 5 4 5s10-4 4-5',
    mail: 'M2 5H22V19H2Z M2 6L12 14L22 6',
    agenda: 'M3 5H21V21H3Z M7 2V8M17 2V8M3 11H21M7 16H11',
    close: 'M5 5L19 19M19 5L5 19',
    refresh: 'M20 10a8 8 0 1 0-2 8M20 4v6h-6',
    mic: 'M9 6a3 3 0 016 0v6a3 3 0 01-6 0zM5 11v1a7 7 0 0014 0v-1M12 19v3',
  };
  const icon = (k) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" class="gIcon"><path d="${icons[k]}"/></svg>`;
  const views = {
    home: 'Overview',
    log: '+ Log',
    putting: 'Putting',
    distances: 'Distances',
    rounds: 'Tournaments',
    calendar: 'Practice',
    wedge: 'Wedges',
    swing: 'Swing',
    strength: 'Strength',
    memory: 'Golf memory',
    simulation: 'Simulate',
    dispersion: 'Dispersion',
  };
  const kinds = {
    putting: 'Putting',
    distance: 'Club distance',
    round: 'Tournament',
    practice: 'Practice',
    wedge: 'Wedge target',
    swing: 'Swing',
    strength: 'Strength',
    skipped: 'Skipped day',
    memory: 'Golf memory',
  };
  const routes = { distance: 'distances', round: 'rounds', practice: 'calendar', skipped: 'calendar' };
  const fields = {
    putting: 'feet makes attempts left? right?',
    distance: 'club yards',
    round:
      'event holes score par? putts? greens? penalties? tee_loss? approach_loss? short_loss? putting_loss?',
    practice: 'minutes?',
    wedge: 'yards hits attempts club?',
    swing: 'club carry? speed? ball_speed? launch?',
    strength: 'exercise weight? sets? reps? minutes?',
    skipped: '',
    memory: '',
  };
  const labels = {
    feet: 'Distance · ft',
    makes: 'Made',
    attempts: 'Attempts',
    left: 'Missed left',
    right: 'Missed right',
    club: 'Club',
    yards: 'Distance · yd',
    event: 'Event / course',
    holes: 'Holes',
    score: 'Score',
    par: 'Par',
    putts: 'Putts',
    greens: 'Greens in regulation',
    penalties: 'Penalty strokes',
    tee_loss: 'Lost off tee',
    approach_loss: 'Lost on approach',
    short_loss: 'Lost in short game',
    putting_loss: 'Lost putting',
    minutes: 'Minutes',
    hits: 'On target',
    exercise: 'Exercise',
    weight: 'Load · lb',
    sets: 'Sets',
    reps: 'Reps',
    carry: 'Carry · yd',
    speed: 'Club speed · mph',
    ball_speed: 'Ball speed · mph',
    launch: 'Launch · °',
  };
  const topTabs = { home: 'Golf', mail: 'Mail', agenda: 'Calendar' };
  const row = (items, cls = '') => `<div class="gRow ${cls}">${items}</div>`;
  const btn = (text, action, val = '', selected = false) =>
    `<button type="button" data-g="${action}" data-v="${esc(val)}"${selected ? ' class="gOn" aria-pressed="true"' : ''}>${esc(text)}</button>`;
  const go = (v, t) => btn(t || views[v] || topTabs[v], 'go', v);
  const link = (url, text) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
  const card = (title, content, cls = '') =>
    `<section class="gCard ${cls}"><h3>${esc(title)}</h3>${content}</section>`;
  const hint = (t) => `<p class="gHint">${esc(t)}</p>`;
  const tiles = (values) =>
    `<div class="gTiles">${values.map(([n, k]) => `<div><strong>${esc(n)}</strong><span>${esc(k)}</span></div>`).join('')}</div>`;
  const select = (name, options, current, label) =>
    `<label>${esc(label)}<select data-filter="${name}">${options.map(([k, t]) => `<option value="${esc(k)}"${String(current) === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const choices = (k, values, v, unit = '') =>
    row(values.map((t) => btn(t + unit, k, t, t === v)).join(''), 'gChoice');
  const shortcuts = () =>
    Object.entries(topTabs)
      .map(
        ([v, label]) =>
          `<button type="button" data-tool="${v}">${icon(v === 'home' ? 'golf' : v)}${label}</button>`,
      )
      .join('');
  const handset = document.createElement('nav');
  handset.id = 'gQuick';
  handset.hidden = true;
  handset.innerHTML = shortcuts();
  $('login').before(handset);
  $('memoryPanel').insertAdjacentHTML(
    'afterbegin',
    '<button data-tool="memory" type="button">Open Golf memory ↗</button>',
  );
  $('core').insertAdjacentHTML(
    'beforebegin',
    '<canvas id="gGlobe" tabindex="0" role="button" aria-label="Toggle Jarvis voice or rotate globe"></canvas><div id="gClock"></div>',
  );
  const panel = document.createElement('dialog');
  panel.id = 'gPanel';
  panel.setAttribute('aria-labelledby', 'gTitle');
  panel.innerHTML = `<div id="gTop"><strong id="gTitle"></strong><nav>${shortcuts()}</nav><button data-g="reload" aria-label="Refresh">${icon('refresh')}</button><button data-g="close" aria-label="Close">${icon('close')}</button></div><div id="gShell"><nav id="gNav"></nav><div id="gBody"></div></div><div id="gMsg" role="status" hidden></div><footer id="gVoice"><div><b id="gState"></b><div id="gSaid"></div></div><button data-g="voice" id="gCall"></button><button data-g="end" id="gEnd">End</button></footer>`;
  document.body.append(panel);
  const body = $('gBody');
  let db = null,
    view = '',
    args = {},
    token = 0,
    report = {},
    editing = null,
    saving = false,
    draftId,
    selectedRows = [],
    loaded = 0;
  function decorate() {
    if ($('hTools') && !$('hTools').querySelector('[data-tool]'))
      $('hTools').insertAdjacentHTML('afterbegin', shortcuts());
  }
  function activate() {
    if (!$('dock').hidden) $($('start').disabled ? 'mute' : 'start').click();
  }
  window.mountJarvisGlobe?.($('gGlobe'), activate);
  function mirror() {
    let live = $('start').disabled;
    $('gCall').innerHTML = icon('mic') + (live ? esc($('mute').textContent) : 'Call Jarvis');
    $('gCall').disabled = live && $('mute').disabled;
    $('gEnd').hidden = !live;
    $('gState').textContent = $('state').textContent;
    $('gSaid').textContent = live ? $('transcript').textContent : '';
    document.body.classList.toggle('gLive', live);
  }
  const listener = new MutationObserver(mirror);
  for (let id of ['state', 'transcript', 'start', 'mute'])
    listener.observe($(id), { subtree: true, childList: true, attributes: true, characterData: true });
  mirror();
  function clock() {
    $('gClock').textContent = new Date().toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  clock();
  setInterval(clock, 15000);
  function msg(s = '') {
    $('gMsg').hidden = !s;
    $('gMsg').textContent = s;
  }
  function close() {
    ++token;
    panel.close();
    view = '';
    args = {};
    body.textContent = '';
    editing = null;
    undo = [];
    selectedRows = [];
    report = {};
    msg();
  }
  function sync() {
    handset.hidden = $('dock').hidden;
    if (handset.hidden) {
      close();
      db = null;
      return;
    }
    let hash = location.hash.slice(1);
    if (['agenda', 'mail', 'golf'].includes(hash)) {
      history.replaceState(null, '', location.pathname);
      launch(hash === 'golf' ? 'home' : hash);
    }
  }
  function launch(v, a = {}) {
    return openView(v, a).catch((e) => {
      msg(e.message);
      return { error: e.message };
    });
  }
  function chrome() {
    const main = ['mail', 'agenda'].includes(view) ? view : 'home';
    $('gTitle').innerHTML = `<span>J.A.R.V.I.S. &nbsp; / &nbsp; </span>${topTabs[main]}`;
    panel
      .querySelectorAll('[data-tool]')
      .forEach((el) => el.classList.toggle('gOn', el.dataset.tool === main));
    $('gNav').hidden = main !== 'home';
    $('gNav').innerHTML =
      main === 'home'
        ? Object.keys(views)
            .map((k) => btn(views[k], 'go', k, k === view))
            .join('')
        : '';
    const active = $('gNav').querySelector('.gOn');
    if (active) {
      const nav = $('gNav');
      nav.scrollLeft = Math.max(0, active.offsetLeft - (nav.offsetWidth - active.offsetWidth) / 2);
      nav.scrollTop = Math.max(0, active.offsetTop - nav.offsetHeight / 2);
    }
  }
  async function openView(v, a = {}, local = false) {
    if ($('dock').hidden) throw Error('Unlock Jarvis first.');
    if (v === 'close') {
      close();
      return { closed: true };
    }
    if (!Object.hasOwn(views, v) && !['mail', 'agenda'].includes(v)) throw Error('Unknown view');
    if (!panel.open) {
      showTab('voice');
      panel.showModal();
    }
    const seq = ++token;
    view = v;
    args = { ...a };
    editing = null;
    undo = [];
    selectedRows = [];
    report = {};
    msg();
    chrome();
    if (!local || !db) {
      body.innerHTML = hint('Refreshing…');
      body.scrollTop = 0;
      if (v === 'mail' || v === 'agenda') {
        return await organizer(seq);
      }
      const next = await api('golf-journal');
      if (seq !== token || $('dock').hidden) {
        if ($('dock').hidden) db = null;
        return { closed: true };
      }
      db = next;
      loaded = Date.now();
    }
    draw();
    body.scrollTop = 0;
    return { view: v, ...report };
  }
  const round = (x) => Math.round(x * 100) / 100;
  const sum = (xs, k) => xs.reduce((s, x) => s + (x[k] ?? 0), 0);
  const uniq = (a) => Array.from(new Set(a));
  const mean = (a, k) => (a.length ? sum(a, k) / a.length : null);
  const pct = (a, k = 'makes') => (a.length ? (sum(a, k) * 100) / sum(a, 'attempts') : null);
  const rate = (a, k) => (a.length ? round(pct(a, k)) + '%' : '—');
  const of = (k) => db.items.filter((x) => x.kind === k);
  const day = (d, n = 0) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
  const short = (d) =>
    d.length === 4
      ? d
      : new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const training = () =>
    db.items.filter((x) => ['putting', 'wedge', 'swing', 'strength', 'practice'].includes(x.kind));
  const describe = (x) =>
    Object.keys(labels)
      .filter((k) => x[k] != null)
      .map((k) => `${labels[k]} ${x[k]}`)
      .join(' · ');
  function historyRows(items, n = 12) {
    selectedRows = items.slice().reverse();
    return selectedRows.length
      ? `<div class="gHistory">${selectedRows
          .slice(0, n)
          .map(
            (x, i) =>
              `<article><div><b>${esc(x.date)} &nbsp; ${esc(kinds[x.kind])}${x.legacy ? ' · Mat' : ''}</b><div>${esc(describe(x))}</div>${x.note ? `<p>${esc(x.note)}</p>` : ''}</div>${x.revision ? btn('Edit', 'edit', i) : ''}</article>`,
          )
          .join('')}${items.length > n ? btn('Show all ' + items.length, 'all') : ''}</div>`
      : hint('No entries yet.');
  }
  function list(items, title = 'Recent entries') {
    return card(title, historyRows(items));
  }
  function logLink(k, t = '+ Log ' + kinds[k].toLowerCase()) {
    return btn(t, 'log', k, true);
  }
  function barChart(points, unit = '', bound = null) {
    if (!points.length) return hint('Log a result to start this chart.');
    const extent = bound || Math.max(...points.map((p) => Math.abs(p.y)), 1);
    return `<div class="gChart">${points.map((p) => `<details><summary><span>${esc(p.x)}</span><svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" height="14" width="${Math.max(0, Math.min(200, (200 * Math.abs(p.y)) / extent))}"/></svg><b>${esc(round(p.y) + unit)}</b></summary><div>${esc(p.detail)}</div></details>`).join('')}</div>`;
  }
  function stats(points, unit, lower = false) {
    if (points.length < 2) return 'Log two or more dates to compare changes.';
    const start = points[0],
      last = points.at(-1),
      diff = round(last.y - start.y);
    const direction = diff === 0 ? 'Unchanged' : (lower ? diff < 0 : diff > 0) ? 'Improved' : 'Declined';
    return `${direction} · ${diff > 0 ? '+' : ''}${diff}${unit} from ${start.date} to ${last.date}.`;
  }
  function daily(rows, calc, detail) {
    const grouped = new Map();
    for (let r of rows) {
      if (!grouped.has(r.date)) grouped.set(r.date, []);
      grouped.get(r.date).push(r);
    }
    return Array.from(grouped, ([date, group]) => ({
      date,
      x: short(date),
      y: calc(group),
      detail: date + ' · ' + detail(group),
    }));
  }
  function home() {
    const practice = training(),
      putts = of('putting'),
      days = uniq(practice.map((r) => r.date));
    const band = uniq(putts.map((x) => x.feet))
      .sort((a, b) => a - b)
      .map((f) => {
        const rows = putts.filter((x) => x.feet === f);
        return {
          x: f + ' ft',
          y: pct(rows),
          detail: `${sum(rows, 'makes')} of ${sum(rows, 'attempts')} made`,
        };
      });
    const trends = band.map(({ x }) => {
      const feet = parseFloat(x);
      const data = putts.filter((r) => r.feet === feet);
      const dates = uniq(data.map((r) => r.date));
      const width = Math.min(5, Math.floor(dates.length / 2));
      if (!width) return { feet, days: dates.length };
      const baseline = data.filter((r) => dates.slice(0, width).includes(r.date));
      const current = data.filter((r) => dates.slice(-width).includes(r.date));
      const change = round(pct(current) - pct(baseline));
      return {
        feet,
        days: dates.length,
        daysPerGroup: width,
        changePoints: change,
        label: change > 0 ? 'Improved' : change < 0 ? 'Declined' : 'Unchanged',
        early: rate(baseline),
        recent: rate(current),
        earlyAttempts: sum(baseline, 'attempts'),
        recentAttempts: sum(current, 'attempts'),
      };
    });
    const comparison = trends.length
      ? card(
          'Progress by distance',
          hint(
            'Compare the first and latest groups of practice days at each distance. Select a distance to see every set.',
          ) +
            trends
              .map(
                (t) => `<button class="gCompare" data-g="compare" data-v="${t.feet}">
      <b>${t.feet} ft</b><span>${t.label ? `${t.early} → ${t.recent}<br>${t.daysPerGroup} day(s) each · ${t.earlyAttempts} vs ${t.recentAttempts} attempts` : 'One practice day'}</span><strong>${t.label || 'Add a day'} ›</strong></button>`,
              )
              .join(''),
        )
      : '';
    const scores = [9, 18].map((h) => db.school.filter((r) => r.holes === h));
    report = {
      choices: Object.values(views),
      practiceDays: days.length,
      putting: band,
      trends,
      school: scores.map((a) => ({
        holes: a[0]?.holes,
        count: a.length,
        average: a.length ? round(mean(a, 'score')) : null,
      })),
      latest: practice.slice(-3),
    };
    return (
      `<div class="gHero"><div><small>GOLF &nbsp; / &nbsp; PERFORMANCE</small><h2>What do you want to look at?</h2></div>${logLink('putting', '+ Log practice')}</div>` +
      tiles([
        [days.length, 'Practice days'],
        [sum(putts, 'attempts'), 'Putts tracked'],
        [db.clubs.length, 'Clubs'],
      ]) +
      `<div class="gSplit">${card('Putting by distance', barChart(band, '% ', 100) + row(go('putting', 'View trends') + go('simulation')))}
 ${card('School golf', db.school.length ? tiles(scores.map((a, i) => [a.length ? mean(a, 'score').toFixed(2) : '—', `${db.school[0].date} · ${i ? 18 : 9} holes`])) + row(go('rounds', 'View rounds') + logLink('round', '+ Round')) : hint('No verified school scores.') + go('rounds'))}
 ${card('My bag', row(go('distances', 'Club distances') + logLink('distance', 'Update distance')) + hint('Compare carry and club speed in Swing.'))}
 ${card('Training', row(go('calendar') + go('wedge') + go('swing') + go('strength')))}</div>` +
      comparison +
      list(practice.slice(-4)) +
      row(go('memory') + go('dispersion'))
    );
  }
  function putting(wedge = false) {
    const kind = wedge ? 'wedge' : 'putting',
      k = wedge ? 'yards' : 'feet',
      unit = wedge ? ' yd' : ' ft',
      success = wedge ? 'hits' : 'makes',
      all = of(kind);
    const distance =
      Number(args[k]) || (wedge ? 75 : all.some((x) => x.feet === 3) ? 3 : all.at(-1)?.feet || 3);
    args[k] = distance;
    const opts = uniq([
      ...(wedge ? [70, 75, 80] : [3, 5, 6, 7, 10]),
      distance,
      ...all.map((x) => x[k]),
    ]).sort((a, b) => a - b);
    const rows = all.filter(
      (x) => x[k] === distance && (!args.range || x.date >= day(db.today, 1 - args.range)),
    );
    const points = daily(
      rows,
      (a) => pct(a, success),
      (a) => `${sum(a, success)} / ${sum(a, 'attempts')} ${wedge ? 'on target' : 'made'}`,
    );
    const trend = stats(points, ' percentage points');
    report = {
      [k]: distance,
      rangeDays: args.range || 'all',
      attempts: sum(rows, 'attempts'),
      successes: sum(rows, success),
      trend,
      latestDays: points.slice(-12),
      results: rows.slice(-4),
      percent: rows.length ? round(pct(rows, success)) : null,
    };
    let tip = wedge
      ? 'Pick a landing zone and use the same target size at each session. Record that size in notes.'
      : 'Place two tees just wider than your putter. Hit ten putts through the gate and note which side misses start on.';
    if (!wedge && rows.length)
      tip =
        `Recorded misses · ${sum(rows, 'left')} left, ${sum(rows, 'right')} right, ${sum(rows, 'attempts') - sum(rows, 'makes') - sum(rows, 'left') - sum(rows, 'right')} unclassified. ` +
        tip;
    return (
      row(`<h2>${wedge ? 'Wedge control' : 'Putting'}</h2>` + logLink(kind), 'gSpread') +
      choices(k, opts, distance, unit) +
      row(
        [0, 7, 30, 90]
          .map((n) => btn(n ? n + ' days' : 'All time', 'range', n, (args.range || 0) === n))
          .join(''),
      ) +
      tiles([
        [rate(rows, success), wedge ? 'On target' : 'Make rate'],
        [sum(rows, success) + ' / ' + sum(rows, 'attempts'), 'Results'],
        [points.length, 'Days'],
      ]) +
      card('Daily accuracy · tap a bar', barChart(points, '%', 100) + hint(trend)) +
      card(
        'Next drill',
        hint(tip) +
          row((wedge ? '' : go('simulation', 'Simulate putts')) + go('calendar', 'Practice days')),
      ) +
      list(rows)
    );
  }

  function distances() {
    const bag = db.clubs,
      rows = of('distance');
    report = { clubsYards: bag, changes: rows.slice(-12) };
    return (
      row('<h2>Club distances</h2>' + logLink('distance', '+ Club'), 'gSpread') +
      card(
        'My bag · select to update',
        bag.length
          ? bag
              .slice()
              .reverse()
              .map(
                ([club, y], i) =>
                  `<button class="gClub" data-g="clubEdit" data-v="${bag.length - i - 1}"><b>${esc(club)}</b><meter min="0" max="${Math.max(1, bag.at(-1)[1])}" value="${Number(y)}"></meter><span>${esc(y)} yd &nbsp; ›</span></button>`,
              )
              .join('')
          : hint('Add your first club.'),
      ) +
      list(rows, 'Updates')
    );
  }
  function measures() {
    const swing = view === 'swing',
      all = of(view),
      key = swing ? 'club' : 'exercise',
      metrics = swing
        ? ['carry', 'speed', 'ball_speed', 'launch']
        : ['weight', 'sets', 'reps', 'minutes'];
    const opts = uniq(all.map((x) => x[key]));
    const pick = args[key] || all.at(-1)?.[key] || '';
    const normalized = (x) =>
      String(x).toLowerCase().replace(/[\s-]/g, '').replace('iron', 'i').replace('wood', 'w');
    const subset = all.filter((x) => normalized(x[key]) === normalized(pick));
    const metric = metrics.includes(args.metric)
      ? args.metric
      : metrics.find((name) => subset.some((x) => x[name] != null)) || metrics[0];
    const rows = subset.filter((x) => x[metric] != null);
    const points = daily(
      rows,
      (a) => mean(a, metric),
      (a) => a.map((x) => x[metric]).join(', '),
    );
    const delta = points.length > 1 ? round(points.at(-1).y - points[0].y) : null;
    report = { [key]: pick, metric, delta, dailyAverages: points.slice(-12), latest: subset.slice(-5) };
    return (
      row(`<h2>${views[view]}</h2>` + logLink(view), 'gSpread') +
      card(
        'Daily averages',
        row(
          select(
            key,
            uniq([pick, ...opts]).map((t) => [t, t || 'Choose after logging']),
            pick,
            swing ? 'Club' : 'Exercise',
          ) +
            select(
              'metric',
              metrics.map((m) => [m, labels[m]]),
              metric,
              'Measurement',
            ),
        ) +
          barChart(points) +
          hint(
            delta == null
              ? 'Compare the same measurement on two dates.'
              : `First to latest · ${delta > 0 ? '+' : ''}${delta} · ${labels[metric]}`,
          ),
      ) +
      hint(
        swing
          ? 'Record strike location and ball flight alongside your speed. Compare similar swings with the same club.'
          : 'Track consistent technique and comfortable sets. Compare like exercises with your coach.',
      ) +
      list(subset)
    );
  }
  function rounds() {
    const holes = Number(args.holes) === 9 ? 9 : 18;
    const personal = of('round').filter((x) => x.holes === holes);
    const school = db.school.filter((x) => x.holes === holes);
    const source = args.source || (school.length ? 'school' : 'journal');
    const all = source === 'school' ? school : personal;
    const avg = mean(all, 'score'),
      par = all.filter((x) => x.par != null);
    const lost = ['tee_loss', 'approach_loss', 'short_loss', 'putting_loss'].flatMap((k) => {
      const data = all.filter((x) => x[k] != null);
      return data.length
        ? [
            {
              x: labels[k].replace('Lost ', ''),
              y: mean(data, k),
              detail: `${data.length} rounds with this field logged`,
            },
          ]
        : [];
    });
    const versus = (x) =>
      x.par == null
        ? 'No par'
        : x.score === x.par
          ? 'Even'
          : `${x.score > x.par ? '+' : ''}${x.score - x.par} vs par`;
    const values = all.map((r) => ({
      x: r.event,
      y: r.score,
      detail: [r.date, versus(r), r.place, r.note].filter(Boolean).join(' · '),
    }));
    report = {
      holes,
      source,
      average: avg == null ? null : round(avg),
      count: all.length,
      rounds: all.slice(-24),
      averageLosses: lost,
    };
    const gir = all.filter((x) => x.greens != null);
    return (
      row('<h2>Tournaments</h2>' + logLink('round', '+ Round'), 'gSpread') +
      row(
        (db.school.length
          ? btn('School · ' + db.school[0].date, 'source', 'school', source === 'school')
          : '') + btn('My rounds', 'source', 'journal', source === 'journal'),
      ) +
      choices('holes', [9, 18], holes, ' holes') +
      tiles([
        [avg == null ? '—' : avg.toFixed(2), 'Scoring avg'],
        [all.length, 'Rounds'],
        [all.length ? Math.min(...all.map((x) => x.score)) : '—', 'Low round'],
      ]) +
      card(
        'Scores · select an event',
        barChart(values) +
          (source === 'school'
            ? hint('Varsity scores included in the school average. Earlier seasons are unverified.') +
              (school[0]?.source?.startsWith('https://') ? link(school[0].source, 'Team record') : '')
            : ''),
      ) +
      (gir.length
        ? hint(
            `Greens in regulation · ${round((sum(gir, 'greens') * 100) / (gir.length * holes))}% over ${gir.length} rounds.`,
          )
        : '') +
      (par.length
        ? hint(
            `Average vs par · ${round(mean(par, 'score') - mean(par, 'par'))} strokes across ${par.length} rounds with par.`,
          )
        : '') +
      card(
        'Where strokes were lost',
        lost.length
          ? barChart(lost, ' avg')
          : hint(
              'No breakdown recorded. Add losses by category when logging a round. Scores alone can’t identify them.',
            ),
      ) +
      (source === 'journal' ? list(personal) : '')
    );
  }
  function calendar() {
    const end = day(db.today, -28 * (args.page || 0)),
      start = day(end, -27);
    const days = Array.from({ length: 28 }, (_, i) => day(start, i));
    const a = training(),
      skipped = of('skipped');
    const active = uniq(a.map((x) => x.date)).filter((d) => days.includes(d));
    const missed = uniq(skipped.map((x) => x.date)).filter(
      (d) => days.includes(d) && !active.includes(d),
    );
    const selected = days.includes(args.date) ? args.date : end;
    const format = (d) => new Date(d + 'T12:00').toLocaleString('en-US', { weekday: 'short' });
    const data = [...a, ...skipped].filter((x) => x.date === selected);
    report = {
      start,
      end,
      active,
      explicitlySkipped: missed,
      noEntry: days.filter((d) => !active.includes(d) && !missed.includes(d)),
      selected,
      entries: data.slice(-10),
    };
    return (
      row('<h2>Practice log</h2>' + logLink('practice', '+ Practice'), 'gSpread') +
      tiles([
        [active.length, 'Practiced'],
        [missed.length, 'Skipped'],
        [28 - active.length - missed.length, 'No entry'],
      ]) +
      card(
        `${short(start)} – ${short(end)} · ${end.slice(0, 4)}`,
        row(
          btn('‹ Earlier', 'page', (args.page || 0) + 1) +
            (args.page ? btn('Later ›', 'page', args.page - 1) : ''),
        ) +
          `<div class="gDays">${days
            .slice(0, 7)
            .map((d) => `<b>${format(d)}</b>`)
            .join(
              '',
            )}${days.map((d) => `<button data-g="date" data-v="${d}" aria-label="${d} ${active.includes(d) ? 'Practiced' : missed.includes(d) ? 'Skipped' : 'No entry'}" class="${active.includes(d) ? 'done' : missed.includes(d) ? 'skip' : ''} ${selected === d ? 'chosen' : ''}">${Number(d.slice(-2))}</button>`).join('')}</div>` +
          hint('Cyan means practiced. Amber marks a recorded skip. Blank days have no entry.'),
      ) +
      card(
        format(selected) + ' · ' + selected,
        historyRows(data) +
          row(
            btn('Log here', 'dated', selected) +
              (!data.length ? btn('Mark skipped', 'skip', selected) : ''),
          ),
      ) +
      card(
        'Days per week',
        barChart(
          [0, 1, 2, 3].map((i) => ({
            x: short(days[7 * i]),
            y: days.slice(i * 7, i * 7 + 7).filter((d) => active.includes(d)).length,
            detail:
              days
                .slice(i * 7, i * 7 + 7)
                .filter((d) => active.includes(d))
                .map(format)
                .join(', ') || 'No practice logged',
          })),
          ' / 7',
          7,
        ),
      )
    );
  }
  function simulate() {
    let scoring = args.metric === 'score';
    let top =
      '<h2>What if?</h2>' +
      hint('Simulation only · never saved to your practice log.') +
      row(btn('Putting', 'metric', 'putting', !scoring) + btn('Scoring', 'metric', 'score', scoring));
    if (scoring) {
      const holes = +args.holes === 9 ? 9 : 18,
        school = db.school.filter((x) => x.holes === holes),
        user = of('round').filter((x) => x.holes === holes);
      const source = args.source || (school.length ? 'school' : 'journal');
      const rounds = source === 'school' ? school : user;
      const saved = Math.max(0, Math.min(15, +args.strokes || 0)),
        avg = mean(rounds, 'score');
      report = {
        hypothetical: true,
        holes,
        source,
        average: avg,
        saved,
        scenario: avg === null ? null : round(Math.max(holes, avg - saved)),
      };
      return (
        top +
        choices('holes', [9, 18], holes, ' holes') +
        row(
          btn('School', 'source', 'school', source === 'school') +
            btn('My rounds', 'source', 'journal', source === 'journal'),
        ) +
        (rounds.length
          ? card(
              'Strokes saved per round',
              choices('strokes', uniq([0, 1, 2, 3, 4, 5, saved]), saved) +
                barChart([
                  { x: 'Average', y: avg, detail: `${rounds.length} recorded rounds` },
                  {
                    x: 'Scenario',
                    y: report.scenario,
                    detail: `Assuming ${saved} strokes saved per round`,
                  },
                ]),
            )
          : hint('No scores in this group.'))
      );
    }
    const ft = +args.feet || 3,
      data = of('putting').filter((r) => r.feet === ft),
      baseline = pct(data);
    const n = Math.max(1, Math.min(100, Math.round(+args.attempts || 10)));
    const prob = Math.max(0, Math.min(100, Number(args.percent ?? baseline ?? 70))) / 100;
    let probs = [1];
    for (let i = 1; i <= n; i++)
      probs = Array.from(
        { length: i + 1 },
        (_, j) => (probs[j] || 0) * (1 - prob) + (probs[j - 1] || 0) * prob,
      );
    const expected = round(n * prob),
      peak = Math.max(...probs);
    report = {
      hypothetical: true,
      feet: ft,
      assumedPercent: round(prob * 100),
      attempts: n,
      expectedMakes: expected,
      actualPercent: baseline,
      perfectPercent: round(100 * probs[n]),
    };
    return (
      top +
      choices(
        'feet',
        uniq([3, 5, 6, 7, 10, ft, ...of('putting').map((x) => x.feet)]).sort((a, b) => a - b),
        ft,
        ' ft',
      ) +
      card(
        'Assumptions',
        hint(
          data.length
            ? `Logged rate at ${ft} ft · ${rate(data)}`
            : `No logged rate at ${ft} ft. Choose a hypothetical rate.`,
        ) +
          `<form id="gSim">${row(`<label>Make rate %<input type="number" name="percent" min="0" max="100" step="any" required value="${round(prob * 100)}"></label><label>Putts<input type="number" name="attempts" min="1" max="100" required value="${n}"></label><button>Run</button>`)}</form>`,
      ) +
      tiles([
        [expected + ' / ' + n, 'Expected makes'],
        [report.perfectPercent + '%', 'Perfect set'],
      ]) +
      card(
        'Probability by number made',
        `<div id="gOdds">${probs.map((p, i) => `<button data-g="odd" data-v="${i} made · ${round(100 * p)}% chance" aria-label="${i} made · ${round(100 * p)}%"><svg viewBox="0 0 20 100" preserveAspectRatio="none"><rect width="20" y="${100 - (p * 100) / peak}" height="${(p * 100) / peak}"/></svg>${i}</button>`).join('')}</div><p id="gProb">Tap a bar for the probability. Each attempt is assumed independent with the same chance of success.</p>`,
      )
    );
  }
  function draw() {
    report = {};
    const displays = {
      home,
      putting,
      distances,
      wedge: () => putting(true),
      swing: measures,
      strength: measures,
      rounds,
      calendar,
      simulation: simulate,
      memory: () => {
        const notes = of('memory');
        report = { notes: notes.slice(-10).map((r) => ({ date: r.date, note: r.note.slice(0, 500) })) };
        return (
          row('<h2>Golf memory</h2>' + logLink('memory', '+ Note'), 'gSpread') +
          hint(
            'Save routines, coach feedback and swing cues separately from personal notes. Use Log for measured results.',
          ) +
          list(notes, 'Saved notes')
        );
      },
      dispersion: () => {
        report = { available: false };
        return card(
          'Dispersion · awaiting shots',
          hint(
            'No measured shot locations yet. Carry distance alone can’t show a left or right spread.',
          ) + go('swing', 'View swing measurements'),
        );
      },
      log: form,
    };
    body.innerHTML = displays[view]();
  }

  function form() {
    const kind = Object.hasOwn(kinds, args.kind) ? args.kind : 'putting';
    draftId = crypto.randomUUID();
    const x = editing || args;
    report = { form: kind, fields: fields[kind], date: x.date || db.today };
    const inputs = fields[kind]
      .split(' ')
      .filter(Boolean)
      .map((key) => {
        const k = key.replace('?', ''),
          required = k === key,
          text = ['club', 'event', 'exercise'].includes(k);
        const input =
          k === 'holes'
            ? `<select name="holes">${[9, 18].map((h) => `<option ${h === (x.holes || 18) ? 'selected' : ''}>${h}</option>`).join('')}</select>`
            : `<input name="${k}" value="${esc(x[k] ?? '')}" ${required ? 'required' : ''} ${text ? `maxlength="${{ club: 24, event: 100, exercise: 60 }[k]}"` : `type="number" inputmode="decimal" min="${k === 'launch' ? -30 : 0}" step="any"`}>`;
        return `<label>${labels[k]}${required ? ' *' : ''}${input}</label>`;
      })
      .join('');
    const req = ['practice', 'memory'].includes(kind);
    return `<h2>${editing ? 'Edit entry' : 'Log a result'}</h2><form id="gEntry">
 ${editing ? `<h3>${kinds[kind]}</h3>` : select('kind', Object.entries(kinds), kind, 'Activity')}
 <div class="gFields"><label>Date · Chicago<input name="date" type="date" max="${db.today}" required value="${esc(x.date || db.today)}"></label>${inputs}</div>
 ${kind === 'putting' ? row(['Make', 'Left', 'Right', 'Miss', 'Undo'].map((t) => btn(t, 'tally', t)).join(''), 'gTally') + hint('Tap once per putt or type totals above. Miss leaves the direction open.') : ''}
 ${kind === 'round' ? hint('Only enter losses you measured. Leave unknown fields blank.') : ''}
 <label>${kind === 'memory' ? 'Golf memory' : 'Notes'}${req ? ' *' : ''}<textarea rows="3" maxlength="4000" name="note" ${req ? 'required' : ''}>${esc(x.note)}</textarea></label>
 ${row('<button class="gOn" type="submit">Save entry</button>' + btn('Cancel', 'cancel') + (editing ? btn('Remove', 'remove') : ''))}
 </form>`;
  }
  let undo = [];
  function tally(which) {
    const f = $('gEntry').elements,
      keys = ['attempts', 'makes', 'left', 'right'];
    if (which === 'Undo') {
      const prev = undo.pop();
      if (prev) keys.forEach((k, i) => (f[k].value = prev[i]));
      return;
    }
    undo.push(keys.map((k) => f[k].value));
    f.attempts.value = +f.attempts.value + 1;
    f.makes.value = +f.makes.value + (which === 'Make' ? 1 : 0);
    if (['Left', 'Right'].includes(which)) {
      const k = which.toLowerCase();
      f[k].value = +f[k].value + 1;
    }
  }
  async function save(payload, x) {
    if (saving) throw Error('Another save is still in progress.');
    saving = true;
    const seq = token;
    try {
      const data = await api('golf-journal', payload);
      if ($('dock').hidden) return { saved: true };
      db = data;
      loaded = Date.now();
      if (x.kind === 'distance' || payload.entries?.some((r) => r.kind === 'distance'))
        window.jarvisHUD?.refreshGolf?.();
      if (seq === token) {
        const target = routes[x.kind] || x.kind;
        let a = {
          feet: x.feet,
          club: x.club,
          exercise: x.exercise,
          yards: x.yards,
          holes: x.holes,
          source: 'journal',
          date: x.date,
        };
        if (target === 'calendar' && x.date)
          a.page = Math.max(0, Math.floor((Date.parse(db.today) - Date.parse(x.date)) / 86400000 / 28));
        await openView(target, a, true);
        msg(
          payload.action === 'archive'
            ? 'Entry removed.'
            : `Saved to Golf · ${payload.entries?.length || 1} ${payload.entries?.length > 1 ? 'entries' : 'entry'}`,
        );
      }
      return { saved: true, count: payload.entries?.length || 1, view, summary: report };
    } finally {
      saving = false;
    }
  }
  panel.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (saving) return;
    const f = e.target;
    const data = Object.fromEntries(new FormData(f));
    if (f.id === 'gSim') {
      args = { ...args, ...data };
      draw();
      return;
    }
    if (f.id !== 'gEntry') return;
    const x = { kind: report.form };
    for (let [k, v] of Object.entries(data))
      if (v.trim()) x[k] = f.elements[k].type === 'number' ? Number(v) : v.trim();
    try {
      await save(
        editing
          ? { action: 'edit', id: editing.id, revision: editing.revision, entry: x }
          : { action: 'add', id: draftId, entries: [x] },
        x,
      );
    } catch (e) {
      msg(e.message);
    }
  });
  function change(k, v) {
    if (k === 'kind') {
      args = { kind: v, date: $('gEntry').elements.date.value };
    } else args[k] = v;
    if (k === 'feet') delete args.percent;
    undo = [];
    msg();
    draw();
  }
  panel.addEventListener('change', (e) => {
    if (e.target.dataset.filter) change(e.target.dataset.filter, e.target.value);
  });
  panel.addEventListener('input', (e) => {
    if (e.target.closest('#gEntry')) undo = [];
  });
  function dialogLog(kind, extra = {}) {
    undo = [];
    return launch('log', { kind, ...extra });
  }
  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-g]');
    if (!b) return;
    const { g, v } = b.dataset;
    try {
      switch (g) {
        case 'close':
          close();
          break;
        case 'voice':
          activate();
          break;
        case 'end':
          $('end').click();
          break;
        case 'reload':
          if (view !== 'log' || confirm('Clear this form and refresh?')) launch(view, args);
          break;
        case 'go':
          launch(v, v === 'simulation' ? { feet: args.feet } : {});
          break;
        case 'compare':
          launch('putting', { feet: +v });
          break;
        case 'log':
          dialogLog(v, {
            feet: args.feet,
            club: args.club,
            exercise: args.exercise,
            yards: args.yards,
            holes: args.holes,
          });
          break;
        case 'dated':
          dialogLog('practice', { date: v });
          break;
        case 'skip':
          dialogLog('skipped', { date: v });
          break;
        case 'clubEdit': {
          const [club, yards] = db.clubs[+v];
          dialogLog('distance', { club, yards });
          break;
        }
        case 'tally':
          tally(v);
          break;
        case 'cancel':
          launch(routes[report.form] || report.form);
          break;
        case 'edit': {
          const item = selectedRows[+v];
          undo = [];
          view = 'log';
          args = { kind: item.kind };
          editing = item;
          token++;
          chrome();
          draw();
          body.scrollTop = 0;
          msg();
          break;
        }
        case 'remove':
          if (editing && confirm('Remove this entry from Golf?'))
            await save({ action: 'archive', id: editing.id, revision: editing.revision }, editing);
          break;
        case 'all':
          b.parentElement.outerHTML = historyRows(selectedRows.slice().reverse(), Infinity);
          break;
        case 'odd':
          $('gProb').textContent = v;
          break;
        case 'connect': {
          const r = await api('organizer', { action: 'begin' });
          if (!r.url) throw Error('Google credentials are missing.');
          sessionStorage.setItem('jarvis-organizer', view);
          location.assign(r.url);
          break;
        }
        case 'disconnect':
          await api('organizer', { action: 'disconnect' });
          launch(view);
          break;
        case 'queue':
          showTab('scheduled');
          break;
        case 'source':
        case 'metric':
        case 'date':
          change(g, v);
          break;
        default:
          change(g, +v);
      }
    } catch (err) {
      msg(err.message);
    }
  });
  panel.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-tool]')?.dataset.tool;
    if (v && ['home', 'mail', 'agenda', 'memory'].includes(v)) launch(v);
  });
  async function organizer(seq, auto = false) {
    const mail = view === 'mail',
      action = view;
    const [result, posts] = await Promise.allSettled([
      api('organizer', { action }),
      mail ? Promise.resolve([]) : api('studio'),
    ]);
    if (seq !== token) return { closed: true };
    const r = result.value || {};
    const entries = r.rows || [];
    const stamp = (x) =>
      new Date(x).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    const heading = mail ? 'Unread inbox' : 'Upcoming events';
    let box = row(
      `<h2>${heading}</h2>` +
        link(
          mail
            ? 'https://mail.google.com/mail/u/0/#search/is%3Aunread+in%3Ainbox'
            : 'https://calendar.google.com/calendar/u/0/r/agenda',
          mail ? 'Open Gmail' : 'Google Calendar',
        ),
      'gSpread',
    );
    let main = '';
    if (result.status === 'rejected')
      main = hint(result.reason.message) + btn('Disconnect Google', 'disconnect');
    else if (!r.configured)
      main = card(
        'Google setup required',
        hint(
          'Open Google directly above. Live updates need a Google web OAuth client with Gmail and Calendar APIs enabled.',
        ) +
          `<details><summary>Connection settings</summary><p>Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Railway. Add this authorized redirect URI in Google Cloud.</p><code>${esc(r.redirect)}</code></details>`,
      );
    else if (!r.connected)
      main = card(
        'Connect Google',
        hint(
          'Read-only access to inbox headers and upcoming events. The connection lasts until disconnection or a server restart. Connecting will end the current voice session.',
        ) + btn('Connect Google', 'connect'),
      );
    else {
      main =
        card(
          mail ? 'Latest unread messages' : 'Primary calendar',
          entries.length
            ? entries
                .map((x) => {
                  const url = mail
                    ? 'https://mail.google.com/mail/u/0/#inbox/' + encodeURIComponent(x.thread)
                    : x.url;
                  const when = mail
                    ? stamp(x.when * 1000)
                    : x.start?.length === 10
                      ? x.start + ' · All day'
                      : stamp(x.start);
                  const title = mail ? x.subject : x.title;
                  return `<article><div><b>${esc(when)}</b><div>${/^https:\/\/(calendar|mail|www)\.google\.com\//.test(url) ? link(url, title) : esc(title)}</div>${mail ? esc(x.from) : ''}</div></article>`;
                })
                .join('')
            : hint(mail ? 'No unread mail in your inbox.' : 'No upcoming events.'),
        ) +
        hint(
          `${r.more ? 'Showing the latest 10. ' : ''}Updated ${stamp(Date.now())} · refreshes every two minutes while open.`,
        ) +
        btn('Disconnect Google', 'disconnect');
    }
    const scheduled = (posts.value || [])
      .filter((x) => x.state === 'scheduled')
      .sort((a, b) => a.due - b.due);
    const side = mail
      ? card(
          'Gmail shortcuts',
          row(
            link('https://mail.google.com/mail/u/0/#inbox', 'Inbox') +
              link('https://mail.google.com/mail/u/0/#starred', 'Starred') +
              link('https://mail.google.com/mail/u/0/#drafts', 'Drafts'),
          ) + hint('Mail shows subjects and senders. Jarvis voice receives the displayed count only.'),
        )
      : card(
          'Scheduled posts',
          posts.status === 'rejected'
            ? hint('Queue unavailable.')
            : (scheduled
                .map(
                  (p) =>
                    `<article><div><b>${esc(stamp(p.due * 1000))}</b><p>${esc(p.title || 'Scheduled post')}</p></div></article>`,
                )
                .join('') || hint('No upcoming posts.')) + btn('Open queue', 'queue'),
        ) + card('Practice', go('calendar', 'Practice calendar') + logLink('practice', '+ Session'));
    const scroll = body.scrollTop;
    body.innerHTML = box + `<div class="gSplit"><div>${main}</div><div>${side}</div></div>`;
    if (auto) body.scrollTop = scroll;
    if (sessionStorage.getItem('jarvis-google-error')) {
      msg('Connection did not finish. Try signing in again.');
      sessionStorage.removeItem('jarvis-google-error');
    }
    report = {
      view: action,
      connected: !!r.connected,
      displayed: r.connected ? entries.length : null,
      scheduled: mail || !posts.value ? undefined : scheduled.length,
      setupRequired: r.configured === false,
      error: result.reason?.message,
    };
    return report;
  }
  async function voice(name, a, id) {
    if ($('dock').hidden) throw Error('Unlock Jarvis first.');
    if (name === 'open_organizer') return openView(a.view === 'mail' ? 'mail' : 'agenda');
    if (name === 'golf_view') {
      // Keep looking at a log distinct from entering a new measurement.
      const aliases = {
        putting_log: 'putting',
        tournaments: 'rounds',
        new_entry: 'log',
        practice: 'putting',
        tournament: 'rounds',
      };
      const requested = a.view;
      a = { ...a, view: Object.hasOwn(aliases, requested) ? aliases[requested] : requested };
      if (requested === 'log' && a.kind === 'round') a.view = 'rounds';
      else if (requested === 'log' && (!a.kind || a.kind === 'putting')) a.view = 'putting';
      const review = a.intent === 'review' || a.intent === 'question';
      if (review && view === a.view && ['rounds', 'putting'].includes(view)) {
        a = { ...args, ...a };
      }
      if (a.view === 'calendar' && a.date && /^\d{4}-\d{2}-\d{2}$/.test(a.date)) {
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Chicago' }).format(
          new Date(),
        );
        a.page = Math.max(0, Math.floor((Date.parse(today) - Date.parse(a.date)) / 86400000 / 28)) || 0;
      }
      if (a.view === 'simulation' && view === 'putting' && !a.feet) a.feet = args.feet;
      if (a.view === 'simulation' && view === 'rounds' && a.metric === 'score') {
        a.holes ??= args.holes;
        a.source ??= args.source;
      }
      if (a.view === 'log') undo = [];

      if (!Object.hasOwn(views, a.view) && a.view !== 'close') throw Error('Choose a golf view.');
      const result = await openView(a.view, a);
      if (result.closed) return result;
      if (a.view === 'rounds') {
        const source = result.source === 'school' ? db.school : of('round');
        result.byHoleCount = [9, 18].map((holes) => {
          const scores = source.filter((r) => r.holes === holes);
          return {
            holes,
            count: scores.length,
            average: scores.length ? round(mean(scores, 'score')) : null,
            low: scores.length ? Math.min(...scores.map((r) => r.score)) : null,
            scores: scores.slice(-30).map((r) => [r.event, r.score, r.par ?? null]),
          };
        });
        if (!review && source.length)
          result.offer = 'Would you like me to walk you through your tournament scores, sir?';
      }
      if (a.view === 'putting') {
        result.distances = uniq(of('putting').map((r) => r.feet)).sort((a, b) => a - b);
        if (!review && result.distances.length)
          result.offer = 'Would you like me to walk you through your putting results, sir?';
      }
      return result;
    }
    if (name !== 'save_golf_results' || !a.entries?.length)
      throw Error('Provide one or more actual results.');
    const entries = a.entries;
    return save({ action: 'add', id: 'voice_' + id, entries }, entries[0]);
  }
  function command(q) {
    const t = q.toLowerCase().replace(/(\d)-foot/g, '$1 foot');
    const ft = t.match(/(\d+)\s*(?:feet|ft|foot)/)?.[1];
    if (/\b(?:gmail|mail|email|inbox|emails)\b/.test(t)) return launch('mail');
    const enter =
      /^(?:(?:hey\s+)?jarvis[, .]*|(?:please|can you|could you)\s+)*(?:log|record|add|save|enter|start|create)\b|\b(?:new entry|entry form|blank form|new (?:putting|tournament) (?:entry|session))\b/.test(
        t,
      );
    if (!/what if|simulat/.test(t)) {
      if (/tournament|golf round|scoring average/.test(t)) {
        const holes = /\b(?:9|nine)\b/.test(t) ? 9 : 18;
        return enter ? dialogLog('round', { holes }) : launch('rounds', { holes });
      }
      if (/putt/.test(t))
        return enter
          ? dialogLog('putting', { feet: +ft || undefined })
          : launch('putting', { feet: +ft || undefined });
    }
    if (/practice (log|calendar)|skipped days/.test(t)) return launch('calendar');
    if (/calendar|agenda/.test(t)) return launch('agenda');
    if (/golf memory/.test(t)) return launch('memory');
    if (/simulat|what if/.test(t) && /golf|putt|score|round|tournament/.test(t))
      return launch('simulation', {
        feet: +ft || 3,
        metric: /score|round|tournament/.test(t) ? 'score' : 'putting',
      });
    if (/update.*(yards|distance)/.test(t)) return dialogLog('distance');
    if (enter && /golf|practice/.test(t)) return dialogLog('practice');
    if (/putt|golf|dispersion|club distances/.test(t))
      return launch(
        /putt/.test(t)
          ? 'putting'
          : /dispersion/.test(t)
            ? 'dispersion'
            : /distances/.test(t)
              ? 'distances'
              : 'home',
        { feet: +ft || 3 },
      );
  }
  window.jarvisGolf = { decorate, close, voice, command };
  decorate();
  new MutationObserver(sync).observe($('dock'), { attributes: true, attributeFilter: ['hidden'] });
  sync();
  function refresh() {
    if (!panel.open || document.hidden || saving || view === 'log') return;
    if (['mail', 'agenda'].includes(view)) organizer(++token, true).catch((e) => msg(e.message));
    else if (Date.now() - loaded > 15000) {
      const seq = ++token;
      api('golf-journal')
        .then((next) => {
          if (seq !== token) return;
          loaded = Date.now();
          if (JSON.stringify(db) !== JSON.stringify(next)) {
            db = next;
            draw();
            msg('Updated from Golf memory.');
          }
        })
        .catch((e) => msg(e.message));
    }
  }
  setInterval(refresh, 120000);
  document.addEventListener('visibilitychange', refresh);
})();
