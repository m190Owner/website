(function (root) {
  'use strict';
  // Frames on a six by four negative. A lamp may reflect at either edge.
  function bounce(x, n) {
    const m = n * 2 - 2,
      k = ((x % m) + m) % m;
    return k < n ? k : m - k;
  }
  function develop(lamps, t) {
    return lamps.reduce(
      (bits, [x, y, dx, dy]) => bits | (1 << (bounce(x + t * dx, 6) + 6 * bounce(y + t * dy, 4))),
      0,
    );
  }
  const pop = (n) => {
    let k = 0;
    while (n) {
      n &= n - 1;
      k++;
    }
    return k;
  };
  function make([name, lamps, goal, length, limit]) {
    const reel = Array.from({ length }, (_, i) => develop(lamps, i));
    return { name, lamps, reel, goal, limit };
  }
  function negative(f, shots) {
    let lit = 0,
      burn = 0;
    for (const i of shots) {
      burn |= lit & f.reel[i];
      lit |= f.reel[i];
    }
    const extra = lit & ~f.goal;
    return { lit, burn, extra, left: pop(f.goal & ~lit), done: !burn && lit === f.goal };
  }
  function solve(f, shots = [], all = false) {
    const { lit, burn, extra } = negative(f, shots);
    const paths = [];
    function add(used, path, start) {
      if (used === f.goal) {
        paths.push(path);
        return;
      }
      if (path.length + shots.length >= f.limit) return;
      for (let i = start; i < f.reel.length; i++) {
        const frame = f.reel[i];
        if (frame & (used | ~f.goal)) continue;
        add(used | frame, path.concat(i), i + 1);
        if (!all && paths.length) return;
      }
    }
    if (!burn && !extra) add(lit, [], 0);
    return paths;
  }
  const plates = [
    [
      'Twin moons',
      [
        [3, 1, 0, 1],
        [1, 3, -1, -1],
      ],
      2622080,
      6,
      2,
    ],
    [
      'Cat eyes',
      [
        [4, 2, -1, 1],
        [3, 3, -1, 1],
        [0, 0, -1, -1],
      ],
      2181249,
      8,
      2,
    ],
    [
      'Fox ears',
      [
        [4, 3, 0, 1],
        [2, 3, -1, 0],
      ],
      6095872,
      10,
      3,
    ],
    [
      'The arch',
      [
        [4, 0, 1, -1],
        [5, 1, 1, 1],
        [1, 0, 0, 1],
      ],
      2713746,
      12,
      3,
    ],
    [
      'Swing',
      [
        [4, 3, 1, 1],
        [4, 3, 0, 1],
        [5, 2, -1, -1],
      ],
      4662552,
      12,
      3,
    ],
    [
      'Orbit',
      [
        [3, 1, 0, -1],
        [4, 0, 1, 1],
        [1, 3, 0, -1],
        [5, 1, -1, 1],
      ],
      2747019,
      14,
      3,
    ],
    [
      'Dragonfly',
      [
        [3, 3, -1, 1],
        [0, 2, -1, -1],
        [1, 3, 1, 1],
      ],
      11098773,
      16,
      4,
    ],
    [
      'High tide',
      [
        [0, 0, 1, 1],
        [3, 1, 0, 1],
        [1, 2, 1, 0],
      ],
      2880137,
      18,
      4,
    ],
    [
      'Sparks',
      [
        [1, 0, 1, 1],
        [5, 1, 0, 1],
        [4, 1, 1, 1],
        [5, 3, -1, 0],
      ],
      16690538,
      18,
      4,
    ],
    [
      'Comet',
      [
        [0, 3, 0, -1],
        [0, 0, 1, -1],
        [1, 3, 1, 1],
        [1, 2, 0, 1],
      ],
      11369175,
      20,
      4,
    ],
    [
      'Twilight',
      [
        [4, 2, 1, 1],
        [5, 1, -1, 0],
        [0, 3, 1, -1],
      ],
      4190144,
      21,
      5,
    ],
    [
      'Milky Way',
      [
        [0, 1, 1, 0],
        [0, 1, -1, -1],
        [2, 0, -1, 0],
        [0, 0, 1, -1],
      ],
      8255455,
      23,
      5,
    ],
    [
      'Night owl',
      [
        [0, 2, 1, 0],
        [0, 3, -1, 0],
        [2, 3, 1, 1],
        [0, 2, -1, -1],
      ],
      14679511,
      26,
      5,
    ],
    [
      'Fire dance',
      [
        [4, 2, 1, 1],
        [5, 0, -1, -1],
        [5, 0, -1, 0],
      ],
      11269503,
      30,
      6,
    ],
  ].map(make);
  function darkroom(u) {
    const { s, canvas, metrics, button, say, guide, hotkeys, score, loop } = u;
    const { c, rect, dot, line, text, point } = canvas('Photographic light table', 790, 478);
    const ink = '#171522',
      paper = '#ffebcc',
      amber = '#ffb954',
      red = '#ff7776',
      green = '#6ceace',
      dim = '#564454';
    let f,
      selected = -1,
      timer = 0,
      playing = false,
      status = '',
      print = false,
      flash = 0;
    const shots = () => s.logs[s.page],
      frame = () => s.frames[s.page],
      photo = () => negative(f, shots());
    const includes = (i) => shots().includes(i);
    const now = () => f.reel[frame()];
    const center = (i) => [55 + (i % 6) * 75, 65 + Math.floor(i / 6) * 75];
    const strip = (i) => [510 + (i % 5) * 57, 89 + Math.floor(i / 5) * 54];
    function paint() {
      const p = photo();
      rect(0, 0, 790, 478, ink);
      rect(12, 20, 455, 315, '#332339');
      for (let i = 0; i < 24; i++) {
        const [x, y] = center(i),
          b = 1 << i,
          lit = p.lit & b,
          bad = (p.burn | p.extra) & b,
          goal = f.goal & b,
          here = now() & b;
        rect(x - 34, y - 34, 68, 68, i === selected ? paper : '#473848');
        rect(x - 30, y - 30, 60, 60, '#241f31');
        if (goal) dot(x, y, 23, green);
        dot(x, y, 18, ink);
        if (lit) {
          dot(x, y, 16, bad ? red : green);
          if (!bad) dot(x - 4, y - 4, 6, paper);
          else text('×', x, y, 27, ink);
        }
        if (!print && here) {
          for (const d of [-1, 1]) {
            line(x + 25 * d, y - 10, x + 25 * d, y + 10, amber, 6);
            line(x - 10, y + 25 * d, x + 10, y + 25 * d, amber, 6);
          }
          if (!lit) dot(x, y, 10, amber);
        }
        if (print && !goal) dot(x, y, 3, dim);
        if (flash > 0 && here) dot(x, y, Math.max(1, flash * 65), paper);
      }
      text(f.name, 625, 34, 28, paper);
      for (let i = 0; i < f.reel.length; i++) {
        const [x, y] = strip(i),
          active = i === frame(),
          snapped = includes(i);
        const available = selected < 0 || f.reel[i] & (1 << selected);
        rect(
          x - 25,
          y - 23,
          50,
          46,
          active ? amber : snapped ? green : available ? '#614454' : '#312738',
        );
        if (!active && snapped) rect(x - 20, y - 18, 40, 36, ink);
        text(i + 1, x, y, 25, active ? ink : snapped ? green : available ? paper : '#80687c');
        if (selected >= 0 && available) rect(x - 14, y + 16, 28, 4, active ? ink : paper);
      }
      rect(12, 348, 455, 117, '#382839');
      text(
        print ? 'DEVELOPED' : playing ? 'SCANNING' : 'FRAME ' + (frame() + 1) + ' / ' + f.reel.length,
        239,
        379,
        29,
        print ? green : amber,
      );
      text('○ target    ● captured', 238, 415, 23, green);
      text('✦ lamp      × spoiled', 238, 447, 23, paper);
      rect(485, 396, 278, 69, p.done ? green : includes(frame()) ? red : amber);
      text(p.done ? 'Next plate' : includes(frame()) ? 'Remove' : 'Expose', 624, 432, 29, ink);
    }
    function show(action = 0) {
      const p = photo(),
        has = includes(frame()),
        full = shots().length >= f.limit;
      if (p.done) {
        s.album[s.page] = shots().slice();
        print = true;
        playing = false;
        selected = -1;
      }
      expose.textContent = has ? 'Remove' : 'Expose';
      expose.disabled = full && !has;
      play.disabled = p.done;
      play.textContent = playing ? 'Pause' : 'Scan';
      clear.disabled = selected < 0;
      undo.disabled = reset.disabled = !shots().length;
      album.disabled = !s.album[s.page].length || p.done;
      hint.disabled = p.done;
      metrics(
        ['Plate', s.page + 1 + '/14'],
        ['Frame', frame() + 1],
        ['Shots', shots().length + '/' + f.limit],
        ['Missing', p.left],
      );
      const msg =
        status ||
        (p.done
          ? 'Plate developed! N for next. Retry keeps your album.'
          : p.burn || p.extra
            ? 'Red marks show double exposures or stray light. Remove a frame.'
            : full
              ? 'Out of shots. Remove a frame or undo.'
              : has
                ? 'Already exposed. Press Enter to remove this frame.'
                : now() & (p.lit | ~f.goal)
                  ? 'This frame would spoil the plate. Try another.'
                  : 'All lamps fit. Expose or look ahead.');
      say(msg);
      const ids = (bits) =>
        Array.from({ length: 24 }, (_, i) =>
          bits & (1 << i) ? String.fromCharCode(65 + (i % 6)) + (1 + Math.floor(i / 6)) : '',
        )
          .filter(Boolean)
          .join(' ');
      c.setAttribute(
        'aria-label',
        f.name +
          '. ' +
          msg +
          ' Lights ' +
          ids(now()) +
          '. Missing ' +
          (ids(f.goal & ~p.lit) || 'none') +
          '. Frames taken ' +
          (shots()
            .map((i) => i + 1)
            .join(', ') || 'none'),
      );
      paint();
      score(s.album.filter((a) => a.length).length, action);
    }
    function move(i, auto = false) {
      if (!auto) playing = false;
      timer = flash = 0;
      status = '';
      print = false;
      s.frames[s.page] = (i + f.reel.length) % f.reel.length;
      show();
    }
    function take() {
      playing = false;
      status = '';
      flash = 0;
      print = false;
      const i = shots().indexOf(frame());
      if (i >= 0) shots().splice(i, 1);
      else if (shots().length < f.limit) {
        shots().push(frame());
        flash = 0.22;
      }
      show(1);
    }
    button('← Frame', () => move(frame() - 1));
    button('Frame →', () => move(frame() + 1));
    const expose = button('Expose', take);
    const play = button('Scan', () => {
      playing = !playing;
      timer = 0;
      status = '';
      show();
    });
    const undo = button('Undo shot', () => {
      const i = shots().pop();
      move(i);
    });
    const reset = button('Retry', () => {
      shots().length = 0;
      selected = -1;
      move(0);
    });
    const clear = button('Clear filter', () => {
      selected = -1;
      move(frame());
    });
    const hint = button('Hint', () => {
      playing = false;
      const a = solve(f, shots())[0];
      status = a
        ? 'Try frame ' + (a[0] + 1) + '. ' + a.length + ' shots remain.'
        : 'No clean finish. Remove a frame or undo.';
      show();
    });
    const album = button('Album', () => {
      s.logs[s.page] = s.album[s.page].slice();
      selected = -1;
      move(shots()[0]);
    });
    button('Previous', () => open(-1));
    button('Next plate', () => open(1));
    function clean(row, f) {
      return [...new Set(row.filter((i) => i < f.reel.length))].slice(0, f.limit);
    }
    function open(d) {
      s.page = (s.page + 14 + d) % 14;
      f = plates[s.page];
      selected = -1;
      move(frame());
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (photo().done && x < 485) return;
      if (x >= 485 && x <= 763 && y >= 396 && y <= 465) {
        if (!photo().done) expose.click();
        else open(1);
        return;
      }
      for (let i = 0; i < f.reel.length; i++) {
        const [a, b] = strip(i);
        if (Math.abs(x - a) < 28 && Math.abs(y - b) < 27) {
          move(i);
          return;
        }
      }
      for (let i = 0; i < 24; i++) {
        const [a, b] = center(i);
        if (Math.max(Math.abs(x - a), Math.abs(y - b)) < 37) {
          playing = false;
          selected = i === selected ? -1 : i;
          status =
            selected < 0
              ? ''
              : f.reel.filter((m) => m & (1 << i)).length +
                ' frames light this spot. Look for underlined numbers.';
          show();
          return;
        }
      }
    };

    hotkeys({
      ArrowLeft: () => move(frame() - 1),
      ArrowRight: () => move(frame() + 1),
      Enter: () => expose.click(),
      ' ': () => expose.click(),
      p: () => play.click(),
      u: () => undo.click(),
      h: () => hint.click(),
      n: () => open(1),
      j: () => open(-1),
      r: () => reset.click(),
      v: () => album.click(),
      Escape: () => clear.click(),
    });
    loop((dt) => {
      if (playing && (timer += dt) >= 0.65) move(frame() + 1, true);
      if (flash > 0) {
        flash = Math.max(0, flash - dt);
        paint();
      }
    });
    guide(
      'Combine frames into one photo. Expose every mint ring once. Gold lamps show the current frame. Extra light or a second hit spoils a spot. Tap numbers or use arrows to browse. Enter adds or removes a frame. Tap a spot to underline frames that light it. P scans, U removes your last shot, H hints and N/J change plates. Retry clears the table. V restores a finished photo.',
    );
    plates.forEach((f, i) => {
      s.logs[i] = clean(s.logs[i], f);
      const a = clean(s.album[i], f);
      s.album[i] = negative(f, a).done ? a : [];
    });
    open(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { darkroom, plates, negative, solve, develop, bounce };
  else root.Cabinets.games.darkroom = darkroom;
})(globalThis);
