(() => {
  'use strict';
  const paths = {
    lock: 'M5 10h14v11H5z M8 10V7a4 4 0 118 0v3 M12 14v3',
    expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    close: 'M5 5l14 14M5 19L19 5',
    right: 'M8 5l7 7-7 7',
    send: 'M4 12h16m-7-7 7 7-7 7',
    arrow: 'M5 19L19 5M7 5h12v12',
    news: 'M5 4h16v15a2 2 0 01-2 2H5a2 2 0 01-2-2V8h2v11 M9 8h8M9 12h8M9 16h4',
    social: 'M3 20V8m6 12V3m6 17V11m6 9V5',
    market: 'M2 18l7-8 4 4 8-10m-7 0h7v7',
    wind: 'M2 12h17a3 3 0 10-3-3M3 8h6a3 3 0 10-3-3M5 16h10a3 3 0 11-3 3',
    golf: 'M10 20V3l10 4-10 4M6 17c-6 1-5 5 4 5s10-4 4-5',
    calendar: 'M3 5h18v16H3zM7 3v5M17 3v5M3 11h18M7 16h3',
    post: 'M12 16V3m-5 5 5-5 5 5M3 13v7h18v-7',
    site: 'M5 5h14a2 2 0 012 2v12H3V7a2 2 0 012-2ZM3 10h18M9 10v9',
    memory: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M2 9h3m-3 6h3m4 4v3m6-3v3m4-13h3m-3 6h3',
    focus: 'M2 12h5m10 0h5M12 2v5m0 10v5M4 12a8 8 0 1016 0 8 8 0 10-16 0M11 12h2',
    refresh: 'M21 4v6h-6M3 20v-6h6M21 10a9 9 0 00-16-4M3 14a9 9 0 0016 4',
    mic: 'M9 6a3 3 0 016 0v6a3 3 0 01-6 0z M5 11v1a7 7 0 0014 0v-1M12 19v3',
    muted: 'M4 3l17 18M9 8V6a3 3 0 116 0v5 M5 11a7 7 0 0012 6M12 19v3',
    end: 'M3 12Q12 4 21 12v4h-4l-2-3H9l-2 3H3z',
    instagram:
      'M8 3h8a5 5 0 015 5v8a5 5 0 01-5 5H8a5 5 0 01-5-5V8a5 5 0 015-5M8 12a4 4 0 108 0 4 4 0 10-8 0M17 7h.1',
    youtube: 'M7 5h10q5 0 5 4v6q0 4-5 4H7q-5 0-5-4V9q0-4 5-4ZM10 9l5 3-5 3z',
    cloud: 'M6 19a4 4 0 01-1-8 6 6 0 0112-1 4.5 4.5 0 010 9z',
    sun: 'M7 12a5 5 0 1010 0 5 5 0 10-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    rain: 'M6 15a4 4 0 01-1-8 6 6 0 0112 0 4 4 0 010 8M9 14l-2 6m6-6-2 6m6-6-2 6',
  };
  function icon(name) {
    return '<svg class="hi" aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
  }
  function btn(id, name, title) {
    return (
      '<button id="' +
      id +
      '" aria-label="' +
      title +
      '" title="' +
      title +
      '">' +
      icon(name) +
      '</button>'
    );
  }
  const tabs = {
    analytics: ['social', 'Analytics'],
    publish: ['post', 'Post now'],
    scheduled: ['calendar', 'Scheduled'],
    build: ['site', 'Site studio'],
    memory: ['memory', 'Memory'],
    call: ['mic', 'Phone'],
  };
  function choices(id, options) {
    return (
      '<div class="hchoices" id="' +
      id +
      '">' +
      Object.entries(options)
        .map(([value, label]) => '<button data-opt="' + value + '">' + label + '</button>')
        .join('') +
      '</div>'
    );
  }
  function panel(id, name, title, inner) {
    return (
      '<section class="sheet" id="' +
      id +
      '"><div class="hlabel">' +
      icon(name) +
      title +
      '<span class="hrule"></span>' +
      btn(id + 'Sync', 'refresh', 'Refresh ' + title) +
      btn(id + 'Zoom', 'expand', 'Expand ' + title) +
      '</div>' +
      inner +
      '</section>'
    );
  }
  const root = document.createElement('div');
  root.id = 'hud';
  const tick = '<i class="hTicks"></i>';
  root.innerHTML = `
<div id="hTop">
  <div class="hBrand"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="49 7.55" transform="rotate(-22 30 30)"/><circle cx="30" cy="30" r="21" fill="none" stroke="currentColor" stroke-dasharray="2 2"/><path fill="currentColor" fill-rule="evenodd" d="M11 19H49L30 48Z M19 23H41L30 40Z M25 26H35L30 34Z"/></svg>J.A.R.V.I.S.</div>
  <div class="hTopline"></div>
  <span id="hStatus"></span>
  <div class="hTopline"></div>
  <div class="hClock"><span id="hDate"></span><strong id="hTime"></strong></div>
  ${btn('hFocus', 'focus', 'Toggle focus mode')}${btn('hFull', 'expand', 'Toggle fullscreen')}${btn('hLock', 'lock', 'Lock Jarvis')}
</div>
<div id="hDeck">
  <div class="wing left">
  ${panel(
    'hs',
    'social',
    'Social analytics',
    `
    <div class="socialGuide"><div id="sMode" class="hchoices"><button data-opt="overview">Daily views</button><button data-opt="content">Top posts</button></div><button id="sAdvanced">Full report</button><button id="sRead" title="Use your OpenAI voice call to explain this report">Call &amp; explain</button></div>
    <div class="hSocial">${['instagram', 'youtube'].map((p, i) => '<button id="s' + p + '" data-network="' + p + '">' + icon(p) + (i ? 'YouTube' : 'Instagram') + '<strong id="v' + p + '">—</strong></button>').join('')}</div>
    <div class="hrow"><span id="hDays"></span>${choices('sSpan', { 1: 'Today', 7: '7D', 30: '30D', 90: '90D' })}</div>
    <div id="sMetrics" class="socialGuide" hidden>${[
      ['Avg', 'Daily average', 'summary'],
      ['Peak', 'Best day', 'peak'],
      ['Last', 'Latest day', 'latest'],
      ['Trend', 'Change', 'trend'],
    ]
      .map(
        ([key, label, metric]) =>
          '<button data-metric="' +
          metric +
          '"><span>' +
          label +
          '</span><strong id="s' +
          key +
          'Number"></strong><small id="s' +
          key +
          'Note"></small></button>',
      )
      .join('')}</div>
    <div class="hplot" id="sPlot"></div>
    <div id="sRanking" class="socialGuide hscroll" hidden></div>
    <div id="sInsight" class="socialGuide"></div>`,
  )}
  ${panel(
    'hn',
    'news',
    'News feed',
    `
    <div class="hrow">${choices('nTopic', { world: 'World', tech: 'Tech', golf: 'Golf' })}<span id="nSource"></span></div>
    <div id="articles" class="hscroll"></div>`,
  )}
  </div>
  <div id="hCenter">
    <div id="hOrb"><canvas id="hGlobe" tabindex="0" role="button" aria-label="Rotate globe with arrow keys or drag. Activate voice with Enter."></canvas></div>
    <div id="hConsole">
      <div id="hState" role="status"></div>
      <div id="hLogin"></div>
      <div id="hVoice">
        <div class="hSay"><button id="talk"></button><button id="hang" hidden>${icon('end')}End</button></div>
        <form id="hInput"><input id="hPrompt" maxlength="1000" autocomplete="off" placeholder="Ask JARVIS anything…" aria-label="Ask Jarvis">${btn('hSend', 'send', 'Send command')}</form>
        <div class="hInfo">AI voice · OpenAI usage applies · 10 min call limit</div>
      </div>
    </div>
    <div id="hAnswer" hidden>${btn('hHide', 'close', 'Dismiss answer')}<div id="hText" role="status"></div></div>
  </div>
  <div class="wing right">
  ${panel(
    'hm',
    'market',
    'Markets',
    `
    ${choices('mTopic', { SP500: 'S&P 500', NASDAQCOM: 'Nasdaq', DJIA: 'Dow Jones' })}
    <div class="hQuote"><strong id="mPrice">—</strong><span id="mDelta"></span></div>
    <div class="hplot" id="mPlot"></div>
    <div class="hrow"><span id="mSource">Daily close</span>${choices('mSpan', { 7: '1W', 30: '1M', 90: '3M' })}</div>`,
  )}
  ${panel(
    'hg',
    'golf',
    'Golf conditions',
    `
    <div class="hrow"><span id="hPlace">Course weather</span>${choices('gView', { forecast: 'Weather', bag: 'Bag', practice: 'Putting' })}</div>
    <div id="forecast"></div>
    <div id="putting" hidden>
      <div class="hrow"><span>10 putts per distance</span><strong id="puttingScore">— / 30</strong></div>
      <div class="puttScores">${[3, 5, 7].map((d) => '<label>' + d + ' ft<select id="putt' + d + '"><option value="">Makes</option>' + Array.from({ length: 11 }, (_, i) => '<option value="' + i + '">' + i + ' / 10</option>').join('') + '</select></label>').join('')}</div>
      <div class="hrow"><span id="puttingMessage" role="status"></span><button id="savePutting" disabled>Save session</button></div>
      <div id="puttingHistory"></div>
    </div>
    <div id="bag" hidden><div class="hrow"><span>Target distance</span><strong id="target"></strong></div>
      <input type="range" id="yardage" min="70" max="320" step="1" value="170" aria-label="Target distance in yards">
      <div id="clubs"></div><div class="hFine">Closest club by your reported yardages</div></div>`,
  )}
  </div>
</div>
<div id="hFoot">${tick}<div id="hTools">${Object.entries(tabs)
    .slice(0, 5)
    .map(([k, [ic, t]]) => '<button data-open="' + k + '">' + icon(ic) + t + '</button>')
    .join('')}</div>${tick}</div>
<dialog id="hModal" aria-labelledby="hTitle"><div class="hlabel"><span id="hTitle"></span><span class="hrule"></span>${btn('hClose', 'close', 'Close window')}</div><div id="hBody"></div>
    <div id="panelVoice"><div id="panelCaption" class="hscroll" role="status" hidden></div>
    <div id="panelControls"><span id="panelState"></span>
      <form id="follow"><input id="followText" aria-label="Follow-up question" maxlength="1000" placeholder="Ask a follow-up…">${btn('followSend', 'send', 'Ask a follow-up')}</form>
      <button id="panelMic"></button><button id="panelEnd" hidden>${icon('end')}End</button>
    </div></div></dialog>`;
  document.body.append(root);
  window.jarvisGolf?.decorate();
  window.jarvisVoice?.decorate();
  const mode = matchMedia('(min-width: 960px)'),
    modal = $('hModal');
  let active = false,
    signed = false,
    epoch = 0,
    openTab = '',
    expanded = '',
    network = 'instagram',
    span = 7,
    index = 'SP500',
    period = 30,
    news = 'world';
  const anchors = new Map();
  for (const id of ['login', 'memoryPanel', 'buildPanel', 'v3Panel']) {
    const anchor = document.createComment(id);
    $(id).before(anchor);
    anchors.set(id, anchor);
  }
  const originalTrust = $('trusted').nextSibling.textContent;
  const set = (id, val) => ($(id).textContent = val);
  const on = (id, fn) => ($(id).onclick = fn);
  const num = (v, d = 0) =>
    v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const day = (d) =>
    new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  function clock() {
    if (!active) return;
    const now = new Date();
    set('hDate', now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    set(
      'hTime',
      now.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    );
  }
  function toggle(id, value) {
    $(id)
      .querySelectorAll('[data-opt]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.opt === String(value)));
  }
  function bind(id, value, fn) {
    toggle(id, value);
    on(id, (e) => {
      const b = e.target.closest('button');
      if (b) {
        toggle(id, b.dataset.opt);
        fn(b.dataset.opt);
      }
    });
  }
  function hidePanel() {
    restore();
    pendingRead = null;
    spoken = '';
    set('panelCaption', '');
    $('panelCaption').hidden = true;
    $('followText').value = '';
    if (expanded) {
      $(expanded).classList.remove('zoom');
      $(expanded + 'Zoom').setAttribute('aria-label', 'Expand panel');
      $(expanded + 'Zoom').title = 'Expand panel';
      const socialOpen = expanded === 'hs';
      expanded = '';
      if (socialOpen) {
        reportType = 'overview';
        highlight = 'summary';
        socialView();
      }
      if (golferView === 'practice') revealGolf('forecast');
    }
    if (modal.open) modal.close();
  }
  function tab(name) {
    if (!active || $('dock').hidden) return;
    const previous = openTab;
    openTab = name;
    hidePanel();
    if (!tabs[name]) {
      if (['publish', 'scheduled'].includes(previous)) queueCount();
      return;
    }
    set('hTitle', tabs[name][1]);
    modal.showModal();
    $('hBody').scrollTop = 0;
  }
  function expand(id) {
    if (!signed) return;
    showTab('voice');
    expanded = id;
    const box = $(id);
    box.classList.add('zoom');
    $('hBody').append(box);
    set('hTitle', 'J.A.R.V.I.S.');
    if (id === 'hg') revealGolf(golferView);
    if (id === 'hs') socialView();
    modal.showModal();
    $('hBody').scrollTop = 0;
    panelStatus();
    $(id + 'Zoom').title = 'Restore panel';
    $(id + 'Zoom').setAttribute('aria-label', 'Restore panel');
  }
  const positions = {};
  for (const id of ['hs', 'hn', 'hm', 'hg']) {
    const marker = document.createComment(id);
    $(id).before(marker);
    positions[id] = marker;
    on(id + 'Zoom', () => (expanded ? showTab('voice') : expand(id)));
  }
  const restore = () => {
    if (expanded) positions[expanded].after($(expanded));
  };
  const closeWindow = () => showTab('voice');
  on('hClose', closeWindow);
  modal.oncancel = (e) => {
    e.preventDefault();
    closeWindow();
  };
  on('hModal', (e) => {
    if (e.target === modal) closeWindow();
  });
  function focusMode(v) {
    root.classList.toggle('focus', v);
    $('hFocus').setAttribute('aria-pressed', v);
  }
  on('hFocus', () => focusMode(!root.classList.contains('focus')));
  on('hFull', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      state('Use your browser’s fullscreen command.');
    }
  });
  on('hLock', () => $('lock').click());
  on('hTools', (e) => {
    const t = e.target.closest('[data-open]')?.dataset.open;
    if (t === 'analytics') expand('hs');
    else if (t) showTab(t);
  });
  document.addEventListener('keydown', (e) => {
    if (!active || modal.open || $('gPanel')?.open || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Enter' && e.target === $('key')) $('unlock').click();
    if (!signed) return;
    if (e.key === 'Escape') {
      if (!$('hAnswer').hidden) $('hAnswer').hidden = true;
      else focusMode(false);
    }
    if (e.key === '/' && !e.target.matches('input,textarea,select')) {
      e.preventDefault();
      $('hPrompt').focus();
    }
  });
  function reflect() {
    if (!active) return;
    const live = $('start').disabled,
      quiet = $('mute').textContent === 'Unmute';
    set(
      'hStatus',
      signed
        ? live
          ? $('online').textContent === 'LIVE'
            ? 'Voice live'
            : 'Connecting'
          : 'System online'
        : 'System locked',
    );
    set('hState', $('state').textContent);
    $('talk').innerHTML =
      icon(live && !quiet ? 'muted' : 'mic') + (live ? (quiet ? 'Unmute' : 'Mute') : 'Call Jarvis');
    $('talk').disabled = live && $('mute').disabled;
    $('hang').hidden = !live;
    panelStatus();
    $('hGlobe').title = signed
      ? 'Drag to rotate · Click to ' + (live ? 'toggle microphone' : 'start a call')
      : 'Drag to rotate';
  }
  function activate() {
    if (!signed) {
      $('key').focus();
      return;
    }
    ($('start').disabled ? $('mute') : $('start')).click();
  }
  on('talk', activate);
  on('hang', () => $('end').click());
  function answer(t) {
    if (modal.open) {
      set('panelCaption', t || '');
      $('panelCaption').hidden = !t;
      $('panelCaption').scrollTop = 0;
      $('hAnswer').hidden = true;
    }
    set('hText', t || '');
    $('hAnswer').hidden = modal.open || !signed || !t;
    $('hText').scrollTop = 0;
  }
  on('hHide', () => answer(''));
  new MutationObserver(() => answer($('transcript').textContent)).observe($('transcript'), {
    childList: true,
  });
  const voiceObserver = new MutationObserver(reflect);
  for (const id of ['state', 'online', 'mute', 'start', 'text'])
    voiceObserver.observe($(id), { childList: true, attributes: true });
  $('follow').onsubmit = (e) => {
    e.preventDefault();
    if ($('hSend').disabled || !$('followText').value.trim()) return;
    $('hPrompt').value = $('followText').value;
    $('hInput').requestSubmit();
    if (!$('hPrompt').value) $('followText').value = '';
  };
  $('hInput').onsubmit = async (e) => {
    e.preventDefault();
    const q = $('hPrompt').value.trim(),
      id = epoch;
    if (!signed || !q || $('hSend').disabled) return;
    if ($('start').disabled) {
      if ($('text').disabled || responseBusy || playbackBusy || toolsBusy || pendingFollowUp) {
        answer('Please wait for the current turn to finish.');
        return;
      }
      $('text').value = q;
      $('textform').requestSubmit();
      $('hPrompt').value = '';
      answer('');
      return;
    }
    $('hSend').disabled = true;
    $('hPrompt').value = '';
    answer('Thinking…');
    try {
      const result = await localCommand(q);
      if (id === epoch) answer(result);
    } catch (err) {
      if (id === epoch) answer(err.message);
    } finally {
      if (id === epoch) $('hSend').disabled = false;
    }
  };
  async function localCommand(q) {
    const panel = window.jarvisGolf?.command(q);
    if (panel) {
      await panel;
      return '';
    }
    const lower = q.toLowerCase().replace(/^hey[, ]+jarvis[, ]*/, '');
    if (
      /^(?:close(?: it| this| the panel)?|back(?: to (?:the )?dashboard)?|dashboard|zoom out|focus mode)[.!?]*$/.test(
        lower,
      )
    ) {
      await control({ view: lower === 'focus mode' ? 'focus' : 'dashboard' });
      return '';
    }
    if (/\b(putting|putts|practice mat)\b/.test(lower)) {
      const result = await control({ view: 'practice' });
      return result.error || result.drill || result.status;
    }
    const yard = lower.match(/\b(\d{2,3})\s*(?:yards?|yds?)\b/);
    if (
      /\b(my bag|yardages|club distances)\b/.test(lower) ||
      (yard && /club|hit|bag|pull up/.test(lower))
    ) {
      const result = await control({ view: 'bag', yards: yard ? +yard[1] : undefined });
      return result.error || result.closest;
    }
    if (/\b(?:show|open|pull up|what.s|check)\b.*\b(?:scheduled|queue|queued)\b/.test(lower)) {
      const result = await control({ view: 'scheduled' });
      return result.ready + ' ready · ' + result.scheduled + ' scheduled';
    }
    const t = /\b(golf news|golf headlines)\b/.test(lower)
      ? 'golf'
      : /\b(tech news|tech headlines)\b/.test(lower)
        ? 'tech'
        : /\b(news|headlines)\b/.test(lower)
          ? 'world'
          : /\bnasdaq\b/.test(lower)
            ? 'NASDAQCOM'
            : /\bdow\b/.test(lower)
              ? 'DJIA'
              : /\b(markets?|s&p)\b/.test(lower)
                ? 'SP500'
                : null;
    if (
      /\b(weather|forecast|wind)\b/.test(lower) &&
      weatherData &&
      (!/\b(in|at|for)\b/.test(lower) || lower.includes(city.toLowerCase()))
    ) {
      await control({ view: 'forecast' });
      const c = weatherData.current;
      return (
        city +
        ' · ' +
        condition(c.weather_code)[1] +
        ' · ' +
        Math.round(c.temperature_2m) +
        '°F · ' +
        Math.round(c.wind_speed_10m) +
        ' mph wind.'
      );
    }
    if (t && q.length < 85) {
      const r = await openFeed(t);
      return (
        r.error ||
        (r.headlines
          ? r.headlines.map((h) => h.title).join('\n\n')
          : r.name + ' closed at ' + num(r.last[1], 2) + ' on ' + r.last[0] + '.')
      );
    }
    const socialWords =
      /\b(views?|analytics|stats|top (posts?|reels?|videos?)|performance|trend|peak|best day|average|latest day)\b/;
    const matches = accounts.filter((p) =>
      new RegExp(p === 'instagram' ? '\\b(instagram|insta|ig)\\b' : '\\b(youtube|yt)\\b').test(lower),
    );
    if (
      (matches.length && socialWords.test(lower)) ||
      (expanded === 'hs' &&
        (matches.length || socialWords.test(lower) || /\b(today|days|week|month)\b/.test(lower))) ||
      /^(?:open|show|pull up)(?: my)? analytics/.test(lower)
    ) {
      const requested = lower.match(/\b(\d+)\s*days?\b/);
      if (
        (requested && ![7, 30, 90].includes(+requested[1])) ||
        /yesterday|year|this month|this week/.test(lower)
      )
        return 'Choose today or the last 7, 30 or 90 days.';
      const n = requested
        ? +requested[1]
        : /today/.test(lower)
          ? 1
          : /month/.test(lower)
            ? 30
            : /week/.test(lower)
              ? 7
              : expanded === 'hs'
                ? span
                : 7;
      const type = /\b(posts?|reels?|videos?)\b/.test(lower) ? 'content' : 'overview';
      const detail = /peak|best|highest/.test(lower)
        ? 'peak'
        : /trend|momentum|change/.test(lower)
          ? 'trend'
          : /latest/.test(lower)
            ? 'latest'
            : 'summary';
      if (!matches.length) matches.push(network);
      const all = await Promise.all(
        matches.map((p) =>
          analytics({ platform: p, period: reportPeriod(n), report: type, highlight: detail }),
        ),
      );
      return all
        .map((r, i) => {
          if (r.error) return r.error;
          if (type === 'content')
            return r.top_content?.length
              ? 'Showing the top returned posts for ' + platformTitle(matches[i]) + '.'
              : 'No ranked posts returned.';
          return JarvisInsights.describe(reports[matches[i]], matches[i], n, day);
        })
        .join('\n');
    }
    const panelName =
      /^(?:open|show)(?: my| the)? (analytics|scheduled|memory|site studio|post now|build)\b/i
        .exec(q)?.[1]
        ?.toLowerCase();
    if (panelName) {
      showTab({ 'site studio': 'build', 'post now': 'publish' }[panelName] || panelName);
      return '';
    }
    return (await api('reason', { prompt: q })).answer;
  }

  // Charts use the source's dates and values. Missing days are never zero-filled.
  function blank(id, text) {
    const el = $(id);
    el.replaceChildren();
    const note = document.createElement('div');
    note.className = 'hBlank';
    note.textContent = text;
    el.append(note);
  }
  function plot(id, points, bars = false) {
    if (!points.length) {
      blank(id, 'No dated values available.');
      return;
    }
    const box = $(id),
      values = points.map((p) => p[1]);
    const max = Math.max(...values),
      min = bars ? 0 : Math.min(...values),
      range = max - min || 1;
    const stamps = points.map((p) => Date.parse(p[0]));
    const x = (i) =>
      points.length === 1
        ? 200
        : (bars ? 18 : 10) +
          ((bars ? 364 : 380) * (stamps[i] - stamps[0])) / (stamps.at(-1) - stamps[0] || 1);
    const y = (i) => 99 - (88 * (values[i] - min)) / range;
    const xy = points.map((p, i) => x(i) + ',' + y(i)).join(' ');
    const w = Math.min(30, 230 / (1 + (stamps.at(-1) - stamps[0]) / 86400000));
    const marks = bars
      ? points
          .map(
            (_, i) =>
              '<rect x="' +
              (x(i) - w / 2) +
              '" y="' +
              y(i) +
              '" width="' +
              w +
              '" height="' +
              Math.max(0.6, 100 - y(i)) +
              '" fill="url(#' +
              id +
              'Fill)"/>',
          )
          .join('')
      : '<polygon points="10,100 ' +
        xy +
        ' 390,100" fill="url(#' +
        id +
        'Fill)"/><polyline points="' +
        xy +
        '" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="1.8" stroke-linejoin="round" fill="none"/><circle r="3" cx="390" cy="' +
        y(points.length - 1) +
        '" fill="white"/>';
    box.innerHTML =
      '<div class="hGraph" tabindex="0" role="slider"><svg preserveAspectRatio="none" viewBox="0 0 400 100"><defs><linearGradient id="' +
      id +
      'Fill" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity="' +
      (bars ? 1 : 0.5) +
      '"/><stop offset="1" stop-color="currentColor" stop-opacity="' +
      (bars ? 0.22 : 0) +
      '"/></linearGradient></defs>' +
      marks +
      '</svg><output hidden></output><i hidden></i></div><div class="axis"></div>';
    const g = box.firstChild,
      out = g.querySelector('output'),
      line = g.querySelector('i');
    const fmt = (i) => day(points[i][0]) + ' · ' + num(values[i], bars ? 0 : 2) + (bars ? ' views' : '');
    let n = points.length - 1;
    g.setAttribute('aria-label', bars ? 'Daily views' : 'Daily closing levels');
    g.setAttribute('aria-valuemin', 0);
    g.setAttribute('aria-valuemax', n);
    function select(i, visible = true) {
      n = i;
      g.setAttribute('aria-valuenow', n);
      g.setAttribute('aria-valuetext', fmt(n));
      out.textContent = fmt(n);
      out.style.left = Math.max(21, Math.min(79, x(n) / 4)) + '%';
      line.style.left = x(n) / 4 + '%';
      line.hidden = out.hidden = !visible;
    }
    select(n, false);
    g.onpointermove = g.onpointerdown = (e) => {
      const r = g.getBoundingClientRect(),
        pos = (400 * (e.clientX - r.left)) / r.width;
      select(points.reduce((a, _, i) => (Math.abs(x(i) - pos) < Math.abs(x(a) - pos) ? i : a), 0));
    };
    g.onfocus = () => select(n);
    g.onblur = g.onpointerleave = () => select(n, false);
    g.onkeydown = (e) => {
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        select(
          Math.min(
            values.length - 1,
            Math.max(0, n + (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1)),
          ),
        );
      }
    };
    for (const i of new Set([0, Math.floor(n / 2), n])) {
      const t = document.createElement('span');
      t.textContent = day(points[i][0]);
      box.lastChild.append(t);
    }
  }
  const reports = {},
    cache = new Map(),
    pendingReports = new Map();
  let serial = 0,
    reportType = 'overview',
    highlight = 'summary',
    content = null;
  const accounts = ['instagram', 'youtube'];
  const reportPeriod = (n) => (n === 1 ? 'last_1dT' : 'last_' + n + 'd');
  const platformTitle = (p) => (p === 'instagram' ? 'Instagram' : 'YouTube');
  function reportKey(p, type, n) {
    return [p, type, n].join('/');
  }
  function getReport(p, type, n, force = false) {
    const key = reportKey(p, type, n),
      session = epoch;
    if (pendingReports.has(key)) return pendingReports.get(key);
    const entry = cache.get(key);
    if (!force && entry && (Date.now() - entry.at < 120000 || entry.data.retry_automatically === false)) {
      return Promise.resolve(entry.data);
    }
    const call = api('analytics', { platform: p, report: type, period: reportPeriod(n) })
      .catch((e) => ({ error: e.message }))
      .then((data) => {
        if (epoch === session) {
          cache.set(key, { data, at: Date.now() });
          pendingReports.delete(key);
        }
        return data;
      });
    pendingReports.set(key, call);
    return call;
  }
  function metric(key, value, detail) {
    set('s' + key + 'Number', value);
    set('s' + key + 'Note', detail);
  }
  function paintHighlight() {
    let mode = expanded === 'hs' ? highlight : 'summary';
    const info = JarvisInsights.analyze(reports[network], span);
    if (mode === 'trend' && !info.trend) mode = 'summary';
    $('sMetrics')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.metric === mode));
    const plot = $('sPlot');
    plot.dataset.highlight = mode;
    plot.querySelectorAll('rect').forEach((el, i) => {
      const [date, v] = info.points[i];
      el.classList.toggle('best', !!info.peak && v === info.peak.views);
      el.classList.toggle('latest', date === info.latest?.date);
      el.classList.toggle(
        'prior',
        !!info.trend && date >= info.trend.prior.start && date <= info.trend.prior.end,
      );
      el.classList.toggle('recent', !!info.trend && date >= info.trend.recent.start);
    });
    const graph = plot.querySelector('.hGraph');
    graph?.querySelector('.avgLine')?.remove();
    if (graph && expanded === 'hs' && mode === 'summary' && info.peak?.views > 0) {
      const line = document.createElement('div');
      line.className = 'avgLine';
      line.style.top = 99 - (88 * info.average) / info.peak.views + '%';
      graph.append(line);
    }
    if (mode === 'trend' && info.trend) {
      const t = info.trend;
      set(
        'sInsight',
        'Previous ' +
          t.days_each +
          ' days · ' +
          num(t.prior.views) +
          ' views     /     Latest ' +
          t.days_each +
          ' days · ' +
          num(t.recent.views) +
          ' views',
      );
    } else if (mode === 'latest' && info.latest) {
      set(
        'sInsight',
        'Latest report · ' + day(info.latest.date) + ' · ' + num(info.latest.views) + ' views',
      );
    } else if (mode === 'peak' && info.peak) {
      set(
        'sInsight',
        info.peak.tied_days > 1
          ? info.peak.tied_days + ' days tied for the most views.'
          : 'Highest reported day · ' + day(info.peak.date) + ' · ' + num(info.peak.views) + ' views',
      );
    } else {
      set(
        'sInsight',
        info.reported_days < span
          ? 'Missing dates are excluded from averages and comparisons.'
          : info.peak?.views > 0
            ? 'Dashed line · Daily average     /     Gold · Best day'
            : 'Select a bar for its exact count.',
      );
    }
  }
  function renderPosts() {
    const box = $('sRanking');
    box.replaceChildren();
    if (!content || content.error) {
      blank('sRanking', content?.error || 'Checking posts…');
      return;
    }
    const list = (content.top_content || []).filter((row) =>
      Number.isFinite(network === 'instagram' ? row.media_views : row.views),
    );
    if (!list.length) {
      blank('sRanking', 'No ranked posts returned for this period.');
      return;
    }
    for (const [i, row] of list.entries()) {
      const line = document.createElement('div'),
        label = document.createElement('span'),
        count = document.createElement('strong');
      const title =
        network === 'instagram'
          ? [row.media_type, String(row.timestamp || '').slice(0, 10)].filter(Boolean).join(' · ')
          : row.video_title;
      label.textContent = i + 1 + '. ' + (title || 'Untitled post');
      count.textContent = num(network === 'instagram' ? row.media_views : row.views) + ' views';
      line.append(label, count);
      box.append(line);
    }
    const note = document.createElement('small');
    note.textContent =
      'Ranked within the returned posts. Individual view counts may include lifetime views.';
    box.append(note);
  }
  function socialView() {
    for (const p of accounts) {
      const r = reports[p],
        total = r?.total_reported_views;
      $('s' + p).setAttribute('aria-pressed', p === network);
      set(
        'v' + p,
        !r
          ? '…'
          : Number.isFinite(total)
            ? total >= 1000000 && expanded !== 'hs'
              ? Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(
                  total,
                )
              : num(total)
            : '—',
      );
      $('s' + p).title =
        r?.error ||
        (Number.isFinite(total) ? num(total) + ' ' : '') +
          'reported views · ' +
          (span === 1 ? 'today' : span + ' days');
    }
    const r = reports[network],
      info = JarvisInsights.analyze(r, span),
      t = info.trend;
    const showPosts = expanded === 'hs' && reportType === 'content';
    toggle('sMode', reportType);
    $('sPlot').hidden = showPosts;
    $('sRanking').hidden = !showPosts;
    $('sMetrics').hidden = showPosts || !info.peak;
    $('sInsight').hidden = showPosts || !info.peak;
    if (expanded === 'hs')
      set('hTitle', platformTitle(network) + ' / ' + (showPosts ? 'Top posts' : 'Views'));
    if (showPosts) {
      set('hDays', 'Post performance');
      renderPosts();
      return;
    }
    set(
      'hDays',
      span === 1
        ? 'Today’s views'
        : info.reported_days
          ? 'Views · ' + info.reported_days + '/' + span + ' days'
          : 'Reported views',
    );
    if (!r || r.error) blank('sPlot', r?.error || 'Loading views…');
    else plot('sPlot', info.points, true);
    if (!info.peak) {
      $('sPlot').dataset.highlight = 'summary';
      return;
    }
    metric(
      'Avg',
      num(info.average, 1),
      info.reported_days + ' reported ' + (info.reported_days === 1 ? 'day' : 'days'),
    );
    metric(
      'Peak',
      num(info.peak.views),
      day(info.peak.date) + (info.peak.tied_days > 1 ? ' · tied' : ''),
    );
    metric('Last', num(info.latest.views), day(info.latest.date));
    metric(
      'Trend',
      t
        ? (t.change > 0 ? '+' : '') +
            (t.percent == null ? num(t.change) + ' views' : num(t.percent, 1) + '%')
        : '—',
      t
        ? 'Last ' + t.days_each + ' vs prior ' + t.days_each + ' days'
        : span === 1
          ? 'Today only'
          : 'Incomplete coverage',
    );
    $('sTrendNumber').classList.toggle('negative', !!t && t.change < 0);
    $('sTrendNumber').parentNode.disabled = !t;
    paintHighlight();
  }
  on('sMetrics', (e) => {
    const b = e.target.closest('[data-metric]');
    if (!b) return;
    highlight = b.dataset.metric;
    paintHighlight();
  });
  async function social(force = false) {
    const token = ++serial,
      n = span;
    const type = reportType,
      selected = network;
    if (type === 'content') content = null;
    for (const p of accounts) if (force || reports[p]?.requestedSpan !== n) delete reports[p];
    socialView();
    $('hsSync').disabled = true;
    const loads = accounts.map(async (p) => {
      const data = await getReport(p, 'overview', n, force);
      if (signed && serial === token) {
        reports[p] = { ...data, requestedSpan: n };
        socialView();
      }
      return data;
    });
    if (type === 'content') {
      loads.push(
        getReport(selected, 'content', n, force).then((data) => {
          if (signed && serial === token) {
            content = data;
            socialView();
          }
          return data;
        }),
      );
    }
    Promise.allSettled(loads).then(() => {
      if (token === serial) $('hsSync').disabled = false;
    });
    // The spoken reply need not wait for the other account.
    return loads[type === 'content' ? 2 : accounts.indexOf(selected)];
  }
  async function analytics({ platform, period, report = 'overview', highlight: detail = 'summary' }) {
    const n = JarvisInsights.periods[period || 'last_7d'];
    if (
      !signed ||
      !accounts.includes(platform) ||
      !['overview', 'content'].includes(report) ||
      !Number.isInteger(n)
    )
      return { error: 'Choose Instagram or YouTube and a supported date range.' };
    if (expanded !== 'hs') expand('hs');
    answer('');
    network = platform;
    span = n;
    reportType = report;
    highlight = detail;
    toggle('sSpan', span);
    const data = await social();
    const result = compactVoiceAnalytics(data);
    if (data.error) return result;
    if (report === 'overview') {
      const { points, ...stats } = JarvisInsights.analyze(data, n);
      result.chart = stats;
      result.highlight = detail;
    }
    return { ...result, platform, period: reportPeriod(n), report };
  }
  for (const p of accounts)
    on('s' + p, () => {
      if (expanded === 'hs') answer('');
      network = p;
      highlight = 'summary';
      if (reportType === 'content' || !reports[p]) social();
      else socialView();
    });
  bind('sSpan', span, (v) => {
    if (span !== +v) {
      if (expanded === 'hs') answer('');
      span = +v;
      highlight = 'summary';
      social();
    }
  });
  bind('sMode', reportType, (v) => {
    answer('');
    reportType = v;
    highlight = 'summary';
    social();
  });
  on('hsSync', () => {
    if (expanded === 'hs') answer('');
    social(true);
  });
  let marketData;
  function prices() {
    const r = marketData;
    if (!r?.prices?.length) {
      set('mPrice', '—');
      set('mDelta', '');
      set('mSource', 'Daily close');
      blank('mPlot', r?.error || 'Loading closes…');
      return;
    }
    const end = r.prices.at(-1);
    const pts = r.prices.filter((p) => Date.parse(end[0]) - Date.parse(p[0]) <= period * 86400000);
    const v = end[1],
      diff = v - pts[0][1];
    set('mPrice', num(v, 2));
    set('mDelta', pts.length > 1 ? (diff >= 0 ? '+' : '') + num((100 * diff) / pts[0][1], 2) + '%' : '');
    $('mDelta').classList.toggle('negative', diff < 0);
    set('mSource', r.source + ' · ' + day(end[0]) + ' close');
    $('mPrice').title = r.name + ' · delayed daily closes';
    plot('mPlot', pts);
  }
  function headlines(r) {
    const list = $('articles');
    list.replaceChildren();
    list.scrollTop = 0;
    set('nSource', r?.source || '');
    if (!r?.stories?.length) {
      blank('articles', r?.error || (!r ? 'Loading news…' : 'No recent reports in this feed.'));
      return;
    }
    r.stories.forEach((s) => {
      const a = document.createElement('a'),
        title = document.createElement('span'),
        time = document.createElement('time');
      const d = new Date(s.time * 1000);
      time.textContent =
        d.toDateString() === new Date().toDateString()
          ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
          : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      time.title = d.toLocaleString();
      title.textContent = s.title;
      a.title = s.title;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.href = s.url;
      a.innerHTML = icon('arrow');
      a.prepend(time, title);
      list.append(a);
    });
  }
  const topics = ['world', 'tech', 'golf', 'SP500', 'NASDAQCOM', 'DJIA'];
  const pending = {};
  async function brief(topic) {
    if (!signed || !topics.includes(topic)) return { error: 'Feed unavailable.' };
    const stories = topics.indexOf(topic) < 3;
    const kind = stories ? 'hn' : 'hm',
      key = Symbol();
    pending[kind] = key;
    $(kind + 'Sync').disabled = true;
    if (stories) {
      news = topic;
      toggle('nTopic', topic);
      headlines();
    } else {
      index = topic;
      toggle('mTopic', index);
      marketData = null;
      prices();
    }
    let result;
    try {
      result = await api('feed/' + topic);
    } catch (e) {
      result = { error: e.message };
    }
    if (!signed) return { error: 'Session ended.' };
    if (pending[kind] === key) {
      $(kind + 'Sync').disabled = false;
      if (stories) headlines(result);
      else {
        marketData = result;
        prices();
      }
    }
    if (result.error) return result;
    if (stories)
      return result.stories.length
        ? {
            source: result.source,
            headlines: result.stories
              .slice(0, 5)
              .map((s) => ({ title: s.title, date: new Date(s.time * 1000).toISOString() })),
          }
        : { error: 'No recent headlines returned.' };
    return {
      source: result.source,
      name: result.name,
      last: result.prices.at(-1),
      previous: result.prices.at(-2),
    };
  }
  bind('mTopic', index, brief);
  bind('nTopic', news, brief);
  bind('mSpan', period, (v) => {
    period = +v;
    prices();
  });
  on('hnSync', () => brief(news));
  on('hmSync', () => brief(index));
  function condition(code) {
    if (code == null) return ['cloud', 'Unknown'];
    return code < 2
      ? ['sun', code === 0 ? 'Clear' : 'Mostly clear']
      : code < 4
        ? ['cloud', code === 2 ? 'Partly cloudy' : 'Overcast']
        : code < 50
          ? ['cloud', 'Fog']
          : code >= 95
            ? ['rain', 'Thunderstorms']
            : (code >= 71 && code < 80) || code >= 85
              ? ['cloud', 'Snow']
              : ['rain', 'Rain'];
  }
  let city = '',
    region = '',
    clubs = [],
    weatherData = null;
  async function loadGolf() {
    const id = epoch;
    try {
      const profile = await api('golf');
      if (id !== epoch) return;
      if (!profile.city || !profile.region || !Array.isArray(profile.clubs)) throw Error();
      city = profile.city;
      region = profile.region;
      clubs = profile.clubs.filter(
        (c) =>
          Array.isArray(c) &&
          /^[A-Za-z0-9°]{1,8}$/.test(c[0]) &&
          Number.isFinite(c[1]) &&
          c[1] > 0 &&
          c[1] <= 500,
      );
      set('hPlace', $('bag').hidden ? city : 'Yardages');
      distance();
      weather();
    } catch {
      if (id === epoch) {
        blank('forecast', 'Course profile unavailable.');
        $('hgSync').disabled = false;
      }
    }
  }
  async function weather() {
    if (!city) return loadGolf();
    const key = epoch;
    $('hgSync').disabled = true;
    blank('forecast', 'Loading weather…');
    try {
      const r = await api('tool', { name: 'weather', args: { city, region } });
      if (key !== epoch) return;
      const c = r.current,
        d = r.daily;
      if (!Number.isFinite(c?.temperature_2m) || !d?.time?.length) throw Error();
      weatherData = r;
      const [ic, label] = condition(c.weather_code);
      const value = (n) => (Number.isFinite(n) ? Math.round(n) : '—');
      $('forecast').innerHTML =
        '<div class="hTemp">' +
        icon(ic) +
        '<strong>' +
        value(c.temperature_2m) +
        '°F</strong><span>' +
        label +
        '</span><span>' +
        icon('wind') +
        value(c.wind_speed_10m) +
        ' mph</span></div><div id="hWeek"></div><div class="hFine">Open-Meteo · Select day for rain chances</div>';
      d.time.forEach((t, i) => {
        const b = document.createElement('button'),
          [sym, text] = condition(d.weather_code[i]);
        const when =
          i === 0 ? 'Today' : new Date(t + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' });
        b.innerHTML =
          when +
          icon(sym) +
          value(d.temperature_2m_max[i]) +
          '° <span>' +
          value(d.temperature_2m_min[i]) +
          '°</span>';
        b.onclick = () => {
          $('hWeek')
            .querySelectorAll('button')
            .forEach((el) => el.setAttribute('aria-pressed', el === b));
          $('forecast').lastChild.textContent =
            when + ' · ' + text + ' · ' + value(d.precipitation_probability_max[i]) + '% precipitation';
        };
        $('hWeek').append(b);
      });
    } catch {
      if (key === epoch) {
        weatherData = null;
        blank('forecast', 'Weather unavailable. Use refresh to try again.');
      }
    } finally {
      if (key === epoch) $('hgSync').disabled = false;
    }
  }
  function distance() {
    if (!clubs.length) {
      set('target', 'Unavailable');
      return;
    }
    const y = +$('yardage').value;
    set('target', y + ' yd');
    const closest = clubs.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a));
    $('clubs').innerHTML = clubs
      .map(
        (c) =>
          '<button aria-pressed="' +
          (closest === c) +
          '" data-yard="' +
          c[1] +
          '" title="' +
          c[1] +
          ' yards">' +
          c[0] +
          '</button>',
      )
      .join('');
    $('bag').lastChild.textContent = 'Closest in your bag · ' + closest[0] + ' ≈ ' + closest[1] + ' yd';
  }
  $('yardage').oninput = distance;
  on('clubs', (e) => {
    if (e.target.dataset.yard) {
      $('yardage').value = e.target.dataset.yard;
      distance();
    }
  });
  // The same commands power typed navigation and the live call. No publish actions here.
  let pendingRead = null,
    spoken = '',
    golferView = 'forecast',
    savedRounds = [],
    practiceSession = 0;
  function newTurn() {
    spoken = '';
  }
  function narrate(delta) {
    if (!signed || !modal.open || typeof delta !== 'string') return;
    spoken = (spoken + delta).slice(-4000);
    $('panelCaption').hidden = false;
    set('panelCaption', spoken);
    $('panelCaption').scrollTop = $('panelCaption').scrollHeight;
    if (expanded !== 'hs' || reportType !== 'overview') return;
    const match = spoken
      .match(
        /best day|strongest day|peak(?:ed)?|most views|busiest day|highest day|daily average|average(?:d)?|latest day|most recent day|momentum|compared|versus|previous|prior|pace|trend/gi,
      )
      ?.at(-1);
    if (!match) return;
    const next = /average/i.test(match)
      ? 'summary'
      : /latest day|most recent day/i.test(match)
        ? 'latest'
        : /peak|best|strongest|most views|busiest|highest/i.test(match)
          ? 'peak'
          : 'trend';
    if (next !== highlight) {
      highlight = next;
      paintHighlight();
    }
  }
  function connected(id) {
    const request = pendingRead;
    pendingRead = null;
    if (!request || id !== request.id || !signed || expanded !== 'hs' || request.args !== readingPrompt())
      return;
    submitSpeech(request.args);
  }
  function submitSpeech(q) {
    if ($('text').disabled || responseBusy || playbackBusy || toolsBusy || pendingFollowUp) {
      set('panelCaption', 'Wait for this answer to finish, then ask again.');
      return false;
    }
    $('text').value = q;
    $('textform').requestSubmit();
    return true;
  }
  function readingPrompt() {
    const period = span === 1 ? 'today' : 'the last ' + span + ' completed days';
    return (
      'Pull up my ' +
      platformTitle(network) +
      ' ' +
      (reportType === 'content' ? 'top posts' : 'analytics') +
      ' for ' +
      period +
      ' and walk me through the chart. Use social_analytics.'
    );
  }
  on('sRead', () => {
    const args = readingPrompt();
    if (!$('start').disabled) {
      pendingRead = { args, id: generation + 1 };
      $('start').click();
    } else submitSpeech(args);
  });
  on('panelMic', activate);
  on('panelEnd', () => $('end').click());
  function panelStatus() {
    const calling = $('start').disabled;
    const live = calling && !$('mute').disabled;
    const muted = live && $('mute').textContent === 'Unmute';
    $('panelMic').innerHTML =
      icon(live && !muted ? 'muted' : 'mic') + (live ? (muted ? 'Unmute' : 'Mute') : 'Call Jarvis');
    $('panelMic').disabled = calling && !live;
    $('panelEnd').hidden = !calling;
    $('sRead').disabled = calling && (!live || $('text').disabled);
    $('sRead').innerHTML = icon('mic') + (calling ? 'Walk me through it' : 'Call & explain');
    set(
      'panelState',
      calling
        ? $('state').textContent
        : $('state').textContent === 'Ready for your command'
          ? 'AI voice · OpenAI usage applies'
          : $('state').textContent,
    );
    if (!calling) pendingRead = null;
  }
  function revealGolf(view) {
    golferView = view;
    toggle('gView', view);
    $('bag').hidden = view !== 'bag';
    $('forecast').hidden = view !== 'forecast';
    $('putting').hidden = view !== 'practice';
    $('hgSync').hidden = view === 'bag';
    set('hPlace', view === 'practice' ? '7 ft mat' : view === 'bag' ? 'Yardages' : city);
    if (expanded === 'hg')
      set(
        'hTitle',
        view === 'practice' ? 'Putting practice' : view === 'bag' ? 'Club distances' : 'Local forecast',
      );
  }
  const distances = [3, 5, 7];
  function shots() {
    return distances.map((d) => $('putt' + d).value);
  }
  function scorePreview() {
    const values = shots(),
      valid = values.every((v) => v !== '');
    set('puttingScore', valid ? values.reduce((a, b) => a + Number(b), 0) + ' / 30' : '— / 30');
    $('savePutting').disabled = !valid || practiceSaving;
  }
  function renderRounds() {
    const h = $('puttingHistory');
    h.replaceChildren();
    if (!savedRounds.length) {
      blank('puttingHistory', 'Your last seven sessions will appear here.');
      return;
    }
    for (const r of savedRounds.slice().reverse()) {
      const b = document.createElement('button'),
        score = r.scores.reduce((s, n) => s + n, 0);
      const label = new Date(r.played * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      b.title = label + ' · ' + distances.map((d, i) => d + ' ft · ' + r.scores[i] + '/10').join(' / ');
      const bar = document.createElement('i');
      bar.style.height = (100 * score) / 30 + '%';
      const track = document.createElement('div');
      track.append(bar);
      const caption = document.createElement('small');
      caption.textContent = label;
      b.setAttribute('aria-label', b.title);
      b.onclick = () => {
        h.querySelectorAll('button').forEach((el) => el.setAttribute('aria-pressed', el === b));
        set('puttingMessage', b.title);
      };
      b.append(String(score), track, caption);
      h.append(b);
    }
  }
  let practiceSaving = false;
  async function practice(scores) {
    const run = ++practiceSession;
    if (scores) practiceSaving = true;
    $('hgSync').disabled = true;
    scorePreview();
    set('puttingMessage', scores ? 'Saving…' : 'Loading practice history…');
    try {
      const history = await api('putting', scores ? { scores } : {});
      if (run !== practiceSession || !signed) return { error: 'Session changed.' };
      if (!Array.isArray(history)) throw Error('Practice history unavailable.');
      savedRounds = history;
      renderRounds();
      if (scores) distances.forEach((d) => ($('putt' + d).value = ''));
      const recent = history[0]?.scores;
      const total = recent?.reduce((a, b) => a + b, 0);
      const previous = history[1]?.scores.reduce((a, b) => a + b, 0);
      const delta =
        previous === undefined
          ? ''
          : total === previous
            ? ' · Same as last session'
            : ' · ' + (total > previous ? '+' : '') + (total - previous) + ' since last session';
      set(
        'puttingMessage',
        recent
          ? (scores ? 'Saved' : 'Latest') + ' · ' + total + '/30' + delta + ' · Select a bar for details.'
          : 'Pick your makes out of ten at each distance.',
      );
      return {
        drill: 'Hit ten putts each from 3, 5 and 7 feet on the mat. Choose makes and press Save session.',
        saved_sessions_shown: history.length,
        recent_totals_newest_first: history.map((r) => r.scores.reduce((a, b) => a + b, 0)),
        last_session: recent
          ? {
              at_3_ft: recent[0],
              at_5_ft: recent[1],
              at_7_ft: recent[2],
              total_out_of_30: recent.reduce((a, b) => a + b, 0),
            }
          : null,
      };
    } catch (e) {
      if (run === practiceSession)
        set(
          'puttingMessage',
          scores ? 'Save unconfirmed. Refresh history before trying again.' : e.message,
        );
      return { error: e.message };
    } finally {
      if (run === practiceSession) {
        practiceSaving = false;
        $('hgSync').disabled = false;
        scorePreview();
      }
    }
  }
  $('putting').onchange = scorePreview;
  on('savePutting', () => {
    if (!practiceSaving && shots().every(Boolean)) practice(shots().map(Number));
  });
  async function control({ view, yards }) {
    if (!signed) return { error: 'Unlock the desktop first.' };
    if (view === 'dashboard' || view === 'focus') {
      showTab('voice');
      focusMode(view === 'focus');
      answer('');
      return { view };
    }
    if (view === 'scheduled') {
      showTab('scheduled');
      const posts = await api('studio');
      const due = posts.filter((p) => p.state === 'scheduled').sort((a, b) => a.due - b.due);
      return {
        view,
        ready: posts.filter((p) => p.state === 'ready').length,
        scheduled: due.length,
        next: due
          .slice(0, 3)
          .map((p) => ({
            episode: p.episode,
            platforms: p.platforms,
            time: new Date(p.due * 1000).toLocaleString('en-US', { timeZoneName: 'short' }),
          })),
      };
    }
    if (!['bag', 'practice', 'forecast'].includes(view)) return { error: 'Unrecognized desktop panel.' };
    if (expanded !== 'hg') expand('hg');
    revealGolf(view);
    if (view === 'practice') {
      if (practiceSaving) return { view, status: 'Saving your results.' };
      return practice();
    }
    if (view === 'bag') {
      if (!clubs.length) return { error: 'Club distances unavailable.' };
      if (yards !== undefined) {
        if (!Number.isInteger(yards) || yards < 70 || yards > 320)
          return { error: 'Use a target between 70 and 320 yards.' };
        $('yardage').value = yards;
        distance();
      }
      return {
        view,
        yards: +$('yardage').value,
        reported_club_distances: clubs,
        closest: $('bag').lastChild.textContent,
      };
    }
    if (!weatherData) await weather();
    return weatherData || { error: 'Home forecast unavailable.' };
  }
  async function openFeed(topic) {
    if (!signed || !topics.includes(topic)) return { error: 'Feed unavailable.' };
    const panel = topics.indexOf(topic) < 3 ? 'hn' : 'hm';
    if (expanded !== panel) expand(panel);
    return brief(topic);
  }
  bind('gView', 'forecast', (v) => {
    if (v === 'practice') control({ view: 'practice' });
    else revealGolf(v);
  });
  on('hgSync', () => (golferView === 'practice' ? practice() : weather()));
  async function queueCount() {
    const id = epoch,
      b = $('hTools').querySelector('[data-open="scheduled"]');
    b.removeAttribute('data-count');
    try {
      const items = await api('studio');
      const count = items.filter((s) => s.state === 'scheduled').length;
      if (id === epoch && count) b.dataset.count = count;
    } catch {
      /* The Scheduled window reports queue errors when opened. */
    }
  }
  function sync() {
    const ok = active && !$('dock').hidden;
    if (ok !== signed) {
      signed = ok;
      epoch++;
      serial++;
      focusMode(false);
      root.classList.toggle('signed', ok);
      $('hSend').disabled = false;
      if (ok) {
        loadGolf();
        social();
        brief(news);
        brief(index);
        queueCount();
        tab(document.querySelector('#dock .selected')?.dataset.tab || 'voice');
      } else {
        hidePanel();
        answer('');
        if (active) set('transcript', '');
        $('hPrompt').value = '';
        city = region = '';
        clubs = [];
        set('hPlace', '');
        set('target', '');
        $('bag').lastChild.textContent = '';
        $('hTools').querySelector('[data-open="scheduled"]').removeAttribute('data-count');
        cache.clear();
        pendingReports.clear();
        content = null;
        practiceSession++;
        practiceSaving = false;
        savedRounds = [];
        distances.forEach((d) => ($('putt' + d).value = ''));
        $('puttingHistory').replaceChildren();
        $('sRanking').replaceChildren();
        set('puttingMessage', '');
        scorePreview();
        delete reports.instagram;
        delete reports.youtube;
        marketData = weatherData = null;
        socialView();
        prices();
        headlines();
        $('forecast').replaceChildren();
        $('clubs').replaceChildren();
      }
    }
    reflect();
  }
  function resize() {
    active = mode.matches;
    document.body.classList.toggle('desktop', active);
    if (active) {
      $('hLogin').append($('login'));
      $('trusted').nextSibling.textContent = ' Trust this computer for 7 days';
      for (const id of ['memoryPanel', 'buildPanel', 'v3Panel']) $('hBody').append($(id));
    } else {
      for (const [id, marker] of anchors) marker.after($(id));
      $('trusted').nextSibling.textContent = originalTrust;
    }
    clock();
    sync();
  }
  window.jarvisHUD = {
    refreshGolf: loadGolf,
    brief: openFeed,
    tab,
    analytics,
    control,
    narrate,
    newTurn,
    connected,
    enabled: () => signed,
  };
  mode.addEventListener('change', resize);
  new MutationObserver(sync).observe($('dock'), { attributes: true, attributeFilter: ['hidden'] });
  on('sAdvanced', () => {
    $('platform').value = network;
    $('period').value = reportPeriod(span);
    if (reports[network]) displayAnalytics(reports[network]);
    showTab('analytics');
  });
  resize();
  window.mountJarvisGlobe?.($('hGlobe'), activate);
  setInterval(clock, 1000);
  setInterval(
    () => {
      if (!signed || document.hidden) return;
      brief(news);
      brief(index);
      weather();
      queueCount();
    },
    15 * 60 * 1000,
  );
})();
