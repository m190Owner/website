(function (root) {
  'use strict';
  const scenes = [
    ['Portrait', 7, 26, [3.2]],
    ['False alarm', 10, 22, [2.3, 7.2]],
    ['The lure', 13, 18, [3, 6.8, 10]],
    ['Cross traffic', 16, 15, [2, 5.8, 9.5, 13.7]],
    ['The long exposure', 21, 12, [2.4, 6.3, 10.6, 15, 19]],
  ];
  function start(level) {
    return { level, t: 0, locked: true, misses: 0, hit: 0, won: false, lost: false, drift: 0 };
  }
  function event(a, kind, d = 0) {
    if (a.lost || a.won) return;
    const [, duration, radius, cues] = scenes[a.level],
      cue = cues[a.hit];
    if (kind === 'abort') {
      a.lost = true;
      return;
    }
    if (kind === 'drift') a.drift = d;
    if (kind === 'up') {
      if (!a.locked) return;
      a.locked = false;
      if (cue !== undefined && a.t >= cue && a.t <= cue + 1.65) {
        a.hit++;
      } else a.misses++;
    }
    if (kind === 'down' && !a.locked) {
      a.locked = true;
      a.drift = 0;
    }
    if (kind === 'tick' && a.locked) {
      a.t += d;
      if (a.locked && a.drift > radius) {
        a.misses++;
        a.drift = 0;
        a.locked = false;
      }
      if (a.locked && cue !== undefined && a.t > cue + 1.65) {
        a.t = cue - 0.85;
        a.locked = false;
        a.misses++;
      }
      if (a.t >= duration && a.locked && a.misses < 3 && a.hit === cues.length) a.won = true;
    }
    if (a.misses >= 3) a.lost = true;
  }
  function still(u) {
    const { canvas, score, s, say, guide, metrics, button, loop } = u;
    const { c, rect, text, dot, line, ctx, point, bg } = canvas(
      'Hold still for a star photograph. Release on a green shutter signal.',
      700,
      414,
    );
    const cx = 350,
      cy = 208;
    guide(
      'Hold down on the photograph without moving. Ignore the decoys. Release only when the green shutter says RELEASE, then hold again anywhere. Three mistakes ruin the exposure. You can also hold and release Space. Each sky has its own moving distractions. Finish without mistakes to collect a gold print.',
    );
    let level = Math.min(4, s.cleared),
      a = null,
      anchor = null,
      mode = null,
      pointer = null;
    const prev = button('‹ Sky', () => select(level - 1)),
      next = button('Next sky ›', () => select(level + 1));
    const again = button('Retry', () => select(level));
    function update() {
      const [, duration, , cues] = scenes[level];
      metrics(
        ['Sky', level + 1 + ' / 5'],
        ['Exposure', Math.max(0, duration - (a?.t || 0)).toFixed(1) + 's'],
        ['Mistakes', (a?.misses || 0) + ' / 3'],
      );
      const active = a && !a.won && !a.lost;
      prev.disabled = active || !level;
      next.disabled = active || level === 4 || level >= s.cleared;
      again.disabled = !a;
      let label = scenes[level][0] + ' · Hold the photo or Space to start.';
      if (a) {
        const green = a.t >= cues[a.hit];
        label = a.lost
          ? 'Photo blurred. Hold to try again.'
          : a.won
            ? 'Exposure complete. ' + (a.misses ? 'Try for gold.' : 'Gold print!')
            : !a.locked
              ? 'Hold again to continue.'
              : green
                ? 'RELEASE now!'
                : 'Stay still. Wait for the green shutter.';
      }
      if (label !== update.old) {
        say(label);
        update.old = label;
      }
    }
    function select(n) {
      level = n;
      a = null;
      anchor = null;
      mode = null;
      pointer = null;
      update();
    }
    function down(source, coord) {
      if (!a || a.lost || a.won) {
        a = start(level);
        mode = source;
      } else if (mode !== source || a.locked) return;
      else event(a, 'down');
      anchor = coord;
      update();
    }
    function up(source) {
      if (a && mode === source) {
        event(a, 'up');
        update();
      }
    }
    c.onpointerdown = (e) => {
      if (pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      c.setPointerCapture(pointer);
      down('pointer', point(e));
    };
    c.onpointermove = (e) => {
      if (e.pointerId !== pointer || !a?.locked || mode !== 'pointer') return;
      const [x, y] = point(e);
      event(a, 'drift', Math.hypot(x - anchor[0], y - anchor[1]));
    };
    c.onpointerup = (e) => {
      if (pointer === e.pointerId) {
        pointer = null;
        up('pointer');
      }
    };
    function abort() {
      if (a) {
        event(a, 'abort');
        pointer = null;
        update();
      }
    }
    c.onpointercancel = abort;
    window.addEventListener('blur', abort);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) abort();
    });
    document.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || (e.target.tagName === 'BUTTON' && !e.target.closest('#keys'))) return;
      e.preventDefault();
      if (!e.repeat) down('key', [cx, cy]);
    });
    document.addEventListener('keyup', (e) => {
      if (e.code === 'Space') up('key');
    });
    const constellations = [
      [
        [-4, 1],
        [-2, -1],
        [0, 1],
        [2, -1],
        [4, 1],
      ],
      [
        [-4, -1],
        [-3, 1],
        [0, 2],
        [1, -1],
        [4, -2],
        [2, 1],
        [-3, 1],
      ],
      [
        [-3, -2],
        [2, 2],
        [4, -1],
        [-3, 1],
        [-1, 2],
        [0, -2],
        [-3, -2],
      ],
      [
        [-4, 0],
        [-2, -2],
        [1, 1],
        [2, -2],
        [4, 0],
        [2, 2],
        [1, 1],
        [-2, 2],
        [-4, 0],
      ],
      [
        [0, -2],
        [-3, 1],
        [4, -1],
        [-4, -1],
        [3, 1],
        [0, -2],
        [0, 2],
      ],
    ];
    const colors = ['#9dd8ff', '#f1b7ff', '#78eada', '#ffba91', '#ffe492'];
    function draw() {
      const t = a?.t || 0,
        [name, dur, radius, cues] = scenes[level],
        active = a && !a.won && !a.lost;
      const green = active && a.locked && t >= cues[a.hit];
      bg('#0f1230');
      const color = colors[level];
      for (let j = 0; j < 14; j++) dot(cx, cy, 190 - j * 10, '#554ea00c');
      for (let i = 0; i < 8 + level * 4; i++) {
        const b = i * 2.4 + t * (i % 2 ? 1 : -1) * 0.24,
          r = 96 + i * 11;
        const x = cx + Math.cos(b) * r * 1.28,
          y = cy + Math.sin(b) * r * 0.58;
        dot(x, y, 2 + (i % 3), color);
        if (i % 4 === 0) {
          line(x - 9, y, x + 9, y, color, 2);
          line(x, y - 9, x, y + 9, color, 2);
        }
      }
      if (active) {
        for (let j = 0; j <= level; j++) {
          const x = ((t * (108 + j * 25) + j * 155) % 1020) - 160;
          const y = 92 + j * 54 + 32 * Math.sin(t * 1.5 + j);
          if (j % 2 === 0) {
            line(x - 92, y - 21, x, y, '#e2888f', 4);
            dot(x, y, 7, '#ffe6a7');
          } else {
            rect(x - 63, y - 24, 126, 48, '#bb4574');
            text(j === 1 ? 'LET GO' : 'MOVE!', x, y, 25);
          }
        }
        if (level >= 2) {
          const x = 350 + Math.sin(t * 2.8) * 235,
            y = 190 + Math.cos(t * 2.8) * 90;
          dot(x, y, 22, '#eec55b');
          text('+1', x, y, 19, '#453426');
        }
      }
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, 69 + i * 8, -Math.PI / 2, Math.PI * (1.5 - 2 * (i ? t / dur : 0)));
        ctx.strokeStyle = i ? color : '#454575';
        ctx.lineWidth = i ? 6 : 3;
        ctx.stroke();
      }
      dot(cx, cy, 57, green ? '#80ffc0' : '#21234b');
      if (active) {
        if (green) {
          for (let i = 0; i < 6; i++) {
            const b = (i * Math.PI) / 3;
            line(
              cx + 40 * Math.cos(b),
              cy + 40 * Math.sin(b),
              cx + 12 * Math.cos(b + 1.5),
              cy + 12 * Math.sin(b + 1.5),
              '#194133',
              7,
            );
          }
        } else {
          dot(cx, cy, 29, '#54557a');
          dot(cx, cy, Math.max(0, 26 - (26 * a.drift) / radius), color);
          if (mode === 'pointer' && a.locked) dot(...anchor, 8, '#ffffffcc');
        }
      }
      const label = green
        ? 'RELEASE'
        : active
          ? a.locked
            ? 'HOLD'
            : 'HOLD AGAIN'
          : a?.won
            ? 'CAPTURED'
            : a?.lost
              ? 'BLURRED'
              : name;
      rect(126, 18, 448, 53, green ? '#80ffc0' : '#171734');
      text(label, cx, 45, 30, green ? '#0c3039' : color);
      rect(45, 339, 610, 58, '#11112cf5');
      if (active)
        text(
          green
            ? 'Open the shutter'
            : !a.locked
              ? 'Press and hold again'
              : 'Only green opens the shutter',
          350,
          368,
          24,
          green ? '#80ffc0' : 'white',
        );
      else {
        if (a?.won) {
          const stars = constellations[level].map(([x, y]) => [cx + x * 61, cy + y * 46]);
          const ink = a.misses ? '#c8e6ff' : '#ffe398';
          rect(0, 80, 700, 252, '#111531ed');
          stars.forEach(([x, y], i) => {
            if (i) line(...stars[i - 1], x, y, ink + '9a', 3);
          });
          for (const [x, y] of stars) {
            dot(x, y, 16, ink + '22');
            dot(x, y, 7, ink);
            line(x - 12, y, x + 12, y, ink);
            line(x, y - 12, x, y + 12, ink);
          }
        } else text(s.gold & (1 << level) ? '★' : '✦', cx, cy, 52, '#ffdc85');
        text(a?.won && level < 4 ? 'Choose the next sky' : 'Hold here or press Space', 350, 368, 25);
      }
    }
    select(level);
    loop((dt) => {
      if (a && !a.won && !a.lost && a.locked) {
        const previous = a.misses;
        event(a, 'tick', dt);
        if (a.misses !== previous && !a.locked) anchor = null;
        if (a.won) {
          s.cleared = Math.max(s.cleared, level + 1);
          if (!a.misses) s.gold |= 1 << level;
          score(s.cleared, 1);
        }
        update();
      }
      draw();
    });
  }
  if (typeof module !== 'undefined') module.exports = { still, start, event, scenes };
  else root.Cabinets.games.still = still;
})(globalThis);
