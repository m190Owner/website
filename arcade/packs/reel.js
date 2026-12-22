(function (root) {
  'use strict';
  // A clip asks for props at the start and changes them at the cut. Lowercase means absent.
  const films = [
    [
      'Runaway cake',
      'Key,Oven,Cake,Legs',
      '',
      [
        ['Find the pantry key', 'a', 'A'],
        ['Light the oven', 'Ab', 'Ba'],
        ['Bake the cake', 'Bc', 'Cb'],
        ['It grows feet', 'Cd', 'D'],
        ['The cake escapes', 'CD', 'cd'],
      ],
    ],
    [
      'Raindrop',
      'Cloud,Rain,Boot,Tulip',
      'C',
      [
        ['A cloud rolls in', 'a', 'A'],
        ['The sky opens', 'Ab', 'aB'],
        ['A boot sprouts a bud', 'BC', 'bcD'],
        ['The flower exhales', 'D', 'dA'],
        ['Mist reveals a boot', 'Ac', 'aC'],
      ],
    ],
    [
      'Bookworm',
      'Book,Worm,Wings,Ink',
      'AD',
      [
        ['A worm eats the index', 'Ab', 'aB'],
        ['It drinks the ink', 'BD', 'dC'],
        ['Test the new wings', 'BC', 'bA'],
        ['Land on a blank page', 'ACd', 'cD'],
        ['Sign a tiny name', 'AD', 'da'],
      ],
    ],
    [
      'Night tram',
      'Ticket,Tram,Lamp,Fox,Map',
      'CE',
      [
        ['A fox unfolds a map', 'Ed', 'De'],
        ['Trade fur for a fare', 'Da', 'Ad'],
        ['Punch the ticket', 'ACb', 'aB'],
        ['Tunnel blackout', 'C', 'cD'],
        ['Follow the fox', 'bD', 'dE'],
        ['Step off the tram', 'Bc', 'bA'],
      ],
    ],
    [
      'Deep dish',
      'Moon,Pan,Cheese,Mouse,Ship',
      'AB',
      [
        ['The moon melts', 'ABc', 'aC'],
        ['A mouse smells cheese', 'Cd', 'D'],
        ['Climb into the pan', 'BD', 'bE'],
        ['Launch the saucepan', 'C', 'dA'],
        ['Eat through the hull', 'd', 'ceB'],
        ['Land on the moon', 'eB', 'bD'],
      ],
    ],
    [
      'Snow post',
      'Ice,Note,Seal,Sun,Boat',
      'ABE',
      [
        ['Fold a paper boat', 'BeA', 'bE'],
        ['A seal arrives', 'Ac', 'C'],
        ['Tow it to open water', 'CE', 'eD'],
        ['Melt the last ice', 'A', 'aB'],
        ['Read the wet note', 'C', 'bE'],
        ['Eclipse at noon', 'Dab', 'dA'],
      ],
    ],
    [
      'The portrait',
      'Frame,Cat,Paint,Hat,Door',
      'AC',
      [
        ['A cat sits for me', 'AbC', 'B'],
        ['Paint a fine hat', 'C', 'cD'],
        ['The hat opens a door', 'AD', 'aE'],
        ['The model slips out', 'BE', 'bC'],
        ['Paint over the door', 'C', 'ceA'],
        ['The cat returns', 'Ae', 'B'],
        ['Tip the hat', 'BDA', 'dC'],
      ],
    ],
    [
      'Borrowed tide',
      'Shell,Tide,Bell,Boat,Fish',
      'AD',
      [
        ['Whistle into the shell', 'Ab', 'aB'],
        ['The tide brings a bell', 'Bc', 'C'],
        ['A fish rings twice', 'Ce', 'cE'],
        ['Haul in the anchor', 'DBE', 'dA'],
        ['Flood the cabin', 'B', 'bD'],
        ['Bottle the waves', 'D', 'adC'],
        ['Release the fish', 'CdE', 'eB'],
      ],
    ],
    [
      'Shadow play',
      'Lamp,Sheet,Hand,Wolf,Rabbit',
      'AB',
      [
        ['A hand enters', 'ABc', 'C'],
        ['Make a rabbit', 'Ce', 'E'],
        ['A wolf appears', 'DE', 'eA'],
        ['Wind drops the sheet', 'BCE', 'bD'],
        ['Lamp goes out', 'Ad', 'aB'],
        ['Chase the wolf', 'AC', 'dE'],
        ['Take a bow', 'BE', 'cA'],
      ],
    ],
    [
      'Air mail',
      'Kite,String,Letter,Crow,Rain',
      'BC',
      [
        ['Fold a letter kite', 'Ca', 'cA'],
        ['Tie on the string', 'AB', 'bD'],
        ['Crow cuts the line', 'A', 'aB'],
        ['Rain hits the roof', 'BD', 'E'],
        ['Catch the falling mail', 'BE', 'eC'],
        ['Post the reply', 'CD', 'dcA'],
        ['Kite sails home', 'Ac', 'aE'],
      ],
    ],
    [
      'The encore',
      'Mask,Key,Piano,Rose,Stage',
      'ACE',
      [
        ['A masked pianist bows', 'AE', 'eD'],
        ['Rose hides a key', 'Da', 'dB'],
        ['Lift the piano lid', 'AC', 'aC'],
        ['Play a rising scale', 'BC', 'bE'],
        ['The stage splits', 'CE', 'eA'],
        ['Piano falls through', 'AC', 'caB'],
        ['Find a second mask', 'B', 'bA'],
        ['A final bow', 'A', 'aE'],
      ],
    ],
    [
      'The last cut',
      'Film,Light,Screen,Star,Seat',
      'AE',
      [
        ['Thread the projector', 'Ab', 'aB'],
        ['A star takes a seat', 'EdB', 'eD'],
        ['Light the wall', 'Bc', 'bC'],
        ['A face fills the screen', 'CD', 'cA'],
        ['The actor walks out', 'b', 'dEB'],
        ['The audience stands', 'BEA', 'eD'],
        ['Rewind the room', 'A', 'aC'],
        ['Turn out the lights', 'BC', 'bcA'],
      ],
    ],
  ];
  function bits(s, changes) {
    for (const c of changes) {
      const bit = 1 << (c.toUpperCase().charCodeAt(0) - 65);
      s = c < 'a' ? s | bit : s & ~bit;
    }
    return s;
  }
  const fits = (s, need) => bits(s, need) === s;
  function cut(k, seq) {
    const [, , init, clips] = films[k];
    let state = bits(0, init);
    const frames = [];
    for (const i of seq) {
      const [, need, change] = clips[i];
      if (!fits(state, need)) break;
      state = bits(state, change);
      frames.push(state);
    }
    return { state, frames, win: frames.length === clips.length };
  }
  function continuations(k, seq = '') {
    const clips = films[k][3],
      a = cut(k, seq);
    if (seq.length !== a.frames.length) return [];
    if (a.win) return [seq];
    let solutions = [];
    for (let i = 0; i < clips.length; i++)
      if (!seq.includes(String(i)) && fits(a.state, clips[i][1]))
        solutions.push(...continuations(k, seq + i));
    return solutions;
  }

  const layouts = [
    '31402',
    '42130',
    '13042',
    '304251',
    '215034',
    '341520',
    '5420613',
    '2561403',
    '6345210',
    '5164023',
    '72430165',
    '43065172',
  ];
  const titles = [
    'The guests applaud. The birthday cake is already halfway to the coast.',
    'The gardener pours out a cup of tea. Something in the boot asks for sugar.',
    'The library card now belongs to a winged author.',
    'Every map in town grows a little orange tail.',
    'The moon has a bite missing. The mouse blames the rocket.',
    'Back at the North Pole, the seal licks the envelope.',
    'At closing time, the portrait hangs its hat by the door.',
    'The sea leaves a small bell on the doorstep.',
    'A rabbit sits in the back row, practicing its wolf.',
    'The letter comes back with a single black feather inside.',
    'Someone whistles for another encore. The piano starts climbing the stairs.',
    'The screen goes dark. A small beam of light shines out of your seat.',
  ];
  function arrange(k, order) {
    return [...order].map((i) => layouts[k][i]).join('');
  }
  function details(k, need) {
    const props = films[k][1].split(',');
    return [...need]
      .map((c) => (c < 'a' ? '+' : '−') + props[c.toUpperCase().charCodeAt(0) - 65])
      .join(' ');
  }
  function reel({ s, metrics, score, canvas, button, hotkeys, say, guide, loop }) {
    const { c, point, rect, text, bg, line, dot } = canvas(
      'Film bench. Select numbered clips to inspect their opening and closing props. Append in order or swap timeline slots.',
      720,
      534,
    );
    const gold = '#ffd477',
      ink = '#161829',
      rose = '#ff8d94',
      mint = '#97f0c9',
      white = '#fff2d9',
      grey = '#b8afd7',
      violet = '#4d436e';
    let k, clips, order, props, chosen, slot, show, clock, report, note, rolling;
    const seq = () => arrange(k, order);
    const preview = () => cut(k, seq());
    function sprockets(y) {
      for (let j = 0; j < 29; j++) rect(6 + 25 * j, y, 13, 7, '#c1b6a180');
    }
    const sprites = {
      Legs: '..w..w../..w..w../..w..w../..w..w../..w..w../..r..r../..rr.rr./..gg.gg.',
      Cloud: '......../..ww..../.wwww.w./wwwwwwww/wwwwwwww/.wwwwww./......../........',
      Rain: '..ww..../.wwwwww./wwwwwwww/.wwwwww./......../.m.m.m../m.m.m.../.......m',
      Boot: '..rrr.../..ggg.../..rrr.../..rrr.../..rrrrr./..rrrrrr/..kkkkkk/........',
      Tulip: '.r.r.r../.rrrrr../..rrr.../...m..../.m.m..m./..mmmm../...mm.../...m....',
      Book: '......../www.www./wwwwwwww/wkkwwkkw/wwwwwwww/wkkwwkkw/wwwwwwww/gggkgggg',
      Worm: '......../......../.....gg./.....gk./.rr..gg./grrgggr./g..gg.../........',
      Wings: 'w......w/ww....ww/www..www/.wwwwww./..wwww../.ww..ww./w......w/........',
      Ink: '.....w../....w.../...w..../.gggg.../.wwww.../wkkkkw../wkkkkw../.wwww...',
      Ticket: '......../.gggggg./ggkgggkg/.gkgggk./ggkgggkg/.gggggg./......../........',
      Tram: '..www.../...k..../.rrrrrr./.wkwkkw./.wkwkkw./.rrrrrr./.ggrrgg./..k..k..',
      Lamp: '..gggg../..gggg../.gggggg./gggggggg/...ww.../...ww.../...ww.../..rrrr..',
      Map: '...g..../.wwwwgg./.wrrwwg./.wwwrwg./.wmwrwg./.wmmwwg./.ggwwwg./.....gg.',
      Pan: '......../......../......gg/.bbbbgg./bbbbbb../bbbbbb../.wwww.../........',
      Cheese: '.....gg./...gggg./.ggkkgg./ggggggg./ggkggkg./ggggggg./........',
      Ship: '...w..../...ww.../...www../...wwww./...g..../rrrrrrrr/.rrrrrr./mmmmmmmm',
      Ice: '..wwww../.wmmmmm./wmmmmmmw/wmmwwmmw/wmwmmmww/wmmmmmw./wwwwww../........',
      Note: '..wwww../..wkkw../..wwww../..wkkw../..wwww../..wkkw../..wwww../........',
      Frame: 'gggggggg/gwwwwwwg/gwkkkkwg/gwkkkkwg/gwkkkkwg/gwkkkkwg/gwwwwwwg/gggggggg',
      Paint: '......ww/.....ww./....gg../...gg.../..rr..../.rrr..../rrr...../r.......',
      Hat: '..kkkk../..kkkk../..kkkk../..rrrr../..gggg../kkkkkkkk/........',
      Door: '.rrrrrr./.rwwwwr./.rwwwwr./.rrrrrr./.rrrrgr./.rrrrrr./.rrrrrr./.kkkkkk.',
      Shell: '..gggg../.grggrg./grggggrg/grggggrg/.grggrg./..grrg../...gg.../........',
      Tide: '......../....mmm./...mmmww/..mmm.../.mmmm.../mmmmmm../wwwwwwww/mmmmm.mm',
      Bell: '...gg.../..gggg../.gggggg./.gggggg./.gggggg./gggggggg/...rr.../........',
      Fish: '......../..mmm..m/.mmmmm.m/mmkmmmmm/mmmmmmmm/.mmmmm.m/..mmm..m/........',
      Sheet: '.wwwwww./.wmmwww./.wwwwwm./.wmwwww./.wwwmmw./.wwwwww./.w.ww.w./........',
      Hand: '...w..../..wwww../..wwww../..wwww../w.wwww../.wwwww../..www.../..rrr...',
      Kite: '...r..../..rrg.../.rrrgg../rrrgggg./.mmwww../..mww.../...w..../....r...',
      String: '..gggg../.g...gg./.g..g.g./..gg.gg./....g.../...g..../....ggg./........',
      Letter: '......../wwwwwwww/wrwwwwrw/wwrwwrww/wwwrrwww/wwwwwwww/wwwwwwww/........',
      Mask: 'wwwwwwww/wwwwwwww/wkkwwkkw/wwwwwwww/.wwwwww./..wkkw../...ww.../........',
      Piano: '......../kkkkkkkk/wkwkwkwk/wkwkwkwk/wkwkwkwk/wwwwwwww/wwwwwwww/........',
      Rose: '..rrr.../.rgrrr../.rrrgr../..rrr.../...m.mm./.m.mm.../..mm..../...m....',
      Stage: 'rrrrrrrr/rrggggrr/rr.ww.rr/r..ww..r/rr....rr/rr....rr/gggggggg/kkkkkkkk',
      Film: 'kkkkkkkk/wkkwwkkw/kwwkkwwk/kwwkkwwk/kwwkkwwk/kwwkkwwk/wkkwwkkw/kkkkkkkk',
      Screen: 'gggggggg/gwwwwwwg/gwwwwwwg/gwwwwwwg/gwwwwwwg/gggggggg/...gg.../..gggg..',
      Seat: '..rrrr../.rrrrrr./.rrrrrr./.rrrrrr./grrrrrrg/grrrrrrg/.gggggg./.g....g.',
    };
    sprites.Boat = sprites.Ship;
    function icon(x, y, p) {
      dot(x, y, 40, '#473853');
      if (sprites[p]) {
        const colors = { r: rose, g: gold, w: white, k: ink, b: grey, m: mint };
        sprites[p].split('/').forEach((row, j) =>
          [...row].forEach((c, i) => {
            if (c !== '.') rect(x - 28 + i * 7, y - 28 + j * 7, 7, 7, colors[c]);
          }),
        );
        return;
      }
      if (['Sun', 'Moon', 'Light', 'Star'].includes(p)) {
        dot(x, y, 25, gold);
        if (p === 'Moon') dot(x - 9, y - 10, 21, '#473853');
        else
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            line(
              x + 29 * Math.cos(a),
              y + 29 * Math.sin(a),
              x + 36 * Math.cos(a),
              y + 36 * Math.sin(a),
              white,
              4,
            );
          }
      } else if (['Cat', 'Fox', 'Wolf', 'Rabbit', 'Crow', 'Seal', 'Mouse'].includes(p)) {
        for (let d of [-1, 1]) dot(x + d * 15, y - 17, 12, rose);
        dot(x, y, 24, gold);
        for (let d of [-1, 1]) dot(x + d * 10, y - 3, 5, ink);
        dot(x, y + 8, 4, rose);
      } else if (p === 'Key') {
        dot(x - 15, y, 13, gold);
        dot(x - 15, y, 7, ink);
        rect(x - 4, y - 3, 32, 7, gold);
        rect(x + 18, y, 6, 13, gold);
      } else if (p === 'Cake' || p === 'Oven') {
        rect(x - 23, y - 18, 46, 40, rose);
        rect(x - 23, y - 12, 46, 7, white);
        rect(x - 23, y + 7, 46, 6, white);
        if (p === 'Oven') rect(x - 15, y - 6, 30, 18, ink);
        else rect(x - 3, y - 32, 6, 15, gold);
      } else {
        rect(x - 21, y - 22, 42, 44, white);
        rect(x - 16, y - 17, 32, 34, violet);
        text(p[0], x, y, 32, gold);
      }
    }
    function paint() {
      bg('#231e39');
      const a = preview(),
        bad = report && a.frames.length < order.length;
      rect(0, 0, 720, 99, ink);
      sprockets(4);
      sprockets(88);
      const step = 718 / clips.length;
      for (let j = 0; j < clips.length; j++) {
        const x = 2 + step * j,
          focus = j === slot || show === j;
        rect(
          x + 3,
          16,
          step - 6,
          67,
          focus ? gold : bad && j === a.frames.length ? rose : order[j] ? '#5c4b7a' : '#2a2943',
        );
        text(order[j] ? +order[j] + 1 : '·', x + step / 2, 50, 31, focus ? ink : white);
      }
      const frame = show >= 0 ? show : Math.max(0, order.length - 1);
      const state = show >= 0 ? a.frames[show] : a.state;
      text(
        show >= 0
          ? 'SCENE ' + (frame + 1) + ' / ' + clips.length
          : bad
            ? 'BREAK AT ' + (a.frames.length + 1)
            : 'ON SET',
        360,
        128,
        22,
        bad ? rose : mint,
      );
      const w = 690 / props.length;
      props.forEach((p, i) => {
        const x = 15 + w * (i + 0.5),
          on = state & (1 << i);
        if (on) icon(x, 187, p);
        else {
          dot(x, 187, 34, '#39314e');
          text('–', x, 187, 32, grey);
        }
        text(p, x, 245, 22, on ? white : grey);
      });
      if (show >= 0) {
        rect(20, 281, 680, 200, ink);
        sprockets(286);
        sprockets(469);
        text(clips[seq()[frame]][0], 360, 340, 30, white);
        text(details(k, clips[seq()[frame]][2]), 360, 391, 25, mint);
        text(rolling ? 'PROJECTING' : 'PAUSED', 360, 442, 21, gold);
        return;
      }
      const [title, need, out] = clips[layouts[k][chosen]];
      text(chosen + 1 + '   ' + title, 360, 292, 27, gold);
      text('Needs   ' + details(k, need), 360, 334, 23, white);
      text('Sets    ' + details(k, out), 360, 369, 23, mint);
      for (let j = 0; j < clips.length; j++) {
        const x = step * (j + 0.5),
          used = order.includes(String(j));
        rect(x - step / 2 + 5, 406, step - 10, 92, j === chosen ? gold : used ? '#453955' : violet);
        const hue = j === chosen ? ink : used ? grey : white;
        text(j + 1, x, 437, 32, hue);
        text(used ? 'Used' : 'Clip', x, 474, 21, hue);
      }
      text('CLIP BIN', 360, 518, 18, grey);
    }
    function update(action = 0) {
      const a = preview(),
        wins = s.awards.filter(Boolean).length;
      metrics(
        [k + 1 + '/12', films[k][0]],
        ['Spliced', order.length + '/' + clips.length],
        ['Cuts', s.tries[k]],
        ['Films', wins + '/12'],
      );
      append.disabled = show >= 0 || order.includes(String(chosen));
      remove.disabled = !order.length || show >= 0;
      screen.textContent = show < 0 ? 'Screen cut' : rolling ? 'Pause' : 'Play';
      screen.disabled = !order.length;
      rewind.disabled = !order.length && show < 0;
      hint.disabled = show >= 0 || a.win;
      say(
        show >= 0
          ? titles[k]
          : note ||
              'Select a clip below. + means present and − means absent. Append to the top strip, then screen your cut.',
      );
      paint();
      score(wins, action);
    }
    function load() {
      k = s.page;
      props = films[k][1].split(',');
      clips = films[k][3];
      order = s.orders[k];
      chosen = 0;
      slot = -1;
      show = -1;
      report = false;
      rolling = false;
      note = '';
      update();
    }
    function choose(i) {
      if (i >= clips.length || show >= 0) return;
      chosen = i;
      note = order.includes(String(i))
        ? 'Already in the film. Tap two top slots to swap them.'
        : 'Inspect the requirements, then append. Props without a change stay as they are.';
      update();
    }
    function setOrder(next) {
      s.orders[k] = order = next;
      slot = -1;
      report = false;
      note = '';
      chosen = [...layouts[k]].findIndex((_, i) => !order.includes(String(i)));
      if (chosen < 0) chosen = 0;
      update(1);
    }
    function add() {
      if (show < 0 && !order.includes(String(chosen))) setOrder(order + chosen);
    }
    function selectSlot(i) {
      if (i < 0 || i >= order.length) return;
      if (show >= 0) {
        show = i;
        rolling = false;
        update();
        return;
      }
      if (slot === -1) {
        slot = i;
        chosen = +order[i];
        note = 'Select another frame to swap, or remove this one.';
        update();
        return;
      }
      const v = [...order];
      [v[i], v[slot]] = [v[slot], v[i]];
      setOrder(v.join(''));
    }
    function pop() {
      if (!order.length || show >= 0) return;
      const j = slot < 0 ? order.length - 1 : slot;
      setOrder(order.slice(0, j) + order.slice(j + 1));
    }
    function play() {
      if (show >= 0) {
        rolling = !rolling;
        clock = 0;
        update();
        return;
      }
      if (!order.length) return;
      const a = preview();
      report = true;
      slot = -1;
      if (a.frames.length !== order.length) {
        const j = a.frames.length;
        chosen = +order[j];
        const missing = [...clips[seq()[j]][1]].filter((c) => !fits(a.state, c)).join('');
        note =
          'Continuity break at frame ' +
          (j + 1) +
          '. Needs ' +
          details(k, missing) +
          '. The set shows the last good frame.';
        s.tries[k] = Math.min(999, s.tries[k] + 1);
      } else if (!a.win) note = 'Clean cut so far. Add ' + (clips.length - order.length) + ' more.';
      else {
        s.awards[k] = Math.max(s.awards[k], s.tries[k] ? 1 : 2);
        show = 0;
        rolling = true;
        clock = 0;
      }
      update(1);
    }
    function back() {
      if (show >= 0) {
        show = -1;
        rolling = false;
        note = 'Reel complete. ' + (s.awards[k] === 2 ? 'Gold!' : 'Try a clean cut for gold.');
        update();
      } else {
        s.tries[k] = 0;
        setOrder('');
      }
    }
    function help() {
      if (show >= 0 || preview().win) return;
      let path = seq();
      while (path && !continuations(k, path).length) path = path.slice(0, -1);
      const solution = continuations(k, path)[0];
      chosen = layouts[k].indexOf(solution[path.length]);
      note =
        'Frame ' +
        (path.length + 1) +
        ' needs clip ' +
        (chosen + 1) +
        '. ' +
        (order.includes(String(chosen)) ? 'Swap it into place.' : 'Add this clip.');
      s.tries[k] = Math.min(999, s.tries[k] + 1);
      update();
    }
    function page(d) {
      s.page = (k + 12 + d) % 12;
      load();
    }
    const append = button('Append', add),
      remove = button('Remove', pop),
      screen = button('Screen cut', play),
      hint = button('Hint', help),
      rewind = button('Rewind', back);
    button('‹ Film', () => page(-1));
    button('Film ›', () => page(1));
    const keys = {
      x: add,
      z: pop,
      ' ': play,
      h: help,
      ArrowLeft: () => page(-1),
      ArrowRight: () => page(1),
    };
    for (let i = 0; i < 8; i++) keys[i + 1] = () => choose(i);
    hotkeys(keys);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      const i = Math.floor((x * clips.length) / 718);
      if (y < 99) selectSlot(i);
      else if (y > 390) choose(i);
    };
    guide(
      'Restore each short film. Inspect numbered clips and press X to append. Needs lists required props. Sets changes them. + means on set and − means off. Each prop keeps its state until changed. Tap two frames to swap. Space screens the cut. Rewind to exit playback or start fresh. Earn gold without breaks or hints.',
    );
    load();
    loop((dt) => {
      if (!rolling) return;
      clock += dt;
      if (clock > 1.65) {
        clock = 0;
        if (show + 1 === clips.length) {
          rolling = false;
          show = -1;
          note = (s.awards[k] === 2 ? 'Gold! ' : 'Restored! ') + titles[k];
        } else show++;
        update();
      }
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { reel, films, layouts, arrange, cut, continuations, details };
  else root.Cabinets.games.reel = reel;
})(globalThis);
