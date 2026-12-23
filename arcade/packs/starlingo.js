(function (root) {
  'use strict';
  // Order used in the script is pilot, action, target. The radio protocol sends target first.
  const lex = {
    ship: 'vi',
    moon: 'lu',
    star: 'os',
    drone: 'ki',
    gate: 'da',
    sun: 'ra',
    child: 'na',
    home: 'su',
    seed: 'po',
    red: 'mi',
    blue: 'ze',
    old: 'ar',
    small: 'ti',
    find: 'sen',
    see: 'lo',
    call: 'ka',
    follow: 'ni',
    open: 'to',
    carry: 'pa',
    save: 'ev',
    hide: 'um',
  };
  function noun(n) {
    const [base, a] = n.split('.'),
      plural = base.endsWith('s');
    const b = plural ? base.slice(0, -1) : base;
    return {
      plural,
      en: (a ? a + ' ' : '') + base,
      tx: [lex[b], a && lex[a], plural && 'ri'].filter(Boolean),
    };
  }
  function message(code) {
    const [s, v, o] = code.split(' '),
      actor = noun(s),
      target = noun(o);
    const [act, m] = v.split('.'),
      future = m?.includes('f'),
      neg = m?.includes('n');
    const verb = future
      ? (neg ? 'will not ' : 'will ') + act
      : neg
        ? (actor.plural ? 'do' : 'does') + ' not ' + act
        : actor.plural
          ? act
          : act === 'carry'
            ? 'carries'
            : act + 's';

    return {
      en: [actor.en, verb, target.en].join(' '),
      tx: [...target.tx, ...actor.tx, ...(neg ? ['nu'] : []), lex[act], ...(future ? ['va'] : [])],
    };
  }
  const logbook = [
    [
      'Hello',
      'The first word names the receiver of the action. Listen for the verb at the end.',
      'ship see moon|ship see star|drone see moon|moon call ship',
      'star call drone|moon see ship',
      'The sky picked up on the third ring.',
    ],
    [
      'Echo',
      'The same signal sounds quite different when the sender and receiver trade places.',
      'star call ship|moon follow star|drone find moon|gate see drone',
      'ship find gate|gate follow moon',
      'We cut the engines. The gate followed us anyway.',
    ],
    [
      'Paint',
      'A color sits next to its noun. Compare the first two logs.',
      'ship see moon.red|ship see moon.blue|drone.red follow star|moon call ship.blue',
      'star.blue call drone.red|ship.red follow moon.blue',
      'The red ship has our registration number.',
    ],
    [
      'Company',
      'One short sound turns a single body into many.',
      'ship find star|ship find stars|drones see ship|star follow moon',
      'stars see drones|moons follow ships',
      'One star split into a crowd of tiny lights.',
    ],
    [
      'Scale',
      'When number and color meet, number comes last in the group.',
      'ships.blue see moon|ship.blue see moon|star.small call drones.red|gate.old find ship.red',
      'drones.small find gates.blue|moon.red call stars.old',
      'Each little scout carried a key cut from ice.',
    ],
    [
      'Refusal',
      'A warning goes immediately before the action it cancels.',
      'ship open gate|ship open.n gate|moon see drone|star call.n ship',
      'drone see.n moon|ship call.n gate',
      'We sent the warning twice. Somebody had already turned the key.',
    ],
    [
      'Tomorrow',
      'The very last sound can push the whole message into tomorrow.',
      'ship find home|ship find.f home|child follow ship|drone save.f child',
      'child find.f drone|ship save.f home',
      'A child on the other side answered in my voice.',
    ],
    [
      'Promise',
      'Negation and future wrap around the same verb.',
      'drone follow.fn ship|ship follow.f drone|star see.n moon|child call sun',
      'sun call.fn child|moon follow.fn star',
      'The sun went dark. The radio stayed warm.',
    ],
    [
      'Lifeboats',
      'Both noun groups can grow. Divide them before you translate.',
      'drone carry seed|drones carry seeds|ship.red hide child|child.small find.f home.blue',
      'ships.small carry seeds.red|child hide.f home',
      'We filled the cabins with seeds and gave the bridge to the smallest passenger.',
    ],
    [
      'Decoy',
      'Two copies of a noun can take different modifiers.',
      'ship.old see ships.red|ship.blue follow ship|gate open.n gate.small|drone carry.f drone',
      'ships.red follow.n ship.old|drone.small carry.f drones.blue',
      'We sent our old hull through first. A second fleet came back.',
    ],
    [
      'Blackout',
      'Look for the future marker even on a negative transmission.',
      'stars.old hide.fn moon|ship.blue save.n sun|drone follow stars.red|seed.small call.f ship',
      'drones.blue save.fn sun.red|moons.small hide.n stars.old',
      'Thousands of points of light went out. We were flying through soil.',
    ],
    [
      'First light',
      'Keep both noun groups in order, then handle time and denial.',
      'seeds.blue open.f gates|ship.old hide.fn home|drone.red carry sun.small|star save.n seeds.red',
      'ships.old hide.fn seeds.blue|seeds.red open.f suns.small',
      'Dawn broke under our feet. On every frequency, the sound of a garden waking.',
    ],
  ].map(([name, help, logs, orders, end]) => ({
    name,
    help,
    logs: logs.split('|').map(message),
    orders: orders.split('|').map(message),
    end,
  }));
  function rack(i) {
    const page = logbook[i >> 1],
      goal = page.orders[i % 2].tx;
    const tokens = goal.slice(),
      choices = [...new Set(page.logs.flatMap((m) => m.tx))].filter((x) => !tokens.includes(x));
    let seed = i + 37;
    const pick = (n) => (seed = (seed * 16807) % 2147483647) % n;
    while (tokens.length < Math.min(10, goal.length + 3) && choices.length)
      tokens.push(...choices.splice(pick(choices.length), 1));
    for (let j = tokens.length - 1; j; j--) {
      const k = pick(j + 1);
      [tokens[j], tokens[k]] = [tokens[k], tokens[j]];
    }
    return tokens;
  }
  function check(i, row) {
    const goal = logbook[i >> 1].orders[i % 2].tx,
      keys = rack(i);
    if (
      row.length > goal.length ||
      row.some((x, k) => x < 0 || x >= keys.length || row.indexOf(x) !== k)
    )
      return -1;
    return row.filter((x, k) => keys[x] === goal[k]).length;
  }
  function starlingo(u) {
    const { s, el, button, hotkeys, metrics, guide, score, say, stage } = u;
    const ink = '#0f202d',
      green = '#7bf7c1',
      white = '#edfff9',
      gold = '#ffcf82',
      slate = '#203b49';
    const style = (a, o) => Object.assign(a.style, o);
    const area = el('div', stage);
    style(area, {
      maxWidth: '700px',
      margin: 'auto',
      padding: '14px',
      background: ink,
      color: white,
      font: 'bold 15px/1.35 Consolas,monospace',
    });
    const banner = el('div', area),
      samples = el('div', area),
      prompt = el('div', area),
      answer = el('div', area),
      keyboard = el('div', area);
    style(banner, {
      color: green,
      letterSpacing: '1px',
      borderBottom: '2px dashed #396372',
      paddingBottom: '8px',
    });
    style(prompt, { color: gold, margin: '10px 0', fontSize: '17px' });
    style(answer, { display: 'flex', justifyContent: 'center', gap: '4px', marginBottom: '12px' });
    style(keyboard, { display: 'grid', gap: '6px', gridTemplateColumns: 'repeat(5,1fr)' });
    const logs = Array.from({ length: 4 }, () => {
      const row = el('div', samples);
      style(row, {
        display: 'flex',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        columnGap: '16px',
        padding: '6px 0',
        borderBottom: '1px solid #305363',
      });
      const left = el('div', row),
        right = el('div', row);
      style(left, { color: green });
      return [left, right];
    });
    let f,
      goal,
      tokens,
      highlight = -1,
      note = '',
      checked = false;
    const row = () => s.logs[s.page],
      won = () => !!s.sent[s.page];
    function paint(n = 0) {
      const i = s.page,
        count = s.stamps.filter(Boolean).length,
        r = row(),
        g = goal.tx.length;
      banner.textContent =
        '◉ ' +
        (Math.floor(i / 2) + 1) +
        '/12  ' +
        f.name.toUpperCase() +
        '   ·   ' +
        (i % 2 ? 'B' : 'A') +
        '   ı▂▅▃▁';
      logs.forEach(([l, r], k) => {
        l.replaceChildren();
        f.logs[k].tx.forEach((x, j) => {
          const sound = el('span', l, (j ? ' ' : '') + x);
          if (highlight >= 0 && x === tokens[highlight])
            style(sound, { color: gold, textDecoration: 'underline' });
        });
        r.textContent = f.logs[k].en;
      });
      prompt.textContent = (won() ? '✓ ' : 'Send   › ') + goal.en;
      answer.replaceChildren();
      for (let j = 0; j < g; j++) {
        const b = button(r[j] === undefined ? '·' : tokens[r[j]], () => remove(j), answer);
        b.setAttribute(
          'aria-label',
          'Slot ' +
            (j + 1) +
            ' ' +
            (b.textContent === '·' ? 'empty' : b.textContent) +
            (checked && tokens[r[j]] !== goal.tx[j] ? ' misplaced' : ''),
        );
        b.disabled = won() || r[j] === undefined;
        style(b, {
          padding: '6px 0',
          flex: '1',
          maxWidth: '58px',
          minWidth: '0',
          color: ink,
          opacity: 1,
          font: 'bold 16px Consolas,monospace',
          background:
            r[j] === undefined
              ? slate
              : won()
                ? green
                : checked && tokens[r[j]] !== goal.tx[j]
                  ? '#ff9b97'
                  : gold,
        });
      }
      keys.forEach((b, j) => {
        b.hidden = j >= tokens.length;
        b.disabled = won() || r.includes(j);
        if (!b.hidden) {
          b.textContent = ((j + 1) % 10) + ' ' + tokens[j];
          style(b, {
            padding: '10px 0',
            font: 'bold 14px Consolas,monospace',
            background: highlight === j ? gold : slate,
            color: highlight === j ? ink : white,
            borderColor: highlight === j ? gold : '#466678',
          });
        }
      });
      send.disabled = won() || r.length !== g;
      undo.disabled = won() || !r.length;
      help.disabled = won();
      retry.disabled = !won() || s.stamps[i] === 3;
      const sum = s.stamps.reduce((a, b) => a + b, 0);
      metrics(
        ['Sent', count + '/24'],
        ['Syllables', r.length + '/' + g],
        ['Signal', (won() ? s.stamps[i] : Math.max(1, 3 - s.cost[i])) + '/3'],
        ['Stars', sum + '/72'],
      );
      say(
        won()
          ? s.stamps[i] +
              (s.stamps[i] === 1 ? ' star. ' : ' stars. ') +
              (s.stamps[i ^ 1]
                ? f.end
                : i % 2
                  ? 'Signal received. J for the first line.'
                  : 'Signal received. Send the second line with N.')
          : note || f.help,
      );
      score(sum, n);
    }
    function clear() {
      highlight = -1;
      note = '';
      checked = false;
    }
    function add(j) {
      if (won() || j >= tokens.length || row().includes(j) || row().length === goal.tx.length) return;
      clear();
      row().push(j);
      highlight = j;
      paint(1);
    }
    function remove(j) {
      if (won() || j < 0 || j >= row().length) return;
      clear();
      row().splice(j, 1);
      paint();
    }
    function open(d) {
      clear();
      s.page = (s.page + d + 24) % 24;
      f = logbook[s.page >> 1];
      goal = f.orders[s.page % 2];
      tokens = rack(s.page);
      paint();
    }
    function spend() {
      s.cost[s.page] = Math.min(2, s.cost[s.page] + 1);
    }
    const map = {};
    const keys = Array.from({ length: 10 }, (_, k) => {
      const b = button('', () => add(k), keyboard);
      map[(k + 1) % 10] = () => add(k);
      return b;
    });
    const send = button('Transmit', () => {
      const i = s.page,
        hits = check(i, row());
      clear();
      if (hits === goal.tx.length) {
        s.sent[i] = 1;
        s.stamps[i] = Math.max(1, s.stamps[i], 3 - s.cost[i]);
      } else {
        spend();
        checked = true;
        note = hits + ' in place. Tap a pink syllable to remove it. The rest slide left.';
      }
      paint(1);
    });
    const undo = button('Undo', () => remove(row().length - 1));
    const help = button('Hint', () => {
      clear();
      const r = row(),
        j = goal.tx.findIndex((x, k) => tokens[r[k]] !== x);
      if (j < 0) {
        note = 'Ready to transmit.';
        return paint();
      }
      spend();
      highlight = tokens.findIndex((x, k) => goal.tx[j] === x && !r.slice(0, j).includes(k));
      note =
        'Slot ' + (j + 1) + ' needs ' + tokens[highlight] + '. Check the underlined sounds in the logs.';
      paint();
    });
    const retry = button('Replay for stars', () => {
      if (s.stamps[s.page] === 3) return;
      s.sent[s.page] = 0;
      s.cost[s.page] = 0;
      s.logs[s.page] = [];
      open(0);
    });
    button('Previous', () => open(-1));
    button('Next signal', () => open(1));
    hotkeys({
      ...map,
      Backspace: () => undo.click(),
      u: () => undo.click(),
      Enter: () => send.click(),
      h: () => help.click(),
      j: () => open(-1),
      n: () => open(1),
      r: () => retry.click(),
    });
    guide(
      'Learn the radio language from each set of four translations. Send the gold sentence using the numbered keys (1–9 and 0). Tapping a sound underlines its matches. Tap a filled slot to remove it or use U to undo. Enter transmits. A wrong transmission or a hint (H) costs one of three stars, down to one. Replay a finished line with R to improve its score. J/N switch lines. Finish both lines of each chapter to hear the reply.',
    );
    s.logs.forEach((r, i) => {
      const hits = check(i, r);
      if (hits < 0) s.logs[i] = [];
      if (!s.stamps[i] || hits !== logbook[i >> 1].orders[i % 2].tx.length) s.sent[i] = 0;
    });
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { starlingo, message, logbook, rack, check };
  else root.Cabinets.games.starlingo = starlingo;
})(globalThis);
