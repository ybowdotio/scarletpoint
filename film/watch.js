(() => {
  const video = document.querySelector('#watch-player video');
  const fullscreen = document.querySelector('#fullscreen');
  const share = document.querySelector('#share');
  const notice = document.querySelector('#notice');

  if (matchMedia('(max-width:600px) and (orientation:portrait)').matches) {
    video.poster = '/film/poster-portrait.webp';
  }

  function seek() {
    const raw = new URL(location.href).searchParams.get('t');
    const time = Number(raw);
    if (!Number.isFinite(time) || time < 0 || time >= 92) return;
    if (!video.readyState) video.preload = 'metadata';
    video.currentTime = time;
  }
  if (new URL(location.href).searchParams.has('t')) seek();
  window.addEventListener('popstate',seek);
  for (const chapter of document.querySelectorAll('[data-start]')) {
    chapter.addEventListener('click', event => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState(null,'',chapter.href);
      seek();
      video.scrollIntoView({block:'center'});
      video.play().catch(() => video.focus());
    });
  }

  fullscreen.hidden = !(document.fullscreenEnabled || video.webkitEnterFullscreen);
  fullscreen.addEventListener('click',() => {
    video.play().catch(() => video.focus());
    if (document.fullscreenEnabled && video.requestFullscreen) {
      video.requestFullscreen().catch(() => {notice.textContent='Use the full-screen control in the player.';});
    } else if (video.webkitEnterFullscreen) {
      if (video.readyState) video.webkitEnterFullscreen();
      else video.addEventListener('loadedmetadata',() => video.webkitEnterFullscreen(),{once:true});
    }
  });

  share.hidden = !(navigator.share || navigator.clipboard?.writeText);
  share.addEventListener('click',async () => {
    const url = new URL('/film/',location.origin);
    const t = new URL(location.href).searchParams.get('t');
    if (t && Number(t) >= 0 && Number(t) < 92) url.searchParams.set('t',Number(t));
    try {
      if (navigator.share) await navigator.share({title:document.title,url:url.href});
      else {
        await navigator.clipboard.writeText(url.href);
        notice.textContent = 'Film link copied.';
      }
    } catch (err) {
      if (err.name !== 'AbortError') notice.textContent = url.href;
    }
  });
})();
