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

  // Theme music: browsers only allow sound after a tap/key, so it starts on the
  // first interaction (unless the person has turned it off) and fades in.
  var audio = document.getElementById('theme');
  var btn = document.getElementById('sound');
  if (!audio || !btn) return;
  var wanted = true, started = false, fade = null;
  function label(on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Mute music' : 'Play music');
    btn.textContent = on ? '♪ Mute' : '♪ Play music';
  }
  function play() {
    audio.volume = 0;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { label(false); });
    label(true);
    clearInterval(fade);
    fade = setInterval(function () {
      audio.volume = Math.min(0.6, audio.volume + 0.05);
      if (audio.volume >= 0.6) clearInterval(fade);
    }, 120);
  }
  function stop() { clearInterval(fade); audio.pause(); label(false); }
  function firstTouch() {
    if (started) return;
    started = true;
    if (wanted) play();
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation(); started = true;
    wanted = audio.paused;
    wanted ? play() : stop();
  });
  story.addEventListener('click', firstTouch);
  story.addEventListener('touchend', firstTouch);
  document.addEventListener('keydown', firstTouch);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (!audio.paused) audio.pause(); }
    else if (started && wanted) audio.play().catch(function () {});
  });
})();
