(function (root) {
  'use strict';
  const seasons = ['Flood', 'Sun', 'Harvest', 'Frost'];
  const policies = ['Orchards', 'Workshops', 'Commons', 'Wildlands'];
  const weather = [
    'Rains fill the canal.',
    'Bright weeks in the delta.',
    'The grainboats are in.',
    'Ice covers the ferry.',
  ];
  const works = [
    ['Reservoir', 8, 'Halve losses in frost and drought.'],
    ['Press', 13, 'Gain one extra idea per decade.'],
    ['Tram line', 18, 'Gain one trust when the city grows.'],
    ['Seed bank', 25, 'Restore one extra grove per decade.'],
    ['Sky mirror', 34, 'Beam a record of the city into space.'],
  ];
  const endings = [
    'Scattered camps',
    'Silent republic',
    'River keepers',
    'A voice among stars',
    'City of bridges',
    'Open council',
  ];
  // Each option alters stores, public trust, ideas and woodland, in that order.
  const choices = [
    ['The river is changing course.', ['Cut a canal', -6, 3, 3, -3], ['Move the farms', 4, -4, 0, 4]],
    ['A delegation arrives on rafts.', ['Host the visitors', -8, 4, 6, 0], ['Trade maps', 5, -2, 3, 0]],
    [
      'Smoke drifts over the school.',
      ['Close the kilns', 0, 6, -4, 5],
      ['Fire more tiles', 6, -3, 7, -6],
    ],
    ['The old bridge has buckled.', ['Send the guild', -3, 7, -5, 0], ['Build a ferry', -2, -2, 4, -3]],
    [
      'An orchard grows silver fruit.',
      ['Open a nursery', -4, 1, 0, 9],
      ['Study its seeds', 2, -2, 9, -4],
    ],
    [
      'The ferrymen demand a day of rest.',
      ['Share the harvest', -9, 9, 1, 0],
      ['Automate the locks', 4, -5, 6, -4],
    ],
    [
      'The reed beds are burning.',
      ['Flood the banks', -5, 3, 0, 7],
      ['Save the granary', 10, -5, 1, -7],
    ],
    [
      'A child hears a distant radio.',
      ['Build a receiver', -5, 1, 10, -4],
      ['Gather to listen', -3, 8, 1, 1],
    ],
    [
      'The river carries blue dust.',
      ['Plant a filter', 0, 2, -4, 10],
      ['Sell the pigment', 10, -3, 3, -4],
    ],
    ['Lanterns go out during the vote.', ['Vote again', -5, 10, 0, 0], ['Use the tally', 2, -6, 8, 0]],
    ['New islands rise from the sea.', ['Send surveyors', -5, 0, 8, 1], ['Sow wild rice', 8, -1, 0, 5]],
    [
      'The last council asks what to save.',
      ['Preserve the songs', -4, 8, 5, 0],
      ['Preserve the shore', 3, 0, 0, 10],
    ],
  ];
  const clamp = (v, top = 100) => Math.max(0, Math.min(top, v));
  const label = ['grain', 'trust', 'ideas', 'groves'];
  const effect = (a) =>
    a
      .slice(1)
      .map((n, i) =>
        n
          ? (n > 0 ? '+' : '') +
            n +
            ' ' +
            (Math.abs(n) === 1 && i > 1 ? label[i].slice(0, -1) : label[i])
          : '',
      )
      .filter(Boolean)
      .join(' · ');
  const built = (s, i) => !!(s.works & (1 << i));
  function log(s, msg) {
    s.news.unshift([s.turn, msg]);
    s.news.length = Math.min(7, s.news.length);
  }
  function end(s, n) {
    s.end = n + 1;
    s.legacy |= 1 << n;
    s.running = false;
    log(s, endings[n]);
  }
  function decade(s, vote = -1) {
    if (s.end) return;
    const season = s.turn % 4,
      policy = s.policy;
    const frost = season === 3 || s.turn === 9 || s.turn === 17;
    let grain =
      [4, 6, 11, 2][season] +
      Math.floor(s.woods / 20) +
      (policy === 0 ? 8 : 0) -
      Math.ceil(s.people / 3) -
      (frost ? (built(s, 0) ? 2 : 5) : 0);
    let ideas = 1 + (policy === 1 ? 5 : 0) + (built(s, 1) ? 1 : 0) + (s.people >= 28 ? 1 : 0);
    let trust = policy === 2 ? 7 : -2;
    let wood = 1 + (built(s, 3) ? 1 : 0) + [-2, -5, 0, 7][policy] - Math.floor(s.people / 24);
    s.turn++;
    let msg = frost && season !== 3 ? 'A drought cracks the riverbed.' : weather[season];
    if (s.turn % 2 === 0) {
      const options = choices[s.turn / 2 - 1];
      let idx = vote;
      if (idx < 0) {
        const priority = s.trust < 32 ? 2 : s.food < 22 ? 1 : s.woods < 23 ? 4 : [1, 3, 2, 4][policy];
        idx = options[1][priority] >= options[2][priority] ? 0 : 1;
      }
      const option = options[idx + 1];
      msg = option[0] + '.';
      grain += option[1];
      trust += option[2];
      ideas += option[3];
      wood += option[4];
    }
    s.food = clamp(s.food + grain);
    s.woods = clamp(s.woods + wood);
    s.ideas = clamp(s.ideas + ideas, 999);
    if (!s.food) {
      s.people = Math.max(0, s.people - 4);
      trust -= 9;
      msg += ' Hunger empties homes.';
    } else if (s.food >= 15 && s.trust >= 28 && s.people < 60) {
      s.people = Math.min(60, s.people + 2);
      s.food -= 3;
      if (built(s, 2)) trust++;
    }
    if (s.woods < 16) trust -= 5;
    s.trust = clamp(s.trust + trust);
    log(s, msg);
    if (s.people <= 6) end(s, 0);
    else if (!s.trust) end(s, 1);
    else if (s.turn === 24) end(s, built(s, 4) ? 3 : s.woods >= 70 ? 2 : s.people >= 48 ? 4 : 5);
  }
  const ms = 15000;
  function settle(s, now) {
    if (now <= s.last) return 0;
    const start = s.turn;
    if (s.running && !s.end) {
      s.elapsed += now - s.last;
      while (s.elapsed >= ms && !s.end) {
        s.elapsed -= ms;
        decade(s);
      }
      if (s.end) s.elapsed = 0;
    }
    s.last = now;
    return s.turn - start;
  }
  function build(s, i) {
    if (!works[i] || s.end || built(s, i) || s.ideas < works[i][1]) return false;
    s.ideas -= works[i][1];
    s.works |= 1 << i;
    log(s, works[i][0] + ' completed.');
    return true;
  }
  function charter(u) {
    const { s, guide, button, canvas, metrics, say, score, loop, el, stage } = u;
    const { rect, dot, line, text } = canvas(
      'A city beside a river. The skyline, tree cover and weather follow the decisions of your council.',
      760,
      300,
    );
    const panel = el('div', stage, undefined, 'story-paper'),
      heading = el('h2', panel),
      options = el('div', panel, undefined, 'story-choices');
    let view = 0,
      shown = -1;
    const policy = policies.map((a, i) =>
      button(a, () => {
        sync();
        if (s.end) return;
        s.policy = i;
        view = 0;
        refresh();
        say(
          [
            'Food first. Fields use woodland.',
            'Ideas first. Kilns use woodland.',
            'Trust first. A public gathering every decade.',
            'Protect the forest and the river.',
          ][i],
        );
      }),
    );
    const auto = button('Run council', () => {
      sync();
      if (s.end) return;
      s.running = !s.running;
      refresh();
      say(
        s.running
          ? 'Your council will govern while you are away.'
          : 'Paused. Choose the next decision yourself.',
      );
    });
    const tab = button('Build', () => {
      view = view === 1 ? 0 : 1;
      refresh();
    });
    const diary = button('Chronicle', () => {
      view = view === 2 ? 0 : 2;
      refresh();
    });
    const restart = button('New charter', () => {
      if (!s.end) return;
      const { legacy, best } = s;
      Object.assign(s, root.Cabinets.start.charter(), { legacy, best });
      view = 0;
      refresh();
      say('A new river, a new council. Past endings stay in the chronicle.');
    });
    function sync() {
      const moved = settle(s, Date.now());
      if (moved) {
        view = 0;
        refresh();
        say('The council advanced ' + moved * 10 + ' years. ' + s.news[0][1]);
      }
      return moved;
    }
    function vote(idx, turn) {
      sync();
      if (turn !== s.turn || s.end) return;
      decade(s, idx);
      s.elapsed = 0;
      view = 0;
      refresh();
      say(s.news[0][1]);
    }
    function refresh() {
      const turn = s.turn;
      s.best = Math.max(s.best, s.end === 1 || s.end === 2 ? Math.max(0, turn - 1) : turn);
      score(s.best * 10);
      metrics(['Year', turn * 10], ['People', s.people], ['Grain', s.food], ['Trust', s.trust]);
      policy.forEach((b, i) => {
        b.setAttribute('aria-pressed', i === s.policy);
        b.disabled = !!s.end;
      });
      auto.disabled = !!s.end;
      auto.textContent = s.running ? 'Pause council' : 'Run council';
      tab.disabled = !!s.end;
      tab.textContent = view === 1 ? 'Council' : 'Build';
      diary.textContent = view === 2 ? 'Council' : 'Chronicle';
      restart.hidden = !s.end;
      options.replaceChildren();
      if (view === 2) {
        heading.textContent = 'Recent events';
        for (const [i, msg] of s.news) el('div', options, 'Year ' + i * 10 + ' · ' + msg);
        el(
          'div',
          options,
          'Legacies · ' + (endings.filter((_, i) => s.legacy & (1 << i)).join(' / ') || 'None yet'),
        );
      } else if (s.end) {
        heading.textContent = 'Year ' + turn * 10 + ' · ' + endings[s.end - 1];
        el(
          'p',
          options,
          [
            'The last few families left in search of grain.',
            'The council lost the trust of its people.',
            'The herons have returned to the delta.',
            'A reply reaches the mirror before dawn.',
            'The two banks have grown into one city.',
            'The next council gathers in the open air.',
          ][s.end - 1],
        );
      } else if (view === 1) {
        heading.textContent = 'Public works · ' + s.ideas + ' ideas';
        works.forEach(([name, cost, desc], i) => {
          const b = button(
            (built(s, i) ? '✓ ' : cost + ' · ') + name + ' — ' + desc,
            () => {
              sync();
              if (build(s, i)) {
                refresh();
                say(s.news[0][1]);
              }
            },
            options,
          );
          b.disabled = built(s, i) || s.ideas < cost;
        });
      } else if (turn % 2) {
        const [q, ...opts] = choices[(turn - 1) / 2];
        heading.textContent = q;
        opts.forEach((a, i) => button(a[0] + '  /  ' + effect(a), () => vote(i, turn), options));
      } else {
        heading.textContent = seasons[turn % 4] + ' · ' + policies[s.policy] + ' policy';
        const forecast = { ...s, news: [] };
        decade(forecast);
        button(
          'Advance 10 years  /  ' +
            effect([
              '',
              forecast.food - s.food,
              forecast.trust - s.trust,
              forecast.ideas - s.ideas,
              forecast.woods - s.woods,
            ]),
          () => vote(-1, turn),
          options,
        );
      }
    }
    guide(
      'Guide the river city through 240 years. Keep trust above zero and the population above six. Grain feeds people and groves improve harvests. Change policy before each decade and spend ideas on public works. Every other decade brings a decision. Run council advances ten years every 15 seconds even while away. It prioritizes shortages, then your policy. Pause to plan. Discover six possible legacies across new charters.',
    );
    function draw(t) {
      const season = s.turn % 4,
        sky = ['#64aac9', '#8ac4d2', '#ea9e77', '#8590bd'][season];
      rect(0, 0, 760, 300, sky);
      dot(583, 68, 44, '#ffe0a3');
      for (let i = 0; i < 25; i++) dot(i * 34, 133 + 30 * Math.sin(i * 0.65), 53, '#4b6775');
      rect(0, 145, 760, 155, ['#628960', '#8ca464', '#bb885a', '#cadae2'][season]);
      for (let y = 144; y < 300; y += 3) {
        const mid = 415 + Math.sin(y * 0.032) * 92;
        rect(mid - y * 0.3, y, y * 0.57, 4, season === 3 ? '#a6d7e2' : '#406e99');
        rect(mid + Math.sin(y + t) * 25, y, 22, 1, '#e2ffff69');
      }
      for (let i = 0; i < s.woods; i++) {
        const x = ((i * 53) % 246) + (i % 2 ? 504 : 0),
          y = 153 + ((i * 33) % 86);
        rect(x - 2, y, 5, 15, '#62443b');
        dot(x, y, 11, i % 2 ? '#214758' : season === 2 ? '#d67145' : '#327765');
      }
      for (let i = 0; i < Math.ceil(s.people / 2); i++) {
        const x = 145 + (i % 6) * 35 + (i >= 18 ? 284 : 0),
          y = 177 + (Math.floor(i / 6) % 3) * 29,
          h = 21 + s.turn * (i % 3);
        rect(x, y - h, 29, h, '#ffdfae');
        rect(x + 19, y - h, 10, h, '#ba7d5b');
        rect(x - 2, y - h - 5, 33, 6, '#873f51');
        for (let k = 0; k < h - 9; k += 12) rect(x + 5, y - h + 4 + k, 8, 7, '#423249');
      }
      if (built(s, 0)) rect(301, 154, 114, 13, '#94afcb');
      if (built(s, 1)) {
        rect(240, 77, 21, 72, '#994e4d');
        rect(237, 71, 27, 9, '#322b48');
      }
      if (built(s, 2)) {
        rect(288, 222, 249, 11, '#423049');
        rect(292 + ((t * 38) % 207), 207, 34, 16, '#ff9652');
      }
      if (built(s, 3)) {
        dot(665, 185, 32, '#a1edb7');
        rect(629, 184, 72, 12, '#386650');
      }
      if (built(s, 4)) {
        line(375, 145, 375, 43, '#343152', 8);
        line(349, 23, 401, 62, '#ffe49b', 12);
        dot(375, 43, 7, '#fff');
      }
      if (!season || season === 3)
        for (let i = 0; i < 70; i++)
          rect(
            (i * 37) % 760,
            (i * 103 + t * (season ? 23 : 100)) % 245,
            2,
            season ? 3 : 8,
            '#ffffff99',
          );
      rect(0, 250, 760, 50, '#141b37');
      text('IDEAS ' + s.ideas, 85, 276, 22, '#ffdb93');
      text('GROVES ' + s.woods, 271, 276, 22, '#a9ffbe');
      text(s.end ? 'FINISHED' : policies[s.policy].toUpperCase(), 487, 276, 21);
      text(s.running ? Math.ceil((ms - s.elapsed) / 1000) + 's' : 'PAUSED', 675, 276, 21, cream);
    }
    const cream = '#ffdea5';
    if (!sync()) {
      refresh();
      say('Choose a policy and advance the first decade. Start the council to play while away.');
    }
    loop((dt, t) => {
      if (s.running && Math.floor(t / 250) !== shown) {
        shown = Math.floor(t / 250);
        sync();
      }
      draw(t / 1000);
    });
  }
  if (typeof module !== 'undefined') module.exports = { charter, decade, settle, build, works, endings };
  else root.Cabinets.games.charter = charter;
})(globalThis);
