(function (root) {
  'use strict';
  const roads = [
    ['Bellgrass', 'A bell rings under the moss.', 'Lift the stone', 'Follow the sound'],
    ['Glass Fen', 'Small tracks circle a jar of fireflies.', 'Open the jar', 'Wait by the reeds'],
    ['Kite Ridge', 'A bicycle hangs from a weather vane.', 'Climb the post', 'Unwind the rope'],
    ['Salt Steps', 'A dried stair climbs into cloud.', 'Collect a crystal', 'Sketch the stairs'],
    ['Pollen Sea', 'Yellow pollen falls like snow.', 'Read the pollen', 'Watch the dunes'],
    ['Pine Atoll', 'There is only one tree on this island.', 'Climb the pine', 'Sleep in its shade'],
    ['Blue Trestle', 'A mail cart crosses an empty bridge.', 'Wave it down', 'Run alongside'],
    ['Basin Nine', 'A hundred lamps blink in unison.', 'Count the pulses', 'Seek the switch'],
    ['Lemon Rail', 'A fox whistles under the platform.', 'Offer a berry', 'Whistle back'],
    ['Hush Falls', 'The falling water makes no sound.', 'Bottle a drop', 'Walk behind it'],
    ['Drift Caves', 'Cave walls trace tomorrow’s coast.', 'Copy the map', 'Leave a marker'],
    ['Red Narrows', 'A child has left a paper boat.', 'Launch it', 'Read the folds'],
    ['Copper Crater', 'A solar skiff lies in a crater.', 'Raise the sail', 'Charge the hull'],
    ['Ice Orchard', 'The trees ring like glass.', 'Tap a branch', 'Plant a seed'],
    ['Moth Harbor', 'Every ship is tied with silk.', 'Trace a thread', 'Light a lantern'],
    ['Night Market', 'A vendor offers a jar of old light.', 'Trade a story', 'Peer inside'],
    ['The Great Ear', 'One stone catches every echo.', 'Shout your name', 'Listen closely'],
    ['Lantern Bay', 'Blue lights drift against the tide.', 'Follow a light', 'Draw a light'],
    ['Sky Ramp', 'An old glider is ready for flight.', 'Patch the wings', 'Test the rudder'],
    ['Snow Radio', 'A radio reads out coordinates.', 'Write them down', 'Answer the call'],
    ['Two Dawns', 'Two suns rise a minute apart.', 'Time the gap', 'Look west'],
    ['The Still Mill', 'A mill turns without any wind.', 'Check the gears', 'Climb the roof'],
    ['Lost Causeway', 'The path slowly disappears behind you.', 'Hurry forward', 'Walk backwards'],
    ['Home Meridian', 'A bell rings just beneath your feet.', 'Lift the stone', 'Ring the bell'],
  ];
  const finds = [
    ['Brass key', 'Travel bell'],
    ['Glow jar', 'Reed whistle'],
    ['Silver spoke', 'Wind knot'],
    ['Salt rose', 'Cloud atlas'],
    ['Pollen clock', 'Sun dial'],
    ['Pine kite', 'Needle pillow'],
    ['Blue stamp', 'Rail ticket'],
    ['Light score', 'Switch cap'],
    ['Fox charm', 'Tin flute'],
    ['Silent water', 'Hidden pearl'],
    ['Living chart', 'Chalk arrow'],
    ['Paper sail', 'Letter home'],
    ['Copper sheet', 'Sun cell'],
    ['Ice chime', 'Glass seed'],
    ['Silk map', 'Moth wing'],
    ['Story coin', 'Star fragment'],
    ['Echo shell', 'Voice from home'],
    ['Blue buoy', 'Tide sketch'],
    ['Canvas wing', 'Air compass'],
    ['Last address', 'Mountain song'],
    ['Double shadow', 'Western sun'],
    ['Moon gear', 'Roof feather'],
    ['Sea stone', 'Time loop'],
    ['Second key', 'First echo'],
  ];
  const rides = ['Boots', 'Bicycle', 'Mail cart', 'Sun skiff', 'Glider'],
    unlocks = [0, 3, 7, 13, 19],
    speeds = [1.6, 5, 16, 55, 175],
    pets = ['Solo', 'Wisp', 'Fox', 'Moth'],
    bonds = [0, 2, 9, 15];
  const lengths = [
    40, 110, 180, 800, 1200, 1800, 2400, 7500, 9000, 15000, 18000, 24000, 30000, 104000, 150000, 190000,
    230000, 290000, 350000, 1040000, 1550000, 2100000, 3000000, 4500000,
  ];
  const goal = lengths.reduce((a, b) => a + b, 0),
    distance = (s) => lengths.slice(0, s.leg).reduce((a, b) => a + b, 0) + s.meters;
  const speed = (s) =>
    speeds[s.ride] *
    (s.pet === 1 ? 1.12 : s.pet === 2 && s.ride < 3 ? 1.4 : s.pet === 3 && s.ride >= 3 ? 1.4 : 1) *
    (s.trail === 1 ? 0.82 : 1);
  const count = (s) => s.album.reduce((n, v) => n + (v === 3 ? 2 : v ? 1 : 0), 0);
  function advance(s, now) {
    if (now <= s.last) return false;
    const elapsed = (now - s.last) / 1000;
    s.last = now;
    if (!s.walking || s.leg >= 24) return false;
    const pace = speed(s),
      left = lengths[s.leg] - s.meters;
    const burst = Math.min(elapsed, s.boost);
    s.boost -= burst;
    const step = (elapsed + burst * 3) * pace;
    if (step >= left) {
      s.meters = lengths[s.leg];
      s.walking = false;
      s.boost = 0;
      return true;
    }
    s.meters += step;
    return false;
  }
  function discover(s, i) {
    if ((i !== 0 && i !== 1) || s.leg >= 24 || s.meters < lengths[s.leg]) return false;
    s.album[s.leg] |= 1 << i;
    s.trail = i;
    s.leg++;
    s.meters = 0;
    s.walking = false;
    if (unlocks.includes(s.leg)) s.ride = unlocks.indexOf(s.leg);
    if (bonds.includes(s.leg)) s.pet = bonds.indexOf(s.leg);
    if (i === 1) s.boost = 40;
    return true;
  }
  function beat(s, foot) {
    if (!s.walking || foot === s.foot || s.boost >= 90) return false;
    s.foot = foot;
    s.boost = Math.min(90, s.boost + 2);
    return true;
  }
  const at = (s) => s.leg < 24 && s.meters >= lengths[s.leg];
  function walk(u) {
    const { s, el, stage, button, metrics, score, guide, say, canvas, loop, hotkeys } = u;
    const { rect, line, dot, text, ctx, c, point } = canvas(
      'A lone traveler walks the meridian of Aster. Tap alternate sides to quicken the pace.',
      760,
      335,
    );
    const board = el('div', stage, undefined, 'story-paper'),
      title = el('h2', board),
      actions = el('div', board, undefined, 'story-choices');
    const gold = '#ffd58c',
      ink = '#171a36',
      paper = '#fff2d8';
    let journal = false,
      clock = 0,
      saveAt = 0,
      phase = 0;
    const pretty = (m) =>
      m < 1000
        ? Math.floor(m) + ' m'
        : m < 100000
          ? (m / 1000).toFixed(1) + ' km'
          : u.fmt(m / 1000) + ' km';
    function eta() {
      const left = (lengths[s.leg] - s.meters) / speed(s);
      const t = Math.ceil(left <= 4 * s.boost ? left / 4 : left - s.boost * 3);
      return t < 60
        ? t + 's'
        : t < 3600
          ? Math.ceil(t / 60) + 'm'
          : Math.floor(t / 3600) + 'h ' + Math.floor((t % 3600) / 60) + 'm';
    }
    function step(i) {
      if (sync()) return;
      if (!s.walking) return say('Set off first, then alternate left and right.');
      if (beat(s, i)) {
        left.setAttribute('aria-pressed', i === 0);
        right.setAttribute('aria-pressed', i === 1);
        score(distance(s), 1);
        status();
      } else say(s.boost >= 90 ? 'At full stride.' : 'Alternate your steps.');
    }
    const moving = button('Set off', () => {
      if (sync() || at(s) || s.leg === 24) return;
      s.walking = !s.walking;
      render();
      say(
        s.walking
          ? 'Travel continues when you close the game. You will stop at the next discovery.'
          : 'Camp made. Your trip is paused.',
      );
    });
    const left = button('Left · A', () => step(0)),
      right = button('Right · D', () => step(1));
    const vehicle = button('Boots', () => {
      if (sync()) return;
      s.ride = (s.ride + 1) % unlocks.filter((n) => n <= s.leg).length;
      render();
      say(rides[s.ride] + ' · ' + speed(s).toFixed(1) + ' m/s');
    });
    const companion = button('Solo', () => {
      if (sync()) return;
      s.pet = (s.pet + 1) % bonds.filter((n) => n <= s.leg).length;
      render();
      say(
        [
          'Travel alone.',
          'Wisp speeds every ride by 12%.',
          'Fox speeds land travel by 40%.',
          'Moth speeds the skiff and glider by 40%.',
        ][s.pet],
      );
    });
    const book = button('Journal', () => {
      journal = !journal;
      render();
    });
    c.onpointerdown = (e) => step(point(e)[0] < 380 ? 0 : 1);
    hotkeys({ a: () => step(0), d: () => step(1), ' ': () => moving.click() });
    function status() {
      metrics(
        ['Distance', pretty(distance(s))],
        ['To stop', s.leg === 24 ? 'Home' : eta()],
        ['Stride', Math.ceil(s.boost) + 's'],
        ['Finds', count(s) + ' / 48'],
      );
    }
    function arrival() {
      journal = false;
      render();
      say('You reached ' + roads[s.leg][0] + '. Pick a discovery before continuing.');
    }
    function sync() {
      if (advance(s, Date.now())) {
        arrival();
        return true;
      }
      return false;
    }
    function render() {
      score(distance(s));
      status();
      const done = s.leg === 24,
        road = roads[s.leg];
      moving.textContent = s.walking ? 'Camp' : 'Set off';
      moving.disabled = at(s) || done;
      left.disabled = right.disabled = !s.walking;
      left.setAttribute('aria-pressed', s.foot === 0);
      right.setAttribute('aria-pressed', s.foot === 1);
      vehicle.textContent = rides[s.ride] + ' ›';
      vehicle.disabled = s.leg < 3 || done;
      companion.textContent = pets[s.pet] + ' ›';
      companion.disabled = s.leg < 2 || done;
      book.textContent = journal ? 'Back to trail' : 'Journal';
      actions.replaceChildren();
      if (journal) {
        title.textContent = 'Aster · expedition ' + (s.laps + 1);
        el(
          'div',
          actions,
          'Rides · ' + rides.map((n, i) => (s.leg >= unlocks[i] ? n : 'Stop ' + unlocks[i])).join(' / '),
        );
        for (let i = 0; i < 24; i++)
          if (s.album[i])
            el(
              'div',
              actions,
              roads[i][0] +
                ' · ' +
                finds[i].map((v, k) => (s.album[i] & (1 << k) ? v : '?')).join(' / '),
            );
      } else if (done) {
        title.textContent = 'One world, full circle. ' + count(s) + ' of 48 discoveries.';
        button(
          'Walk another lap with the same journal',
          () => {
            s.laps++;
            s.leg = 0;
            s.ride = s.pet = s.trail = s.boost = 0;
            render();
            say('Follow another path to collect missing discoveries.');
          },
          actions,
        );
      } else if (at(s)) {
        title.textContent = road[1];
        for (let i = 0; i < 2; i++)
          button(
            road[i + 2] +
              (s.album[s.leg] & (1 << i) ? ' ✓' : '') +
              (s.leg === 23 ? '' : i ? ' · scenic, +40s stride' : ' · direct route'),
            () => {
              const leg = s.leg;
              if (!discover(s, i)) return;
              render();
              say(
                'Found ' +
                  finds[leg][i] +
                  '. ' +
                  (unlocks.includes(s.leg)
                    ? rides[s.ride] + ' unlocked!'
                    : bonds.includes(s.leg)
                      ? pets[s.pet] + ' joined you!'
                      : s.leg === 24
                        ? 'Welcome home.'
                        : 'Ready for the next leg.'),
              );
            },
            actions,
          );
      } else {
        title.textContent =
          s.leg + 1 + ' / 24 · ' + road[0] + ' · ' + pretty(lengths[s.leg] - s.meters) + ' ahead';
        el(
          'div',
          actions,
          (s.trail ? 'Scenic trail' : 'Direct route') +
            ' · ' +
            speed(s).toFixed(1) +
            ' m/s. ' +
            (s.walking ? 'Alternate steps for a fourfold speed boost.' : 'Set off when ready.'),
        );
      }
    }
    function draw(t) {
      const k = Math.min(23, s.leg),
        progress = s.leg === 24 ? 1 : s.meters / lengths[k],
        night = k % 6 === 3 || k >= 15;
      const gradient = ctx.createLinearGradient(0, 0, 0, 240);
      gradient.addColorStop(0, night ? '#191635' : '#447eae');
      gradient.addColorStop(
        1,
        ['#ffc395', '#bbd994', '#ff9b70', '#9879ab', '#fdd480', '#b4e2df'][k % 6],
      );
      rect(0, 0, 760, 335, gradient);
      dot(606, 91, 46, night ? paper : gold);
      if (night) for (let i = 0; i < 63; i++) rect((i * 107) % 760, (i * 11) % 124, 2, 2, paper);
      for (let a = 0; a < 3; a++) {
        for (let i = 0; i < 760; i += 4) {
          const u = (i + phase * (a + 1) * 6) * 0.014,
            y = 131 + a * 43 + Math.sin(u + k) * 23 + Math.cos(u * 0.37) * 14 + Math.sin(u * 3) * 4;
          rect(i, y, 4, 305 - y, ['#526482', '#394764', '#232841'][a]);
        }
      }
      for (let i = 0; i < 13; i++) {
        const x = ((i * 93 + 1209 - ((phase * 75) % 1209)) % 1209) - 55,
          h = 25 + ((i * 43) % 70);
        if (k % 3 === 0) {
          rect(x, 247 - h, 6, h, ink);
          for (let j = 0; j < 4; j++) rect(x - 14 + 4 * j, 242 - h - j * 7, 35 - j * 8, 14, ink);
        }
        if (k % 3 === 1) {
          rect(x, 247 - h, 20, h, ink);
          rect(x + 4, 250 - h, 11, 8, gold);
        }
        if (k % 3 === 2) {
          rect(x, 247 - h, 5, h, ink);
          for (let j = 0; j < 3; j++) {
            const v = t + j * 2.094;
            line(x, 247 - h, x + 26 * Math.cos(v), 247 - h + 26 * Math.sin(v), paper, 4);
          }
        }
      }
      rect(0, 247, 760, 88, ink);
      rect(0, 250, 760, 8, '#ce8968');
      for (let i = 0; i < 32; i++)
        rect((i * 32 + 1024 - ((phase * 98) % 1024)) % 1024, 264, 10, 3, '#5e4356');
      const z = 241 - [0, 18, 20, 39, 78][s.ride],
        stride = s.walking ? Math.sin(phase * 7) * 10 : 5;
      if (s.ride === 1 || s.ride === 2)
        for (const x of [248, 314]) {
          dot(x, 232, 15, '#0a1220');
          dot(x, 232, 10, '#7584a2');
          line(x, 230, 280, z - 11, gold, 5);
        }
      if (s.ride > 1) {
        rect(221, z - 8, 120, 14, gold);
        rect(235, z + 6, 90, 6, '#b85d66');
      }
      if (s.ride === 4) {
        line(278, z - 8, 238, z - 74, paper, 3);
        line(278, z - 8, 337, z - 74, paper, 3);
        rect(193, z - 78, 195, 8, '#f6997e');
      }
      line(280, z - 23, 280 + stride, z, ink, 9);
      line(280, z - 23, 280 - stride, z, ink, 9);
      rect(267, z - 45, 26, 26, '#f47658');
      rect(277, z - 66, 23, 23, gold);
      rect(273, z - 69, 32, 9, ink);
      rect(292, z - 58, 5, 5, ink);
      rect(258, z - 41, 13, 21, '#89ddb5');
      if (s.pet === 1) dot(204, z - 42 + Math.sin(t * 4) * 7, 9, gold);
      if (s.pet === 2) {
        rect(174, 223, 28, 19, '#ef915c');
        rect(193, 214, 15, 15, paper);
        line(174, 234, 158, 217, gold, 9);
      }
      if (s.pet === 3)
        for (let i of [-1, 1]) dot(190 + i * 9, z - 44 + i * Math.sin(t * 11) * 7, 10, '#a8e5cd');
      rect(0, 0, 760, 44, '#141831ce');
      text('ASTER  /  ' + roads[k][0], 20, 22, 22, paper, 'left');
      text(
        s.walking ? eta() : at(s) ? 'DISCOVERY' : s.leg === 24 ? 'HOME' : 'CAMP',
        740,
        22,
        22,
        gold,
        'right',
      );
      rect(35, 296, 690, 7, '#434660');
      rect(35, 296, (690 * (k + progress)) / 24, 7, '#78dbaf');
      for (let i = 0; i <= 24; i++)
        dot(35 + (690 * i) / 24, 299, i === k ? 7 : 4, i <= k ? gold : '#686d8e');
      dot(35 + (690 * (k + progress)) / 24, 299, 7, paper);
    }
    guide(
      'Cross the fictional planet Aster in real time. Space sets off or camps. Travel continues while away, stopping at every discovery. Alternate A and D or tap opposite sides to bank two seconds of faster travel per step. Scenic routes start with 40 seconds of stride but run 18% slower. New vehicles and companions equip automatically. A second lap lets you find the other keepsakes.',
    );
    if (!sync()) {
      render();
      say(
        s.walking
          ? 'Journey resumed.'
          : at(s)
            ? 'A discovery awaits.'
            : 'The meridian starts in Bellgrass. Set off to begin.',
      );
    }
    loop((dt, t) => {
      if (s.walking) {
        phase += dt * (s.boost ? 2.2 : 1);
        if (!sync() && t - clock > 500) {
          clock = t;
          status();
          if (!journal)
            title.textContent =
              s.leg +
              1 +
              ' / 24 · ' +
              roads[s.leg][0] +
              ' · ' +
              pretty(lengths[s.leg] - s.meters) +
              ' ahead';
          if (t - saveAt > 10000) {
            saveAt = t;
            score(distance(s));
          }
        }
      }
      draw(t / 1000);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      walk,
      roads,
      lengths,
      goal,
      speed,
      distance,
      beat,
      advance,
      discover,
      count,
      unlocks,
      bonds,
    };
  else root.Cabinets.games.walk = walk;
})(globalThis);
