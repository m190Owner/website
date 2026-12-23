(function () {
  const M = AtlasModel,
    $ = (id) => document.getElementById(id),
    rooms = {},
    draw = (canvas) => AtlasPaint.tools(canvas.getContext('2d'));
  const view = $('view'),
    controls = $('controls'),
    extra = $('extra'),
    d = draw(view),
    reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let durable = true;
  function read(k, session = false) {
    try {
      return (session ? sessionStorage : localStorage).getItem(k);
    } catch {
      return null;
    }
  }
  function write(k, v, session = false) {
    try {
      (session ? sessionStorage : localStorage).setItem(k, v);
      return true;
    } catch {
      return false;
    }
  }
  const p = M.load(read(M.key), Math.floor(Math.random() * 4294967296));
  const stats = () =>
    M.achievements(
      read('m190.arcade.v1'),
      Object.fromEntries((window.Arcade?.games || []).map((g) => [g.id, g.type])),
    );
  let a = stats(),
    current,
    sky = null,
    toastTimer,
    chain = Promise.resolve(),
    filter = 'All';
  const pet = () => M.companion(p, a),
    done = (e) => !!(p.stamps & (1 << (e.n - 1)));
  function el(tag, t, parent = controls, cls = '') {
    let node = document.createElement(tag);
    if (cls) node.className = cls;
    if (t != null) node.textContent = t;
    parent.append(node);
    return node;
  }
  function btn(t, fn, parent = controls, cls = '') {
    let b = el('button', t, parent, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function link(t, href, parent = controls) {
    const l = el('a', t, parent, 'link');
    l.href = href;
    if (!href.startsWith('#')) l.target = '_top';
    return l;
  }
  function range(label, min, max, v, change, parent = controls, fmt = (n) => n) {
    let l = el('label', label, parent),
      out = el('output', fmt(v), l),
      r = el('input', null, l);
    Object.assign(r, { type: 'range', min, max, value: v });
    r.oninput = () => {
      out.textContent = fmt(+r.value);
      change(+r.value);
    };
    r.set = (n) => {
      r.value = n;
      r.oninput();
    };
    return r;
  }
  function select(label, options, v, change, parent = controls) {
    let l = el('label', label, parent),
      s = el('select', null, l);
    options.forEach((name, i) => s.add(new Option(name, i)));
    s.value = v;
    s.onchange = () => change(+s.value);
    return s;
  }
  function toast(t) {
    clearTimeout(toastTimer);
    $('toast').textContent = t;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => ($('toast').hidden = true), 3500);
  }
  function say(t) {
    $('status').textContent = t;
  }
  function update() {
    $('count').textContent = M.count(p.stamps) + ' / 13';
    const avatar = draw($('passport').querySelector('canvas'));
    avatar.c.clearRect(0, 0, 80, 70);
    avatar.courier(40, 36, 0.46, pet(), 1);
    if (current?.e) $('stamp').textContent = done(current.e) ? '✦ Stamped' : 'Open quest';
    $('go').textContent = p.visited ? 'Resume · ' + M.byId(p.last).title + ' →' : 'Find my star →';
    $('go').href = '#' + p.last;
    for (const e of M.entries) {
      let badge = $('badge' + e.n);
      if (badge) badge.hidden = !done(e);
    }
  }
  function save() {
    M.combine(p, M.load(read(M.key), p.seed));
    durable = write(M.key, JSON.stringify(p));
    update();
  }
  function stamp(u) {
    if (current !== u || done(u.e)) return;
    p.stamps |= 1 << (u.e.n - 1);
    save();
    toast(
      p.stamps === 8191
        ? 'Atlas complete · Open your passport for a gift'
        : '✦ ' + u.e.title + ' stamped · +1 energy',
    );
    sync(u);
  }
  function sync(u, op = 'view', args = {}) {
    const request = async () => {
      if (current !== u && op === 'view') return null;
      const abort = new AbortController(),
        timer = setTimeout(() => abort.abort(), 9000);
      let data;
      try {
        const res = await fetch('/multiverse/sky.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-m190': 'sky' },
          body: JSON.stringify({
            op,
            room: u.e?.n || 0,
            maps: p.stamps,
            sync: p.tuned,
            games: a.games,
            badges: a.badges,
            page: u.page,
            siteId: u.siteId,
            ...args,
          }),
          signal: abort.signal,
        });
        data = await res.json();
        if (res.status === 400) {
          if (u === current) say(data.error);
          return null;
        }
        if (!res.ok || !data.me) throw Error();
      } catch {
        if (u === current) {
          $('live').textContent = 'Local mode · shared sky unavailable';
          if (op !== 'view') say('Could not confirm this change. Check the connection and try again.');
          sky = null;
          u.refresh?.(null);
        }
        return null;
      } finally {
        clearTimeout(timer);
      }
      if (current !== u) return null;
      sky = data;
      $('live').textContent =
        data.total +
        (data.total === 1 ? ' star · ' : ' stars · ') +
        data.active +
        ' here now' +
        (durable ? '' : ' · saves unavailable');
      if (!u.e) $('weather').textContent = 'Lantern Coast · ' + (data.stats.power || 0) + ' energy';
      u.refresh?.(data);
      return data;
    };
    chain = chain.catch(console.error).then(request);
    return chain;
  }
  function modal(title) {
    const box = $('pages');
    box.replaceChildren();
    el('h2', title, box);
    $('journal').showModal();
    $('journal').scrollTop = 0;
    return box;
  }
  $('privacy').onclick = () => {
    const box = modal('Travel notes');
    for (const t of [
      'Your passport and drafts live in this browser. A first-party cookie identifies your permanent star for a year after each visit. Clearing it loses access to your star and any published site.',
      'Your star number, creation time, discoveries and arcade totals are public. The shared sky counts visits and records recent room arrivals. Your name and individual game saves stay out of the atlas.',
      'Drawing stays local until you choose Share. The latest 256 shared trails replay without names. Published pocket sites are public until you remove them. Leave personal details out.',
    ])
      el('p', t, box);
  };
  $('passport').onclick = () => {
    const box = modal('Passport');
    el(
      'p',
      pet().name +
        ' · ' +
        pet().form +
        ' · Level ' +
        pet().level +
        ' · ' +
        M.count(p.stamps) +
        ' of 13 stamps' +
        (durable ? '' : ' · Temporary visit, browser storage unavailable'),
      box,
    );
    if (p.stamps === 8191)
      btn(
        'Download your signed sky print',
        () => {
          let canvas = document.createElement('canvas');
          canvas.width = 1800;
          canvas.height = 1012;
          let artist = draw(canvas);
          artist.c.scale(2, 2);
          artist.coast(2, pet());
          artist.rect(30, 109, 331, 243, '#0b142ad9');
          artist.txt('m190   /   13 ✦ 13', 196, 162, 21, artist.mint);
          artist.txt(pet().name, 196, 231, 56, artist.cream, 'center', 'Georgia');
          artist.txt('Keeper of the atlas', 195, 300, 23, artist.gold);
          const l = document.createElement('a');
          l.download = 'lantern-coast.png';
          l.href = canvas.toDataURL();
          l.click();
        },
        box,
        'solid',
      );
    else
      el(
        'p',
        'Fill every stamp to earn a printable portrait of your courier on the Lantern Coast.',
        box,
      );
    btn(
      p.sleep ? 'Turn off idle dreams' : 'Enable idle dreams',
      (e) => {
        p.sleep = !p.sleep;
        save();
        e.target.textContent = p.sleep ? 'Turn off idle dreams' : 'Enable idle dreams';
      },
      box,
    );
    for (const e of M.entries) {
      let l = link((done(e) ? '✦ ' : '○ ') + e.title, '#' + e.id, box);
      l.onclick = () => $('journal').close();
      if (!done(e)) el('p', e.quest, box);
    }
  };
  function cards() {
    $('cards').replaceChildren();
    for (const e of M.entries) {
      if (filter !== 'All' && e.group !== filter) continue;
      const tile = el('a', null, $('cards'), 'tile');
      tile.href = '#' + e.id;
      const art = el('canvas', null, tile);
      art.width = 720;
      art.height = 360;
      const painter = draw(art);
      painter.c.scale(0.8, 0.8);
      painter.card(e.n - 1, pet());
      const badge = el('b', '✦', tile);
      badge.id = 'badge' + e.n;
      badge.hidden = !done(e);
      const body = el('div', null, tile);
      el('div', String(e.n).padStart(2, '0') + '   /   ' + e.group, body, 'eyebrow');
      el('h3', e.title, body);
      el('p', e.desc, body);
    }
  }
  for (const group of ['All', 'Explore', 'Play', 'Build']) {
    const b = btn(
      group,
      () => {
        filter = group;
        for (let node of $('filters').children) node.setAttribute('aria-pressed', node === b);
        cards();
      },
      $('filters'),
    );
    b.setAttribute('aria-pressed', group === filter);
  }
  function route() {
    current?.cleanup?.();
    const id = location.hash.slice(1),
      e = M.byId(id);
    let u = (current = {
      e,
      d,
      p,
      a,
      pet,
      extra,
      controls,
      view,
      say,
      save,
      stamp: () => stamp(u),
      sync: (...args) => sync(u, ...args),
      get sky() {
        return sky;
      },
      get reduced() {
        return reduce.matches;
      },
    });
    controls.replaceChildren();
    delete controls.dataset.q;
    extra.replaceChildren();
    say('');
    view.style.touchAction = 'pan-y';
    view.style.cursor = 'pointer';
    $('room').hidden = !e;
    $('atlas').hidden = !!e;
    if (e) {
      p.visited |= 1 << (e.n - 1);
      p.last = id;
      $('folio').textContent = 'No. ' + String(e.n).padStart(2, '0') + ' / 13';
      $('group').textContent = e.group + '   /   ' + String(e.n).padStart(2, '0');
      $('title').textContent = e.title;
      $('intro').textContent = e.desc;
      $('quest').textContent = '✦ ' + e.quest;
      const next = M.byId(e.next);
      $('next').textContent = 'Continue to ' + next.title + ' →';
      $('next').href = '#' + next.id;
      view.setAttribute('aria-label', e.title + '. ' + e.desc);
      rooms[id](u);
    } else cards();
    save();
    sync(u);
    if (id === 'index') $('index').scrollIntoView();
    else window.scrollTo(0, 0);
  }

  for (const [name, key] of Object.entries({
    click: 'tap',
    pointerdown: 'down',
    pointermove: 'move',
    pointerup: 'up',
    pointercancel: 'cancel',
  })) {
    view.addEventListener(name, (event) => {
      const box = view.getBoundingClientRect();
      if (key === 'down' && current.down) view.setPointerCapture(event.pointerId);
      current[key]?.(
        ((event.clientX - box.left) * 900) / box.width,
        ((event.clientY - box.top) * 506) / box.height,
        event,
      );
    });
  }
  view.addEventListener(
    'wheel',
    (event) => {
      if (current.wheel && !event.ctrlKey && current.wheel(event.deltaY)) event.preventDefault();
    },
    { passive: false },
  );
  window.addEventListener('storage', (ev) => {
    if (ev.key === M.key) {
      let latest = M.load(ev.newValue, p.seed);
      Object.assign(p, M.combine(latest, p));
      update();
    }
    if (ev.key === 'm190.arcade.v1') {
      Object.assign(a, stats());
      update();
      sync(current);
    }
  });
  const mural = $('mural'),
    artist = draw(mural);
  let previous = 0,
    t = 0,
    lastMural = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - previous < 31) return;
    const dt = Math.min(0.075, (now - previous) / 1000);
    previous = now;
    t += dt;
    if (current.e) {
      d.c.save();
      current.frame?.(t, dt);
      d.c.restore();
    } else if (
      now - lastMural > (reduce.matches ? 1200 : 74) &&
      mural.getBoundingClientRect().bottom > 0
    ) {
      lastMural = now;
      const w = mural.clientWidth,
        h = mural.clientHeight,
        s = Math.min(2, devicePixelRatio);
      if (mural.width !== Math.round(w * s) || mural.height !== Math.round(h * s)) {
        mural.width = Math.round(w * s);
        mural.height = Math.round(h * s);
      }
      const small = innerWidth <= 660,
        k = small ? Math.max(w / 900, 0.73) : Math.max(w / 900, h / 506);
      artist.c.setTransform(
        k * s,
        0,
        0,
        k * s,
        M.clamp(w * (small ? 0.52 : 0.68) - k * 625, w - 900 * k, 0) * s,
        small ? 0 : (h - 506 * k) * 0.45 * s,
      );
      artist.coast(reduce.matches ? 0 : t, pet());
    }
  }
  window.Atlas = { M, $, el, btn, link, range, select, read, write, toast, rooms, draw };
  window.addEventListener('hashchange', route);
  window.addEventListener('DOMContentLoaded', () => {
    route();
    requestAnimationFrame(frame);
    setInterval(() => {
      if (!document.hidden) sync(current);
    }, 30000);
  });
})();
