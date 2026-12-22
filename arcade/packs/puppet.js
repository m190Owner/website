(function (root) {
  'use strict';
  // A puppet occupies one of seven stage marks. Each string moves
  // several actors together. They may follow but never cross or share marks.
  const names = ['Fox', 'Frog', 'Owl'];
  const strings = ['A', 'B', 'C', 'D', 'E'];
  function stage([title, start, wires, cues, par, mirror = -1]) {
    return {
      title,
      mirror,
      start: [...start].map(Number),
      wires: wires.split(' ').map((w) => [...w].map((c) => (c === '+' ? 1 : c === '-' ? -1 : 0))),
      cues: cues.split(' '),
      par,
    };
  }
  function fresh(f) {
    return { pos: f.start.slice(), cue: 0, flipped: false };
  }
  function matches(pos, cue) {
    return [...cue].every((c, i) => c === '.' || Number(c) === pos[i]);
  }
  function pull(f, r, m) {
    const wire = f.wires[m];
    if (!wire || r.cue >= f.cues.length) return r;
    const pos = r.pos.map((x, i) => x + wire[i] * (r.flipped ? -1 : 1));
    if (pos.some((x, i) => x < 0 || x > 6 || (i && x <= pos[i - 1]))) return r;
    const flipped = pos.includes(f.mirror) && !r.pos.includes(f.mirror) ? !r.flipped : r.flipped;
    return { pos, flipped, cue: r.cue + Number(matches(pos, f.cues[r.cue])) };
  }
  function route(f, r) {
    const queue = [[r, []]],
      visited = new Set();
    for (const [p, path] of queue) {
      if (p.cue === f.cues.length) return path;
      const key = p.cue + ':' + p.pos.join('') + Number(p.flipped);
      if (visited.has(key)) continue;
      visited.add(key);
      for (let i = 0; i < f.wires.length; i++) {
        const next = pull(f, p, i);
        if (next !== p) queue.push([next, [...path, i]]);
      }
    }
    return null;
  }
  function replay(f, log) {
    let r = fresh(f),
      used = 0;
    for (const m of log) {
      const next = pull(f, r, m);
      if (next === r) break;
      r = next;
      used++;
    }
    return { ...r, used };
  }
  const acts = [
    ['First bow', '024', '+.. .+. ..+', '1.. .3. 135', 3],
    ['Parade', '125', '+++ --- +.- -.+ .+.', '236 026 135 246', 6],
    ['Leapfrog', '136', '--. ..- +.. .++', '025 135 246', 7],
    ['Hush', '136', '.-. -.- ++. ..+ .+-', '0.5 145 02. 246', 9],
    ['Moon chase', '035', '+.. .-. ..- --. .++', '124 034 246', 13],
    ['The key', '024', '+.. .+- -.+ ..+ .-.', '135 124 035 145', 13],
    ['The mirror', '125', '+.. .-. ..- --. .++', '235 014 146', 9, 3],
    ['Deep well', '046', '++- .-. +.. ..- -++', '145 .34 025 236', 11, 2],
    ['Whirl', '124', '+.- .+. --- -.+ ..+', '236 045 134 025', 15, 4],
    ['Mothlight', '026', '++. .-- -.. ..+ .+.', '145 0.4 236 035 126', 19, 3],
    ['Windfall', '135', '-.+ ++. .+- +.. ..-', '024 146 23. 035 246', 21, 1],
    ['Encore', '025', '++- +.. .+. --. ..+', '136 124 035 146 234', 21, 3],
  ].map(stage);
  function stars(f, log) {
    const r = replay(f, log);
    if (r.cue < f.cues.length) return 0;
    return 1 + Number(r.used <= f.par + 3) + Number(r.used === f.par);
  }
  function puppet(u) {
    const { s, canvas, metrics, say, score, button, hotkeys, guide, loop } = u;
    const { c, point, text, dot, rect, line, ctx, bg } = canvas(
      'Three marionettes on seven stage marks. Pull the lettered controls below them.',
      700,
      552,
    );
    const ink = '#291a37',
      gold = '#ffce79',
      white = '#fff1d7',
      mint = '#8ef1cf',
      pink = '#ff9cac',
      colors = ['#ff9657', '#8cdb79', '#c1a3fa'];
    const x = (p) => 65 + 95 * p,
      control = (i) => 350 + 119 * (i - (f.wires.length - 1) / 2);
    let f,
      r,
      log,
      best,
      review = -1,
      previous = null,
      phase = 1,
      tip = -1,
      autoplay = false,
      clock = 0;
    function load() {
      f = acts[s.page];
      log = s.logs[s.page];
      best = s.records[s.page];
      r = replay(f, log);
      log.length = r.used;
      if (!stars(f, best)) best.length = 0;
      else best.length = replay(f, best).used;
      review = -1;
      tip = -1;
      phase = 1;
      autoplay = false;
      refresh();
    }
    function actor(i, p, y) {
      const color = colors[i];
      line(p, 48, p, y, white, 2);
      for (const d of [-1, 1]) {
        line(p + 24 * d, 48, p + 30 * d, y + 21, white, 1);
        line(p, y + 30, p + 13 * d, y + 60, ink, 9);
        line(p + 7 * d, y + 60, p + 21 * d, y + 60, color, 8);
        line(p, y + 27, p + 30 * d, y + 21, color, 9);
        dot(p + 30 * d, y + 21, 6, gold);
      }
      dot(p, y + 28, 20, color);
      dot(p, y + 29, 12, white);
      if (i === 0) {
        for (const d of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(p + d * 33, y - 37);
          ctx.lineTo(p + d * 24, y + 6);
          ctx.lineTo(p, y);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }
      dot(p, y, 30, color);
      for (const d of [-1, 1]) {
        const h = y - (i === 1 ? 19 : 6);
        dot(p + 13 * d, h, i === 2 ? 16 : 12, i === 1 ? color : white);
        dot(p + 13 * d, h, i === 1 ? 9 : 7, i === 1 ? white : ink);
        if (i === 1) dot(p + 13 * d, h, 5, ink);
        if (i === 0) dot(p + 10 * d, y + 11, 11, white);
      }
      if (i === 1) {
        line(p - 13, y + 6, p, y + 12, ink, 4);
        line(p, y + 12, p + 13, y + 6, ink, 4);
      } else dot(p, y + 10, 7, i === 2 ? gold : ink);
    }
    function draw() {
      bg(ink);
      rect(0, 47, 700, 204, '#433459');
      for (let i = 0; i < 7; i++) {
        const a = x(i);
        dot(a, 92, 47, '#52365b');
        rect(a - 41, 94, 82, 154, '#52365b');
        if (i === f.mirror) {
          rect(a - 39, 50, 78, 196, '#814169');
          for (let j = 0; j < 6; j++) line(a - 35, 84 + j * 30, a + 35, 58 + j * 30, '#ae5682', 4);
        }
      }
      for (let i = 0; i < 10; i++) {
        dot(35 + i * 70, 20, 42, '#b84055');
        dot(35 + i * 70, 9, 40, '#d7575e');
      }
      rect(0, 0, 700, 48, '#581f40');
      text(f.title, 18, 24, 25, white, 'left');
      text(
        review >= 0
          ? 'Best · ' + review + ' / ' + best.length
          : r.flipped
            ? '◆ Reversed'
            : f.mirror !== -1
              ? '◆ Mirror ' + (f.mirror + 1)
              : 'House lights',
        680,
        24,
        24,
        r.flipped ? pink : gold,
        'right',
      );
      for (let i = 0; i < 7; i++) {
        const a = x(i);
        rect(a - 46, 250, 92, 52, i === f.mirror ? '#a34577' : '#88503c');
        text((i === f.mirror ? '◆ ' : '') + (i + 1), a, 276, 25, white);
        const index = f.cues[r.cue]?.indexOf(String(i)) ?? -1;
        if (index >= 0) {
          rect(a - 44, 304, 88, 38, colors[index]);
          text(names[index], a, 323, 24, ink);
        } else text('·', a, 323, 24, white);
      }
      for (const [i, p] of r.pos.entries()) {
        const q = phase < 1 ? previous.pos[i] : p;
        actor(i, x(q + (p - q) * phase), 174 - (p !== q ? 34 * Math.sin(Math.PI * phase) : 0));
      }
      if (r.cue === f.cues.length) {
        rect(100, 305, 500, 40, ink);
        text('Curtain call · ' + '★'.repeat(stars(f, review >= 0 ? best : log)), 350, 325, 28, gold);
      }
      rect(0, 352, 700, 200, '#1e1831');
      const peek = f.cues[r.cue + 1];
      text(
        peek
          ? 'Next   ' +
              names.map((n, j) => n + ' ' + (peek[j] === '.' ? '–' : Number(peek[j]) + 1)).join('   ')
          : r.cue === f.cues.length
            ? 'Encore?'
            : 'Last cue',
        350,
        375,
        23,
        white,
      );
      for (let i = 0; i < 3; i++) text(names[i], 14, 446 + i * 38, 21, colors[i], 'left');
      const n = f.wires.length;
      for (let i = 0; i < n; i++) {
        const a = control(i) + (n === 5 ? 37 : 15);
        const ok = review < 0 && log.length < 100 && pull(f, r, i) !== r;
        rect(a - 53, 400, 106, 144, tip === i ? gold : ok ? '#4b3e60' : '#2d2841');
        text(strings[i], a, 418, 23, tip === i ? ink : ok ? white : '#a498ab');
        f.wires[i].forEach((v, j) => {
          const d = r.flipped ? -v : v,
            y = 448 + j * 36,
            color = tip === i ? ink : ok ? colors[j] : '#83778d';
          if (!d) dot(a, y, 4, color);
          else {
            line(a - 19 * d, y, a + 18 * d, y, color, 5);
            for (const sign of [-1, 1]) line(a + 6 * d, y + sign * 10, a + 19 * d, y, color, 5);
          }
        });
      }
    }
    function refresh(msg = '', act = 0) {
      const won = r.cue === f.cues.length;
      if (review < 0 && won && (!best.length || log.length < best.length))
        best = s.records[s.page] = log.slice();
      const count = s.records.reduce((v, p, i) => v + stars(acts[i], p), 0);
      metrics(
        ['Play', s.page + 1 + ' / 12'],
        ['Cues', r.cue + ' / ' + f.cues.length],
        ['Pulls', r.used + ' / ' + f.par],
        ['Best', best.length || '—'],
      );
      score(count, act);
      const allowed = f.wires.map((wire, i) => pull(f, r, i) !== r);
      pulls.forEach((b, i) => {
        b.hidden = i >= f.wires.length;
        b.disabled = review >= 0 || !allowed[i] || log.length >= 100;
      });
      undo.disabled = review >= 0 || !log.length;
      help.disabled = review >= 0 || won;
      trace.disabled = !best.length;
      trace.textContent = review < 0 ? 'Best play' : 'Return';
      step.hidden = back.hidden = play.hidden = review < 0;
      play.textContent = autoplay ? 'Pause' : 'Watch';
      back.disabled = review <= 0;
      step.disabled = review >= best.length;
      const state = names
        .map(
          (n, i) =>
            n +
            ' at ' +
            (r.pos[i] + 1) +
            (won || f.cues[r.cue][i] === '.' ? '' : ' needs ' + (Number(f.cues[r.cue][i]) + 1)),
        )
        .join(', ');
      const note =
        review >= 0
          ? 'Watching the shortest saved play. Step through it or return to your own stage.'
          : won
            ? 'Bravo! ' +
              log.length +
              ' pulls. ' +
              (log.length === f.par ? 'Perfect performance.' : 'Try again for ' + f.par + '.')
            : log.length >= 100
              ? 'Undo or reset to make room for more pulls.'
              : !allowed.some(Boolean)
                ? 'The strings are jammed. Undo a pull.'
                : s.page === 0
                  ? 'Put each puppet above its name. The arrows show what each string moves.'
                  : r.flipped
                    ? 'Strings reversed. Land on the diamond again to turn them back.'
                    : 'Follow the colored names below the stage. A dot means that puppet stays put.';
      say(msg || note);
      c.setAttribute(
        'aria-label',
        state +
          '. ' +
          f.wires
            .map(
              (wire, i) =>
                strings[i] +
                ' moves ' +
                wire
                  .map((v, j) => names[j] + ' ' + ['left', 'still', 'right'][1 + (r.flipped ? -v : v)])
                  .join(', '),
            )
            .join('. '),
      );
      draw();
    }
    function action(i) {
      if (review >= 0 || log.length >= 100) return;
      const a = pull(f, r, i);
      if (a === r) {
        if (r.cue === f.cues.length) return;
        refresh('That string would cross two actors or take one offstage.');
        return;
      }
      previous = r;
      phase = 0;
      tip = -1;
      log.push(i);
      r = { ...a, used: log.length };
      refresh(
        r.cue === f.cues.length
          ? ''
          : r.flipped !== previous.flipped
            ? 'Mirror touched! All arrows reversed.'
            : r.cue > previous.cue
              ? 'Cue met. Now match the next set of marks.'
              : '',
        1,
      );
    }
    function replayTo(n) {
      previous = r;
      phase = review >= 0 && Math.abs(review - n) === 1 ? 0 : 1;
      review = n;
      r = replay(f, best.slice(0, n));
      if (n === best.length) autoplay = false;
      refresh();
    }
    const pulls = strings.map((v, i) => button(v, () => action(i))),
      undo = button('Undo', () => {
        log.pop();
        load();
      }),
      help = button('Hint', () => {
        const path = route(f, r);
        if (!path) {
          refresh('No route from here. Undo a pull or restart the play.');
          return;
        }
        tip = path[0];
        refresh(
          'Try ' +
            strings[tip] +
            '. Shortest finish from here is ' +
            path.length +
            ' more ' +
            (path.length === 1 ? 'pull.' : 'pulls.'),
        );
      }),
      trace = button('Best play', () => {
        tip = -1;
        if (review >= 0) load();
        else replayTo(0);
      }),
      back = button('Back', () => {
        autoplay = false;
        replayTo(review - 1);
      }),
      step = button('Step', () => {
        autoplay = false;
        replayTo(review + 1);
      }),
      play = button('Watch', () => {
        if (review === best.length) replayTo(0);
        autoplay = !autoplay;
        clock = 0;
        refresh();
      });
    function page(d) {
      s.page = (s.page + d + 12) % 12;
      load();
    }
    button('Previous', () => page(-1));
    button('Reset play', () => {
      s.logs[s.page] = [];
      load();
    });
    button('Next play', () => page(1));
    c.onpointerdown = (e) => {
      const [a, y] = point(e);
      if (y < 396) return;
      const n = f.wires.length;
      for (let i = 0; i < n; i++)
        if (Math.abs(a - control(i) - (n === 5 ? 37 : 15)) <= 57) {
          action(i);
          return;
        }
    };
    hotkeys({
      ...Object.fromEntries(strings.map((v, i) => [v.toLowerCase(), () => pulls[i].click()])),
      u: () => undo.click(),
      h: () => help.click(),
      ArrowLeft: () => {
        if (review > 0) back.click();
      },
      ArrowRight: () => {
        if (review >= 0) step.click();
      },
    });
    guide(
      'Pull A–E to move the puppets one mark along their arrows. A dot holds still. Match the labeled marks in order. Puppets must stay onstage and cannot cross or share a mark. On later stages, entering an empty pink diamond reverses all arrows. U undoes, H suggests a pull. Match par for three stars, finish within three extra pulls for two.',
    );
    load();
    loop((dt) => {
      if (autoplay) {
        clock += dt;
        if (clock >= 0.75) {
          clock -= 0.75;
          replayTo(review + 1);
        }
      }
      if (phase < 1) {
        phase = Math.min(1, phase + dt * 4);
        draw();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { puppet, acts, fresh, route, replay, stars, matches, pull };
  else root.Cabinets.games.puppet = puppet;
})(globalThis);
