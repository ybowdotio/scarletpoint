export const root = 'https://scarletpoint.com';
export const author = {
  '@type':'Person', '@id':root+'/author/#eugene', name:'Eugene L. Ulrich',
  url:root+'/author/', image:root+'/Author%20Profile.webp'
};
export const site = {'@type':'WebSite', '@id':root+'/#site', name:'Scarlet Point', url:root+'/', author};
export const pages = ['/', '/hypothesis/', '/film/', '/blog/', '/jailbreaking-christ/', '/author/'];
export const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

export function meta({path,title,description,image='/film/galaxy.webp',type='WebPage',entity,extra=[]}) {
  const url = root+path;
  const page = {'@type':type, '@id':url+'#page', url, name:title, description,
    isPartOf:{'@id':site['@id']}, inLanguage:'en', mainEntity:entity};
  const graph = {'@context':'https://schema.org', '@graph':[site,page,...extra]};
  const ogType = entity?.['@type']==='BlogPosting' ? 'article' :
    entity?.['@type']==='VideoObject' ? 'video.other' : 'website';
  return `<title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:site_name" content="Scarlet Point">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${root+image}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>`;
}

export const footer = `<footer class="footer-gradient text-center p-6 text-gray-300 mt-12">
    &copy; 2026 Scarlet Point. All rights reserved.
    <details class="mt-3 mx-auto max-w-xl text-sm">
      <summary class="cursor-pointer hover:text-white">Visitor statistics</summary>
      <p class="my-2">We use a random browser ID for up to 180 days to count return visits, film plays and viewing progress. We group visits by starting page and referral source. The homepage also uses Google Analytics. You can turn off both here.</p>
      <button type="button" data-stats-preference class="underline p-2 text-red-200">Statistics preferences</button>
    </details>
  </footer>`;

export function layout(info,body) {
  const nav = [['/hypothesis/','Hypothesis'],['/film/','Film'],['/blog/','Blog'],
    ['/jailbreaking-christ/','Book'],['/author/','Author'],['/#contact','Contact']];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${meta(info)}
  <link rel="icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/favicon-180x180.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="stylesheet" href="/site.css">
  <script defer src="/audience.js"></script>
  ${info.path==='/film/'?'<script defer src="/film/watch.js"></script>':''}
</head>
<body class="inside">
  <header class="mast"><div>
    <a href="/" class="brand">Scarlet Point</a>
    <nav aria-label="Main">${nav.map(([path,name])=>
      `<a href="${path}"${info.path.startsWith(path)?' aria-current="page"':''}>${name}</a>`).join('')}</nav>
  </div></header>
  <main class="reading${info.path==='/film/'?' watch':''}">
    ${body}
  </main>
  ${footer}
</body>
</html>`;
}

export const byline = '<a rel="author" href="/author/">Eugene L. Ulrich</a>';
export const related = `<nav aria-label="Continue exploring" class="links related">
  <a href="/hypothesis/">Read the hypothesis</a><a href="/film/">Watch the film</a>
  <a href="/jailbreaking-christ/">Explore the book</a></nav>`;
export const scripture = (passage, version='KJV') =>
  `<a href="https://www.biblegateway.com/passage/?search=${encodeURIComponent(passage)}&amp;version=${encodeURIComponent(version)}">${esc(passage)} (${esc(version)})</a>`;
export const physics = `<a href="https://home.cern/science/physics/origins-brout-englert-higgs-mechanism/">CERN’s account of the Higgs mechanism</a>`;
