(function (root) {
  'use strict';
  const rolls = [
    'NETWORK PLANET WORKSHOP OPERA',
    'ORBIT HARBOR CELERY BITTER TERRACE',
    'HOUSEBOAT DAYLIGHT BOATHOUSE LIGHTHOUSE EARTH',
    'WAYPOINT RAILWAY SIDERAIL RESTLESS INTEREST',
    'TENT TRYOUT YOUTH FASTEN THYME ENTRY',
    'THORN NETTLE WORKSHOP HORNET PLANET NETWORK',
    'OWLET CEDAR LETTER RAINBOW BOWL TERRACE',
    'MAILBOX ERROR BITTER EMAIL BOXER ORBIT ERMINE',
    'MERIT TIMER PLEDGE MEALTIME TEMPLE ITEM EAST',
    'RADAR ERA ROOMMATE LOCKER AMBER ARCHER TEAM',
    'GONG LANDING DRAGON GHOST STEAM MARE REDWOOD WOODLAND',
    'TURNIP OPERA SECRET POSTER OUTPOST ERASE STEREO RETURN',
    'ECHO SHELL PADDLE OWL LILYPAD LEMON MONEY EYELASH',
    'KETTLE INGOT GERM SINGER RISING OTTER ENDING EARTHQUAKE ERMINE',
    'NEWSPAPER PAPERCLIP EARN GEAR REED STICKER NAPKIN LIPSTICK EDGE',
    'SWORD HOGWASH GROUNDHOG PLAYGROUND ONION WORDPLAY NOTEBOOK HERON BOOKCASE',
    'ANCHOR TOOTH MENTOR DENT YOGA ORNAMENT HORN TORY GARDEN',
    'DROPLET BRUSHFIRE TERM YARD TOOTHBRUSH PLACEMAT FIREPLACE CHERRY MATCH',
  ].map((line) => line.split(' '));
  function join(a, b) {
    for (let k = Math.min(a.length, b.length) - 1; k > 0; k--) if (a.endsWith(b.slice(0, k))) return k;
    return 0;
  }
  function measure(words, path) {
    let used = 0,
      missing = 0,
      links = [];
    for (const [i, n] of path.entries()) {
      const k = i ? join(words[path[i - 1]], words[n]) : 0;
      links.push(k);
      used += words[n].length - k;
      if (i && !k) missing++;
    }
    return { used, missing, links };
  }
  // A state needs only the open end and the remaining (at most nine) type blocks.
  function solve(words) {
    const table = words.map((a) => words.map((b) => join(a, b))),
      memo = new Map();
    function best(last, mask) {
      if (!mask) return { gain: 0, path: [] };
      const key = last * 512 + mask;
      if (memo.has(key)) return memo.get(key);
      let top = { gain: -1, path: [] };
      for (let i = 0; i < words.length; i++) {
        if (!(mask & (1 << i))) continue;
        const link = last === -1 ? 0 : table[last][i];
        if (last !== -1 && !link) continue;
        const next = best(i, mask ^ (1 << i));
        if (next.gain !== -1 && link + next.gain > top.gain)
          top = { gain: link + next.gain, path: [i, ...next.path] };
      }
      memo.set(key, top);
      return top;
    }
    const rest = best(-1, (1 << words.length) - 1);
    return rest.gain < 0 ? null : rest.path;
  }
  function replay(words, log) {
    const path = [];
    for (const n of log) {
      const i = n % 9;
      if (i >= words.length || path.includes(i)) break;
      if (path.length && !(n >= 9 ? join(words[i], words[path[0]]) : join(words[path.at(-1)], words[i])))
        break;
      if (n >= 9) path.unshift(i);
      else path.push(i);
    }
    return path;
  }
  // Collapse the printed run to a single block. A hint may extend either end.
  function hint(words, path, target) {
    if (!path.length) return solve(words)[0];
    const order = words.map((_, i) => i).filter((i) => !path.includes(i));
    const { links } = measure(words, path);
    const run = path.map((n, i) => words[n].slice(links[i])).join('');
    const parts = [run, ...order.map((n) => words[n])];
    const p = solve(parts);
    if (!p || measure(parts, p).used !== target) return -1;
    const j = p.indexOf(0);
    return j ? 9 + order[p[j - 1] - 1] : order[p[1] - 1];
  }
  function ribbon(u) {
    const { s, el, stage, button, guide, say, metrics, score, hotkeys, canvas } = u;
    const { c, rect, dot, text, line } = canvas('Overlapping letterpress proof', 820, 388);
    const ink = '#2c2033',
      paper = '#ffe9bf',
      mint = '#98f3ce',
      gold = '#ffcd68';
    const rack = el('div', stage);
    Object.assign(rack.style, {
      display: 'grid',
      gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
      gap: '5px',
      maxWidth: '800px',
      margin: '6px auto 10px',
      padding: '0 5px',
    });
    let words,
      log,
      target,
      left = false,
      review = false,
      tip = -2;
    const tiles = Array.from({ length: 9 }, (_, i) => {
      const b = button('', () => play(i), rack);
      Object.assign(b.style, {
        font: 'bold clamp(12px,3vw,18px) monospace',
        padding: '8px 1px',
        letterSpacing: 0,
        minHeight: '42px',
        borderRadius: '5px',
      });
      return b;
    });
    function proof(path, data) {
      const pitch = Math.min(31, 740 / Math.max(data.used, target)),
        start = 38;
      rect(0, 0, 820, 388, '#37243e');
      rect(12, 16, 796, 356, paper);
      for (let i = 0; i < 10; i++) for (const x of [24, 796]) dot(x, 31 + i * 36, 5, '#37243e');
      for (let i = 0; i < Math.max(data.used, target); i++) {
        const x = start + i * pitch;
        rect(x + 1, 30, pitch - 2, 9, i < data.used ? (i >= target ? '#d04036' : '#458274') : '#d4b886');
        if (i % 5 === 4) rect(x + pitch - 3, 40, 2, 5, ink);
      }
      if (!path.length) {
        text('R I B B O N   T Y P E', 410, 98, 34, ink);
        'STARTS'.split('').forEach((letter, i) => {
          const x = 310 + 40 * i,
            color = i === 2 || i === 3 ? '#b83a34' : ink;
          if (i < 4) text(letter, x, 165, 36, color);
          if (i >= 2) text(letter, x, 202, 36, color);
        });
        text('STAR + ARTS = STARTS', 410, 260, 25, ink);
        text('Stack shared letters to save paper', 410, 316, 31, ink);
      } else {
        const step = Math.min(48, 292 / words.length),
          offset = 193 - (step * (path.length - 1)) / 2;
        let col = 0;
        path.forEach((n, row) => {
          const y = offset + step * row,
            k = data.links[row],
            word = words[n];
          col -= k;
          const x = start + pitch * col;
          rect(x, y - step * 0.45, word.length * pitch, step * 0.9, row % 2 ? '#efd6a7' : '#fffbde');
          for (let j = 0; j < word.length; j++) {
            if (j < k || j >= word.length - (data.links[row + 1] || 0))
              rect(
                x + j * pitch + 1,
                y - step * 0.45,
                pitch - 2,
                step * 0.9,
                j < k ? '#7ed4b4' : '#afebd3',
              );
            text(word[j], x + (j + 0.5) * pitch, y, Math.min(step * 0.81, pitch * 1.43), ink);
          }
          if (!review && row === (left ? 0 : path.length - 1))
            text(left ? '◀' : '▶', left ? x - 10 : x + word.length * pitch + 10, y, 18, '#bc3123');
          col += word.length;
        });
      }
      line(35, 353, 785, 353, '#d6ae7d', 2);
      c.setAttribute(
        'aria-label',
        path.length
          ? path.map((i) => words[i]).join(' then ') + ' · ' + data.used + ' letters'
          : 'Example. STAR and ARTS share AR.',
      );
    }
    function show(actions = 0) {
      const i = s.page,
        path = review ? s.best[i] : replay(words, log),
        d = measure(words, path),
        done = path.length === words.length;
      const grade = d.used === target ? 3 : d.used <= target + 2 ? 2 : 1;
      if (done && !review && (!s.best[i].length || measure(words, s.best[i]).used > d.used)) {
        s.best[i] = path.slice();
        s.stars[i] = grade;
      }
      proof(path, d);
      let moves = 0;
      tiles.forEach((b, j) => {
        const w = words[j];
        b.hidden = !w;
        if (!w) return;
        const pos = path.indexOf(j),
          k = path.length ? (left ? join(w, words[path[0]]) : join(words[path.at(-1)], w)) : 0;
        b.disabled = review || pos >= 0 || (!!path.length && !k);
        if (!b.disabled) moves++;
        const lit = tip >= 0 && tip % 9 === j;
        b.style.background = lit
          ? gold
          : pos >= 0
            ? '#413348'
            : b.disabled
              ? '#201d32'
              : path.length
                ? mint
                : paper;
        b.style.color = b.disabled ? '#e6dbea' : ink;
        b.style.opacity = b.disabled && pos < 0 ? '.64' : '1';
        b.textContent = j + 1 + ' ' + w;
        b.setAttribute(
          'aria-label',
          b.textContent + (pos >= 0 ? ', printed at ' + (pos + 1) : k ? ', overlaps ' + k : ''),
        );
      });
      side.textContent = left ? '◀ Prepend' : 'Append ▶';
      undo.disabled = clear.disabled = review || !log.length;
      side.disabled = assist.disabled = review || done;
      watch.disabled = !s.best[i].length;
      watch.textContent = review ? 'My draft' : 'Best print';
      const stars = s.stars.reduce((a, b) => a + b, 0);
      metrics(
        ['Roll', i + 1 + '/18'],
        ['Type', path.length + '/' + words.length],
        ['Paper', d.used + ' / ' + target],
        ['Stars', stars + '/54'],
      );
      let msg = path.length
        ? moves
          ? (left ? 'Prepend to ' + words[path[0]] : 'Append to ' + words[path.at(-1)]) +
            ' · Mint keys fit. Swap ends with F.'
          : 'No fit here. Switch ends or undo a block.'
        : i === 0
          ? 'Start with PLANET. Its last three letters start another word.'
          : 'Choose any block. Use each once and aim for ' + target + ' letters.';
      if (done)
        msg =
          (review ? 'Best print · ' : '') +
          ['', 'Bronze', 'Silver', 'Gold'][grade] +
          ' · ' +
          d.used +
          ' letters. ' +
          (grade === 3 ? 'Shortest possible!' : 'Save ' + (d.used - target) + ' more for gold.') +
          ' Press N for another roll.';
      else if (tip === -1) msg = 'This run can’t reach gold. Undo a block and check again.';
      else if (tip >= 0)
        msg =
          (path.length ? (left ? 'Prepend ' : 'Append ') : 'Start with ') +
          words[tip % 9] +
          '. This keeps a shortest print possible.';
      say(msg);
      score(stars, actions);
    }
    function play(j) {
      if (review || !words[j] || tiles[j].disabled) return;
      log.push(j + (left ? 9 : 0));
      tip = -2;
      show(1);
    }
    const side = button('Append ▶', () => {
      left = !left;
      tip = -2;
      show();
    });
    const undo = button('Undo', () => {
      left = log.pop() >= 9;
      tip = -2;
      show();
    });
    const clear = button('Clear roll', () => {
      log.length = 0;
      left = false;
      tip = -2;
      show();
    });
    const assist = button('Hint', () => {
      tip = hint(words, replay(words, log), target);
      if (tip >= 0) left = tip >= 9;
      show();
    });
    const watch = button('Best print', () => {
      review = !review;
      tip = -2;
      show();
    });
    function visit(delta) {
      s.page = (s.page + delta + rolls.length) % rolls.length;
      words = rolls[s.page];
      log = s.logs[s.page];
      log.length = replay(words, log).length;
      const saved = s.best[s.page];
      if (
        saved.length !== words.length ||
        saved.some((n) => n >= 9) ||
        replay(words, saved).length !== words.length
      )
        s.best[s.page] = [];
      target = measure(words, solve(words)).used;
      left = review = false;
      tip = -2;
      show();
    }
    button('Previous', () => visit(-1));
    button('Next roll', () => visit(1));
    const keys = {
      u: () => undo.click(),
      f: () => side.click(),
      r: () => clear.click(),
      h: () => assist.click(),
      b: () => watch.click(),
      n: () => visit(1),
      j: () => visit(-1),
    };
    tiles.forEach((b, i) => (keys[i + 1] = () => play(i)));
    hotkeys(keys);
    guide(
      'Choose blocks with 1–9 or tap. Join the end of one word to the beginning of another. The press always shares the longest match. Switch ends with F. Every complete chain earns bronze, within two letters of the shortest earns silver, and matching it earns gold. H suggests a move, U undoes, R clears this roll, B reviews your best. N/J change rolls.',
    );
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { ribbon, rolls, join, measure, solve, hint, replay };
  else root.Cabinets.games.ribbon = ribbon;
})(globalThis);
