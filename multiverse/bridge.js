(function () {
  const home = document.getElementById('atlas-gate'),
    atlas = document.getElementById('panorama');
  const read = (key, session = false) => {
    try {
      return (session ? sessionStorage : localStorage).getItem(key);
    } catch {
      return null;
    }
  };
  function node(tag, css, text = '') {
    const n = document.createElement(tag);
    n.style.cssText = css;
    n.textContent = text;
    document.body.append(n);
    return n;
  }
  const fixed = 'position:fixed;z-index:9998;display:block;cursor:pointer;font:600 13px system-ui;';
  const year = read('m190.skin');
  const filters = {
    1985: 'grayscale(1) sepia(1) hue-rotate(70deg) contrast(1.4)',
    1995: 'contrast(1.6) saturate(2)',
    2005: 'hue-rotate(223deg) saturate(1.8)',
    2015: 'grayscale(.8) brightness(1.4)',
    2026: 'saturate(1.2)',
    2050: 'hue-rotate(93deg)',
    2100: 'sepia(.9)',
    9999: 'invert(1) hue-rotate(130deg)',
  };
  if (!atlas && Object.hasOwn(filters, year)) {
    const n = node(
      'div',
      'position:fixed;inset:0;pointer-events:none;z-index:9997;backdrop-filter:' + filters[year],
    );
    const reset = node(
      'button',
      fixed +
        'top:72px;left:8px;border:1px solid #ffffff55;background:#12203c;color:#ffdd95;padding:10px;border-radius:9px',
      year + ' · Reset era',
    );
    reset.onclick = () => {
      n.remove();
      reset.remove();
      try {
        localStorage.removeItem('m190.skin');
      } catch {}
    };
  }
  if (location.pathname.startsWith('/arcade/') && read('m190.blackout', true) === '1') {
    const dialog = node(
      'dialog',
      'padding:32px;border-radius:16px;color:#fff1cd;background:#101b33;border:1px solid #ffcb87;font:18px system-ui',
      'The night shift unplugged the arcade. ',
    );
    const b = document.createElement('button');
    b.textContent = 'Restore power';
    b.style.cssText = 'font:inherit;padding:12px;cursor:pointer';
    b.onclick = () => dialog.close();
    dialog.append(b);
    dialog.onclose = () => {
      try {
        sessionStorage.removeItem('m190.blackout');
      } catch {}
    };
    dialog.showModal();
  }
  const peel = document.getElementById('atlas-fold');
  if (peel) {
    let start;
    peel.onpointerdown = (e) => {
      peel.setPointerCapture(e.pointerId);
      start = [e.clientX, e.clientY];
    };
    peel.onpointermove = (e) => {
      if (start)
        peel.style.setProperty(
          '--fold',
          Math.min(220, 58 + Math.hypot(e.clientX - start[0], e.clientY - start[1])) + 'px',
        );
    };
    peel.onpointerup = () => {
      start = null;
      location.href = peel.href;
    };
    peel.onpointercancel = () => {
      start = null;
      peel.style.removeProperty('--fold');
    };
  }
  function state() {
    return AtlasModel.load(read(AtlasModel.key), 190);
  }
  function companion() {
    return AtlasModel.companion(
      state(),
      AtlasModel.achievements(
        read('m190.arcade.v1'),
        Object.fromEntries((window.Arcade?.games || []).map((g) => [g.id, g.type])),
      ),
    );
  }
  if (!atlas && state().partner) {
    const a = node(
      'a',
      fixed + 'right:10px;bottom:88px;width:68px;height:55px;filter:drop-shadow(0 2px 6px #0008)',
    );
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 120;
    canvas.style.width = '100%';
    a.append(canvas);
    a.href = '/multiverse/#friend';
    const pet = companion();
    a.title = 'Visit ' + pet.name;
    AtlasPaint.tools(canvas.getContext('2d')).courier(80, 63, 0.87, pet, 1);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      a.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }], {
        duration: 1800,
        direction: 'alternate',
        iterations: Infinity,
      });
  }
  if (!home && !atlas) return;
  let last = Date.now(),
    screen,
    timer;
  function wake() {
    last = Date.now();
    if (screen) {
      screen.remove();
      screen = null;
      clearInterval(timer);
    }
  }
  for (const e of [
    'pointermove',
    'pointerdown',
    'keydown',
    'wheel',
    'scroll',
    'focusin',
    'visibilitychange',
  ])
    document.addEventListener(e, wake, { passive: true });
  setInterval(() => {
    if (
      Date.now() - last < 60000 ||
      document.hidden ||
      screen ||
      !state().sleep ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.querySelector(
        'dialog[open],input:focus,textarea:focus,[contenteditable]:focus,video:not([muted]):not([autoplay])',
      ) ||
      atlas?.hidden ||
      (location.hash && location.hash !== '#atlas' && location.hash !== '#index')
    )
      return;
    screen = node(
      'canvas',
      'position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;background:#151633;object-fit:contain',
    );
    screen.width = 900;
    screen.height = 506;
    const d = AtlasPaint.tools(screen.getContext('2d')),
      p = companion();
    timer = setInterval(() => {
      d.dream(Date.now() / 1000, p);
      d.txt('Move to wake · m190', 450, 474, 21);
    }, 66);
  }, 2500);
})();
