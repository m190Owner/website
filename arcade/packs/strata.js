(function (root) {
  'use strict';
  // Each column reads from the bedrock up. Empty pools do not leave air pockets.
  const kinds = {
    S: ['Sand', '#ffd47b'],
    C: ['Clay', '#ff876b'],
    L: ['Lime', '#89e8be'],
    F: ['Flood', '#68c8ff'],
    E: ['Rain', '#dfebff'],
    U: ['Lift', '#dbacff'],
    D: ['Drop', '#fa93cf'],
    A: ['Ash', '#b6a4e2'],
  };
  const band = (m, n) => Array.from({ length: 7 }, (_, i) => i >= m && i <= n);
  function event(code) {
    const [k, a, b] = code;
    const value = +a,
      mask = b ? band(+a, +b) : band(0, 6);
    const range = b && code.slice(1) !== '06' ? ' ' + (+a + 1) + '–' + (+b + 1) : '';
    return { k, value, mask, label: kinds[k][0] + (k === 'F' ? ' ≤' + value : range) };
  }
  function apply(row, e) {
    const next = row.map((stack, i) => {
      if (!e.mask[i]) return stack;
      switch (e.k) {
        case 'U':
          return 'B' + stack;
        case 'D':
          return stack.slice(1);
        case 'F':
          return stack.padEnd(e.value, 'F');
        case 'E':
          return stack.slice(0, -1);
        default:
          return stack + e.k;
      }
    });
    return next.some((s) => s.length > 6) || next.every((s, i) => s === row[i]) ? null : next;
  }
  function rewind(f, path) {
    let row = f.start,
      used = 0,
      count = 0;
    for (const i of path) {
      if (used & (1 << i) || !f.deck[i]) break;
      const next = apply(row, f.deck[i]);
      if (!next) break;
      row = next;
      count++;
      used |= 1 << i;
    }
    return { row, used, count };
  }
  const match = (a, b) => a.every((v, i) => b[i] === v);
  function solve(f, row = f.start, used = 0, limit = 1) {
    const out = [],
      path = [];
    const full = (1 << f.deck.length) - 1;
    function walk(h, m) {
      if (m === full) {
        if (match(h, f.goal)) out.push(path.slice());
        return;
      }
      for (let i = 0; i < f.deck.length && out.length < limit; i++) {
        if (m & (1 << i)) continue;
        const v = apply(h, f.deck[i]);
        if (!v) continue;
        path.push(i);
        walk(v, m | (1 << i));
        path.pop();
      }
    }
    walk(row, used);
    return out;
  }
  const cliffs = [
    ['First shore', '0000000', 'S34 C06 L35', ['C', 'C', 'C', 'LCS', 'LCS', 'LC', 'C']],
    ['Tide line', '2100012', 'F4 C24 S34', ['BBFF', 'BFFF', 'CFFF', 'CSFF', 'CSFF', 'BFFF', 'BBFF']],
    ['Dry lake', '0011000', 'S05 E34 F3 A36', ['FFFS', 'FFFS', 'BFFS', 'BFFS', 'FFFS', 'AFFS', 'AFF']],
    ['Red canyon', '1110000', 'C06 E36 S34 C23', ['BC', 'BC', 'BCC', 'CS', 'CS', 'C', 'C']],
    [
      'High shelf',
      '0000000',
      'C36 S06 L34 U25 F2',
      ['FFS', 'FFS', 'BFS', 'BFLSC', 'BFLSC', 'BFSC', 'FFSC'],
    ],
    ['Sunken wood', '1111111', 'C13 L34 S26 D34 F1', ['B', 'BC', 'BCS', 'FCLS', 'FLS', 'BS', 'BS']],
    [
      'Blue streak',
      '0123210',
      'F4 U45 E23 S06 L05',
      ['SLFF', 'BSLF', 'BBLF', 'BBBL', 'BBBSL', 'BBSLF', 'SFFF'],
    ],
    [
      'Low country',
      '1111000',
      'F4 A06 D25 L05 S23 C34',
      ['BLFFA', 'BLFFA', 'SLFFA', 'SLFFCA', 'FFFFCA', 'FFFFA', 'FFFFA'],
    ],
    [
      'Two seas',
      '1002100',
      'L35 S06 C45 F3 F4 E15',
      ['BFFS', 'FFSF', 'FFSF', 'BBFS', 'BFFLS', 'FFFLS', 'FFFS'],
    ],
    ['Landslip', '0121100', 'L15 D05 A26 U26 F2 E46', ['FF', 'FFL', 'BBLA', 'BFLA', 'BLA', 'BLA', 'BA']],
    [
      'Ice age',
      '1121100',
      'C26 A06 U24 E23 S14 L06 F2',
      ['BFAL', 'BFALS', 'BBBLCS', 'BBLCS', 'BBALCS', 'FFALC', 'FFALC'],
    ],
    [
      'Rift valley',
      '1210121',
      'F3 D26 E16 C06 S06 U25 L46',
      ['BSC', 'BBS', 'BSF', 'SFF', 'BSC', 'BBSC', 'SC'],
    ],
    [
      'New islands',
      '0011100',
      'A14 L05 S06 U46 D26 F1 F4',
      ['FLSF', 'FLSA', 'FLSA', 'FLSA', 'BFLSA', 'BFLSF', 'BFSFF'],
    ],
    [
      'Deep time',
      '1210121',
      'A06 S06 L26 C15 E13 D16 F4 U26',
      ['BSAF', 'SAC', 'SACFL', 'SACFL', 'BSACL', 'BBSACL', 'BSAFL'],
    ],
  ].map(([name, base, codes, goal]) => ({
    name,
    start: [...base].map((n) => 'B'.repeat(+n)),
    deck: codes.split(' ').map(event),
    goal,
  }));
  const explain = {
    C: 'Lay down one red clay layer.',
    L: 'Lay down one mint limestone layer.',
    S: 'Lay down one yellow sand layer.',
    A: 'Leave one violet ash layer.',
    E: 'Wash away the surface layer of each nonempty column.',
    D: 'Lose the bottom layer of each nonempty column.',
    U: 'Push a new block of bedrock under the column.',
    F: 'Fill low columns with blue silt up to the marked height.',
  };
  function describe(e) {
    const cols = e.mask.map((inRange, i) => (inRange ? i + 1 : 0)).filter(Boolean);
    return (
      e.label +
      ' · ' +
      explain[e.k] +
      ' ' +
      (e.k === 'F'
        ? 'Level ' + e.value + '.'
        : cols.length === 7
          ? 'All columns.'
          : 'Columns ' + cols[0] + '–' + cols.at(-1) + '.')
    );
  }
  function advice(f, path) {
    const solution = solve(f)[0];
    let n = 0;
    while (n < path.length && path[n] === solution[n]) n++;
    return { restore: n, pick: solution[n] };
  }
  function strata(u) {
    const { s, canvas, el, stage, button, say, score, metrics, guide, hotkeys } = u;
    const { c, point, bg, text, rect, dot, line } = canvas(
      'Cliff cross sections. Left is your reconstruction, right is the sample. Tap a column to read its layers or a timeline tile to rewind.',
      700,
      418,
    );
    const ink = '#17182f',
      cream = '#fff0cd',
      gold = '#ffd47b',
      mint = '#89e8be';
    const names = { B: 'Basalt', F: 'Silt', S: 'Sand', C: 'Clay', L: 'Lime', A: 'Ash' };
    const path = () => s.paths[s.page];
    let f,
      pick = -1,
      view = -1,
      r,
      done,
      read = -1,
      tiles = [];
    const card = el('div', stage);
    card.style.cssText = 'text-align:center;font-size:14px;padding:7px;color:#fff0cd;min-height:38px';
    const deck = el('div', stage);
    deck.style.cssText =
      'display:flex;justify-content:center;gap:6px;max-width:680px;margin:auto;flex-wrap:wrap;padding:4px';
    const shade = (k) => (k === 'B' ? '#9ca9bd' : kinds[k][1]);
    function panel(origin, row, title, col, old) {
      text(title, origin + 147, 20, 23, col);
      rect(origin - 4, 39, 302, 234, '#312d49');
      for (let i = 0; i < 7; i++) {
        const x = origin + i * 42;
        rect(x + 1, 41, 40, 228, i === read ? '#716058' : i % 2 ? '#323858' : '#272d4d');
        for (let j = 0; j < 6; j++) {
          const y = 231 - j * 38,
            k = row[i][j];
          if (k) {
            rect(x + 1, y, 40, 36, shade(k));
            rect(x + 1, y + 30, 40, 6, '#3b202339');
            for (let a = 0; a < 4; a++)
              rect(
                x + 4 + ((a * 17 + i * 3 + j * 11) % 32),
                y + 3 + ((a * 5 + j * 13) % 28),
                3,
                3,
                '#17182f52',
              );
            text(k, x + 21, y + 18, 22, ink);
          } else {
            line(x + 5, y + 35, x + 37, y + 35, '#ffffff1f');
          }
          if (old && k !== old[i][j]) {
            for (const a of [0, 34]) rect(x, y + a, 42, 3, '#fffdf2');
            for (const a of [0, 39]) rect(x + a, y, 3, 37, '#fffdf2');
          }
        }
        const exact = row[i] === f.goal[i];
        text(i + 1, x + 21, 292, 23, i === read ? gold : old && exact ? mint : cream);
        if (old && exact) rect(x + 6, 305, 30, 3, mint);
      }
    }
    function draw(row) {
      bg(ink);
      panel(
        30,
        row,
        view >= 0 ? 'Event ' + view : pick >= 0 ? 'Preview' : 'Your cliff',
        pick >= 0 ? gold : cream,
        r.row,
      );
      panel(376, f.goal, 'Sample', mint);
      text('→', 350, 156, 27, cream);
      text(s.page + 1 + ' · ' + f.name, 30, 331, 23, cream, 'left');
      text('Layers ↑', 670, 331, 21, mint, 'right');
      const n = f.deck.length + 1,
        w = 640 / n;
      for (let i = 0; i < n; i++) {
        const x = 30 + i * w;
        const k =
          i === 0
            ? 'B'
            : i <= path().length
              ? f.deck[path()[i - 1]].k
              : i === path().length + 1 && pick >= 0
                ? f.deck[pick].k
                : null;
        const active = i === (view >= 0 ? view : path().length);
        rect(x, 353, w - 5, 53, active ? cream : '#403b5d');
        rect(x + 3, 356, w - 11, 47, k ? shade(k) : ink);
        text(
          i === 0 ? '0' : k ? (i > path().length ? '?' : path()[i - 1] + 1) + '·' + k : '·',
          x + (w - 5) / 2,
          381,
          22,
          k ? ink : cream,
        );
      }
    }
    function detail(row, i) {
      return (row[i] && [...row[i]].map((k) => names[k]).join(' → ')) || 'bare';
    }
    function show(msg = '', actions = 0) {
      const state = rewind(f, path().slice(0, view < 0 ? path().length : view));
      r = state;
      done = view < 0 && path().length === f.deck.length && match(r.row, f.goal);
      if (done) s.medals[s.page] = Math.max(s.medals[s.page], s.help[s.page] ? 1 : 2);
      const e = f.deck[pick],
        proposed = e && apply(r.row, e);
      const row = proposed || r.row;
      const exact = row.filter((v, i) => f.goal[i] === v).length;
      const stars = s.medals.reduce((a, b) => a + b, 0);
      metrics(
        ['Cliff', s.page + 1 + '/14'],
        ['Events', (view < 0 ? path().length : view) + '/' + f.deck.length],
        ['Matched', exact + '/7'],
        ['Stars', stars + '/28'],
      );
      for (const [i, b] of tiles.entries()) {
        const played = !!(r.used & (1 << i));
        b.disabled = view >= 0 || played || done;
        b.textContent = (played ? '✓ ' : i + 1 + ' · ') + f.deck[i].label;
        b.style.background = i === pick ? shade(f.deck[i].k) : '#25253e';
        b.style.color = i === pick ? ink : shade(f.deck[i].k);
        b.setAttribute('aria-pressed', i === pick);
      }
      card.textContent =
        read >= 0
          ? 'Column ' +
            (read + 1) +
            ' from base up · Yours ' +
            detail(row, read) +
            ' / Sample ' +
            detail(f.goal, read)
          : e
            ? describe(e)
            : done
              ? 'History restored · ' +
                path()
                  .map((i) => f.deck[i].label)
                  .join(' → ')
              : 'B = basalt · S = sand · C = clay · L = limestone · F = silt · A = ash';
      commit.disabled = !proposed || done || view >= 0;
      undo.disabled = !path().length || view >= 0;
      review.disabled = !path().length;
      review.textContent = view < 0 ? 'Timeline' : 'Return';
      for (const b of [prev, next, fork]) b.hidden = view < 0;
      prev.disabled = view <= 0;
      next.disabled = view < 0 || view === path().length;
      fork.disabled = view < 0 || view === path().length;
      hint.disabled = done || view >= 0;
      reset.disabled = view >= 0;
      say(
        msg ||
          (view >= 0
            ? 'Use Keep to discard later events or Return to leave the history intact.'
            : done
              ? s.help[s.page]
                ? 'One star. Rebuild without hints for two.'
                : 'Two stars! Every layer matches.'
              : e
                ? proposed
                  ? 'White edges show the changes. Apply or tap the same event again.'
                  : 'This changes nothing or exceeds six layers. Choose another event.'
                : path().length === f.deck.length
                  ? 'Some layers differ. Rewind the timeline or undo your last event.'
                  : 'Use every event once. Select a card to preview. Tap a column to read it.'),
      );
      draw(row);
      score(stars, actions);
    }
    function clear() {
      view = pick = read = -1;
    }
    function load() {
      clear();
      f = cliffs[s.page];
      path().length = rewind(f, path()).count;
      deck.replaceChildren();
      tiles = f.deck.map((e, i) => {
        const b = button(e.label, () => choose(i), deck);
        b.style.cssText =
          'padding:9px 10px;min-height:42px;font-size:14px;border-bottom:3px solid ' + shade(e.k);
        return b;
      });
      show();
    }
    function choose(i) {
      if (!tiles[i] || tiles[i].disabled) return;
      if (i === pick) {
        commit.click();
        return;
      }
      read = -1;
      pick = i;
      show();
    }
    const commit = button('Apply', () => {
      path().push(pick);
      clear();
      show('', 1);
    });
    const undo = button('Undo', () => {
      path().pop();
      clear();
      show();
    });
    const review = button('Timeline', () => {
      const back = view >= 0;
      clear();
      if (!back) view = 0;
      show();
    });
    function inspect(i) {
      clear();
      view = i;
      show();
    }
    const prev = button('Earlier', () => inspect(view - 1)),
      next = button('Later', () => inspect(view + 1));
    const fork = button('Keep', () => {
      path().length = view;
      clear();
      show('Rewound. Pick another event.');
    });
    const hint = button('Hint', () => {
      const a = advice(f, path());
      s.help[s.page] = 1;
      read = pick = -1;
      if (a.restore < path().length) {
        view = a.restore;
        show('Your history diverges after ' + view + ' events. Press Keep to rewind.');
      } else {
        pick = a.pick;
        show('Try ' + f.deck[pick].label + ' next. You can still earn two stars on a fresh attempt.');
      }
    });
    const reset = button('Rebuild', () => {
      path().length = 0;
      s.help[s.page] = 0;
      clear();
      show();
    });
    function visit(d) {
      s.page = (s.page + d + cliffs.length) % cliffs.length;
      load();
    }
    button('Previous', () => visit(-1));
    button('Next cliff', () => visit(1));
    const keys = {
      g: () => commit.click(),
      ' ': () => commit.click(),
      u: () => undo.click(),
      v: () => review.click(),
      ArrowLeft: () => prev.click(),
      ArrowRight: () => next.click(),
      k: () => fork.click(),
      r: () => reset.click(),
      h: () => hint.click(),
      n: () => visit(1),
      p: () => visit(-1),
      Escape: () => {
        clear();
        show();
      },
    };
    for (let i = 0; i < 8; i++) keys[i + 1] = () => choose(i);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 353 && y <= 406 && x >= 30 && x < 670) {
        const i = Math.floor(((x - 30) * (f.deck.length + 1)) / 640);
        if (i <= path().length) inspect(i);
      } else if (y > 38 && y < 310) {
        const i = Math.floor((x - (x >= 376 ? 376 : 30)) / 42);
        if (i >= 0 && i < 7) {
          read = read === i ? -1 : i;
          show();
        }
      }
    };
    guide(
      'Reconstruct the sample on the right, building upward from basalt. Each number range marks columns from the left. Rain removes the top layer, Drop removes the bottom, Lift inserts basalt below, and Flood fills up to a height with silt. A move must change the cliff and fit six layers. Select 1–8 to preview, G to apply, U to undo. V and arrow keys review the timeline. K keeps the earlier layers. H hints for one star. Rebuild with R for a fresh two-star attempt. N/P switch cliffs.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { strata, cliffs, event, apply, match, rewind, solve, advice };
  else root.Cabinets.games.strata = strata;
})(globalThis);
