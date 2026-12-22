(function (root) {
  'use strict';
  // The courier rides a fixed-length pendulum, then follows a ballistic arc.
  // Each hook catches the parcel the first time it enters its approach window.
  const tick = 1 / 120,
    gravity = 740;
  const letters = [
    [[397, 192]],
    [
      [341, 199],
      [651, 165],
    ],
    [
      [340, 203],
      [672, 203],
    ],
    [
      [341, 205],
      [593, 191],
      [895, 198],
    ],
    [
      [331, 209],
      [604, 192],
      [964, 163],
    ],
    [
      [356, 192],
      [598, 185],
      [839, 207],
      [1154, 196],
    ],
    [
      [318, 219],
      [586, 212],
      [811, 234],
      [1144, 189],
    ],
    [
      [357, 199],
      [612, 208],
      [848, 198],
      [1107, 221],
      [1443, 178],
    ],
    [
      [336, 212],
      [563, 214],
      [839, 212],
      [1121, 203],
      [1420, 206],
    ],
    [
      [343, 210],
      [617, 186],
      [853, 214],
      [1102, 215],
      [1378, 207],
      [1734, 171],
    ],
  ];
  const runs = [
    ['Acorn gorge', [[230, 84, 164]], 440],
    [
      'Paper pines',
      [
        [220, 100, 155],
        [469, 74, 171],
      ],
      693,
    ],
    [
      'Moss bank',
      [
        [210, 71, 180],
        [490, 120, 156],
      ],
      720,
    ],
    [
      'Twin spires',
      [
        [210, 95, 170],
        [465, 65, 179],
        [715, 105, 148],
      ],
      954,
    ],
    [
      'Ice orchard',
      [
        [207, 80, 175],
        [460, 118, 148],
        [745, 62, 174],
      ],
      1030,
    ],
    [
      'North fork',
      [
        [211, 90, 174],
        [481, 64, 168],
        [723, 107, 146],
        [979, 110, 154],
      ],
      1202,
    ],
    [
      'Mist falls',
      [
        [220, 86, 164],
        [445, 121, 156],
        [721, 129, 138],
        [929, 99, 180],
      ],
      1200,
    ],
    [
      'Cloud viaduct',
      [
        [224, 92, 167],
        [494, 112, 151],
        [723, 77, 166],
        [996, 128, 142],
        [1228, 80, 175],
      ],
      1506,
    ],
    [
      'Oriole pass',
      [
        [216, 101, 160],
        [457, 80, 170],
        [700, 124, 157],
        [987, 83, 179],
        [1252, 116, 151],
      ],
      1468,
    ],
    [
      'Star road',
      [
        [215, 98, 169],
        [472, 66, 186],
        [749, 112, 142],
        [985, 88, 170],
        [1240, 128, 151],
        [1523, 82, 173],
      ],
      1790,
    ],
  ];
  function position(h, theta, speed) {
    const [x, y, r] = h;
    return {
      x: x + r * Math.sin(theta),
      y: y + r * Math.cos(theta),
      vx: speed * Math.cos(theta),
      vy: -speed * Math.sin(theta),
    };
  }
  function start(i) {
    const [, hooks, goal] = runs[i];
    return {
      letters: letters[i],
      hooks,
      goal,
      j: 0,
      theta: -1.18,
      speed: 0,
      ...position(hooks[0], -1.18, 0),
      mode: 'swing',
      frames: 0,
      mail: 0,
      turn: 0,
    };
  }
  function launch(a) {
    if (a.mode !== 'swing') return false;
    a.mode = 'air';
    a.turn = 0;
    return true;
  }
  function step(a) {
    if (a.mode === 'out' || a.mode === 'landed') return;
    a.frames++;
    a.turn++;
    if (a.mode === 'swing') {
      const h = a.hooks[a.j];
      a.speed -= gravity * Math.sin(a.theta) * tick;
      a.theta += (a.speed * tick) / h[2];
      Object.assign(a, position(h, a.theta, a.speed));
      return;
    }
    a.vy += gravity * tick;
    a.x += a.vx * tick;
    a.y += a.vy * tick;
    const [mx, my] = a.letters[a.j];
    if (Math.hypot(a.x - mx, a.y - my) <= 18) a.mail |= 1 << a.j;
    const next = a.hooks[a.j + 1];
    if (next) {
      const dx = a.x - next[0],
        dy = a.y - next[1],
        len = Math.hypot(dx, dy);
      if (a.vx > 0 && dx < 0 && dy > 12 && len <= next[2]) {
        a.j++;
        a.mode = 'swing';
        a.turn = 0;
        a.theta = Math.atan2(dx, dy);
        a.speed = Math.max(0, a.vx * Math.cos(a.theta) - a.vy * Math.sin(a.theta)) * 0.84;
        // A spring reel boosts slow arrivals and brakes fast ones.
        const energy = Math.max(
          0.12,
          Math.min(0.3, Math.cos(a.theta) - (a.speed * a.speed) / (2 * gravity * next[2])),
        );
        a.speed = Math.sqrt(2 * gravity * next[2] * Math.max(0, Math.cos(a.theta) - energy));
        Object.assign(a, position(next, a.theta, a.speed));
        return;
      }
      if (a.x >= next[0]) a.mode = 'out';
    } else if (a.x >= a.goal) {
      a.mode = a.y >= 90 && a.y <= 260 ? 'landed' : 'out';
    }
    if (a.y >= 385 || a.x < 0 || a.turn > 260) a.mode = 'out';
  }
  function arc(a) {
    const b = { ...a };
    launch(b);
    const path = [[b.x, b.y]];
    while (b.mode === 'air') {
      step(b);
      path.push([b.x, b.y]);
    }
    return { path, b };
  }

  const count = (a) => a.mail.toString(2).replaceAll('0', '').length;
  function rebuild(i, times) {
    let a = start(i);
    for (const t of times) {
      if (a.mode !== 'swing') break;
      for (let j = 0; j < t; j++) step(a);
      a = arc(a).b;
    }
    return a;
  }
  function medal(a) {
    return a.mode !== 'landed' ? 0 : count(a) === a.hooks.length ? 2 : 1;
  }
  function skyhook(u) {
    const { s, canvas, score, guide, loop, say, keys, metrics, hotkeys, button, stage, el } = u;
    const { c, ctx, text, line, dot, rect, bg } = canvas(
      'Skyhook courier. Tap to start, tap to release, and cross the striped finish gate.',
      760,
      428,
    );
    const ink = '#171739',
      cream = '#fff3cf',
      gold = '#ffd069',
      sky = '#85eaff',
      mint = '#a0ffba',
      pink = '#ff818e';
    const tip = el('div', stage);
    Object.assign(tip.style, {
      textAlign: 'center',
      background: '#2c2a48',
      color: cream,
      fontSize: '14px',
      padding: '7px',
    });
    let a,
      go = false,
      clock = 0,
      ask = false,
      watch = false,
      trace = true;
    const run = () => s.runs[s.page],
      record = () => s.best[s.page];
    const release = button('Start', action, keys, 'primary'),
      stop = button('Pause', pause),
      fine = button('+1 frame', () => nudge(1)),
      coarse = button('+10 frames', () => nudge(10)),
      auto = button('Catch pause', assist),
      lineup = button('Hide path', toggle),
      undo = button('Retry hook', back),
      reset = button('Restart', restart),
      race = button('Replay best', playback),
      prev = button('‹ Route', () => page(-1)),
      next = button('Route ›', () => page(1));
    const finished = () => a.mode === 'landed' || a.mode === 'out';
    s.best.forEach((times, i) => {
      if (times.length && !medal(rebuild(i, times))) s.best[i] = [];
    });
    function load() {
      watch = go = false;
      clock = 0;
      const saved = run();
      a = rebuild(s.page, saved.times);
      if (a.mode === 'swing') {
        for (let j = 0; j < saved.wait; j++) step(a);
      } else {
        saved.times = saved.times.slice(0, a.j + 1);
        saved.wait = 0;
        settle();
        return;
      }
      update();
    }
    function page(n) {
      if ((go && !watch) || !runs[s.page + n]) return;
      s.page += n;
      load();
    }
    function playback() {
      if (watch) {
        load();
        return;
      }
      if (go || !record().length) return;
      watch = go = true;
      a = start(s.page);
      clock = 0;
      update();
    }
    function action() {
      if (watch) {
        load();
        return;
      }
      if (finished()) {
        back();
        return;
      }
      if (a.mode === 'air') return;
      if (!go && !a.turn) {
        go = true;
        clock = 0;
        update();
        return;
      }
      run().times.push(a.turn);
      run().wait = 0;
      launch(a);
      go = true;
      update('', 1);
    }
    function pause() {
      if (watch) {
        load();
        return;
      }
      if (finished() || a.mode === 'air' || a.turn >= 1440) return;
      go = !go;
      clock = 0;
      update();
    }
    function assist() {
      if (watch) return;
      s.auto = !s.auto;
      update();
    }
    function toggle() {
      trace = !trace;
      update();
    }
    function nudge(n) {
      if (watch || finished() || a.mode !== 'swing') return;
      go = false;
      clock = 0;
      for (let i = 0; i < n && a.turn < 1440; i++) step(a);
      run().wait = a.turn;
      update();
    }
    function back() {
      if (watch) {
        load();
        return;
      }
      const r = run();
      if (a.mode === 'swing' && a.turn) r.wait = 0;
      else if (r.times.length) {
        const t = r.times.pop();
        r.wait = Math.max(0, t - 18);
      } else return;
      load();
    }
    function restart() {
      if (watch) {
        load();
        return;
      }
      if (!finished() && a.frames && !ask) {
        if (a.mode === 'air') return;
        go = false;
        update('Restart again for a fresh run. Your best replay stays.', 0, true);
        return;
      }
      s.runs[s.page] = { times: [], wait: 0 };
      load();
    }
    function settle() {
      if (watch) {
        go = false;
        update();
        return;
      }
      go = false;
      if (a.mode === 'landed') {
        const old = record().length ? rebuild(s.page, record()) : null;
        if (!old || count(a) > count(old) || (count(a) === count(old) && a.frames < old.frames))
          s.best[s.page] = run().times.slice();
      }
      update();
    }
    function stats() {
      metrics(
        ['Route', s.page + 1 + '/10'],
        ['Hook', a.j + 1 + '/' + a.hooks.length],
        ['Letters', count(a) + '/' + a.hooks.length],
        ['Time', (a.frames * tick).toFixed(2) + 's'],
      );
    }
    function update(msg = '', actions = 0, confirm = false) {
      ask = confirm;
      stats();
      const air = a.mode === 'air',
        done = finished(),
        win = a.mode === 'landed',
        fresh = !a.turn && !go;
      release.textContent = watch
        ? 'Return'
        : done
          ? 'Retry last hook'
          : air
            ? 'Flying'
            : fresh
              ? 'Start swing'
              : 'Release';
      release.disabled = !watch && air;
      stop.disabled = air || done || watch || a.turn >= 1440;
      stop.disabled ||= !a.turn && !go;
      stop.textContent = go ? 'Pause' : a.turn ? 'Run swing' : 'Pause';
      fine.disabled = coarse.disabled = air || watch || done || a.turn >= 1440;
      auto.disabled = watch;
      auto.textContent = s.auto ? 'Catch pause ✓' : 'Catch pause';
      lineup.textContent = trace ? 'Hide path' : 'Show path';
      undo.disabled = watch || !a.frames || air;
      reset.disabled = air || watch;
      reset.textContent = ask ? 'Confirm restart' : 'Restart';
      race.hidden = !record().length;
      race.disabled = go && !watch;
      race.textContent = watch ? 'Exit replay' : 'Replay best';
      next.disabled = s.page === 9 || (go && !watch);
      prev.disabled = !s.page || (go && !watch);
      next.className = win ? 'primary' : '';
      const best = record().length ? rebuild(s.page, record()) : null;
      tip.textContent =
        (watch ? 'REPLAY · ' : '') +
        runs[s.page][0] +
        ' · ' +
        (best
          ? 'Best ' +
            count(best) +
            (count(best) === 1 ? ' letter in ' : ' letters in ') +
            (best.frames * tick).toFixed(2) +
            's'
          : 'Collect the gold envelopes') +
        (s.auto ? ' · Pauses at hooks' : '');
      say(
        msg ||
          (watch
            ? done
              ? 'Replay finished. Return to your run.'
              : 'Watching your fastest run for this mail count.'
            : win
              ? (medal(a) === 2
                  ? 'Gold delivery! Every letter collected.'
                  : 'Delivered! Try for all letters.') + ' Retry the last hook or move on.'
              : done
                ? 'Missed the catch. Retry rewinds up to 18 frames before release.'
                : air
                  ? a.j === a.hooks.length - 1
                    ? 'In flight toward the post gate.'
                    : 'In flight. The next hook catches automatically.'
                  : go
                    ? trace
                      ? 'Release when the trail is green. A gold trail also delivers the letter.'
                      : 'Release on the upswing. Show path to see the landing.'
                    : !a.turn
                      ? 'Start the swing, then tap again to let go. Use the frame buttons to line up a precise shot.'
                      : a.turn === 1440
                        ? 'Swing limit. Release or retry this hook.'
                        : 'Paused. Release now or use the frame buttons to fine-tune.'),
      );
      score(s.best.filter((v) => v.length).length, actions);
      draw();
    }
    function draw() {
      const left = Math.max(0, a.x - 227),
        X = (x) => x - left;
      bg('#242453');
      dot(620 - left * 0.05, 90, 55, '#ffeab2');
      for (let j = 0; j < 2; j++) {
        for (let i = -1; i < 22; i++) {
          const x = 55 * i - ((left * (0.08 + j * 0.12)) % 55),
            y = 297 + j * 50 + Math.sin(i * 17 + j) * 23;
          rect(x, y, 57, 390 - y, j ? '#23264a' : '#464677');
          for (let k = 0; k < 7; k++)
            rect(x + k * 4, y - k * 5, 55 - 8 * k, 6, j ? '#23264a' : '#464677');
        }
      }
      rect(0, 386, 760, 42, '#131630');
      for (let i = 0; i < 17; i++)
        line(i * 49 - (left % 49), 385, i * 49 + 26 - (left % 49), 385, sky, 3);
      function ring(x, y, r, col, w = 2) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.lineWidth = w;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
      a.hooks.forEach(([x, y, r], j) => {
        x = X(x);
        if (x < -r || x > 760 + r) return;
        if (j === a.j + 1) {
          for (let k = 1; k < 13; k++) {
            const t = k * 0.112;
            dot(x - Math.sin(t) * r, y + Math.cos(t) * r, 3, sky);
          }
          text('CATCH', x - 42, y - 25, 17, sky);
        }
        line(x, 0, x, y, ink, 7);
        dot(x, y, 16, ink);
        ring(x, y, 12, j === a.j ? gold : sky, 4);
        dot(x, y, 4, cream);
      });
      for (const [j, [x, y]] of a.letters.entries()) {
        if (j < a.j || a.mail & (1 << j) || X(x) < -25 || X(x) > 790) continue;
        const u = X(x);
        dot(u, y, 22, ink);
        ring(u, y, 19, gold);
        rect(u - 14, y - 9, 28, 18, gold);
        line(u - 14, y - 9, u, y + 2, ink, 3);
        line(u, y + 2, u + 14, y - 9, ink, 3);
      }
      const g = X(a.goal);
      if (g < 770) {
        rect(g - 9, 82, 18, 186, ink);
        for (let j = 0; j < 10; j++) rect(g - 5, 90 + j * 17, 10, 17, j % 2 ? cream : mint);
        rect(g - 17, 82, 36, 8, mint);
        rect(g - 17, 260, 36, 8, mint);
        rect(g - 33, 46, 66, 30, ink);
        text('POST', g, 61, 20, mint);
      }
      let note = watch
          ? 'REPLAY'
          : a.mode === 'out'
            ? 'MISSED'
            : a.mode === 'landed'
              ? 'DELIVERED'
              : a.mode === 'air'
                ? 'FLIGHT'
                : 'SWING',
        col = cream;
      if (a.mode === 'swing') {
        const [x, y] = a.hooks[a.j];
        line(X(x), y, X(a.x), a.y, cream, 3);
        if (trace) {
          const { path, b } = arc(a);
          const hit = b.mode !== 'out',
            bonus = b.mail !== a.mail;
          col = !hit ? pink : bonus ? gold : mint;
          note = !hit ? 'MISS' : bonus ? 'MAIL + SAFE' : 'SAFE';
          for (let j = 4; j < path.length; j += 5) dot(X(path[j][0]), path[j][1], 3.4, col);
        }
      }
      const x = X(a.x),
        y = a.y;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a.mode === 'swing' ? -a.theta : Math.atan2(a.vy, a.vx));
      rect(-21, -8, 20, 21, '#ab5b37');
      rect(-21, -8, 20, 6, gold);
      dot(3, 1, 15, ink);
      dot(3, 1, 12, pink);
      rect(-3, -4, 20, 9, cream);
      dot(10, 0, 3, ink);
      rect(-9, -16, 21, 5, pink);
      rect(-8, 12, 16, 6, cream);
      ctx.restore();
      text(note, 19, 407, 22, col, 'left');
      text(a.mode === 'swing' ? 'FRAME ' + a.turn : count(a) + ' LETTERS', 740, 407, 21, cream, 'right');
      text(s.auto ? 'CATCH PAUSE' : 'NONSTOP', 377, 407, 19, sky);
    }
    c.onpointerdown = () => {
      if (!finished()) action();
    };
    hotkeys({
      x: action,
      p: pause,
      a: assist,
      t: toggle,
      ArrowRight: () => nudge(1),
      ArrowUp: () => nudge(10),
      z: back,
      r: restart,
      g: playback,
      n: () => page(1),
      b: () => page(-1),
    });
    guide(
      'Tap or press X to start and again to release. Reach each dotted hook arc from the left, then cross the mint gate. Green predicts a catch, gold adds a letter. A toggles automatic pause at each new hook. P pauses the swing. Step with ↑ for ten frames and → for one. Z rewinds, G replays the best delivery, B and N change routes. Time counts moving frames only. More letters beat a faster run.',
    );
    window.addEventListener('blur', () => {
      if (go && !watch && a.mode === 'swing') pause();
    });
    load();
    loop((dt) => {
      if (!go) return;
      clock += dt;
      while (clock + 1e-9 >= tick && go) {
        clock -= tick;
        if (watch && a.mode === 'swing' && a.turn === record()[a.j]) launch(a);
        const before = a.mode;
        step(a);
        if (finished()) {
          settle();
          return;
        }
        if (before === 'air' && a.mode === 'swing' && !watch) {
          go = !s.auto;
          update();
        }
        if (!watch && a.mode === 'swing') {
          run().wait = a.turn;
          if (a.turn >= 1440) {
            go = false;
            update();
            return;
          }
          if (a.turn % 60 === 0) score(s.best.filter((r) => r.length).length);
        }
      }
      stats();
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { skyhook, start, step, launch, arc, medal, rebuild, runs, count, tick };
  else root.Cabinets.games.skyhook = skyhook;
})(globalThis);
