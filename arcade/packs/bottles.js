(function (root) {
  'use strict';
  const letters = [
    'A small wave came all the way to my shoes to say hello.',
    'The lighthouse is still on. I left the porch light on too.',
    'If you see a red sail, wave twice. I will wave back.',
    'Someone drew a map in the sand. It ends at a bakery.',
    'I have never seen the sea this color. I hope it stays.',
    'A gull stole my last piece of toast. I think we are friends now.',
    'Do you think the moon keeps a diary of all the tides?',
    'I found a marble in the surf. There is a galaxy inside.',
    'Remember to listen for the spaces between the waves.',
    'Somewhere on the other side of the ocean it is already tomorrow.',
    'The storm has passed. You can come out of the cabin now.',
    'Take the long route home. The stars are worth it.',
    'The captain is a cat. We have voted to keep it that way.',
    'I saved a seat for you on the last train to the coast.',
    'The pocket of my old coat is still full of shells.',
    'I built a sandcastle this morning. By dusk it belonged to the sea.',
    'Three little seals followed the boat all afternoon.',
    'Tonight a comet passed right over the harbor.',
    'Keep this note in case the morning comes too slowly.',
    'Thank you for picking this up. The sea is a big place.',
    'At low tide, the rocks look like sleeping whales.',
    'There is music coming from the very end of the pier.',
    'The clouds over the island have turned to gold.',
    'Your shore and mine are linked now.',
  ];
  const stamps = ['Sun', 'Shell', 'Fern', 'Star', 'Rose', 'Moon'],
    ink = ['#ffc569', '#ff9777', '#8be9a6', '#9fd4fc', '#ff89c0', '#cf9aff'];
  const dirs = ['↑', '→', '↓', '←'],
    n = 7;
  function neighbor(i, d) {
    const j = i + [-n, 1, n, -1][d];
    return j < 0 || j >= 49 || Math.abs((i % n) - (j % n)) > 1 ? -1 : j;
  }
  // The boat drifts one extra square with the current. Reefs stop the boat.
  // Every cast starts with a verified round trip to the bottle and home.
  function sail(map, boat, d) {
    let j = neighbor(boat.i, d);
    if (j < 0 || map[j] === -2) return null;
    if (map[j] >= 0) {
      const k = neighbor(j, map[j]);
      if (k >= 0 && map[k] !== -2) j = k;
    }
    return { i: j, cargo: boat.cargo || j === 6 };
  }
  function solve(map, from = { i: 42, cargo: false }) {
    const q = [[from, []]],
      seen = new Set();
    for (const [boat, path] of q) {
      if (boat.i === 42 && boat.cargo) return path;
      const key = boat.i + (boat.cargo ? 49 : 0);
      if (seen.has(key)) continue;
      seen.add(key);
      for (let d = 0; d < 4; d++) {
        const next = sail(map, boat, d);
        if (next) q.push([next, path.concat(d)]);
      }
    }
    return null;
  }
  function tides(index) {
    let seed = Math.imul(index + 1, 2939401) >>> 0;
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let trial = 0; trial < 100; trial++) {
      const map = Array.from({ length: 49 }, () =>
        rand() < 0.17 ? -2 : rand() < 0.52 ? Math.floor(rand() * 4) : -1,
      );
      map[6] = map[42] = -1;
      const path = solve(map);
      if (path && path.length >= 12 && path.length <= 30) return { map, par: path.length };
    }
    return { map: Array(49).fill(-1), par: 24 };
  }
  function pick(messages, own, seen) {
    return messages.find(([id]) => id !== own && !seen.includes(id));
  }
  function bottles(u) {
    const { guide, s, score, metrics, button, canvas, stage, say, el, hotkeys } = u;
    const { c, bg, line, rect, text, dot, point } = canvas(
      'Current chart. Collect the bottle at the upper right, then return to port.',
      630,
      420,
    );
    const panel = el('div', stage, undefined, 'story-paper'),
      head = el('h2', panel),
      note = el('p', panel),
      tools = el('div', panel, undefined, 'recipe-list');
    let trip = tides(s.trips),
      boat = { i: 42, cargo: false },
      history = [],
      message = 0,
      stamp = 0,
      reading = false,
      writing = false,
      world = null,
      status = 'Connecting…',
      pending = false;
    const arrows = dirs.map((label, d) => {
      const b = button(label, () => step(d));
      b.setAttribute('aria-label', ['Up', 'Right', 'Down', 'Left'][d]);
      return b;
    });
    const undo = button('Undo', back),
      retry = button('Return to port', () => reset(false));
    const hint = button('Compass', () => {
      const path = solve(trip.map, boat);
      say(
        path
          ? 'Try ' + dirs[path[0]] + '. Shortest return route · ' + path.length
          : 'Trapped by currents. Undo or return to port.',
      );
    });
    const next = button('Next tide', () => reset(true), u.keys, 'primary');
    const compose = button('Write', () => {
      writing = !writing;
      update();
    });
    const coast = root.Cabinets.coast(u, ({ world: w, seconds, busy, failed }) => {
      world = w;
      status = busy
        ? 'Sending…'
        : failed
          ? 'Offline'
          : seconds
            ? 'Next in ' + seconds + 's'
            : world
              ? 'Ready'
              : 'Connecting…';
      update();
    });
    guide(
      'Sail from the anchor to the bottle and back. A current pushes you one extra square. Rocks block movement. Pick a direction or tap beside your boat. Reach home within par plus four strokes to collect a letter. Your first letters may come from the ship’s log until other players send some. Each voyage earns one postmark. Spend it to send a preset message and colored seal anonymously to other visitors. One send every two minutes.',
    );
    function reset(advance) {
      if (advance) {
        trip = tides(s.trips);
        reading = false;
      }
      boat = { i: 42, cargo: false };
      history = [];
      writing = false;
      say('Reach the bottle and bring it back.');
      update();
    }
    function back() {
      if (history.length && !reading) {
        boat = history.pop();
        say('One stroke undone.');
        update();
      }
    }
    function step(d) {
      if (reading || writing) return;
      const target = sail(trip.map, boat, d);
      if (!target) {
        say('Reef ahead. Try another way.');
        return;
      }
      history.push(boat);
      boat = target;
      if (boat.cargo && boat.i === 42) {
        if (history.length <= trip.par + 4) {
          const letter = pick(world?.messages || [], s.outgoing, s.seen);
          if (letter) {
            s.seen = [letter[0], ...s.seen].slice(0, 64);
            s.latest = letter.slice(0, 3);
          } else s.latest = [0, (s.trips * 7 + 2) % letters.length, s.trips % 6];
          s.trips++;
          s.credits++;
          reading = true;
          score(s.trips);
          say(
            history.length === trip.par
              ? 'Perfect course! You earned a postmark.'
              : 'Safe in port. You earned a postmark.',
          );
        } else say('Over the stroke allowance. Use Return to port to try the same chart.');
      } else say(boat.cargo ? 'Bottle aboard. Head home.' : 'Follow the current arrows.');
      update();
    }
    async function send() {
      if (pending || !s.credits || !coast.available()) return;
      pending = true;
      update();
      if (await coast.request({ value: message, seal: stamp })) {
        s.outgoing = world.sent;
        s.seen = [s.outgoing, ...s.seen].slice(0, 64);
        s.credits--;
        s.posted++;
        score(s.trips);
        writing = false;
        say('Your bottle is afloat. Another sailor can find it.');
      }
      pending = false;
      update();
    }
    function update() {
      metrics(
        ['Voyage', reading ? s.trips : s.trips + 1],
        ['Strokes', history.length + ' / ' + (trip.par + 4)],
        ['Postmarks', s.credits],
        ['Sent', s.posted],
      );
      arrows.forEach((b, d) => (b.disabled = reading || writing || !sail(trip.map, boat, d)));
      undo.disabled = reading || writing || !history.length;
      retry.hidden = hint.hidden = reading || writing;
      next.hidden = !reading || writing;
      compose.textContent = writing ? 'Close letter' : 'Write';
      compose.disabled = pending;
      panel.hidden = !reading && !writing && !s.latest.length;
      tools.replaceChildren();
      if (writing) {
        head.textContent = 'To another shore · ' + stamps[stamp];
        note.textContent = letters[message];
        for (const d of [-1, 1])
          button(
            d < 0 ? '‹ Note' : 'Note ›',
            () => {
              message = (message + d + 24) % 24;
              update();
            },
            tools,
          ).disabled = pending;
        button(
          'Seal · ' + stamps[stamp],
          () => {
            stamp = (stamp + 1) % 6;
            update();
          },
          tools,
        ).disabled = pending;
        button(
          !s.credits ? 'Earn a postmark' : coast.available() ? 'Send bottle' : status,
          send,
          tools,
          'primary',
        ).disabled = pending || !s.credits || !coast.available();
      } else if (s.latest.length) {
        const [id, v, k] = s.latest;
        head.textContent = (id ? 'Visitor bottle #' + id : 'From the ship’s log') + ' · ' + stamps[k];
        note.textContent = letters[v];
      }
      draw(0);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        dx = x - (30 + 60 * (boat.i % n)),
        dy = y - (30 + 60 * Math.floor(boat.i / n));
      if (Math.hypot(dx, dy) > 24 && x < 420)
        step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    };
    hotkeys({
      ArrowLeft: () => step(3),
      ArrowRight: () => step(1),
      ArrowUp: () => step(0),
      ArrowDown: () => step(2),
      z: back,
    });
    function draw(t) {
      bg('#142837');
      for (let i = 0; i < 49; i++) {
        const x = 30 + (i % n) * 60,
          y = 30 + Math.floor(i / n) * 60;
        rect(x - 29, y - 29, 58, 58, i === 42 ? '#307069' : i % 2 ? '#175471' : '#154d68');
        const d = trip.map[i];
        if (d === -2) {
          dot(x - 5, y + 5, 21, '#505471');
          dot(x - 9, y - 4, 14, '#8a89a0');
          dot(x + 10, y + 12, 12, '#373e5e');
        } else if (d >= 0) text(dirs[d], x, y, 33, '#91daed');
        else if (i !== 6 && i !== 42) rect(x - 10 + 4 * Math.sin(t * 0.002 + i), y, 17, 3, '#5285a0');
      }
      text('⚓', 30, 390, 28, '#c1ffbd');
      if (!boat.cargo) {
        const y = 30 + 4 * Math.sin(t * 0.003);
        rect(380, y - 11, 20, 34, '#9cf7d1');
        rect(385, y - 18, 10, 13, '#a3ffcf');
        rect(383, y - 22, 14, 6, '#ef9859');
        rect(383, y - 6, 14, 20, '#ffdfb6');
      }
      const x = 30 + (boat.i % n) * 60,
        y = 30 + Math.floor(boat.i / n) * 60;
      rect(x - 23, y + 6, 46, 9, '#ffaf69');
      rect(x - 16, y + 15, 32, 6, '#bf7249');
      rect(x - 3, y - 23, 5, 31, '#ffeabc');
      for (let i = 0; i < 6; i++)
        rect(x + 2, y - 17 + i * 4, 4 + i * 3, 4, boat.cargo ? '#7dffb5' : '#fff2d6');
      text('TIDE ' + (s.trips + (reading ? 0 : 1)), 525, 48, 24, '#ffcf79');
      text('PAR ' + trip.par, 525, 85, 22);
      dot(525, 184, 68, '#283f59');
      dot(525, 184, 60, '#173248');
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        line(
          525 + 45 * Math.cos(a),
          184 + 45 * Math.sin(a),
          525 + 58 * Math.cos(a),
          184 + 58 * Math.sin(a),
          '#a4eff9',
          3,
        );
      }
      const v = Math.atan2((boat.cargo ? 390 : 30) - y, (boat.cargo ? 30 : 390) - x);
      line(525, 184, 525 + 40 * Math.cos(v), 184 + 40 * Math.sin(v), '#ff9275', 9);
      dot(525, 184, 8, '#ffe3ad');
      text(boat.cargo ? 'TO PORT' : 'TO BOTTLE', 525, 283, 23, '#a4eff9');
      text('BOTTLES', 525, 335, 19);
      text(world?.sent ?? '—', 525, 371, 30, ink[stamp]);
    }
    say('Find the floating bottle in the northeast.');
    score(s.trips);
    coast.start();
    u.loop((dt, t) => {
      coast.tick();
      draw(t);
    });
  }
  if (typeof module !== 'undefined') module.exports = { bottles, tides, solve, sail, pick, letters };
  else root.Cabinets.games.bottles = bottles;
})(globalThis);
