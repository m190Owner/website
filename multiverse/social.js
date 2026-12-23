(function () {
  const { M, rooms, el, btn, range, select, link, read, write, draw } = Atlas;
  rooms.split = (u) => {
    const {
      rect,
      txt,
      grad,
      line,
      ellipse,
      dot,
      spark,
      courier,
      stars,
      night,
      sea,
      peach,
      cream,
      gold,
      mint,
      lilac,
      ink,
    } = u.d;
    let channel;
    try {
      channel = new BroadcastChannel('m190.lantern.windows');
    } catch {}
    const id = Math.random().toString(36).slice(2),
      peers = new Map();
    let order = [id],
      index = 0,
      mode = 0,
      mask = 0,
      aim = 0,
      particles = [],
      level = 0;
    const targets = [146, 257, 368],
      types = ['Light', 'Water', 'Courier'];
    const count = el('p');
    const open = btn('Open another window ↗', () => {
      window.open(
        location.href,
        '_blank',
        'popup,width=670,height=740,left=' +
          (window.screenX + Math.min(660, innerWidth)) +
          ',top=' +
          window.screenY,
      );
      u.say('Arrange windows left to right. If popups are blocked, play in the three panes here.');
    });
    open.disabled = !channel;
    select('Send', types, 0, (i) => (mode = i));
    let slider = range('Launch height', 80, 425, 146, (v) => (aim = v));
    slider.set(146);
    btn('Launch →', () => launch(1), u.controls, 'solid');
    btn('← Launch', () => launch(-1));
    btn('Reset lights', () => {
      mask = 0;
      level = 0;
      particles = [];
      post({ reset: true });
      describe();
    });
    el(
      'p',
      'Aim for each hollow ring. Tap the scene to throw at that height. Open two more windows to split the three rings across screens.',
    );
    function post(data) {
      channel?.postMessage({ id, ...data });
    }
    function describe() {
      count.textContent =
        (order.length === 1
          ? 'Single screen · 3 panes'
          : order.length + ' windows · You are #' + (index + 1)) +
        ' · ' +
        M.count(mask) +
        ' / 3 lit';
      if (mask === 7) {
        u.stamp();
        u.say('All receivers lit. The next relay is at 361 kHz.');
      } else u.say('Ring heights · 146, 257 and 368. Use different materials to see how they travel.');
    }
    function heartbeat() {
      post({ x: window.screenX, mask });
      for (const [key, p] of peers) if (Date.now() - p.at > 3500) peers.delete(key);
      const next = [id, ...peers.keys()].sort(
        (a, b) =>
          (a === id ? window.screenX : peers.get(a).x) - (b === id ? window.screenX : peers.get(b).x) ||
          a.localeCompare(b),
      );
      if (order.join() !== next.join()) {
        order = next;
        index = order.indexOf(id);
        describe();
      }
    }
    if (channel)
      channel.onmessage = ({ data: m }) => {
        if (m.bye) peers.delete(m.id);
        if (Number.isFinite(m.x)) peers.set(m.id, { x: m.x, at: Date.now() });
        if (m.reset) {
          mask = 0;
          level = 0;
          particles = [];
          describe();
        }
        if (m.mask && (mask | m.mask) !== mask) {
          mask |= m.mask;
          describe();
        }
        if (m.to === id && m.particle) particles.push(m.particle);
      };
    const timer = setInterval(heartbeat, 700);
    heartbeat();
    describe();
    u.cleanup = () => {
      clearInterval(timer);
      post({ bye: true });
      channel?.close();
    };
    function launch(dir) {
      for (let i = 0; i < (mode === 1 ? 24 : 1); i++)
        particles.push({
          dir,
          x: dir > 0 ? -i * 11 : 900 + i * 11,
          y: aim + Math.sin(i * 7) * 12,
          mode,
          hops: order.length,
        });
      particles = particles.slice(-150);
    }
    u.tap = (x, y) => {
      slider.set(Math.round(y));
      launch(x > 450 ? 1 : -1);
    };
    u.frame = (t, dt) => {
      rect(0, 0, 900, 506, grad(0, 506, ink, night, sea));
      stars();
      level = Math.max(0, level - dt * 8);
      rect(0, 506 - level, 900, level, '#79e6ed77');
      line(0, aim, 900, aim, '#ffefa166', 2);
      for (let j = 0; j < 3; j++) {
        if (order.length > 1 && j % order.length !== index) continue;
        const x = order.length === 1 ? 150 + 300 * j : 450,
          y = targets[j];
        if (order.length === 1 && j) line(j * 300, 0, j * 300, 506, ink, 8);
        ellipse(x, y, 45, 45, mask & (1 << j) ? gold : mint, 0, 6);
        ellipse(x, y, 57, 57, sea, 0, 2);
        if (mask & (1 << j)) spark(x, y, 35);
        else txt(j + 1, x, y, 34);
        for (const b of particles)
          if (!(mask & (1 << j)) && Math.hypot(b.x - x, b.y - y) < 53) {
            mask |= 1 << j;
            post({ mask });
            describe();
          }
      }
      particles = particles.filter((b) => {
        b.x += dt * 482 * b.dir;
        if (!b.mode) {
          line(b.x - b.dir * 82, b.y, b.x, b.y, peach, 4);
          spark(b.x, b.y, 18);
        } else if (b.mode === 1) dot(b.x, b.y + Math.sin(b.x * 0.016) * 15, 10, mint);
        else {
          ellipse(b.x, b.y, 107, 22, '#ffe0a257');
          courier(b.x, b.y, 0.95, u.pet(), t);
        }
        if ((b.dir === 1 && b.x > 900) || (b.dir === -1 && b.x < 0)) {
          if (b.mode === 1) level = Math.min(195, level + 5);
          if (--b.hops > 0 && order.length > 1)
            post({
              to: order[(index + b.dir + order.length) % order.length],
              particle: { ...b, x: b.dir === 1 ? 0 : 900 },
            });
          return false;
        }
        return true;
      });
      txt(
        order.length === 1 ? '01                  02                  03' : 'WINDOW ' + (index + 1),
        450,
        38,
        23,
        gold,
      );
    };
  };
  rooms.echoes = (u) => {
    const {
      rect,
      txt,
      grad,
      ellipse,
      dot,
      spark,
      path,
      place,
      stars,
      night,
      ink,
      sea,
      peach,
      gold,
      lilac,
      cream,
      mint,
    } = u.d;
    let local = [],
      drawing = false,
      history = [],
      progress = 0,
      playing = false,
      speed = 1,
      mask = 0,
      age = 0;
    u.view.style.touchAction = 'none';
    const info = el('p');
    select('Replay', ['All available', 'Last day', 'Last week', 'Mine only'], 0, (i) => {
      age = i;
      report();
    });
    range(
      'Speed',
      1,
      12,
      1,
      (n) => (speed = n),
      u.controls,
      (n) => n + '×',
    );
    function trails() {
      return history
        .filter(
          (o) =>
            age === 0 || (age !== 3 && Math.floor(Date.now() / 86400000) - o.day < (age === 1 ? 1 : 7)),
        )
        .map((o) => o.path);
    }
    function report() {
      info.textContent =
        trails().length + ' shared echoes · ' + local.length + ' / 96 points on your canvas';
      share.disabled = local.length < 3 || !u.sky;
    }
    const replay = btn(
      'Replay together',
      () => {
        progress = 0;
        playing = true;
        mask = 0;
      },
      u.controls,
      'solid',
    );
    btn('Clear my drawing', () => {
      local = [];
      mask = 0;
      playing = false;
      report();
    });
    const share = btn('Share my trail publicly', async () => {
      share.disabled = true;
      const s = await u.sync('ghost', { path: local.slice() });
      if (s) u.say('Your trail is now part of the shared replay.');
      report();
    });
    el(
      'p',
      'Drag through all three bells in one stroke, or let another visitor finish your line. Only shared paths enter the public replay.',
    );
    u.refresh = (s) => {
      history = s?.trails || [];
      report();
    };
    function add(x, y) {
      const q = [M.clamp(Math.round(x / 1.125), 0, 800), M.clamp(Math.round(y / 1.125), 0, 450)],
        last = local.at(-1);
      if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 6) {
        if (local.length === 96) local = local.filter((_, i) => i % 2 === 0);
        local.push(q);
        report();
      }
    }
    u.down = (x, y) => {
      drawing = true;
      playing = false;
      local = [];
      mask = 0;
      add(x, y);
    };
    u.move = (x, y) => {
      if (drawing) add(x, y);
    };
    u.up = (x, y) => {
      if (drawing) {
        add(x, y);
        drawing = false;
        replay.click();
      }
    };
    u.cancel = () => (drawing = false);
    const keys = el('div', null, u.controls, 'row');
    M.bells.forEach(([x, y], i) =>
      btn(
        'Bell ' + (i + 1),
        () => {
          playing = false;
          mask = 0;
          add(x * 1.125, y * 1.125);
        },
        keys,
      ),
    );
    el('p', 'Keyboard drawing · Add bells in order, then replay your path.');
    report();
    u.frame = (t, dt) => {
      rect(0, 0, 900, 506, grad(0, 506, ink, night, sea));
      stars();
      if (playing) progress = Math.min(1, progress + (dt * speed) / 6);
      place(0, 0, 1.125, () => {
        const list = playing ? [...trails(), local] : [local];
        list.forEach((points, i) => {
          const p = playing ? points.slice(0, Math.ceil(points.length * progress)) : points;
          if (!p.length) return;
          if (playing) mask |= M.touches(p);
          const [x, y] = p.at(-1),
            self = i === list.length - 1;
          path(p.flat(), self ? cream : [lilac + '66', peach + '66', mint + '66'][i % 3], self ? 4 : 2);
          spark(x, y, self ? 10 : 5, self ? gold : mint);
        });
        M.bells.forEach(([x, y], i) => {
          const lit = mask & (1 << i);
          ellipse(x, y, 47, 47, lit ? gold : mint, 0, 3);
          path(
            [
              x - 28,
              y + 17,
              x - 21,
              y + 4,
              x - 18,
              y - 18,
              x,
              y - 33,
              x + 18,
              y - 18,
              x + 21,
              y + 4,
              x + 28,
              y + 17,
            ],
            lit ? gold : mint,
          );
          dot(x, y + 24, 6, cream);
          if (lit) ellipse(x, y, 63 + Math.sin(t * 6) * 6, 63 + Math.sin(t * 6) * 6, gold, 0, 2);
        });
        txt(M.count(mask) + ' / 3', 400, 399, 22);
        if (playing) rect(0, 445, 800 * progress, 5, gold);
      });
      if (playing && progress === 1) {
        playing = false;
        if (mask === 7) u.stamp();
        u.say(
          mask === 7 ? 'All three bells answer.' : 'Try another pass. Aim for the center of each bell.',
        );
      }
    };
  };
  rooms.web = (u) => {
    const themes = [
      ['Night ferry', '#132849', '#fff2bf'],
      ['Wild mint', '#184039', '#beffe4'],
      ['Moonlit', '#3f3159', '#ffe1ff'],
      ['Sunrise', '#ffd692', '#422133'],
      ['Ink', '#f3ede2', '#1c2a3a'],
    ];
    const key = 'm190.pocket.v1';
    const initial = {
      theme: 0,
      neighbor: 0,
      pages: [
        { title: 'A small harbor', copy: 'A place for messages in bottles.', art: 0, game: 0, link: 1 },
        { title: 'The lighthouse', copy: 'The light flashes twice.', art: 10, game: 1, link: 0 },
        { title: 'The keeper’s room', copy: 'You found the hidden door.', art: 6, game: 2, link: 0 },
      ],
    };
    const labels = ['Home', 'Second page', 'Secret room'],
      games = ['No game', 'Catch the spark', 'Remember the lights'];
    let draft = structuredClone(initial),
      saved = '',
      page = 0,
      guest = null,
      sites = [],
      ownId = 0;
    function valid(s) {
      return (
        s &&
        Number.isInteger(s.theme) &&
        themes[s.theme] &&
        Number.isInteger(s.neighbor) &&
        Array.isArray(s.pages) &&
        s.pages.length === 3 &&
        s.pages.every(
          (o) =>
            o &&
            typeof o.title === 'string' &&
            o.title.trim() &&
            typeof o.copy === 'string' &&
            !/[<>\x00-\x1f\x7f]/.test(o.title + o.copy) &&
            new TextEncoder().encode(o.title).length <= 72 &&
            new TextEncoder().encode(o.copy).length <= 440 &&
            Number.isInteger(o.game) &&
            games[o.game] &&
            Number.isInteger(o.link) &&
            labels[o.link] &&
            Number.isInteger(o.art) &&
            M.entries[o.art],
        )
      );
    }
    try {
      let s = JSON.parse(read(key));
      if (valid(s)) {
        draft = s;
        saved = JSON.stringify(s);
      }
    } catch {}
    function save() {
      if (!valid(draft)) {
        u.say('Use short titles and plain text on one line. Titles allow 72 bytes, messages 440.');
        return false;
      }
      if (!write(key, JSON.stringify(draft))) {
        u.say('Local saves are unavailable.');
        return false;
      }
      saved = JSON.stringify(draft);
      u.say('Draft saved here. Use the small star on your page to find the secret room.');
      return true;
    }
    const editor = el('div');
    const tab = select('Edit page', labels, 0, (i) => load(i), editor);
    function field(label, prop, limit) {
      let input = el('input', null, el('label', label, editor));
      input.maxLength = limit;
      input.oninput = () => {
        draft.pages[page][prop] = input.value;
        preview();
      };
      return input;
    }
    const title = field('Title', 'title', 72),
      copy = field('Message', 'copy', 440);
    const theme = select(
      'Theme',
      themes.map((a) => a[0]),
      0,
      (i) => {
        draft.theme = i;
        preview();
      },
      editor,
    );
    const art = select(
      'Illustration',
      M.entries.map((e) => e.title),
      0,
      (i) => {
        draft.pages[page].art = i;
        preview();
      },
      editor,
    );
    const target = select(
      'Page link',
      labels,
      0,
      (i) => {
        draft.pages[page].link = i;
        preview();
      },
      editor,
    );
    const game = select(
      'Game',
      games,
      0,
      (i) => {
        draft.pages[page].game = i;
        preview();
      },
      editor,
    );
    const neighbor = el('input', null, el('label', 'Link a neighbor by number (0 for none)', editor));
    neighbor.type = 'number';
    neighbor.min = 0;
    neighbor.max = 1000000000;
    neighbor.oninput = () => {
      draft.neighbor = M.clamp(Math.floor(+neighbor.value), 0, 1000000000);
      preview();
    };
    const actions = el('div', null, editor, 'row');
    btn('Save draft', save, actions, 'solid');
    const publish = btn(
      'Publish publicly',
      async () => {
        if (!save()) return;
        const s = await u.sync('publish', { site: structuredClone(draft) });
        if (s) u.say('Public at lamp-' + s.me.id + '.m190 inside Pocket Internet.');
      },
      actions,
    );
    const remove = btn(
      'Unpublish',
      async () => {
        if (await u.sync('unpublish')) u.say('Public copy removed. Your local draft is unchanged.');
      },
      actions,
    );
    const back = btn('Return to editor', () => {
      guest = null;
      load(0);
    });
    const location = el('div', null, u.controls, 'readout');
    const find = el('input');
    find.placeholder = 'Search names or enter site number';
    find.setAttribute('aria-label', find.placeholder);
    const directory = el('div', null, u.controls, 'row');
    find.oninput = () => catalog();
    find.onkeydown = (e) => {
      if (e.key === 'Enter' && /^\d{1,9}$/.test(find.value)) visit(+find.value);
    };
    function catalog() {
      directory.replaceChildren();
      if (!sites.length) {
        el('p', 'No public sites in view.', directory);
        return;
      }
      sites
        .filter((o) =>
          (o.id + ' ' + o.body.pages[0].title).toLowerCase().includes(find.value.toLowerCase()),
        )
        .forEach((o) => btn(o.id + ' · ' + o.body.pages[0].title, () => visit(o.id), directory));
    }
    async function visit(id) {
      let site = sites.find((o) => o.id === id);
      if (!site) {
        u.siteId = id;
        site = (await u.sync())?.sites?.find((o) => o.id === id);
      }
      if (!site) {
        u.say('That address is unavailable.');
        return;
      }
      guest = site;
      load(0);
      u.extra.scrollIntoView({ block: 'center' });
    }
    u.refresh = (s) => {
      sites = s?.sites || [];
      ownId = s?.me.id || 0;
      publish.disabled = !s;
      remove.hidden = !sites.some((o) => o.id === ownId);
      catalog();
      address();
    };
    function address() {
      location.textContent =
        (guest
          ? 'Visiting lamp-' + guest.id
          : ownId
            ? 'Your address · lamp-' + ownId
            : 'Private draft') +
        (guest || ownId ? '.m190' : '') +
        '\nRecent public sites · ' +
        sites.length;
    }
    function load(n) {
      page = n;
      tab.value = n;
      editor.hidden = !!guest;
      back.hidden = !guest;
      const o = draft.pages[n];
      title.value = o.title;
      copy.value = o.copy;
      art.value = o.art;
      target.value = o.link;
      game.value = o.game;
      theme.value = draft.theme;
      neighbor.value = draft.neighbor;
      preview();
      address();
    }
    function preview() {
      const site = guest?.body || draft,
        o = site.pages[page],
        palette = themes[site.theme];
      u.extra.replaceChildren();
      let body = el('article', null, u.extra, 'tiny');
      body.style.background = palette[1];
      body.style.color = palette[2];
      el('h3', o.title, body);
      el('p', o.copy, body);
      let row = el('div', null, body, 'row');
      btn('Home', () => load(0), row);
      btn(
        '→ ' + site.pages[o.link].title,
        () => {
          if (o.link === 2) secret();
          else load(o.link);
        },
        row,
      );
      btn('✦', secret, row).setAttribute('aria-label', 'Secret door');
      if (site.neighbor) btn('Visit lamp-' + site.neighbor, () => visit(site.neighbor), row);
      u.d.card(o.art, { ...u.pet(), seed: 190 + o.art });
      if (o.game) mini(body, o.game);
    }
    function secret() {
      load(2);
      if (!guest && saved === JSON.stringify(draft) && saved !== JSON.stringify(initial)) u.stamp();
      else if (!guest) u.say('Personalize the site and save a draft before taking the secret door.');
    }
    function mini(body, type) {
      let msg = el('div', games[type], body),
        row = el('div', null, body, 'row'),
        sequence = [],
        step = 0,
        active = false,
        deadline = 0;
      const tiles = ['◆', '✦', '●', '▲'].map((shape, i) => btn(shape, () => hit(i), row));
      const hint = el('p', '', body);
      const later = (fn, ms) =>
        setTimeout(() => {
          if (body.isConnected) fn();
        }, ms);
      function random() {
        return Math.floor(Math.random() * 4);
      }
      function round() {
        step = 0;
        active = false;
        if (type === 1) {
          deadline = performance.now() + 10000;
          active = true;
          later(() => {
            active = false;
            hint.textContent = step + ' caught in ten seconds. Play again?';
            start.disabled = false;
          }, 10000);
          nextSpark();
        } else {
          sequence.push(random());
          hint.textContent = 'Watch…';
          sequence.forEach((v, i) => {
            later(() => (tiles[v].className = 'solid'), i * 600);
            later(() => (tiles[v].className = ''), i * 600 + 370);
          });
          later(() => {
            active = true;
            hint.textContent = 'Your turn · ' + sequence.length + ' lights';
          }, sequence.length * 600);
        }
      }
      function nextSpark() {
        sequence[0] = random();
        tiles.forEach((b, i) => (b.textContent = sequence[0] === i ? '✦' : '·'));
        hint.textContent = 'Tap the spark · ' + step;
      }
      function hit(i) {
        if (!active) return;
        if (type === 1) {
          if (performance.now() < deadline && sequence[0] === i) {
            step++;
            nextSpark();
          }
          return;
        }
        if (sequence[step++] !== i) {
          active = false;
          hint.textContent = 'You cleared ' + (sequence.length - 1) + ' rounds.';
          start.disabled = false;
        } else if (step === sequence.length) {
          active = false;
          later(round, 420);
        }
      }
      const start = btn(
        'Play',
        () => {
          sequence = [];
          start.disabled = true;
          round();
        },
        row,
      );
    }
    u.tap = () => secret();
    u.refresh(null);
    load(0);
    el(
      'p',
      'Shares are public. Use original text without personal details. Keep this browser’s cookie to edit or remove a public site.',
    );
  };
})();
