(function () {
  'use strict';

  const touchTarget = document.getElementById('ticket-touch-target');
  const stamp       = document.getElementById('ticket-stamp');
  const ticketPage  = document.getElementById('ticket-page');
  const afterScreen = document.getElementById('after-screen-a');
  const backBtn     = document.querySelector('.after-a-header__back');
  const closeBtn    = document.querySelector('.top-banner__close');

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
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      window.location.href = 'index.html';
    });
  }
})();