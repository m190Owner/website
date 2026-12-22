(function (root) {
  'use strict';
  const sites = ['Farm', 'Inn', 'Mill', 'Shrine'],
    seasons = ['Harvest', 'Drought', 'Wild magic'],
    jobs = ['Bake', 'Feast', 'Saw', 'Pray'],
    names = ['Loot knight', 'Fire mage', 'Speedrunner', 'Mimic hunter', 'Pot breaker', 'Bard'],
    speech = [
      'Any good loot in there?',
      'Friendly fire is off, right?',
      'I can skip this cutscene.',
      'That door just blinked.',
      'I heard a coin in there.',
      'Another encore?',
    ],
    errands = [
      'Count the trees',
      'Befriend a slime',
      'Deliver this onion',
      'Fetch a smaller rock',
      'Guard a sandwich',
      'Sing to the turnips',
    ],
    letters = 'abcdefghijklmnop';
  function init() {
    return {
      t: 0,
      at: 1,
      hp: [3, 3, 3, 3],
      food: 3,
      wood: 2,
      stars: 2,
      trust: 6,
      quests: 0,
      parties: 0,
      news: 'The mayor is out. You’re in charge of the village fair.',
    };
  }
  function visit(season, seed, t) {
    // Two visits of warning. Each day has a stronger guest at sundown.
    const day = Math.floor(t / 3),
      slot = t % 3;
    const kind = (seed + 5 * slot + day * 3 + Math.floor(day / 2)) % 6;
    const site = (seed + day * 3 + slot * (2 + (day % 2)) + Math.floor(seed / 4) * (slot + 1)) % 4;
    const heavy = slot === 2 || (season === 2 && slot === 1);
    const splash = heavy && (kind === 1 || kind === 5 || (season === 2 && slot === 2));
    return { kind, site, power: heavy ? 2 : 1, other: splash ? (site + 1) % 4 : -1 };
  }
  const ended = (p) => !p.trust || p.t === 21;
  function legal(p, i, a) {
    if (ended(p) || Math.abs(i - p.at) > 1 || i < 0 || i > 3) return false;
    if (a === 0)
      return !!p.hp[i] && [p.food < 9, p.food >= 2 && p.trust < 10, p.wood < 9, p.stars < 3][i];
    if (a === 1) return p.wood > 0 && p.hp[i] < 3;
    if (a === 2) return p.stars > 0;
    return a === 3;
  }
  function step(p, season, seed, code) {
    const k = letters.indexOf(code),
      i = Math.floor(k / 4),
      a = k % 4;
    if (!legal(p, i, a)) return null;
    const v = visit(season, seed, p.t),
      q = { ...p, at: i, hp: p.hp.slice(), t: p.t + 1 };
    let log = [];
    if (a === 0) {
      if (i === 0) q.food = Math.min(9, q.food + (season === 1 ? 2 : 3));
      if (i === 1) {
        q.food -= 2;
        q.trust = Math.min(10, q.trust + 3);
        q.parties++;
      }
      if (i === 2) q.wood = Math.min(9, q.wood + 3);
      if (i === 3) q.stars = Math.min(3, q.stars + (season === 2 ? 2 : 1));
      log.push(
        ['Bread is ready.', 'The whole village danced.', 'Fresh boards stacked.', 'A wish came true.'][
          i
        ],
      );
    } else if (a === 1) {
      q.wood--;
      q.hp[i] = Math.min(3, q.hp[i] + 2);
      log.push('Fixed the ' + sites[i] + '.');
    }
    if (a === 2) {
      q.stars--;
      q.quests++;
      log.push('New quest! ' + errands[v.kind] + '.');
    } else {
      function hit(j, n) {
        if (j < 0) return;
        if (a === 3 && j === i) {
          log.push('Guarded ' + sites[j] + '.');
          return;
        }
        if (!q.hp[j]) {
          q.trust--;
          log.push('Rubble raid! −1 trust.');
          return;
        }
        q.hp[j] = Math.max(0, q.hp[j] - n);
        if (!q.hp[j]) {
          q.trust -= 2;
          log.push(sites[j] + ' fell! −2 trust.');
        } else log.push(sites[j] + ' −' + n + '.');
      }
      if (a === 3 && i !== v.site && i !== v.other) log.push('Walked to the ' + sites[i] + '.');
      hit(v.site, v.power);
      hit(v.other, 1);
    }
    if (q.t % 3 === 0) {
      const cost = season === 1 && Math.floor(p.t / 3) % 2 === 0 ? 3 : 2,
        missing = Math.max(0, cost - q.food);
      q.food = Math.max(0, q.food - cost);
      q.trust -= missing * 2;
      log.push(missing ? 'Supper short! −' + missing * 2 + ' trust.' : 'Supper served.');
    }
    q.trust = Math.max(0, q.trust);
    q.news = log.join(' ');
    return q;
  }
  function replay(s) {
    let p = init();
    for (const m of s.moves) {
      p = step(p, s.season, s.seed, m);
      if (!p) return null;
    }
    return p;
  }
  function ending(p) {
    if (!p.trust) return 'Ghost town · the last baker left with the bell.';
    if (p.t !== 21) return '';
    if (p.hp.every((h) => h > 0) && p.trust >= 8)
      return 'Mayor · every roof still stands. The square bears your name.';
    if (p.quests >= 5) return 'Guildmaster · heroes now queue at your door for errands.';
    if (p.parties >= 3) return 'Innkeeper · there’s a ballad about your stew.';
    return 'Local legend · you kept the fair alive!';
  }
  function npc(u) {
    const { canvas, score, metrics, button, guide, say, hotkeys, loop, s } = u;
    const {
      c,
      point,
      rect: r,
      dot,
      line,
      text,
    } = canvas(
      'Four village buildings. Pick a nearby workplace and act before each adventurer attacks.',
      800,
      422,
    );
    let p = replay(s),
      selected,
      elapsed = 1,
      from = 1,
      strike = null,
      action = 0;
    if (!p) {
      say('This visit could not be restored. Restart to begin another week.');
      guide('Keep the village fed for seven days.');
      metrics(['Week', 'Interrupted']);
      return;
    }
    selected = p.at;
    const x = (i) => 103 + 198 * i,
      cream = '#fff1c9',
      ink = '#201934',
      gold = '#ffca67',
      mint = '#97f4bb',
      rose = '#ff9087';
    const menu = seasons.map((name, i) => button(name, () => again(i)));
    const places = sites.map((name, i) => button(name, () => choose(i)));
    const acts = [0, 1, 2, 3].map((a) => button('', () => act(a)));
    const undo = button('Undo', () => {
      if (!s.moves.length) return;
      s.moves = s.moves.slice(0, -1);
      p = replay(s);
      selected = p.at;
      elapsed = 1;
      update();
    });
    function again(i) {
      if (!ended(p)) return;
      s.moves = '';
      s.season = i;
      s.seed = (s.seed + 5) % 16;
      p = init();
      selected = p.at;
      elapsed = 1;
      update();
    }
    function choose(i) {
      if (ended(p) || Math.abs(i - p.at) > 1 || i < 0 || i > 3) return;
      selected = i;
      update();
    }
    function act(a) {
      if (!legal(p, selected, a)) return;
      from = p.at;
      strike = visit(s.season, s.seed, p.t);
      action = a;
      elapsed = 0;
      const code = letters[4 * selected + a];
      p = step(p, s.season, s.seed, code);
      s.moves += code;
      if (p.trust && p.t === 21) s.won |= 1 << s.season;
      update();
    }
    function target(v) {
      return sites[v.site] + ' −' + v.power + (v.other >= 0 ? ' + ' + sites[v.other] + ' −1' : '');
    }
    function update() {
      const done = ended(p),
        v = visit(s.season, s.seed, p.t);
      metrics(
        ['Trust', p.trust + ' / 10'],
        ['Bread', p.food + ' / 9'],
        ['Boards', p.wood + ' / 9'],
        ['Wishes', p.stars + ' / 3'],
      );
      places.forEach((b, i) => {
        b.hidden = done;
        b.disabled = Math.abs(i - p.at) > 1;
        b.setAttribute('aria-pressed', i === selected);
      });
      acts.forEach((b, a) => {
        b.hidden = done;
        b.disabled = !legal(p, selected, a);
        b.textContent = [
          [
            jobs[0] + (s.season === 1 ? ' +2' : ' +3'),
            'Feast −2 bread +3 trust',
            'Saw +3 boards',
            s.season === 2 ? 'Pray +2 wishes' : 'Pray +1 wish',
          ][selected],
          'Fix +2 · 1 board',
          'Side quest · 1 wish',
          (selected === v.site || selected === v.other
            ? 'Guard '
            : selected === p.at
              ? 'Wait at '
              : 'Walk to ') + sites[selected],
        ][a];
      });
      menu.forEach((b, i) => {
        b.hidden = !done;
        b.textContent = (s.won & (1 << i) ? '★ ' : '') + seasons[i] + ' week';
      });
      undo.disabled = !s.moves.length;
      say(done ? ending(p) + ' Pick another week or undo.' : p.news + ' Next hit · ' + target(v) + '.');
      score([1, 2, 4].filter((b) => s.won & b).length);
    }
    hotkeys({
      ArrowLeft: () => choose(selected - 1),
      ArrowRight: () => choose(selected + 1),
      1: () => act(0),
      2: () => act(1),
      3: () => act(2),
      4: () => act(3),
      z: () => undo.click(),
    });
    c.onpointerdown = (e) => {
      const [a, b] = point(e);
      if (b >= 112 && b <= 357) choose(Math.floor(a / 200));
    };
    function person(a, b, hero, color, walk) {
      a = Math.round(a);
      b = Math.round(b);
      r(a - 16, b - 4, 34, 6, '#2d19396b');
      const foot = Math.round(walk) * 4;
      r(a - 9, b - 11, 7, 11 + foot, ink);
      r(a + 3, b - 11, 7, 11 - foot, ink);
      r(a - 13, b - 29, 26, 20, color);
      r(a - 11, b - 18, 23, 4, ink);
      r(a - 3, b - 18, 6, 4, gold);
      r(a - 10, b - 45, 21, 17, '#f0b585');
      r(a - 6, b - 39, 4, 5, ink);
      r(a + 5, b - 39, 4, 5, ink);
      if (hero) {
        r(a - 13, b - 49, 27, 10, '#bbcde1');
        r(a - 9, b - 54, 18, 6, '#eef3ea');
        r(a - 3, b - 43, 5, 11, '#a3b4cb');
        r(a - 12, b - 60, 16, 7, color);
        r(a + 15, b - 53, 5, 36, cream);
        r(a + 9, b - 26, 17, 5, gold);
      } else {
        r(a - 18, b - 48, 36, 7, gold);
        r(a - 10, b - 56, 21, 10, '#ea8d45');
        r(a - 6, b - 25, 13, 14, cream);
      }
    }
    function building(i, t, v) {
      const a = x(i),
        h = p.hp[i],
        col = ['#d65648', '#b85689', '#49609c', '#2b9179'][i];
      r(a - 74, 272, 148, 11, '#463449');
      if (h) {
        r(a - 56, 205, 112, 69, '#eaba83');
        r(a - 51, 215, 102, 53, '#f7dca1');
        for (let k = 0; k < 4; k++) r(a - 56 + k * 35, 210, 7, 64, '#774249');
        r(a - 13, 232, 26, 42, ink);
        r(a + 5, 252, 5, 5, gold);
        for (let j of [-1, 1]) {
          r(a + j * 36 - 9, 232, 18, 20, ink);
          r(a + j * 36 - 6, 235, 12, 14, gold);
        }
        for (let j = 0; j < 7; j++) {
          let w = 70 - j * 7;
          r(a - w, 205 - j * 7, w * 2, 8, j % 2 ? col : ink);
          r(a - w, 204 - j * 7, w * 2, 7, col);
        }
        if (i === 0) {
          for (let j = 0; j < 6; j++) {
            r(a - 80 + j * 5, 248 - (j % 2) * 9, 3, 30, gold);
            r(a - 82 + j * 5, 240 - (j % 2) * 9, 6, 12, '#ff9d4d');
          }
        }
        if (i === 1) {
          r(a + 30, 145, 15, 40, '#8c4552');
          for (let j = 0; j < 3; j++)
            dot(a + 36 + j * 5, 139 - j * 9 + Math.sin(t * 0.003 + j) * 3, 5 + j, '#fff2d084');
        }
        if (i === 2) {
          for (let j = 0; j < 4; j++) {
            let z = t * 0.001 + (j * Math.PI) / 2;
            line(a, 185, a + 45 * Math.cos(z), 185 + 45 * Math.sin(z), cream, 9);
          }
          dot(a, 185, 9, gold);
        }
        if (i === 3) {
          r(a - 4, 142, 8, 39, gold);
          r(a - 14, 152, 28, 7, gold);
          dot(a, 146, 6, cream);
        }
        if (h < 3) {
          line(a - 29, 210, a - 13, 222, ink, 5);
          line(a - 13, 222, a - 21, 236, ink, 4);
        }
        if (h === 1) {
          r(a + 21, 184, 21, 35, ink);
          r(a + 33, 202, 21, 23, ink);
        }
      } else {
        for (let j = 0; j < 9; j++)
          r(a - 61 + j * 13, 242 + ((j * 17) % 23), 19, 17, j % 2 ? col : '#9b786f');
        text('RUINS', a, 217, 20, cream);
      }
      r(a - 86, 284, 172, 59, i === selected && !ended(p) ? mint : ink);
      text(sites[i], a, 302, 22, i === selected && !ended(p) ? ink : cream);
      for (let j = 0; j < 3; j++) {
        r(a - 48 + j * 34, 322, 30, 10, '#694452');
        if (h > j) r(a - 46 + j * 34, 324, 26, 6, h === 1 ? rose : gold);
      }
      if (!ended(p) && (v.site === i || v.other === i)) {
        r(a - 29, 101, 58, 32, '#932e4a');
        text('−' + (v.site === i ? v.power : 1), a, 117, 24, cream);
      }
    }
    function draw(dt, t) {
      elapsed = Math.min(1, elapsed + dt * 1.4);
      const done = ended(p),
        v = visit(s.season, s.seed, p.t),
        slot = p.t % 3;
      r(0, 0, 800, 422, ['#76b6c2', '#80a7dc', '#c97583'][slot]);
      dot(680, 115 + slot * 20, 36, cream);
      for (let j = 0; j < 22; j++) {
        const a = j * 42,
          b = 136 + ((j * 47) % 82);
        r(a, b, 43, 180, '#517487');
        r(a + 9, b - 13, 25, 14, '#517487');
        r(a + 18, b - 25, 8, 14, '#517487');
      }
      r(0, 249, 800, 96, '#627656');
      r(0, 262, 800, 26, '#ae7556');
      for (let i = 0; i < 4; i++) building(i, t, v);
      const stepTime = Math.min(1, elapsed * 2);
      person(
        x(from) + (x(p.at) - x(from)) * stepTime - 27,
        280,
        false,
        '#4eb7ac',
        stepTime < 1 ? Math.sin(elapsed * 28) : 0,
      );
      if (elapsed < 1 && strike) {
        const a = x(strike.site) + 29,
          b =
            elapsed < 0.5
              ? 830 + (a - 830) * elapsed * 2
              : a + (elapsed - 0.5) * 2 * ((action === 2 ? 850 : -50) - a);
        person(b, 280 - Math.sin(elapsed * Math.PI) * 13, true, rose, Math.sin(elapsed * 38));
        if (Math.abs(elapsed - 0.5) < 0.19)
          text(
            action === 2 ? 'QUEST!' : action === 3 && p.at === strike.site ? 'BLOCK' : 'WHAM!',
            a,
            191,
            23,
            cream,
          );
      } else if (!done) person(x(v.site) + 31, 280 + Math.sin(t * 0.005) * 2, true, rose, 0);
      r(0, 0, 800, 85, ink);
      r(0, 350, 800, 72, ink);
      text(
        seasons[s.season] + '  •  DAY ' + Math.min(7, 1 + Math.floor(p.t / 3)) + '/7',
        22,
        24,
        21,
        gold,
        'left',
      );
      text(
        done
          ? 'WEEK OVER'
          : ['MORNING', 'NOON', 'DUSK'][slot] +
              '   /   Supper −' +
              (s.season === 1 && Math.floor(p.t / 3) % 2 === 0 ? 3 : 2) +
              ' bread',
        778,
        24,
        20,
        cream,
        'right',
      );
      if (done) {
        text(
          p.trust ? 'FAIR DAY  ✦  ' + ending(p).split(' · ')[0] : 'VILLAGE DESERTED',
          400,
          59,
          24,
          mint,
        );
        text('Choose a new week', 400, 385, 23, cream);
        return;
      }
      text(names[v.kind] + '   “' + speech[v.kind] + '”', 400, 59, 21, cream);
      text('Now   ' + target(v), 400, 370, 22, rose);
      text(
        p.t === 20 ? 'Last visit before the fair' : 'Then   ' + target(visit(s.season, s.seed, p.t + 1)),
        400,
        401,
        20,
        cream,
      );
    }
    guide(
      'Survive 7 days with trust left. Pick your building or a neighbor, then act once per visitor. Work (1), fix (2), send the whole raid on a side quest (3) or guard one building (4). Arrows move the selection. The apron shows your current location. Drought reduces harvests and needs extra bread on odd days. Wild magic doubles shrine gifts and brings stronger raids. A fallen roof costs 2 trust. A hit on ruins costs 1. Ruins can be fixed, but cannot work. Missing bread at dusk costs 2 trust each. Win all three seasons for the badge. Undo with Z.',
    );
    update();
    loop(draw);
  }
  if (typeof module !== 'undefined')
    module.exports = { npc, init, visit, step, replay, legal, ending, letters };
  else root.Cabinets.games.npc = npc;
})(globalThis);
