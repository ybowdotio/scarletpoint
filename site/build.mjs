import {readFileSync, readdirSync, mkdirSync, cpSync, writeFileSync, rmSync} from 'node:fs';
import {meta,root,footer} from './layout.mjs';
import {staticPages} from './pages.mjs';

const production = process.env.CONTEXT === 'production';
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist');
const assets = readdirSync('.').filter(name => /\.(png|webp|ico|m4a)$/.test(name));
for (const source of [...assets, 'site.webmanifest','JBC_Analysis_WCS.pdf','film','admin','insights','audience.js','_redirects']) {
  cpSync(source,'dist/'+source,{recursive:true});
}
const headers = readFileSync('_headers','utf8');
writeFileSync('dist/_headers', headers + (production ? '' : '\n/*\n  X-Robots-Tag: noindex, nofollow\n'));
writeFileSync('dist/robots.txt', production ?
  `User-agent: *\nAllow: /\nSitemap: ${root}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');

// Keep the editable markup in index.html for the local homepage editor.
const home = readFileSync('index.html','utf8');
const homeInfo = {path:'/',title:'Scarlet Point | Christ’s Broken Body and Broken Symmetry',
  description:'Explore Eugene L. Ulrich’s hypothesis that the universe is the broken body of Christ, from the Dawn of Creation to the Final Resurrection.'};
writeFileSync('dist/index.html', home.replace('<!-- page metadata -->',meta(homeInfo))
  .replace('<!-- statistics footer -->',footer));
for(const [url,html] of staticPages(home,readFileSync('site/transcript.html','utf8'))) {
  mkdirSync('dist'+url,{recursive:true});
  writeFileSync('dist'+url+'index.html',html);
}
