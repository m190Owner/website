// m190 Wrapped story navigation: tap right/left, arrow keys, swipe.
(function () {
  'use strict';
  var story = document.getElementById('story');
  if (!story) return;
  var slides = Array.prototype.slice.call(story.querySelectorAll('.slide'));
  var bars = Array.prototype.slice.call(story.querySelectorAll('.progress span'));
  var index = 0;

  function show(i) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, n) { s.classList.toggle('active', n === index); });
    bars.forEach(function (b, n) { b.classList.toggle('done', n <= index); });
  }
  function next() { show(index + 1); }
  function prev() { show(index - 1); }

  story.querySelector('.nav.next').addEventListener('click', next);
  story.querySelector('.nav.prev').addEventListener('click', prev);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });
  var x0 = null;
  story.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  story.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); }
  });
  show(0);
})();
