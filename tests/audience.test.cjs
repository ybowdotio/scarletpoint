const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {randomUUID}=require('node:crypto');
const code=readFileSync(require.resolve('../audience.js'),'utf8');
function page({storage=new Map(),clock={ms:4000},opt={},host='scarletpoint.com',visible=true,pathname='/',referrer='',search='',watch=false}={}){
  const window=new EventTarget(),document=new EventTarget(),video=new EventTarget(),player=new EventTarget();
  const events=[];
  Object.assign(video,{currentTime:0,playbackRate:1,paused:false});
  document.querySelector=q=>q===(watch?'#watch-player':'#film-player')?player:null;
  document.referrer=referrer;
  document.createElement=()=>({});
  document.head={append(){}};
  document.visibilityState=visible?'visible':'hidden';
  player.querySelector=()=>video;
  window.crypto={randomUUID};
  const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const fetch=(url,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.deepEqual(Object.keys(body).sort(),body.kind==='visit' ?
      ['browser','ended','furthest','id','kind','landing','referral','watched'] :
      ['browser','ended','furthest','id','kind','watched']);
    events.push(body);
    return Promise.resolve({ok:true});
  };
  vm.runInNewContext(code,{window,document,navigator:opt,localStorage,URL,URLSearchParams,location:{hostname:host,pathname,search},
    Date:class extends Date {static now(){return clock.ms}},performance:{now:()=>clock.ms},fetch,crypto:window.crypto});
  function emit(type,target=video){target.dispatchEvent(new Event(type))}
  function advance(to){clock.ms+=1000*Math.abs(to-video.currentTime);video.currentTime=to;emit('timeupdate')}
  function seek(to){video.seeking=true;video.currentTime=to;emit('seeking');video.seeking=false;emit('seeked')}
  return {events,advance,emit,seek,player,window,document,video,clock};
}
test('reloads and tabs share a visit, 30 minutes idle starts a repeat and IDs expire',()=>{
  const storage=new Map(),clock={ms:1000};
  const load=()=>page({storage,clock}).events[0];
  const a=load();
  clock.ms+=60000;
  assert.deepEqual(load(),a);
  clock.ms+=1800001;
  const b=load();
  assert.equal(b.browser,a.browser);assert.notEqual(b.id,a.id);
  clock.ms+=181*86400000;
  assert.notEqual(load().browser,a.browser);
});
test('clicks and failures are not plays, pause/resume stays in one play',()=>{
  const p=page();
  p.emit('play');p.emit('error');assert.equal(p.events.length,1);
  p.emit('playing');p.advance(12);p.emit('pause');p.emit('playing');p.advance(23);
  p.emit('close',p.player);
  assert.equal(new Set(p.events.slice(1).map(e=>e.id)).size,1);
  assert.equal(p.events.at(-1).watched,230);
});
test('seeking, rewinding and duplicated final events do not inflate coverage',()=>{
  const p=page();p.emit('playing');p.advance(12);p.seek(2);p.advance(17);
  p.seek(84);p.advance(92);p.emit('ended');p.emit('ended');
  assert.equal(p.events.at(-1).watched,250);
  assert.equal(p.events.at(-1).furthest,920);
  const last=p.events.at(-1);
  p.seek(0);p.emit('playing');p.advance(92);p.emit('ended');
  assert.notEqual(p.events.at(-1).id,last.id);assert.equal(p.events.at(-1).watched,920);
  assert.equal(p.events.filter(e=>e.ended).length,2);
});
test('short play is flushed on page departure and reopening starts a replay',()=>{
  const p=page();p.emit('playing');p.advance(2.7);p.emit('pagehide',p.window);
  const a=p.events.at(-1);
  assert.equal(a.watched,27);
  p.emit('close',p.player);p.seek(0);p.emit('playing');
  assert.notEqual(p.events.at(-1).id,a.id);
});
test('background pages wait for visibility, private settings and previews skip reporting',()=>{
  const p=page({visible:false});assert.equal(p.events.length,0);
  p.document.visibilityState='visible';p.emit('visibilitychange',p.document);assert.equal(p.events.length,1);
  for(const cfg of [{storage:new Map([['scarlet-no-stats','yes']])},{opt:{globalPrivacyControl:true}},{opt:{doNotTrack:'1'}},{host:'localhost'}]){
    const s=page(cfg);s.emit('playing');s.advance(91);assert.equal(s.events.length,0);
  }
});

test('entry attribution keeps categories only, including dedicated film playback',()=>{
  const p=page({watch:true,pathname:'/film/',referrer:'https://chatgpt.com/c/private'});
  assert.equal(p.events[0].landing,'Film');
  assert.equal(p.events[0].referral,'AI assistant');
  p.emit('playing');p.advance(4);p.emit('pause');
  assert.equal(p.events.at(-1).watched,40);
  assert.equal(page({pathname:'/blog/an-essay/',referrer:'https://www.google.com/search?q=private'}).events[0].landing,'Essay');
  assert.equal(page({referrer:'https://www.google.com/search?q=private'}).events[0].referral,'Search');
  assert.equal(page({search:'?utm_source=chatgpt.com&token=private'}).events[0].referral,'AI assistant');
  assert.equal(page({referrer:'https://notchatgpt.com/'}).events[0].referral,'Other referral');
  assert.equal(page().events[0].referral,'Direct or unknown');
  assert.ok(!JSON.stringify(p.events).includes('private'));
});
