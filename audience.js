(() => {
  'use strict';
  const endpoint = 'https://mopzucjxlkjjonpbvhft.supabase.co/functions/v1/scarlet-audience';
  const storageKey = 'scarlet-audience-v1';
  const optOut = 'scarlet-no-stats';
  const idle = 30 * 60 * 1000;
  const lifetime = 180 * 86400000;
  const privateMode = navigator.globalPrivacyControl || navigator.doNotTrack === '1';
  let memory;
  let disabled = !!privateMode;
  try { disabled ||= localStorage.getItem(optOut) === 'yes'; } catch {}
  const button = document.querySelector('[data-stats-preference]');
  if (button) {
    button.textContent = privateMode ? 'Off in this browser' : disabled ? 'Allow statistics' : 'Turn off statistics';
    button.disabled = !!privateMode;
    button.addEventListener('click', () => {
      try {
        if (disabled) localStorage.removeItem(optOut);
        else {
          localStorage.setItem(optOut, 'yes');
          localStorage.removeItem(storageKey);
        }
        location.reload();
      } catch { button.textContent = 'Browser storage is unavailable'; }
    });
  }
  if (disabled || !['scarletpoint.com','www.scarletpoint.com'].includes(location.hostname)) return;
  window.addEventListener('storage', event => {
    if (event.key === optOut && event.newValue === 'yes') {
      disabled = true;
      window['ga-disable-G-ZDFC1P40LH'] = true;
    }
  });

  // Keep the existing Google tag on the homepage only, with the same opt-out.
  if (document.querySelector('#film-player')) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-ZDFC1P40LH');
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-ZDFC1P40LH';
    document.head.append(script);
  }
  if (!window.crypto?.randomUUID) return;
  const uuid = () => crypto.randomUUID();
  const send = payload => {
    if (disabled) return Promise.resolve(false);
    return fetch(endpoint, {
      method: 'POST', body: JSON.stringify(payload), credentials: 'omit',
      keepalive: true, referrerPolicy: 'no-referrer', cache: 'no-store'
    }).then(r => r.ok, () => false);
  };

  // Share one visit across pages and tabs. Only a break in activity starts another.
  let lastTouch = -Infinity;
  let sentVisit;
  // Classify on this device. Never send URLs, titles, search queries or a referrer string.
  function entry() {
    const path = location.pathname || '/';
    const pages = new Map([['/','Home'],['/film/','Film'],['/hypothesis/','Hypothesis'],
      ['/blog/','Blog'],['/jailbreaking-christ/','Book'],['/author/','Author']]);
    const landing = pages.get(path) || (path.startsWith('/blog/') ? 'Essay' : 'Other');
    let referral = 'Direct or unknown';
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : '';
      const from = domain => host === domain || host.endsWith('.'+domain);
      const via = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
      if (['chatgpt.com','chatgpt','perplexity','claude.ai'].includes(via) ||
          ['chatgpt.com','chat.openai.com','perplexity.ai','claude.ai','gemini.google.com',
           'copilot.microsoft.com','grok.com'].some(from)) referral = 'AI assistant';
      else if (['google.com','bing.com','duckduckgo.com','search.yahoo.com','ecosia.org',
                'search.brave.com'].some(from) || /^(www[.])?google[.](co[.])?[a-z]{2}$/.test(host)) referral = 'Search';
      else if (host && !from('scarletpoint.com')) referral = 'Other referral';
    } catch {}
    return {landing,referral};
  }
  function visit() {
    if (disabled) return;
    const now = Date.now();
    let state = memory;
    try { state = JSON.parse(localStorage.getItem(storageKey)) || memory; } catch {}
    if (!state?.browser || !(now < state.expires)) state = { browser: uuid(), expires: now + lifetime };
    if (!state.visit || !(now - state.active < idle)) state.visit = uuid();
    if (memory?.visit !== state.visit || now - lastTouch >= 10000) {
      state.active = now;
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
      lastTouch = now;
    }
    memory = state;
    if (sentVisit !== state.visit) {
      const id = state.visit;
      sentVisit = id;
      send({kind:'visit', browser:state.browser, id, ...entry(), watched:0, furthest:0, ended:false})
        .then(ok => { if (!ok && sentVisit === id) sentVisit = undefined; });
    }
    return state.browser;
  }
  const touch = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastTouch >= 10000) visit();
  };
  if (document.visibilityState === 'visible') visit();
  for (const event of ['pageshow','pointerdown','keydown','scroll']) {
    window.addEventListener(event, touch, {passive:true});
  }
  document.addEventListener('visibilitychange', touch);

  const player = document.querySelector('#film-player') || document.querySelector('#watch-player');
  const video = player?.querySelector('video');
  if (!video) return;

  // A play starts only when media actually plays. Keep a union of watched
  // ranges per play so rewinds, buffering and skipped scenes never inflate it.
  let play, anchor, lastSent = 0;
  function mark() {
    anchor = { time:video.currentTime, at:performance.now(), speed:video.playbackRate };
  }
  function sample() {
    if (!play || !anchor || video.seeking) return;
    const start = anchor.time;
    const end = video.currentTime;
    const elapsed = (performance.now() - anchor.at) / 1000;
    const plausible = elapsed * Math.max(anchor.speed,video.playbackRate) + .35;
    mark();
    if (end <= start || end - start > plausible) return;
    const ranges = play.ranges;
    let i = 0, lo = start, hi = end;
    while (i < ranges.length && ranges[i][1] < lo) i++;
    while (i < ranges.length && ranges[i][0] <= hi) {
      const [a,b] = ranges.splice(i,1)[0];
      lo = Math.min(lo,a);
      hi = Math.max(hi,b);
    }
    ranges.splice(i,0,[lo,hi]);
    play.watched = Math.min(920,Math.round(10*ranges.reduce((sum,[a,b]) => sum+b-a,0)));
    play.furthest = Math.min(920,Math.max(play.watched,play.furthest,Math.round(10*end)));
  }
  function checkpoint(ended = false) {
    if (!play || disabled) return;
    const {browser,id,watched,furthest} = play;
    const signature = [watched,furthest,ended].join('/');
    if (signature === play.sent) return;
    play.sent = signature;
    lastSent = performance.now();
    send({kind:'play',browser,id,watched,furthest,ended}).then(ok => {
      if (!ok && play?.id === id && play.sent === signature) play.sent = null;
    });
  }
  function flush() { sample(); checkpoint(); }
  function reset() { flush(); play = anchor = null; }
  video.addEventListener('playing', () => {
    if (disabled || video.ended) return;
    if (!play) {
      play = { browser:visit(), id:uuid(), ranges:[], watched:0, furthest:0 };
      checkpoint();
    }
    mark();
  });
  video.addEventListener('timeupdate', () => {
    if (!play || video.seeking) return;
    sample();
    if (performance.now() - lastSent >= 5000) { touch(); checkpoint(); }
  });
  video.addEventListener('seeking', () => { anchor = null; checkpoint(); });
  video.addEventListener('seeked', () => { if (play && !video.paused) mark(); });
  video.addEventListener('ratechange', sample);
  video.addEventListener('pause', () => { flush(); anchor = null; });
  video.addEventListener('ended', () => { sample(); checkpoint(true); play = anchor = null; });
  video.addEventListener('emptied', reset);
  video.addEventListener('error', reset);
  player.addEventListener('close', reset, true);
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
})();
