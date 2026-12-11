// Mobile call bar on mazkira.html: hidden while the big demo number is on screen.
(function () {
  const bar = document.querySelector(".callbar");
  const dial = document.querySelector(".dial");
  if (!bar || !dial || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e]) => bar.classList.toggle("is-away", e.isIntersecting)).observe(dial);
})();
