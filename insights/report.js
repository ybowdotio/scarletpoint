(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const endpoint = 'https://mopzucjxlkjjonpbvhft.supabase.co/functions/v1/scarlet-audience';
  const fmt = n => (n || 0).toLocaleString('en-US');
  const pct = (n,total) => total ? Math.round(100*n/total)+'%' : '—';
  const clock = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  let key = location.hash.slice(1);
  if (location.hash) history.replaceState(null,'',location.pathname);
  function node(tag,text,cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function card(data,film) {
    const box = node('section');
    const lead = node('div',null,'lead');
    lead.append(node('strong',fmt(data.total)),node('span',film?'Total plays':'Total visits'));
    const labels = film ? ['Unique viewers','Repeat plays','Repeat viewers'] :
      ['Unique visitors','Repeat visits','Returning visitors'];
    const stats = node('dl');
    [data.unique_count,data.repeats,data.returning_count].forEach((value,i) => {
      const pair = node('div');
      pair.append(node('dt',labels[i]),node('dd',fmt(value)));
      stats.append(pair);
    });
    box.append(node('div',film?'Scarlet Point film':'Website','eyebrow'),lead,stats);
    return box;
  }
  function table(id,head,rows,empty) {
    const t = node('table');
    const header = t.createTHead().insertRow();
    head.forEach(name => header.append(node('th',name)));
    const body = t.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      values.forEach(value => row.append(node('td',value,value==='Finished'?'done':'')));
    }
    get(id).replaceChildren(rows.length ? t : node('p',empty));
  }
  function render({visit,play,film,recent,daily,entries=[]}) {
    const total = play?.total || 0;
    get('totals').replaceChildren(card(visit || {},false),card(play || {},true));
    get('depth').textContent = total ? film.average_seconds+'s watched per play on average · '+pct(film.average_seconds,92)+' of the film' : 'Viewing depth will appear after the first play.';
    get('coverage').replaceChildren();
    for (const [label,n] of [['25%',film.quarter],['50%',film.half],['75%',film.three_quarters],['90%',film.ninety],['Finished',film.finishes]]) {
      const bar = node('div',null,'bar');
      const meter = node('meter');
      meter.max = total || 1;
      meter.value = n;
      meter.setAttribute('aria-label',label+' of film watched');
      bar.append(node('div',label),meter,node('b',fmt(n)),node('span',pct(n,total)));
      get('coverage').append(bar);
    }
    table('entries',['Starting page','Source','Visits'],entries.map(e=>[e.landing,e.referral,fmt(e.visits)]),'No referral data for this period.');
    table('recent',['Started','Play','Watched','Furthest'],recent.map(r=>[
      r.moment,r.repeated?'Repeat':'First',r.finished?'Finished':clock(r.watched/10)+' · '+pct(r.watched,920),clock(r.furthest/10)
    ]),'No plays in this period.');
    table('daily',['Date','Visits','Plays'],daily.map(d=>[d.day,fmt(d.visits),fmt(d.plays)]),'No activity in this period.');
    get('updated').textContent = 'Updated '+new Date().toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' CT';
  }
  let seq = 0;
  function lock() {
    ++seq;
    key = '';
    get('key').value = '';
    get('dashboard').hidden = get('lock').hidden = true;
    get('access').hidden = false;
    get('status').textContent = '';
    for (const id of ['totals','updated','coverage','depth','daily','recent']) get(id).replaceChildren();
  }
  async function load() {
    const current = ++seq;
    get('status').textContent = 'Loading report…';
    get('dashboard').hidden = true;
    try {
      const result = await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',
        body:JSON.stringify({kind:'report',key,days:Number(get('range').value)})});
      if (current !== seq) return;
      if (result.status===403) {
        lock();
        get('status').textContent='Check your report key and try again.';
        return;
      }
      if (!result.ok) throw new Error();
      const report = await result.json();
      if (current !== seq) return;
      render(report);
      get('status').textContent = '';
      get('access').hidden = true;
      get('dashboard').hidden = get('lock').hidden = false;
    } catch {
      if (current !== seq) return;
      get('status').textContent = 'Couldn’t load the report. ';
      const retry = node('button','Retry');
      retry.onclick = load;
      get('status').append(retry);
    }
  }
  get('access').onsubmit = e => {e.preventDefault();key=get('key').value.trim();get('key').value='';load();};
  get('range').onchange = load;
  get('refresh').onclick = load;
  get('lock').onclick = lock;
  window.addEventListener('pagehide',lock);
  if (key) { get('access').hidden = true; load(); }
})();
