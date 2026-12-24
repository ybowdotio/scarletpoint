import {root, author, layout, byline, related, physics, scripture} from './layout.mjs';

const chapters = [[0,'Alpha and Omega'],[12,'Dawn of Creation'],[27,'Calvary'],
  [41,'Final Resurrection'],[68,'Carried by Christ'],[75,'Into the Father']];
const film = {
  path:'/film/', title:'Scarlet Point | Dawn of Creation to Final Resurrection',
  description:'Watch Eugene L. Ulrich’s 92-second film about the universe as Christ’s broken body, the meaning of Calvary and the healing of creation.'
};
const video = {
  '@type':'VideoObject','@id':root+'/film/#video',name:film.title,description:film.description,
  creator:author,uploadDate:'2026-12-23',duration:'PT1M32S',inLanguage:'en',
  thumbnailUrl:root+'/film/poster.webp',contentUrl:root+'/film/scarlet-point.mp4',
  hasPart:chapters.map(([startOffset,name],i)=>({
    '@type':'Clip',name,startOffset,endOffset:chapters[i+1]?.[0] ?? 92,url:root+'/film/?t='+startOffset
  }))
};
function watch(transcript) {
  return layout({...film,image:'/film/poster.webp',entity:video},`
    <header><p class="kicker">A film by ${byline} &nbsp; · &nbsp; 1:32</p>
      <h1>Dawn of Creation to Final Resurrection</h1></header>
    <div id="watch-player">
      <video controls playsinline preload="none" poster="/film/poster.webp" aria-label="Scarlet Point film">
        <source media="(max-width:600px) and (orientation:portrait)" src="/film/scarlet-point-portrait.mp4" type="video/mp4">
        <source src="/film/scarlet-point.mp4" type="video/mp4">
        <a href="/film/scarlet-point.mp4">Open the film</a>
      </video>
      <div class="tools">
        <button class="cta" type="button" id="fullscreen" hidden>Play full screen</button>
        <a href="#transcript">Transcript</a>
        <button type="button" id="share" hidden>Share film</button>
        <a href="/film/scarlet-point.mp4" download>Download MP4</a>
      </div>
      <div role="status" id="notice" class="credit text-center"></div>
    </div>
    <nav aria-label="Film chapters" class="chapters mt-3">
      ${chapters.map(([n,name])=>`<a href="?t=${n}" data-start="${n}">${Math.floor(n/60)}:${String(n%60).padStart(2,'0')} ${name}</a>`).join('')}
    </nav>
    <div class="script">
      <p class="opening">What if the beginning of creation and the Final Resurrection were the two ends of the same wound?</p>
      <p>In Eugene L. Ulrich’s <a href="/hypothesis/">Scarlet Point hypothesis</a>, the white thread turns scarlet as the first symmetry breaks. At Calvary the world sees whose body has sustained it all along. Follow the gold point marked “You” as the wound closes.</p>
      <h2 id="transcript" tabindex="-1">Film transcript</h2>
      ${transcript}
      <h2>Why five scars?</h2>
      <p>The wound closes. The five fine lines recall His hands, His feet and His side. The risen Son carries you within Him as He returns to the Father. Read ${scripture('John 20:24-29')}, ${scripture('Colossians 3:3')} and ${scripture('Romans 8:19-21')}.</p>
      <div class="links"><a href="/hypothesis/">Read the argument</a><a href="/blog/the-cosmic-lamb/">The Cosmic Lamb</a></div>
    </div>`);
}

function hypothesis() {
  const title = 'The Scarlet Point hypothesis | Christ and broken symmetry';
  const description = 'Why Eugene L. Ulrich identifies the breaking of symmetry at creation with the breaking of Christ’s body, and what he believes the Final Resurrection heals.';
  return layout({path:'/hypothesis/',title,description,
    entity:{'@type':'Article',headline:'Is the universe the broken body of Christ?',author,description}},`
    <article><p class="kicker">The Scarlet Point hypothesis</p>
    <h1>Is the universe the broken body of Christ?</h1>
    <p class="credit">The argument of ${byline} in <a href="/jailbreaking-christ/">Jailbreaking Christ</a></p>
    <p class="opening">If Christ holds all things together, what held the wood of the cross together? What held the iron in the nails, or gave strength to the hands that drove them?</p>
    <p>Scarlet Point begins with an unsettling answer. The One being crucified was sustaining the very people and materials involved in His crucifixion.</p>
    <h2 id="creation">What broke at the Dawn of Creation?</h2>
    <p>Ulrich proposes that the successive breaks in symmetry that made the physics of our world possible <em>were</em> the breaking of the Son’s body. He means that the two accounts describe one reality. In this view, every breath we draw depends on a sacrifice that reaches all the way back to the beginning.</p>
    <p>The King James wording of ${scripture('Revelation 13:8')} calls Christ the Lamb slain from the foundation of the world. ${scripture('Colossians 1:16-17')} speaks of all things being created by Him and held together in Him. <a href="/blog/the-cosmic-lamb/">The Cosmic Lamb</a> looks at a different way to read the first passage.</p>
    <h2 id="calvary">What did Calvary disclose?</h2>
    <p>Imagine the bread in Christ’s hands at the Last Supper. The wheat came from the soil, drank the rain and grew in the light of the sun. How far does “this is my body” reach? Ulrich takes the question all the way to the matter of which the bread itself is made.</p>
    <p>In this reading, Christ gives His life to rescue a fallen world that has forgotten its beginning. At Calvary the world can finally see the cost of the life it has received from Him all along. See ${scripture('1 Corinthians 11:23-26')}.</p>
    <h2 id="resurrection">What happens when His body heals?</h2>
    <p>The <a href="/film/?t=41">Final Resurrection</a> completes the argument. Ulrich proposes that the material order sustained by the open wound passes away as Christ’s body heals. Those who abide in Him remain in the risen Son as He returns to the Father. The final image in the film is a whole body bearing five scars.</p>
    <p>Read ${scripture('Ephesians 1:10')}, ${scripture('Romans 8:19-21')} and ${scripture('John 14:20')} alongside the closing sequence.</p>
    <h2 id="physics">What can physics establish?</h2>
    <p>${physics} describes how the W and Z bosons acquire mass. Identifying a physical process with Christ’s self-giving is Ulrich’s theological claim. The measurements alone cannot tell us whose body, if anyone’s, the universe is.</p>
    <p>A scientific test would require a distinct prediction that could fail. What would come out differently if the proposed identity were false? Scarlet Point has yet to establish such a prediction. The scriptural interpretation and the physical evidence each deserve examination on their own terms.</p>
    <div class="links related"><a href="/blog/the-altar-of-creation/">The Altar of Creation</a><a href="/film/">Watch the film</a><a href="/#analysis">AI critique and audio</a></div>
    </article>`);
}

