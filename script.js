(function () {
  'use strict';

  const touchTarget = document.getElementById('ticket-touch-target');
  const stamp       = document.getElementById('ticket-stamp');
  const ticketPage  = document.getElementById('ticket-page');
  const afterScreen = document.getElementById('after-screen-a');
  const backBtn     = document.querySelector('.after-a-header__back');
  const closeBtn    = document.querySelector('.top-banner__close');

  let stamped = false;

  touchTarget.addEventListener('click', () => {
    if (stamped) return;
    stamped = true;

    touchTarget.classList.add('is-tapped');
    stamp.classList.add('is-visible');

    setTimeout(() => {
      ticketPage.classList.add('is-sliding-down');
      afterScreen.setAttribute('aria-hidden', 'false');
      afterScreen.classList.add('is-revealed');
    }, 600);
  });

  backBtn.addEventListener('click', () => {
    ticketPage.classList.remove('is-sliding-down');
    afterScreen.setAttribute('aria-hidden', 'true');
    afterScreen.classList.remove('is-revealed');
    stamp.classList.remove('is-visible');
    touchTarget.classList.remove('is-tapped');
    stamped = false;
  });

  closeBtn.addEventListener('click', () => {
    window.location.href = 'index.html';
  });
})();