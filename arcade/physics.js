(() => {
  'use strict';
  const M = Cabinets;
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  M.games.golf = (u) => {
    const { guide, canvas, button, metrics, say, loop, s, score, hotkeys } = u;
    guide(
      'Drag from anywhere toward the flag. The longer the drag, the faster the shot. Bounce off the browser windows. For keyboard play, adjust the angle with ← and →, strength with ↑ and ↓, then press Enter. Finish six holes in as few shots as possible.',
    );
    const { bg, rect, text, dot, line, c, point, ctx } = canvas(
      'Golf course with windows as bumpers',
      800,
      430,
    );
    const holes = [
      [210, 210, []],
      [320, 85, [[345, 147, 115, 262]]],
      [
        85,
        350,
        [
          [260, 20, 103, 223],
          [495, 220, 98, 188],
        ],
      ],
      [
        345,
        90,
        [
          [175, 153, 143, 100],
          [436, 130, 164, 158],
        ],
      ],
      [
        150,
        285,
        [
          [180, 20, 90, 287],
          [356, 135, 95, 275],
          [548, 20, 82, 273],
        ],
      ],
      [
        330,
        330,
        [
          [160, 228, 160, 106],
          [340, 20, 92, 219],
          [510, 212, 109, 195],
        ],
      ],
    ];
    let x = 74,
      y,
      vx = 0,
      vy = 0,
      drag = null,
      angle = 0,
      power = 450,
      shots = 0;
    function tee() {
      x = 74;
      y = holes[s.hole]?.[0] || 210;
      vx = vy = 0;
      angle = 0;
      power = 450;
      shots = 0;
      score(s.hole);
    }
    tee();
    function shoot() {
      if (vx || vy || s.hole >= 6) return;
      vx = Math.cos(angle) * power;
      vy = Math.sin(angle) * power;
      s.shots++;
      shots++;
      score(s.hole);
      say('Shot ' + shots + ' on this hole.');
    }
    function aim(e) {
      if (!drag) return;
      const [a, b] = point(e),
        dx = a - drag[0],
        dy = b - drag[1];
      angle = Math.atan2(dy, dx);
      power = Math.min(980, Math.hypot(dx, dy) * 4);
    }
    c.onpointerdown = (e) => {
      if (vx || vy || !e.isPrimary) return;
      drag = point(e);
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = aim;
    c.onpointercancel = () => (drag = null);
    c.onpointerup = (e) => {
      if (!drag) return;
      aim(e);
      drag = null;
      if (power >= 30) shoot();
      else power = 450;
    };
    const adjust = (d) => (power = clamp(power + d, 60, 980));
    hotkeys({
      ArrowLeft: () => (angle -= 0.07),
      ArrowRight: () => (angle += 0.07),
      ArrowUp: () => adjust(45),
      ArrowDown: () => adjust(-45),
    });
    button('↶ Aim', () => (angle -= 0.1));
    button('Aim ↷', () => (angle += 0.1));
    button('−', () => adjust(-60));
    button('+', () => adjust(60));
    button('Shoot', shoot, u.keys, 'primary');
    button('Back to tee', tee);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target === document.body) shoot();
    });
    say('Drag toward the flag to flick the cursor.');
    loop((dt) => {
      bg('#134142');
      metrics(
        ['Hole', Math.min(6, s.hole + 1) + ' / 6'],
        ['Shots', s.shots],
        ['Power', Math.round(power / 9.8) + '%'],
      );
      if (s.hole >= 6) {
        text('Six holes in ' + s.shots + ' shots', 400, 210, 36);
        return;
      }
      const [, gy, blocks] = holes[s.hole];
      rect(19, 19, 762, 392, '#256d60');
      for (let i = 0; i < 14; i++) rect(20 + i * 55, 20, 24, 389, '#ffffff08');
      for (const [a, b, w, h] of blocks) {
        rect(a, b, w, h, '#b7ddc7');
        rect(a + 4, b + 4, w - 8, h - 8, '#345463');
        rect(a + 4, b + 4, w - 8, 22, '#5e9a9d');
        text('×', a + w - 17, b + 14, 21);
      }
      dot(726, gy, 23, '#133134');
      line(726, gy, 726, gy - 54, 'white', 3);
      rect(726, gy - 54, 32, 19, '#ff9476');
      const frames = Math.ceil(dt * 140);
      for (let i = 0; i < frames; i++) {
        const step = dt / frames;
        x += vx * step;
        y += vy * step;
        if (x < 30 || x > 770) {
          x = clamp(x, 30, 770);
          vx *= -0.8;
        }
        if (y < 30 || y > 400) {
          y = clamp(y, 30, 400);
          vy *= -0.8;
        }
        for (const [a, b, w, h] of blocks) {
          if (x < a - 10 || x > a + w + 10 || y < b - 10 || y > b + h + 10) continue;
          const sides = [x - a + 10, a + w + 10 - x, y - b + 10, b + h + 10],
            face = sides.indexOf(Math.min(...sides));
          if (face < 2) {
            x = face === 0 ? a - 11 : a + w + 11;
            vx *= -0.78;
          } else {
            y = face === 2 ? b - 11 : b + h + 11;
            vy *= -0.78;
          }
        }
        vx *= Math.exp(-1.12 * step);
        vy *= Math.exp(-1.12 * step);
        if (Math.hypot(vx, vy) < 12) vx = vy = 0;
        if (Math.hypot(x - 726, y - gy) < 23) {
          s.hole++;
          score(s.hole, 1);
          tee();
          say(s.hole === 6 ? 'Course complete!' : 'In the cup! Next hole.');
          break;
        }
      }
      if (!vx && !vy)
        for (let i = 1; i <= 7; i++)
          dot(
            x + (Math.cos(angle) * power * i) / 32,
            y + (Math.sin(angle) * power * i) / 32,
            3,
            '#c9ff9d',
          );
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 12);
      ctx.lineTo(x + 15, y + 5);
      ctx.lineTo(x + 4, y + 6);
      ctx.lineTo(x - 4, y + 16);
      ctx.closePath();
      ctx.fillStyle = 'white';
      ctx.fill();
      ctx.strokeStyle = '#11162d';
      ctx.lineWidth = 3;
      ctx.stroke();
    });
  };
  M.games.gravity = (u) => {
    const { guide, canvas, button, metrics, loop, say, score } = u;
    guide(
      'In asteroid mode, drag to launch. For a circular orbit aim sideways relative to the star. Switch to planet mode to add fixed gravity sources. Earn one second for every second an asteroid stays in flight. Impacts and escaping the field remove asteroids.',
    );
    const { bg, line, dot, c, point, text, ctx } = canvas('Orbital gravity laboratory', 800, 470);
    let stars = [{ x: 400, y: 235, m: 1200000, r: 22 }],
      rocks = [],
      planet = false,
      pause = false,
      drag,
      tip,
      time = 0,
      reported = 0;
    function add(x, y, vx, vy) {
      if (rocks.length < 32) rocks.push({ x, y, vx, vy, trail: [] });
    }
    button('Launch satellite', () => add(400, 87, 90, 0), u.keys, 'primary');
    const mode = button('Mode · asteroid', () => {
      planet = !planet;
      mode.textContent = 'Mode · ' + (planet ? 'planet' : 'asteroid');
    });
    const toggle = button('Pause', () => {
      pause = !pause;
      toggle.textContent = pause ? 'Resume' : 'Pause';
    });
    button('Clear field', () => {
      rocks = [];
      stars.length = 1;
    });
    c.onpointerdown = (e) => {
      drag = tip = point(e);
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (drag) tip = point(e);
    };
    c.onpointercancel = () => (drag = null);
    c.onpointerup = (e) => {
      if (!drag) return;
      const [x, y] = drag,
        [a, b] = point(e);
      if (planet) {
        if (stars.length < 8) stars.push({ x, y, m: 350000, r: 15 });
      } else add(x, y, (a - x) * 0.85, (b - y) * 0.85);
      drag = null;
    };
    say('Launch a satellite to try a stable orbit. Drag to make your own.');
    loop((dt) => {
      bg('#0f112b');
      for (const r of [80, 148, 206]) {
        ctx.strokeStyle = '#313459';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(400, 235, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const a of stars) {
        for (let i = 3; i >= 1; i--) dot(a.x, a.y, a.r * i, '#ffa26915');
        dot(a.x, a.y, a.r, a === stars[0] ? '#ffd292' : '#ce9aff');
        dot(a.x - 4, a.y - 5, a.r * 0.53, '#ffffff49');
      }
      if (!pause) {
        rocks = rocks.filter((r) => {
          const steps = Math.ceil(dt * 150);
          for (let i = 0; i < steps; i++) {
            const d = dt / steps;
            for (const a of stars) {
              const x = a.x - r.x,
                y = a.y - r.y,
                l = Math.hypot(x, y);
              if (l < a.r + 4) return false;
              r.vx += (d * x * a.m) / l ** 3;
              r.vy += (d * y * a.m) / l ** 3;
            }
            r.x += d * r.vx;
            r.y += d * r.vy;
            if (r.x < 0 || r.x > 800 || r.y < 0 || r.y > 470) return false;
          }
          time += dt;
          r.trail.push([r.x, r.y]);
          if (r.trail.length > 150) r.trail.shift();
          return true;
        });
      }
      for (const r of rocks) {
        ctx.beginPath();
        for (const [x, y] of r.trail) ctx.lineTo(x, y);
        ctx.strokeStyle = '#89aedf83';
        ctx.lineWidth = 2;
        ctx.stroke();
        dot(r.x, r.y, 6, '#92eeff');
      }
      if (drag) {
        dot(...drag, 7, 'white');
        line(...drag, ...tip, '#edff9b', 3);
      }
      if (Math.floor(time) > reported) {
        const previous = reported;
        reported = Math.floor(time);
        score(reported, 1);
        if (reported >= 45 && previous < 45) say('Stargazer earned. Keep experimenting.');
      }
      metrics(
        ['Bodies', stars.length],
        ['Asteroids', rocks.length],
        ['Orbital time', Math.floor(time) + ' s'],
      );
    });
  };
  M.games.defence = (u) => {
    const { canvas, metrics, guide, say, button, loop, score, hotkeys } = u;
    guide(
      'Stop pop-ups before they reach the left edge. Tap a lane to fire or use keys 1–3. Buy a bot for 10 credits in the selected lane to fire automatically. Stronger pink pop-ups take two hits. Survive ten waves with at least one shield.',
    );
    const { bg, rect, text, line, c, point } = canvas('Three lanes of rogue desktop pop-ups', 800, 390);
    let lane = 1,
      shields = 5,
      wave = 0,
      credits = 10,
      bots = [0, 0, 0],
      enemies = [],
      shots = [],
      spawn = 0,
      remain = 0,
      alive = false,
      cool = 0,
      clock = 0;
    function next() {
      remain = 5 + wave * 2;
      spawn = 1;
      alive = true;
      start.hidden = true;
      say('Wave ' + (wave + 1) + ' incoming!');
    }
    const start = button(
      'Start wave',
      () => {
        if (!shields || wave >= 10) {
          wave = 0;
          credits = 10;
          shields = 5;
          bots = [0, 0, 0];
          shots = [];
          enemies = [];
        }
        next();
      },
      u.keys,
      'primary',
    );
    function shoot(i) {
      lane = i;
      if (!alive || cool > 0) return;
      shots.push({ x: 90, i });
      cool = 0.2;
    }
    for (let i = 0; i < 3; i++) {
      button('Fire ' + (i + 1), () => shoot(i));
      hotkeys({ [i + 1]: () => shoot(i) });
    }
    c.onpointerdown = (e) => shoot(clamp(Math.floor(point(e)[1] / 130), 0, 2));
    const bot = button('Install bot', () => {
      if (credits >= 10 && bots[lane] < 3) {
        credits -= 10;
        bots[lane]++;
      }
    });
    say('Choose a lane and install your first bot.');
    loop((dt) => {
      bg('#181e38');
      const disabled = credits < 10 || bots[lane] >= 3,
        label = 'Bot · lane ' + (lane + 1) + ' · $10';
      if (bot.disabled !== disabled) bot.disabled = disabled;
      if (bot.textContent !== label) bot.textContent = label;
      for (let i = 0; i < 3; i++) {
        const y = i * 130;
        rect(0, y, 800, 125, i === lane ? '#313b61' : '#212844');
        rect(0, y, 80, 125, '#39466c');
        text('0' + (i + 1), 40, y + 48, 27);
        text('◆'.repeat(bots[i]), 40, y + 89, 18, '#91ffa9');
      }
      if (alive) {
        cool -= dt;
        spawn -= dt;
        clock -= dt;
        if (spawn <= 0 && remain > 0) {
          enemies.push({
            x: 780,
            i: Math.floor(Math.random() * 3),
            hp: wave >= 2 && remain % 3 === 0 ? 2 : 1,
          });
          remain--;
          spawn = 1.25 - wave * 0.09;
        }
        if (clock <= 0) {
          clock = 1.45;
          bots.forEach((n, i) => {
            if (enemies.some((e) => e.i === i))
              for (let j = 0; j < n; j++) shots.push({ x: 80 - j * 18, i });
          });
        }
        for (const shot of shots) {
          shot.x += dt * 570;
          const hit = enemies.find((e) => e.i === shot.i && e.hp > 0 && Math.abs(e.x - shot.x) < 48);
          if (hit) {
            shot.x = 900;
            hit.hp--;
            if (!hit.hp) {
              credits += 2;
              score(wave, 1);
            }
          }
        }
        shots = shots.filter((p) => p.x < 810);
        enemies = enemies.filter((e) => {
          if (!e.hp) return false;
          e.x -= dt * (55 + wave * 10);
          if (e.x < 69) {
            shields = Math.max(0, shields - 1);
            return false;
          }
          return true;
        });
        if (!shields || (!remain && !enemies.length)) {
          alive = false;
          start.hidden = false;
          shots = [];
          if (shields) {
            wave++;
            score(wave);
          }
          start.textContent = !shields || wave === 10 ? 'Play again' : 'Start wave ' + (wave + 1);
          say(
            !shields
              ? 'Desktop overrun.'
              : wave === 10
                ? 'Desktop secured!'
                : 'Wave cleared. Spend your credits on bots.',
          );
        }
      }
      for (const e of enemies) {
        const y = e.i * 130 + 30;
        rect(e.x - 46, y, 92, 68, '#fff5d4');
        rect(e.x - 43, y + 3, 86, 18, e.hp > 1 ? '#fb588e' : '#5675d4');
        text('×', e.x + 29, y + 11, 17);
        text(e.hp > 1 ? '!!' : '!', e.x, y + 43, 30, '#24243b');
      }
      for (const shot of shots) rect(shot.x, shot.i * 130 + 58, 19, 8, '#92ff9c');
      metrics(['Cleared', wave + ' / 10'], ['Shields', shields], ['Credits', '$' + credits]);
    });
  };
})();
