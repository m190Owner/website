(() => {
  'use strict';
  const G = ByteDunes,
    $ = (id) => document.getElementById(id),
    key = 'm190.byte-dunes.v1';
  const canvas = $('sand'),
    view = landscape(canvas);
  const report = Arcade.track('dunes');
  const fmt = (n) => n.toLocaleString('en-US');
  const paths = {
    scoop: 'M6 30 21 15m-3-4 8 8 5-5-8-8ZM4 32 7 22l7-2 4 4-2 7-10 3Z',
    speed: 'M4 20h7l-3 5h7l-2 6 19-15h-9l4-8h-9L12 17H4M3 11h9M3 30h5',
    wind: 'M18 18 5 13l3-7 10 12 7-14 6 5-13 9 13 6-5 6-8-12-8 12-6-5ZM15 22l-2 13h10l-3-13',
  };
  const labels = { scoop: 'per scoop', speed: 'scoops/sec', wind: 'bytes/sec' };
  const controls = {};
  let s = G.create(),
    stored = null,
    storage = true,
    aim = 100,
    sound = false,
    audio,
    toastTimer;
  let held = null,
    timer,
    lastDig = -Infinity;
  const fmtRate = (id, n) => (id === 'scoop' ? n + ' B' : String(n));
  function notify(msg) {
    clearTimeout(toastTimer);
    $('toast').textContent = msg;
    toastTimer = setTimeout(() => ($('toast').textContent = ''), 2800);
  }
  function saveWarning(message) {
    storage = false;
    $('save').textContent = 'Unsaved';
    $('save').classList.add('warning');
    $('away').textContent = message;
  }
  function sync() {
    if (!storage) return;
    try {
      const raw = localStorage.getItem(key);
      if (raw === stored) return;
      const loaded = raw === null ? G.create() : JSON.parse(raw);
      if (!G.valid(loaded)) throw Error('Invalid save');
      s = loaded;
      stored = raw;
    } catch {
      saveWarning('Could not read your save. Playing in memory only. Existing save left untouched.');
    }
  }
  function persist() {
    if (!storage) return;
    try {
      stored = JSON.stringify(s);
      localStorage.setItem(key, stored);
      $('save').textContent = 'Saved locally';
    } catch {
      saveWarning('Storage unavailable. Progress will last for this visit only.');
    }
  }
  function chime(freq) {
    if (!sound || !audio) return;
    const wave = audio.createOscillator(),
      gain = audio.createGain();
    wave.connect(gain).connect(audio.destination);
    wave.type = 'sine';
    wave.frequency.value = freq;
    gain.gain.setValueAtTime(0.055, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.13);
    wave.start();
    wave.stop(audio.currentTime + 0.14);
  }
  $('sound').onclick = async () => {
    try {
      audio ??= new AudioContext();
      await audio.resume();
      sound = !sound;
      $('sound').textContent = sound ? 'Sound on' : 'Sound off';
      $('sound').setAttribute('aria-pressed', sound);
      chime(660);
    } catch {
      notify('Audio is unavailable in this browser.');
    }
  };
  const dots = Array.from({ length: 100 }, () => document.createElement('i'));
  $('map').append(...dots);
  for (const [id, tool] of Object.entries(G.tools)) {
    const row = document.createElement('div');
    row.className = 'tool';
    row.innerHTML = `<svg viewBox="0 0 38 38" aria-hidden="true"><path d="${paths[id]}"/></svg>
      <div><h3>${tool.name}</h3><p></p><small></small></div><button></button>`;
    const button = row.querySelector('button');
    button.onclick = () => {
      sync();
      if (G.buy(s, id)) {
        notify(tool.name + ' upgraded');
        chime(784);
      }
      persist();
      render();
    };
    controls[id] = { button, stats: row.querySelector('p'), level: row.querySelector('small') };
    $('shop').append(row);
  }
  function render() {
    const done = s.total === G.GOAL,
      n = G.dune(s),
      cleared = Math.floor(s.total / G.SIZE);
    report(s.total);
    $('collected').textContent = fmt(s.total);
    $('balance').textContent = fmt(s.balance);
    $('progress').value = s.total;
    $('dune').textContent = 'DUNE ' + String(n).padStart(2, '0') + ' / 100';
    $('area').textContent = view.area(n)[0];
    const left = G.remaining(s);
    $('remaining').textContent = left === 1 ? '1 grain left' : fmt(left) + ' grains left';
    $('cleared').textContent = cleared + ' / 100 dunes cleared';
    $('meter').value = s.boost ? (s.boost / 12) * 100 : s.manual % 100;
    $('seam').textContent = s.boost ? 'Rich seam · 2×' : 'Next rich seam';
    $('seam').parentElement.classList.toggle('active', !!s.boost);
    $('streak').textContent = s.boost ? s.boost + ' left' : (s.manual % 100) + ' / 100';
    $('map').style.setProperty('--part', (s.total % G.SIZE) / 100 + '%');
    dots.forEach((el, i) => {
      const cls = i < cleared ? 'done' : i === cleared ? 'here' : '';
      if (el.className !== cls) el.className = cls;
    });
    for (const [id, tool] of Object.entries(G.tools)) {
      const { button, stats, level } = controls[id],
        cost = G.price(s, id),
        max = cost === undefined;
      const current = fmtRate(id, G.value(s, id)),
        next = max ? '' : ' → ' + fmtRate(id, tool.values[s[id] + 1]);
      stats.textContent = current + next + ' ' + labels[id];
      level.textContent = 'Level ' + s[id] + ' / ' + tool.costs.length;
      button.textContent = max ? 'Max' : fmt(cost) + ' B';
      button.disabled = done || max || s.balance < cost;
      button.setAttribute(
        'aria-label',
        tool.name + (max ? ' maxed' : ' upgrade for ' + fmt(cost) + ' bytes'),
      );
      button.title = max
        ? 'Fully upgraded'
        : s.balance < cost
          ? fmt(cost - s.balance) + ' more bytes needed'
          : 'Upgrade ' + tool.name;
    }
    $('victory').hidden = !done;
    canvas.setAttribute('aria-disabled', done);
    if (done) {
      stop();
      $('toast').textContent = '';
      $('recap').textContent =
        'You cleared every dune with ' +
        fmt(s.manual) +
        ' hand scoops' +
        (s.wind ? ' and a little help from the wind.' : '.');
      $('hint').textContent = 'Every grain collected. You crossed all 100 dunes!';
    } else $('hint').textContent = 'Hold and drag across the sand to collect. Each grain is one byte.';
    view.draw(s, aim);
  }
  function collect() {
    if (!held) return;
    sync();
    const old = G.dune(s),
      time = performance.now();
    const delay = 1000 / G.value(s, 'speed');
    if (time - lastDig < delay - 1) {
      timer = setTimeout(collect, delay - (time - lastDig));
      return;
    }
    lastDig = time;
    G.harvest(s);
    const height = s.columns[aim],
      count = G.dig(s, aim, view.fly);
    if (count && s.total === 1) report.exhibit(1, count, false, [aim, height]);
    else if (count) report(s.total, count);
    if (count) view.fly(aim, height, '+' + count);
    if (old !== G.dune(s)) {
      notify('Dune ' + G.dune(s) + '  ·  ' + view.area(G.dune(s))[0]);
      chime(880);
    } else if (s.boost === 12) {
      notify('Rich seam! 12 double scoops');
      chime(1046);
    } else chime(310 + aim * 0.9);
    persist();
    render();
    if (held) timer = setTimeout(collect, delay);
  }
  function stop() {
    clearTimeout(timer);
    held = null;
  }
  function point(e) {
    const box = canvas.getBoundingClientRect();
    aim = Math.max(0, Math.min(G.WIDTH - 1, Math.floor((G.WIDTH * (e.clientX - box.left)) / box.width)));
    view.draw(s, aim);
  }
  canvas.onpointerdown = (e) => {
    if (held || !e.isPrimary || e.button !== 0 || s.total === G.GOAL) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    point(e);
    held = 'pointer';
    collect();
  };
  canvas.onpointermove = (e) => {
    if (e.isPrimary) point(e);
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        if (e.isPrimary && held === 'pointer') stop();
      };
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      aim = Math.max(0, Math.min(G.WIDTH - 1, aim + (e.key === 'ArrowLeft' ? -3 : 3)));
      view.draw(s, aim);
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!held && !e.repeat && s.total < G.GOAL) {
        held = 'key';
        collect();
      }
    }
  };
  canvas.onkeyup = (e) => {
    if (held === 'key' && (e.key === ' ' || e.key === 'Enter')) stop();
  };
  canvas.onblur = stop;
  window.addEventListener('blur', stop);
  function tick(returned = false) {
    const prev = stored;
    sync();
    const earned = G.harvest(s);
    if (earned) {
      if (returned) notify('Wind catcher gathered ' + fmt(earned) + ' bytes');
      persist();
    }
    if (earned || prev !== stored || returned) render();
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : tick(true)));
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) tick(true);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) tick(true);
  });
  if (window.frameElement)
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    }).observe(window.frameElement);
  $('help').onclick = () => $('instructions').showModal();
  $('restart').onclick = $('again').onclick = () => {
    $('confirm').returnValue = 'cancel';
    $('confirm').showModal();
  };
  $('confirm').onclose = () => {
    if ($('confirm').returnValue !== 'reset') return;
    stop();
    s = G.create();
    storage = true;
    lastDig = -Infinity;
    $('away').textContent = 'Your progress saves in this browser.';
    $('save').classList.remove('warning');
    persist();
    render();
    notify('A fresh crossing');
  };
  tick(true);
  setInterval(() => {
    if (!document.hidden) tick();
  }, 500);
})();
