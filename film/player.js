(() => {
  const player = document.querySelector('#film-player');
  const video = player.querySelector('video');
  const error = player.querySelector('.film-error');
  const close = player.querySelector('button');

  // The links still play the MP4 directly in older browsers and without JS.
  if (!player.showModal || !video.canPlayType('video/mp4')) return;

  function watch(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const portrait = window.matchMedia('(orientation: portrait)').matches;
    const src = portrait ? '/film/scarlet-point-portrait.mp4' : event.currentTarget.href;
    document.querySelector('audio')?.pause();
    error.hidden = true;
    error.querySelector('a').href = src;
    player.showModal();
    // Keep play and fullscreen in the same user gesture. Without playsinline,
    // iPhone can use its own native fullscreen player.
    video.src = src;
    video.play().catch(() => {
      // If playback needs another tap, leave native controls available.
      if (player.open && !video.error) video.focus();
    });
    if (document.fullscreenEnabled && video.requestFullscreen) {
      video.requestFullscreen().catch(() => {
        // The full-window dialog remains usable even if fullscreen is denied.
      });
    }
  }

  document.querySelectorAll('[data-watch-film]').forEach(link => {
    link.addEventListener('click', watch);
    link.setAttribute('aria-haspopup', 'dialog');
  });
  close.addEventListener('click', () => player.close());
  player.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });

  let nativeFullscreen = false;
  document.addEventListener('fullscreenchange', () => {
    if (nativeFullscreen && !document.fullscreenElement && error.hidden) player.close();
    nativeFullscreen = document.fullscreenElement === video;
  });
  video.addEventListener('webkitendfullscreen', () => {
    if (error.hidden) player.close();
  });
  video.addEventListener('error', () => {
    if (!player.open || !video.hasAttribute('src')) return;
    error.hidden = false;
    if (document.fullscreenElement === video) document.exitFullscreen().catch(() => {});
    close.focus();
  });
})();