const bookTitle = 'Jailbreaking Christ: Unlocking Christ From His Chapter &amp; Verse Prison';
function book(home) {
  const description = 'Eugene L. Ulrich’s book about Christ, the cosmos and the meaning of broken symmetry. Read an excerpt, find the book and explore the Scarlet Point hypothesis.';
  const cover = home.match(/id="book-blurb"[\s\S]*?<p>([\s\S]*?)<\/p>/)[1];
  const image = '/beautiful-way-reality-red-900.webp';
  return layout({path:'/jailbreaking-christ/',title:'Jailbreaking Christ by Eugene L. Ulrich | Scarlet Point',description,image,
    entity:{'@type':'Book','@id':root+'/jailbreaking-christ/#book',author,name:bookTitle.replace('&amp;','&'),
      image:root+image,inLanguage:'en',workExample:[
        {'@type':'Book',bookFormat:'https://schema.org/Paperback',isbn:'9798889260189'},
        {'@type':'Book',bookFormat:'https://schema.org/Hardcover',isbn:'9798885043724'}]}},`
    <p class="kicker">The book behind Scarlet Point</p>
    <h1>Jailbreaking Christ</h1>
    <p class="opening">Unlocking Christ From His Chapter &amp; Verse Prison</p>
    <p class="credit">By ${byline}</p>
    <img class="book" src="${image}" width="900" height="900" alt="Eugene at the telescope and the cover of Jailbreaking Christ">
    <p>What do light, gravity and the crucifixion of Christ have to do with one another? These three questions followed Eugene L. Ulrich from childhood into a lifetime of looking through telescopes and reading Scripture.</p>
    <p>In <em>Jailbreaking Christ</em>, he asks whether the universe itself could be the broken body of the Son. <a href="/hypothesis/">Read the argument</a> or <a href="/film/">watch the 92-second film</a>.</p>
    <a class="cta" href="https://a.co/d/1CPK3PJ">View the book on Amazon ↗</a>
    <h2 class="clear-both">From the back cover</h2>
    <blockquote>${cover}</blockquote>
    <p>This passage sets out Ulrich’s proposal. <a href="/blog/the-altar-of-creation/">The Altar of Creation</a> explores what the Standard Model describes and where the proposal goes further.</p>
    <h2>Print editions</h2>
    <p><a href="https://www.booktopia.com.au/jailbreaking-christ-eugene-l-ulrich/book/9798889260189.html">Paperback</a> · ISBN 9798889260189<br>
    <a href="https://politics-prose.com/book/9798885043724">Hardcover</a> · ISBN 9798885043724</p>
    <div class="links related"><a href="/#reviews">Reader reviews</a><a href="/#analysis">AI critique and audio</a><a href="/author/">About Eugene</a></div>`);
}

function biography(home) {
  const bio = home.match(/<section id="author"[^>]*>([\s\S]*?)<\/section>/)[1];
  const paragraphs = [...bio.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m=>m[0]);
  return layout({path:'/author/',title:'Eugene L. Ulrich | Author of Jailbreaking Christ',
    type:'ProfilePage',entity:author,image:'/Author%20Profile.webp',
    description:'Meet Eugene L. Ulrich, amateur telescope maker and astronomer, author of Jailbreaking Christ and originator of the Scarlet Point hypothesis.'},`
    <p class="kicker">About the author</p>
    <h1>Eugene L. Ulrich</h1>
    <img class="portrait" src="/Author%20Profile.webp" alt="Eugene L. Ulrich" width="400" height="400">
    <p class="opening">A telescope maker’s question about the light of a star became a question about the One who sustains it.</p>
    ${paragraphs.join('\n')}
    <h2>From the telescope to the book</h2>
    <p>His lifelong interests in light, gravity and the crucifixion meet in <a href="/jailbreaking-christ/">Jailbreaking Christ</a>. In the <a href="/hypothesis/">Scarlet Point hypothesis</a>, Ulrich asks whether the broken symmetries of creation and the broken body of the Son describe the very same event.</p>
    <div class="links related"><a href="/blog/">Read Eugene’s essays</a><a href="/film/">Watch Scarlet Point</a><a href="/#contact">Contact Eugene</a></div>`);
}

export function staticPages(home,transcript) {
  return new Map([['/hypothesis/',hypothesis()],['/film/',watch(transcript)],
    ['/author/',biography(home)],['/jailbreaking-christ/',book(home)]]);
}
