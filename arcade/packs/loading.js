(function (root) {
  'use strict';
  // Each checkpoint reveals a different fault in the boot sequence.
  const breaks = [4, 13, 21, 34, 46, 55, 68, 78, 89, 99];
  const names = [
    'Cold boot',
    'Cable test',
    'Directory',
    'Mirror',
    'Lamp bank',
    'Audio buffer',
    'Conveyor',
    'Last backup',
    'Checksum',
    'Departure',
  ];
  const tips = [
    'Drag the white handle to the right edge or hold the crank button down.',
    'Trace the cable from A. The plugs connect in the order 2, 4, 1, 3.',
    'Open the folder named in the line below. When it says UP, go back one level.',
    'Read the pixel arrows in a mirror. Reverse both their order and their directions.',
    'Each switch flips its own lamp and its neighbors. Try the first and second switches from the starting layout.',
    'Play back the five notes in order. The lights work even with the sound off.',
    'Point the first two arrows right. Turn the top right and middle right arrows downward.',
    'The only true label is on the middle disk, so the left and right labels are false.',
    'Work from left to right. From the starting dials, press 8, 4, 6 and 5 times respectively.',
    'Three tiny passengers are hiding in the moon, the percentage and the stop button. Check the log.',
  ];
  const events = [
    'Dreaming of rain',
    'Cataloguing clouds',
    'Rewinding yesterday',
    'Packing the moon',
    'Counting street lamps',
    'Dusting the stars',
    'Brewing midnight',
    'Sorting lost socks',
    'Translating birdsong',
    'Looking for home',
  ];
  const values = ['paper', 'glass', 'cloud', 'radio', 'rain', 'tram', 'star', 'key', 'boat', 'lamp'];
  const sound = [1, 3, 2, 0, 2];
  const mirror = [0, 1, 1, 3, 2];
  const answer = mirror
    .slice()
    .reverse()
    .map((d) => (d === 1 ? 3 : d === 3 ? 1 : d));
  const dirs = ['↑', '→', '↓', '←'];
  const cables = [2, 4, 1, 3];
  const path = ['mail', 'drafts', 'UP', 'sent', 'signal'];
  const logs = [
    'I have the tickets. Find the others.',
    'There was no room left on the last train.',
    'Don’t let it finish without us.',
  ];
  function fresh(n) {
    return {
      n,
      entry: [],
      lamps: 27,
      crank: 0,
      angles: [3, 3, 3, 0, 3, 0, 0, 3, 0],
      digits: [3, 7, 0, 2],
      won: false,
    };
  }
  function route(angles) {
    let i = 0;
    const visited = [];
    while (i >= 0 && i < 9 && !visited.includes(i)) {
      visited.push(i);
      if (i === 8) return visited;
      const d = angles[i];
      if ((d === 1 && i % 3 === 2) || (d === 3 && i % 3 === 0)) break;
      i += [-3, 1, 3, -1][d];
    }
    return visited;
  }
  function step(r, key) {
    if (r.won) return false;
    const i = r.n;
    if (i === 0) {
      r.crank = Math.max(0, Math.min(100, r.crank + key));
      r.won = r.crank === 100;
      return true;
    }
    if (i === 4) {
      r.lamps ^= ((7 << key) >> 1) & 31;
      r.won = r.lamps === 31;
      return true;
    }
    if (i === 6) {
      r.angles[key] = (r.angles[key] + 1) % 4;
      r.won = route(r.angles).at(-1) === 8;
      return true;
    }
    if (i === 7) {
      r.won = key === 2;
      return r.won;
    }
    if (i === 8) {
      for (let j = key; j <= Math.min(key + 1, 3); j++) r.digits[j] = (r.digits[j] + 1) % 10;
      r.won = r.digits.join('') === '1903';
      return true;
    }
    const seq = { 1: cables, 2: path, 3: answer, 5: sound }[i];
    if (!seq || key !== seq[r.entry.length]) {
      r.entry = [];
      return false;
    }
    r.entry.push(key);
    r.won = r.entry.length === seq.length;
    return true;
  }
  function loading(u) {
    const { guide, canvas, metrics, say, stage, el, s, button, score, loop } = u;
    const { c, rect, dot, line, text, point, bg } = canvas(
      'Night train download. Inspect the moon and percentage for stowaways.',
      700,
      224,
    );
    const panel = el('div', stage, undefined, 'factory');
    const title = el('strong', panel),
      explain = el('div', panel, undefined, 'factory-log');
    const widgets = el('div', panel, undefined, 'recipe-list');
    let pct = s.jammed ? breaks[s.cleared] : s.cleared ? breaks[s.cleared - 1] : 0,
      elapsed = 0,
      r = fresh(s.cleared),
      paused = false,
      ended = false,
      drag = null,
      held = false,
      playing = -1,
      synth = null;
    const waiting = () => s.cleared < 10 && pct === breaks[s.cleared];
    guide(
      'Open a very strange file. Every percent has its own status message. When the bar jams, inspect the error and fix the little puzzle. The moon, the number and even the buttons can hide passengers. All ten checkpoints and rescued passengers save in this browser. Audio is optional.',
    );
    const pause = button('Pause', () => {
      if (waiting() && r.n === 9) {
        find(2);
        return;
      }
      paused = !paused;
      pause.textContent = paused ? 'Resume' : 'Pause';
      refresh();
    });
    const hint = button('Hint', () => say(tips[r.n]));
    const retry = button('Reset puzzle', () => {
      r = fresh(s.cleared);
      playing = -1;
      held = false;
      drag = null;
      render();
    });
    button('Log', () => {
      say(logs.map((v, i) => (s.found & (1 << i) ? v : '[missing]')).join(' • '));
    });
    const replay = button('New journey', () => {
      s.cleared = 0;
      s.found = 0;
      s.jammed = false;
      pct = 0;
      paused = false;
      ended = false;
      pause.textContent = 'Pause';
      r = fresh(0);
      score(0);
      render();
    });
    function find(i) {
      if (ended) return;
      s.found |= 1 << i;
      say('Passenger ' + (i + 1) + ' · ' + logs[i]);
      score(s.cleared);
      if (waiting() && r.n === 9 && s.found === 7) {
        r.won = true;
        complete();
      } else render();
    }
    function complete() {
      if (!r.won) return;
      s.jammed = false;
      s.cleared++;
      score(s.cleared, 1);
      pct++;
      r = fresh(s.cleared);
      held = false;
      drag = null;
      playing = -1;
      say(
        s.cleared === 10
          ? 'All aboard. A one-way ticket to sunrise.'
          : names[s.cleared - 1] + ' restored.',
      );
      render();
    }
    function play(k) {
      if (!waiting() || playing >= 0) return;
      const ok = step(r, k);
      if (r.won) complete();
      else {
        if (!ok) say('That did not work. Check the clue and try again.');
        else if (r.entry.length) say(r.entry.length + ' correct so far.');
        render();
      }
    }
    function refresh() {
      const wait = waiting();
      metrics(
        ['Transfer', pct + '%'],
        ['Repairs', s.cleared + ' / 10'],
        ['Passengers', s.found.toString(2).replaceAll('0', '').length + ' / 3'],
      );
      hint.disabled = retry.disabled = !wait;
      pause.disabled = wait && r.n !== 9;
      pause.hidden = ended;
      hint.hidden = retry.hidden = ended;
      replay.hidden = !ended;
      if (wait && r.n === 9) pause.textContent = 'Stop';
      if (!wait && !ended)
        title.textContent =
          (paused ? 'PAUSED · ' : '') + events[Math.floor(pct / 10)] + ' / ' + values[pct % 10] + '.bin';
    }
    function tone(k) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        synth ??= new Audio();
        synth.resume();
        const o = synth.createOscillator(),
          v = synth.createGain();
        o.frequency.value = [261.63, 329.63, 392, 523.25][k];
        v.gain.value = 0.07;
        o.connect(v);
        v.connect(synth.destination);
        v.gain.exponentialRampToValueAtTime(0.0001, synth.currentTime + 0.32);
        o.start();
        o.stop(synth.currentTime + 0.34);
      } catch {}
    }
    function render() {
      ended = pct === 100;
      widgets.replaceChildren();
      widgets.style.cssText = '';
      refresh();
      const add = (label, k) => button(label, () => play(k), widgets);
      if (ended) {
        title.textContent = 'SUNRISE.EXE · Running';
        explain.textContent =
          'The screen lifts like a blind. Three little passengers wave from the first train out.';
        return;
      }
      if (!waiting()) {
        explain.textContent = 'Unpacking a night train. Nothing leaves this browser.';
        return;
      }
      title.textContent = 'JAMMED AT ' + pct + '% · ' + names[r.n];
      switch (r.n) {
        case 0: {
          explain.textContent = 'Drag the switch across the track or keep the crank pressed.';
          const crank = button('Crank +20', () => play(20), widgets, 'primary');
          crank.onpointerdown = (e) => {
            held = true;
            crank.setPointerCapture(e.pointerId);
          };
          crank.onlostpointercapture = crank.onpointercancel = crank.onpointerup = () => (held = false);
          break;
        }
        case 1:
          explain.textContent =
            'Reconnect the four plugs. The old labels read A → II, II → IV, IV → I, I → III.';
          [1, 2, 3, 4].forEach((k) => (add('Plug ' + k, k).disabled = r.entry.includes(k)));
          break;
        case 2: {
          const folder = r.entry.reduce((a, k) => (k === 'UP' ? a.slice(0, -1) : a.concat(k)), []);
          explain.textContent =
            'Find mail / drafts / UP / sent / signal. You are in ~/' + folder.join('/');
          const options = [
            ['mail', 'music', 'logs'],
            ['drafts', 'sent', 'UP'],
            ['note', 'empty', 'UP'],
            ['drafts', 'sent', 'UP'],
            ['signal', 'draft', 'UP'],
          ];
          options[r.entry.length].forEach((v) => add(v, v));
          break;
        }
        case 3:
          explain.textContent =
            'Mirror this strip left to right, including the arrows.  ' +
            mirror.map((d) => dirs[d]).join('  ');
          dirs.forEach((v, i) => add(v, i));
          break;
        case 4:
          explain.textContent = 'Light all five lamps. A press toggles the lamps on both sides as well.';
          for (let i = 0; i < 5; i++)
            add((r.lamps & (1 << i) ? '● ' : '○ ') + (i + 1), i).setAttribute(
              'aria-pressed',
              !!(r.lamps & (1 << i)),
            );
          break;
        case 5: {
          explain.textContent = 'Listen or watch. Repeat the five notes.';
          button(
            'Play pattern',
            () => {
              r.entry = [];
              playing = 0;
              tone(sound[0]);
              render();
            },
            widgets,
          ).disabled = playing >= 0;
          ['C', 'E', 'G', 'C↑'].forEach((name, i) => {
            const key = button(
              name,
              () => {
                tone(i);
                play(i);
              },
              widgets,
            );
            key.disabled = playing >= 0;
            key.setAttribute(
              'aria-pressed',
              playing >= 0 && playing % 0.7 < 0.52 && sound[Math.floor(playing / 0.7)] === i,
            );
          });
          break;
        }
        case 6: {
          explain.textContent = 'Turn arrows clockwise. Route the lit parcel from top left to the dock.';
          widgets.style.cssText = 'display:grid;grid-template-columns:repeat(3,55px)';
          const trail = route(r.angles);
          for (let i = 0; i < 9; i++) {
            const b = add(i === 8 ? '★' : dirs[r.angles[i]], i);
            b.disabled = i === 8;
            b.setAttribute('aria-pressed', trail.includes(i));
            b.setAttribute('aria-label', i === 8 ? 'Dock' : 'Tile ' + (i + 1) + ' ' + dirs[r.angles[i]]);
          }
          break;
        }
        case 7:
          explain.textContent =
            'Exactly one disk label is true. Where is the backup? A says “On A”. B says “Not on A”. C says “On B”.';
          ['Disk A', 'Disk B', 'Disk C'].forEach((v, i) => add(v, i));
          break;
        case 8:
          explain.textContent = 'Reach 1903. Every dial also turns its right neighbor one click.';
          r.digits.forEach((v, i) => {
            add(String(v), i).setAttribute('aria-label', 'Dial ' + (i + 1) + ' · ' + v);
          });
          break;
        case 9:
          explain.textContent =
            'Roll call. Find the three missing passengers. Inspect the moon, the percent readout and the stop button.';
          button('Inspect moon', () => find(0), widgets).disabled = !!(s.found & 1);
          button('Inspect %', () => find(1), widgets).disabled = !!(s.found & 2);
          break;
      }
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (Math.hypot(x - 596, y - 53) < 51) find(0);
      else if (x > 568 && y > 154) find(1);
      else if (waiting() && !r.n && y > 130) {
        drag = x;
        c.setPointerCapture(e.pointerId);
      }
    };
    c.onpointermove = (e) => {
      if (drag !== null) {
        const x = point(e)[0];
        step(r, (x - drag) / 4);
        drag = x;
        if (r.won) complete();
      }
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (drag = null);
    function draw(t) {
      bg(ended ? '#d6897e' : '#1b1a42');
      dot(596, 53, 37, ended ? '#ffcf68' : '#fff6ce');
      if (!(s.found & 1)) {
        dot(584, 51, 4, '#333353');
        dot(609, 51, 4, '#333353');
      }
      for (let i = 0; i < 40; i++) {
        const x = 700 - ((i * 53 + t * 0.025) % 766),
          y = 119 - ((i * 23) % 55);
        rect(x, y, 48, 165 - y, '#353660');
        for (let j = 0; j < 3; j++) rect(x + 8 + j * 12, y + 9, 6, 9, '#ffdc8a');
      }
      line(0, 149, 700, 149, '#8787bd', 4);
      const left = 6 + pct * 3.3;
      for (let k = 0; k < 3; k++) {
        const x = left + 104 * k;
        rect(x, 89, 100, 50, '#e87070');
        rect(x + 1, 83, 98, 8, '#ffcea8');
        for (let j = 0; j < 3; j++) rect(x + 9 + 30 * j, 97, 20, 22, '#ffedba');
        if (s.found & (1 << k)) {
          dot(x + 49, 108, 8, '#2f3144');
          rect(x + 43, 113, 12, 6, '#2f3144');
        }
        for (let j of [21, 79]) dot(x + j, 139, 9, '#111127');
      }
      rect(0, 155, 700, 69, '#111328');
      rect(27, 179, 512, 20, '#393b63');
      rect(27, 179, (512 * pct) / 100, 20, '#87eac4');
      if (waiting() && !r.n) rect(27 + r.crank * 4.8, 166, 32, 45, '#fff');
      text(pct + '%', 613, 190, 35, waiting() ? '#ffcd7c' : '#fff');
    }
    if (s.cleared === 10) pct = 100;
    render();
    say(ended ? 'All passengers made it home.' : 'Something is moving behind the progress bar.');
    draw(0);
    loop((dt, t) => {
      if (!ended && !paused && !waiting()) {
        elapsed += dt;
        if (elapsed >= 0.22) {
          elapsed = 0;
          pct++;
          render();
          if (waiting()) {
            s.jammed = true;
            score(s.cleared);
            say('Transfer interrupted. Inspect the repair panel.');
          }
        }
      }
      if (held && waiting() && !r.n) {
        step(r, dt * 58);
        if (r.won) complete();
      }
      if (playing >= 0) {
        const old = playing;
        playing += dt;
        if (playing >= 3.5) {
          playing = -1;
          render();
        } else if (Math.floor(old / 0.7) !== Math.floor(playing / 0.7)) {
          tone(sound[Math.floor(playing / 0.7)]);
          render();
        } else if (old % 0.7 < 0.52 && playing % 0.7 >= 0.52) render();
      }
      draw(t);
    });
  }
  if (typeof module !== 'undefined') module.exports = { loading, step, fresh, route, breaks };
  else root.Cabinets.games.loading = loading;
})(globalThis);
