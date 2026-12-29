/* script.js */
(function () {
  'use strict';

  const touchTarget = document.getElementById('ticket-touch-target');
  const stamp       = document.getElementById('ticket-stamp');
  const ticketPage  = document.getElementById('ticket-page');
  const afterScreen = document.getElementById('after-screen-a');
  const backBtn     = document.querySelector('.after-a-header__back');
  const closeBtn    = document.querySelector('.top-banner__close');

  /* 背景動画をJSで挿入（HTMLにはvideoタグを書かない） */
  let bgVideo = document.getElementById('after-bg-video');
  if (afterScreen && !bgVideo) {
    bgVideo = document.createElement('video');
    bgVideo.id = 'after-bg-video';
    bgVideo.className = 'after-a-bg-video';
    bgVideo.muted = true;
    bgVideo.loop = true;
    bgVideo.playsInline = true;
    bgVideo.autoplay = true;
    bgVideo.setAttribute('playsinline', '');
    bgVideo.setAttribute('muted', '');
    bgVideo.setAttribute('loop', '');
    bgVideo.preload = 'auto';

    const source = document.createElement('source');
    source.src = 'bg.mp4';
    source.type = 'video/mp4';
    bgVideo.appendChild(source);

    afterScreen.prepend(bgVideo);
  }

  let stamped = false;

  if (touchTarget) {
    touchTarget.addEventListener('click', () => {
      if (stamped) return;
      stamped = true;

      touchTarget.classList.add('is-tapped');
      if (stamp) stamp.classList.add('is-visible');

      setTimeout(() => {
        if (ticketPage) ticketPage.classList.add('is-sliding-down');
        if (afterScreen) {
          afterScreen.setAttribute('aria-hidden', 'false');
          afterScreen.classList.add('is-revealed');
        }

        if (bgVideo) {
          bgVideo.currentTime = 0;
          const p = bgVideo.play();
          if (p && p.catch) p.catch(() => {});
        }
      }, 600);
    });
  }

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (ticketPage) ticketPage.classList.remove('is-sliding-down');
      if (afterScreen) {
        afterScreen.setAttribute('aria-hidden', 'true');
        afterScreen.classList.remove('is-revealed');
      }
      if (stamp) stamp.classList.remove('is-visible');
      if (touchTarget) touchTarget.classList.remove('is-tapped');
      stamped = false;
      if (bgVideo) bgVideo.pause();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      window.location.href = 'index.html';
    });
  }
})();