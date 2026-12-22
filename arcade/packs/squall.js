(function (root) {
  'use strict';
  // Each front shares a letter family. Each word is live from launch until
  // it reaches the lighthouse. The player can switch targets by backing up.
  const fronts = [
    ['Low tide', 14, 3.9, 'bay fin net sea eel ray oar sky cod sun gull boat'],
    ['High cloud', 13, 3.4, 'wind wing wave rain ring sail salt moon mist mile foam fog'],
    ['Sandbar', 13, 3.1, 'crab clam claw cave sand surf sink ship rock rope reef rush'],
    ['Night watch', 12, 2.9, 'lamp light lane lens spark spell shine sheet shore shell shark shoal'],
    ['Drifting', 12, 2.7, 'drift draft dream down deep dive dusk dark dart dock duck deck'],
    ['Whitecaps', 12, 2.5, 'crest crust crash crane crate crave crawl creek crack cloud coral coast'],
    ['Breakers', 11, 2.4, 'break bread brave breeze brace brine bring bright brush brook brass branch'],
    [
      'Six bells',
      11,
      2.3,
      'anchor animal anvil beacon beach beam beak barrel barge basin basket ballast',
    ],
    ['Sleet', 11, 2.15, 'storm stone stove store stern steer steam steep steel stitch sticky stream'],
    [
      'Last gale',
      10,
      2,
      'splash split sprite spring spray spread spiral spirit signal silver silent siren',
    ],
  ].map(([name, life, gap, words]) => ({
    name,
    life: life * 100,
    gap: Math.round(gap * 100),
    words: words.split(' '),
  }));
  function front(i, seed) {
    const f = fronts[i],
      words = f.words.slice();
    if (seed)
      for (let j = words.length - 1; j > 0; j--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const a = Math.floor((seed / 4294967296) * (j + 1));
        [words[a], words[j]] = [words[j], words[a]];
      }
    return { ...f, words };
  }
  const keyboard = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const power = (i) => (i === 2 || i === 8 ? 'ice' : i === 5 ? 'heart' : '');
  function fresh() {
    return { seed: 0, clock: 0, ice: 0, miss: 0, chain: 0, points: 0, errors: 0, mask: 0, typed: '' };
  }
  function airborne(f, r) {
    const live = [];
    for (let i = 0; i < f.words.length; i++) {
      if (i * f.gap > r.clock) break;
      if (!(r.mask & (1 << i))) live.push(i);
    }
    return live;
  }
  function status(r) {
    return r.miss === 3 ? 'lost' : r.mask === 4095 ? 'won' : 'flying';
  }
  function tick(f, r, time) {
    if (status(r) !== 'flying') return [];
    const used = Math.min(r.ice, time);
    r.ice -= used;
    r.clock = Math.min(f.gap * 11 + f.life, r.clock + time - used);
    const gone = [];
    for (const i of airborne(f, r)) {
      if (r.clock < i * f.gap + f.life) break;
      r.mask |= 1 << i;
      r.miss++;
      r.chain = 0;
      gone.push(i);
      if (r.miss === 3) break;
    }
    if (!airborne(f, r).some((i) => f.words[i].startsWith(r.typed))) r.typed = '';
    return gone;
  }
  function type(f, r, key) {
    if (status(r) !== 'flying') return;
    if (key === 'Backspace') {
      r.typed = r.typed.slice(0, -1);
      return;
    }
    const live = airborne(f, r);
    if (!live.length || !/^[a-z]$/.test(key)) return;
    const typed = r.typed + key,
      possible = live.filter((i) => f.words[i].startsWith(typed));
    if (!possible.length) {
      r.errors = Math.min(9999, r.errors + 1);
      r.chain = 0;
      return 'wrong';
    }
    r.typed = typed;
    const i = possible.find((i) => f.words[i] === typed);
    if (i === undefined) return;
    r.typed = '';
    r.mask |= 1 << i;
    r.chain++;
    r.points += 10 * typed.length + Math.min(5, r.chain) * 5;
    if (power(i) === 'ice') r.ice = 200;
    if (power(i) === 'heart') r.miss = Math.max(0, r.miss - 1);
    return i;
  }
  function advanceDrill(f, r) {
    if (status(r) === 'flying' && !airborne(f, r).length) {
      const next = f.words.findIndex((w, i) => !(r.mask & (1 << i)));
      r.clock = Math.max(r.clock, next * f.gap);
    }
  }
  function position(f, r, i) {
    const t = (r.clock - i * f.gap) / f.life;
    return [129 + (i % 3) * 231 + 8 * Math.sin(i + t * 5), 82 + 246 * t];
  }
  function squall(u) {
    const { s, canvas, metrics, guide, score, loop, hotkeys, say, button } = u;
    const { rect, line, dot, text, c, point, ctx } = canvas(
      'Type the falling words before they hit the sea. Use your keyboard or tap letters on the three rows at the bottom.',
      720,
      636,
    );
    const ink = '#121d38',
      cream = '#fff7db',
      pink = '#ff91aa',
      gold = '#ffd35d',
      ice = '#80dbff',
      mint = '#8bf5be';
    let f,
      r,
      k,
      active = false,
      elapsed = 0,
      clock = 0,
      puff = null;
    let keyboardVisible = true;
    const caps = [];
    keyboard.forEach((row, j) =>
      [...row].forEach((ch, i) =>
        caps.push({ ch, x: 360 + (i - (row.length - 1) / 2) * 70, y: 470 + j * 65 }),
      ),
    );
    function mount() {
      k = s.page + (s.practice ? 10 : 0);
      r = s.rounds[k];
      f = front(s.page, r.seed);
      if (s.practice) advanceDrill(f, r);
      if (!airborne(f, r).some((i) => f.words[i].startsWith(r.typed))) r.typed = '';
      active = false;
      elapsed = 0;
      clock = 0;
      puff = null;
      refresh();
    }
    function refresh(msg = '', action = 0) {
      const state = status(r),
        over = state !== 'flying';
      if (over) active = false;
      if (state === 'won') s.best[k] = Math.max(s.best[k], r.points);
      metrics(
        ['Storm', s.page + 1 + ' / 10'],
        ['Light', 3 - r.miss + ' / 3'],
        ['Chain', r.chain],
        ['Points', r.points],
      );
      start.disabled = over || s.practice;
      start.textContent = over
        ? 'Finished'
        : s.practice
          ? 'Drill'
          : active
            ? 'Pause'
            : r.mask || r.clock || r.typed
              ? 'Resume'
              : 'Start';
      mode.textContent = s.practice ? 'Live storms' : 'Practice';
      erase.disabled = !r.typed || over;
      score(
        s.best.slice(0, 10).reduce((a, b) => a + b, 0),
        action,
      );
      say(
        msg ||
          (state === 'lost'
            ? 'The light went out. Retry this storm or try untimed practice.'
            : state === 'won'
              ? (s.practice ? 'Drill complete. ' : 'Light protected! ') +
                r.points +
                ' points, ' +
                r.errors +
                ' typos. Best ' +
                s.best[k] +
                '.'
              : s.practice
                ? 'Untimed practice. Type each word at your own pace. Scores stay separate.'
                : active
                  ? r.ice
                    ? 'Ice freezes the other falling words for two seconds.'
                    : 'Keep typing. Three hits put out the light.'
                  : (r.clock || r.typed
                      ? 'Paused. Type or resume. Best here · '
                      : 'Type a word or press Start. Best here · ') +
                    s.best[k] +
                    '.'),
      );
      draw();
    }
    function draw() {
      const state = status(r),
        live = airborne(f, r);
      rect(0, 0, 720, 636, ink);
      for (let i = 0; i < 8; i++)
        rect(
          0,
          44 + 40 * i,
          720,
          40,
          ['#15213f', '#192744', '#1c2b4b', '#203254', '#263b60', '#2a426a', '#305078', '#355980'][i],
        );
      for (let i = 0; i < 55; i++) {
        const x = (i * 61) % 720,
          y = 50 + ((i * 121 + r.clock * 0.22) % 300);
        line(x, y, x - 4, y + 9, '#e4f5ff38', 2);
      }
      dot(629, 102, 38, '#fff3ce');
      dot(617, 94, 35, '#1c2b4b');

      ctx.beginPath();
      ctx.moveTo(365, 248);
      ctx.lineTo(3, 151);
      ctx.lineTo(3, 234);
      ctx.closePath();
      ctx.fillStyle = '#ffef9f25';
      ctx.fill();
      for (let i = 0; i < 5; i++)
        rect(340 - i * 2, 248 + i * 21, 40 + i * 4, 21, i % 2 ? '#d76264' : '#ddccb4');
      rect(329, 248, 62, 8, ink);
      rect(344, 221, 32, 27, gold);
      rect(337, 217, 46, 8, ink);
      rect(353, 207, 14, 10, pink);
      rect(0, 352, 720, 36, '#216185');
      for (let i = 0; i < 18; i++) dot(i * 42 - 8, 363 + 3 * Math.sin(i + r.clock / 80), 16, '#216185');
      line(0, 352, 720, 352, pink, 3);
      for (let i = 0; i < 3; i++) dot(310 + i * 50, 369, 10, i < 3 - r.miss ? gold : ink);
      for (const i of live) {
        const [x, y] = position(f, r, i),
          word = f.words[i],
          match = word.startsWith(r.typed),
          effect = power(i),
          col = effect === 'ice' ? ice : effect === 'heart' ? pink : cream;
        const w = word.length * 18 + 28 + (effect ? 30 : 0),
          left = x - w / 2;
        rect(left - 3, y - 24, w + 6, 48, r.typed && match ? mint : col);
        rect(left, y - 21, w, 42, ink);
        if (effect) text(effect === 'ice' ? '❄' : '♥', left + 22, y, 24, col);
        const x0 = left + (effect ? 45 : 14);
        [...word].forEach((ch, j) =>
          text(ch.toUpperCase(), x0 + 9 + j * 18, y, 29, match && j < r.typed.length ? mint : col),
        );
      }
      rect(0, 0, 720, 45, ink);
      text(f.name + (r.seed ? ' +' : ''), 15, 24, 23, cream, 'left');
      const next = f.words[Math.floor(r.clock / f.gap) + 1];
      text(
        s.practice
          ? 'DRILL'
          : r.ice
            ? 'ICE ' + (r.ice / 100).toFixed(1)
            : state === 'flying' && !active
              ? 'PAUSED'
              : '',
        360,
        24,
        22,
        ice,
      );
      text(next ? 'Next ' + next : 'Final wave', 700, 24, 22, cream, 'right');
      if (puff) {
        text(puff.msg, puff.x, puff.y - 30 * (1 - puff.life), 26, puff.color);
      }
      text('Best ' + s.best[k], 16, 412, 21, cream, 'left');
      text(
        state !== 'flying'
          ? state === 'won'
            ? 'ALL CLEAR'
            : 'LIGHT OUT'
          : r.typed.toUpperCase() || (!live.length ? 'Incoming…' : 'Type to aim'),
        360,
        412,
        25,
        mint,
      );
      text('Typos ' + r.errors, 700, 412, 21, pink, 'right');
      if (!keyboardVisible) return;
      for (const { ch, x, y } of caps) {
        const help = s.practice && live.some((i) => f.words[i].startsWith(r.typed + ch));
        rect(x - 32, y - 29, 64, 58, help ? mint : '#314564');
        text(ch.toUpperCase(), x, y, 30, help ? ink : cream);
      }
    }
    function input(ch) {
      if (status(r) !== 'flying') return;
      if (!airborne(f, r).length) {
        if (!active && !s.practice && ch !== 'Backspace') toggle();
        return;
      }
      const old = r.points,
        result = type(f, r, ch);
      if (!s.practice && ch !== 'Backspace') active = true;
      if (!airborne(f, r).length) r.ice = 0;
      if (s.practice) {
        advanceDrill(f, r);
        r.ice = 0;
      }
      if (result === 'wrong') puff = { msg: 'Oops', x: 600, y: 378, life: 1, color: pink };
      if (Number.isInteger(result)) {
        const [x, y] = s.practice ? [360, 210] : position(f, r, result);
        puff = { msg: '+' + (r.points - old), x, y: Math.max(97, y), life: 1, color: mint };
      }
      refresh(
        result === 'wrong' ? 'Your chain broke. Your correct letters stay.' : '',
        ch === 'Backspace' ? 0 : 1,
      );
    }
    function toggle() {
      if (status(r) !== 'flying' || s.practice) return;
      active = !active;
      refresh();
    }
    function reset(mix) {
      const seed = mix ? 1 + Math.floor(Math.random() * 999999) : 0;
      s.rounds[k] = { ...fresh(), seed };
      mount();
    }
    function shift(d) {
      s.page = (s.page + d + 10) % 10;
      mount();
    }
    const start = button('Start', toggle),
      erase = button('⌫ Letter', () => input('Backspace')),
      mode = button('Practice', () => {
        s.practice = !s.practice;
        mount();
      });
    const showKeys = button('Hide keys', () => {
      keyboardVisible = !keyboardVisible;
      c.height = keyboardVisible ? 636 : 436;
      showKeys.textContent = keyboardVisible ? 'Hide keys' : 'Show keys';
      draw();
    });
    button('Previous', () => shift(-1));
    button('Retry', () => {
      s.rounds[k] = { ...fresh(), seed: r.seed };
      mount();
    });
    button('Next storm', () => shift(1));
    button('Shuffle', () => reset(true));
    button('Original', () => reset(false));
    hotkeys({
      ...Object.fromEntries(
        caps.flatMap(({ ch }) => [ch, ch.toUpperCase()].map((key) => [key, () => input(ch)])),
      ),
      Backspace: () => input('Backspace'),
      Escape: toggle,
      ArrowLeft: () => shift(-1),
      ArrowRight: () => shift(1),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        cap = caps.find((p) => Math.abs(x - p.x) < 35 && Math.abs(y - p.y) < 32.5);
      if (keyboardVisible && cap) input(cap.ch);
    };
    guide(
      'Type any falling word before it touches the pink line. Backspace changes your target. Miss three and the light goes out. Blue words freeze other falling words and pink words repair one light. Each letter earns 10 points on completion, plus a chain bonus up to 25. Escape pauses. Practice highlights possible letters. Shuffle deals a fresh order. Only live storm records count toward the badge.',
    );
    mount();
    loop((dt) => {
      if (puff) {
        puff.life -= dt * 2;
        if (puff.life <= 0) puff = null;
        draw();
      }
      if (!active) return;
      // Compress empty stretches between waves without shortening any word’s flight.
      const wait = !airborne(f, r).length;
      if (wait) r.ice = 0;
      elapsed += dt * (wait ? 400 : 100);
      const units = Math.floor(elapsed);
      elapsed -= units;

      const iceBefore = r.ice;
      const gone = tick(
        f,
        r,
        wait ? Math.min(units, (Math.floor(r.clock / f.gap) + 1) * f.gap - r.clock) : units,
      );
      clock += units;
      if (gone.length || status(r) !== 'flying' || (r.ice === 0 && iceBefore > 0)) {
        clock = 0;
        refresh(
          gone.length && status(r) === 'flying'
            ? 'Lost ' + f.words[gone[0]] + '. ' + (3 - r.miss) + ' lights left.'
            : '',
        );
      } else {
        if (clock >= 50) {
          score(s.best.slice(0, 10).reduce((a, b) => a + b, 0));
          clock = 0;
        }
        draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      squall,
      fronts,
      front,
      fresh,
      type,
      tick,
      status,
      airborne,
      advanceDrill,
      position,
    };
  else root.Cabinets.games.squall = squall;
})(globalThis);
