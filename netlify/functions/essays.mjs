import {marked} from 'marked';
import sanitize from 'sanitize-html';
import {SUPABASE_URL, SUPABASE_ANON_KEY} from '../../site/public-blog.mjs';
import {root, pages, esc, layout, author, byline, related, scripture, physics} from '../../site/layout.mjs';

export const config = {path:['/blog', '/blog/*', '/blog.html', '/sitemap.xml']};
const validSlug = value => typeof value==='string' && /^[a-z0-9][a-z0-9_-]{0,159}$/i.test(value);
const pathFor = slug => '/blog/'+slug+'/';
const notes = new Map([
  ['the-cosmic-lamb', {
    description:'How does “slain from the foundation of the world” relate to creation? Eugene L. Ulrich reads Revelation 13:8 alongside Colossians 1.',
    heading:'When was the Lamb slain?',
    text:`<p>The King James rendering connects “from the foundation of the world” with the Lamb slain. The NET translation connects the phrase with the writing of names in the book of life. Compare ${scripture('Revelation 13:8','KJV;NET')} with ${scripture('Revelation 17:8')}.</p>
    <p>That difference matters. A plan made before creation and a sacrifice that constitutes creation are different claims. Read ${scripture('Colossians 1:16-17')} alongside the essay. Where it speaks of a metaphor, Ulrich goes on to identify the two events as one. That further step is his <a href="/hypothesis/#creation">interpretation</a>.</p>`
  }],
  ['the-altar-of-creation', {
    description:'What is broken symmetry? Read Eugene L. Ulrich’s reflection on creation, the Higgs mechanism and the meaning of sacrifice.',
    heading:'What does the physics describe?',
    text:`<p>Consider one example. As the early universe cooled, the Higgs field took on a nonzero value. The W and Z bosons acquired mass while the photon remained massless. See ${physics}.</p>
    <p>The essay’s picture of a single original symmetry goes further than this result. The <a href="https://home.cern/science/physics/standard-model/">Standard Model</a> describes three fundamental interactions and leaves gravity outside its scope. The identification of broken symmetry with Christ’s sacrifice is <a href="/hypothesis/#physics">Ulrich’s hypothesis</a>.</p>`
  }]
]);

// Only request fields already available to anonymous readers. Keep the CMS as
// the source of publication status, including edits and removals between deploys.
async function load(slug) {
  const data = [];
  for (let offset=0; ; offset+=100) {
    const url = new URL('/rest/v1/blog_posts',SUPABASE_URL);
    url.searchParams.set('select','slug,title,author,created_at,preview_text'+(slug?',content':''));
    url.searchParams.set('order','created_at.desc,slug.asc');
    if (slug) url.searchParams.set('slug','eq.'+slug);
    url.searchParams.set('limit',slug?'1':'100');
    url.searchParams.set('offset',String(offset));
    const response = await fetch(url,{headers:{apikey:SUPABASE_ANON_KEY},signal:AbortSignal.timeout(6000)});
    if (!response.ok) throw new Error('Blog unavailable');
    const rows = await response.json();
    data.push(...rows.filter(post=>validSlug(post.slug)));
    if (slug || rows.length<100) return data;
  }
}

const writer = post => !post.author || ['Eugene L. Ulrich','Eugene Ulrich'].includes(post.author)
  ? author : {'@type':'Person',name:post.author};
const date = post => new Date(post.created_at).toLocaleDateString('en-US',
  {timeZone:'America/Chicago',month:'long',year:'numeric',day:'numeric'});
function index(posts) {
  return layout({path:'/blog/',title:'Essays on Christ, creation and physics | Scarlet Point',
    description:'Read reflections on the cosmic Lamb, broken symmetry and creation as an act of sacrifice by Eugene L. Ulrich.',type:'CollectionPage'},
    `<p class="kicker">Scarlet Point blog</p><h1>Essays on Christ and creation</h1>
    <p class="opening">What if the universe itself is the sacrifice?</p>${posts.map(post=>`
    <a class="post" href="${pathFor(post.slug)}">
      <h2>${esc(post.title)}</h2>
      <p class="credit">${esc(writer(post).name)} · ${date(post)}</p>
      <p>${esc(post.preview_text||'')}</p>
      <strong>Read essay →</strong>
    </a>`).join('') || '<p>No essays have been published yet.</p>'}${related}`);
}

function article(post) {
  const note = notes.get(post.slug);
  const path = pathFor(post.slug);
  const description = note?.description || post.preview_text || post.title+' by '+writer(post).name;
  const entity = {'@type':'BlogPosting',headline:post.title,description,author:writer(post),
    datePublished:post.created_at,mainEntityOfPage:root+path,url:root+path};
  const body = sanitize(marked.parse(post.content||''),{
    allowedTags:[...sanitize.defaults.allowedTags,'img'],
    allowedAttributes:{a:['href','title'],img:['src','alt','width','height']},
    allowedSchemes:['http','https','mailto'],allowProtocolRelative:false,
    transformTags:{h1:'h2'}
  });
  return layout({path,title:post.title+' | Scarlet Point',description,entity},`
    <article><p class="kicker"><a href="/blog/">Essays</a></p>
    <h1>${esc(post.title)}</h1>
    <p class="credit">By ${writer(post)===author?byline:esc(post.author)} · <time datetime="${esc(post.created_at)}">${date(post)}</time></p>
    ${body}</article>
    ${note?`<aside class="aside"><p class="kicker">Reading note</p><h2>${note.heading}</h2>${note.text}</aside>`:''}
    ${related}`);
}

function sitemap(posts) {
  const paths = new Set([...pages,...posts.map(p=>pathFor(p.slug))]);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(paths,path=>`  <url><loc>${root+path}</loc></url>`).join('\n')}
</urlset>`;
}

export default async function handle(req) {
  const url = new URL(req.url);
  const headers = new Headers({'content-type':'text/html; charset=utf-8','cache-control':'public,max-age=0,must-revalidate'});
  if (url.origin!==root) headers.set('X-Robots-Tag','noindex, nofollow');
  const reply = (body,status=200) => {
    if (status===200) headers.set('Netlify-CDN-Cache-Control','public,s-maxage=180,stale-while-revalidate=60');
    else headers.set('cache-control','no-store');
    return new Response(req.method==='HEAD'?null:body,{headers,status});
  };
  if (!['GET','HEAD'].includes(req.method)) return reply('',405);
  const error = status => reply(layout({path:'/blog/',title:'Scarlet Point | Essays',description:'Scarlet Point essays'},
    `<h1>${status===404?'Essay not found':'Essays temporarily unavailable'}</h1>
    <p><a href="/blog/">Browse the essays</a> or <a href="/">return home</a>.</p>`),status);
  const old = ['/blog','/blog/','/blog.html'].includes(url.pathname);
  const xml = url.pathname==='/sitemap.xml';
  const slug = old ? url.searchParams.get('slug') : /^\/blog\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (!xml && ((!old && !slug) || (slug!=null && !validSlug(slug)))) return error(404);
  try {
    const posts = await load(slug);
    if (xml) {
      headers.set('content-type','application/xml; charset=utf-8');
      return reply(sitemap(posts));
    }
    if (slug && !posts.length) return error(404);
    if ((old && slug) || url.pathname==='/blog.html') {
      return Response.redirect(new URL(slug?pathFor(slug):'/blog/',url.origin),301);
    }
    return reply(slug ? article(posts[0]) : index(posts));
  } catch {
    return error(503);
  }
}
