import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import handle from '../netlify/functions/essays.mjs';
import {root, pages} from '../site/layout.mjs';

const fixtures = ['the-cosmic-lamb','the-altar-of-creation'].map((slug,i)=>({
  title:i?'The Altar of Creation':'The Cosmic Lamb',slug,author:'Eugene Ulrich',
  created_at:'2025-07-11T15:00:00Z',preview_text:'One <two> & three',content:'# Title\n\nThis **essay** has text.'
}));
const preview = 'https://deploy-preview-123--scarletpoint.netlify.app';
function useFeed(t,posts=fixtures) {
  t.mock.method(globalThis,'fetch',async url=>{
    const slug = url.searchParams.get('slug');
    return Response.json(slug?posts.filter(p=>slug==='eq.'+p.slug):posts);
  });
}
const get = (path,base=preview) => handle(new Request(base+path));
function checkPage(html,path) {
  assert.equal(html.match(/<h1\b/g)?.length,1);
  assert.ok(html.includes('rel="canonical" href="'+root+path+'"'));
  assert.match(html,/property="og:image"/);
  assert.match(html,/name="description"/);
  assert.match(html,/data-stats-preference/);
  assert.doesNotMatch(html,/cdn.tailwindcss.com|Loading post|videos\.html/);
  return JSON.parse(html.match(/application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'][1];
}
test('static pages, homepage editing boundaries and dedicated film page',()=>{
  for(const path of pages.filter(x=>x!=='/blog/')){
    const html = readFileSync('dist'+path+'index.html','utf8');
    const data = checkPage(html,path);
    if (path==='/'){
      assert.doesNotMatch(html,/transcript/i);
      assert.match(html,/data-watch-film/);
      for(const {slug} of fixtures) assert.ok(html.includes('/blog/'+slug+'/'));
    }
    if (path==='/film/'){
      assert.match(html,/id="transcript"/);
      assert.match(html,/Five scars remain/);
      assert.match(html,/<video controls playsinline preload="none" poster=/);
      assert.match(html,/<source src="\/film\/scarlet-point.mp4"/);
      assert.equal(data.mainEntity.duration,'PT1M32S');
      for(const clip of data.mainEntity.hasPart) assert.ok(html.includes('href="?t='+clip.startOffset+'"'));
    }
  }
  for(const privatePath of ['.git','site','tests','package.json','supabase','netlify']) assert.ok(!existsSync('dist/'+privatePath));
});
test('index, sitemap and complete articles rendered without client JavaScript',async t=>{
  useFeed(t);
  const listing = await get('/blog/');
  assert.match(listing.headers.get('X-Robots-Tag'),/noindex/);
  const html=await listing.text();
  checkPage(html,'/blog/');
  const map=await (await get('/sitemap.xml')).text();
  for (const path of pages) assert.ok(map.includes(root+path+'</loc>'));
  assert.doesNotMatch(map,/insights|admin|netlify\.app/);
  for (const post of fixtures) {
    const path='/blog/'+post.slug+'/';
    assert.ok(html.includes(path) && map.includes(root+path));
    const r=await get(path,root);
    assert.equal(r.status,200);
    assert.equal(r.headers.has('X-Robots-Tag'),false);
    const article=await r.text();
    assert.match(article,/This <strong>essay/);
    assert.equal(checkPage(article,path).mainEntity.headline,post.title);
  }
});
test('old article links redirect, unknown slugs return real errors',async t=>{
  useFeed(t);
  for(const path of ['/blog','/blog.html','/blog/']){
    const r=await get(path+'?slug=the-cosmic-lamb');
    assert.equal(r.status,301);
    assert.equal(r.headers.get('location'),preview+'/blog/the-cosmic-lamb/');
    assert.equal((await get(path+'?slug=missing')).status,404);
  }
  for(const path of ['/blog/not-found/','/blog/?slug=','/blog/a/b'])assert.equal((await get(path)).status,404);
});
test('untrusted titles, Markdown and slugs stay out of executable markup',async t=>{
  useFeed(t,[{...fixtures[0],title:'</script><script>bad()</script>',
    content:'<script>unsafe()</script><img src="javascript:bad" onerror="oops()">\n[link](javascript:bad)'},{slug:'unsafe?x'}]);
  const html=await (await get('/blog/the-cosmic-lamb/')).text();
  checkPage(html,'/blog/the-cosmic-lamb/');
  assert.doesNotMatch(html,/<script>|<img[^>]+onerror=|href="javascript:/i);
  assert.match(html,/&lt;script&gt;unsafe/);
  assert.doesNotMatch(await (await get('/sitemap.xml')).text(),/unsafe/);
});
test('a feed outage is temporary, never a false empty result',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:502}));
  for(const path of ['/blog/','/blog/the-cosmic-lamb/','/sitemap.xml']) assert.equal((await get(path)).status,503);
});
