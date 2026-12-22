(function (root) {
  'use strict';
  // Each headline needs a positive finding and a second, independent check.
  // The editor also accepts two accurate sources that jointly rule out both alternatives.
  const stories = [
    [
      'The silent bell',
      'The noon bell failed to ring. A town hall clerk wants to blame the new keeper.',
      ['Keeper missed the noon shift', 'Rope broke before the strike', 'Felt sleeve muted the bell'],
      2,
      [
        [
          'Keeper',
          'Interview',
          1,
          'I pulled hard at noon. I could feel the bell swing. The fog hid the tower.',
          0,
        ],
        [
          'Market film',
          'Footage',
          3,
          'At noon the keeper leans back, pulling the rope. The camera cuts away.',
          1,
        ],
        [
          'Bell loft',
          'Visit',
          3,
          'The clapper wears a thick grey sock. Its surface bears a fresh brass stain.',
          4,
        ],
        [
          'Rope maker',
          'Records',
          2,
          'A repair ticket for the tower rope was cancelled last month. There is no recent inspection.',
          0,
        ],
        [
          'Test pull',
          'Experiment',
          3,
          'The rope lifts the bell normally. No splice or repair has been made today.',
          2,
        ],
        [
          'Choir book',
          'Records',
          2,
          'Last night the choir fitted a practice sleeve. Nobody signed it back in.',
          4,
        ],
      ],
    ],
    [
      'The green river',
      'A ribbon of green reaches the old mill. Pictures of its dye vats are spreading fast.',
      ['Survey dye reached the river', 'Mill dumped green paint', 'An algal bloom turned the water'],
      0,
      [
        [
          'Mill gate',
          'Visit',
          3,
          'The water is already bright green a mile upstream of the mill. The current runs south.',
          2,
        ],
        [
          'Angler',
          'Interview',
          1,
          'I saw a green van by the bridge before sunrise. Could have been anybody.',
          0,
        ],
        [
          'Filter slide',
          'Experiment',
          3,
          'All samples are free of algae. Green light shines through the filtered liquid.',
          4,
        ],
        [
          'Survey map',
          'Records',
          2,
          'A drainage crew logged a green tracer release at the headwater this morning.',
          1,
        ],
        [
          'Warehouse',
          'Visit',
          2,
          'The mill still owns four barrels of green paint. Their seals are hard to read.',
          0,
        ],
        [
          'Lab spectra',
          'Experiment',
          4,
          'The sample matches the survey team’s tracer, down to its faint violet line.',
          1,
        ],
      ],
    ],
    [
      'The late express',
      'One commuter train arrived eleven minutes late. An old photo of a flooded tunnel is circulating.',
      ['Tunnel flooded again', 'A swan blocked the points', 'A signal lost power'],
      1,
      [
        [
          'Signal log',
          'Records',
          2,
          'The signal stayed powered for the full trip. It showed red on manual request.',
          4,
        ],
        [
          'Driver',
          'Interview',
          2,
          'I held outside the tunnel for a large white bird. The guard walked it to the reeds.',
          2,
        ],
        ['Weather desk', 'Interview', 1, 'Rain was heavy in town. We have no gauge near the tunnel.', 0],
        [
          'Tunnel cam',
          'Footage',
          4,
          'Every frame shows a dry track from entrance to exit, including the entire delay.',
          1,
        ],
        [
          'Wildlife van',
          'Records',
          3,
          'At 08.14 a swan was moved from the east points. Train 7 proceeded one minute later.',
          2,
        ],
        ['Station wall', 'Visit', 2, 'The timetable still advertises the original arrival time.', 0],
      ],
    ],
    [
      'Vanishing mural',
      'Overnight, the whale on Pier Nine turned into a featureless white wall.',
      ['Painters covered the whale', 'Salt fog stripped the ink', 'A screen hides the artwork'],
      2,
      [
        [
          'Pier owner',
          'Interview',
          1,
          'The film crew asked to hide our sign. I thought they meant the parking notice.',
          0,
        ],
        [
          'Side alley',
          'Visit',
          3,
          'A narrow gap behind a stretched white sheet reveals the original blue tail.',
          4,
        ],
        [
          'Paint shop',
          'Records',
          2,
          'A contractor bought ten cans of white paint. No delivery address is listed.',
          0,
        ],
        [
          'Wall test',
          'Experiment',
          4,
          'At every sampled point the original ink remains attached with no new coat over it.',
          3,
        ],
        [
          'Film crew',
          'Interview',
          2,
          'We hung a projection screen across the whale before dawn for a night scene.',
          4,
        ],
        [
          'Sunrise clip',
          'Footage',
          3,
          'Through the change from blue to white nobody uses a brush, roller or spray gun.',
          1,
        ],
      ],
    ],
    [
      'The missing stars',
      'The planetarium lost half its sky during a sold-out show. The projector still hummed.',
      ['A folded map blocked the lens', 'The new star file was corrupt', 'The dome lamps switched on'],
      0,
      [
        [
          'Light meter',
          'Records',
          2,
          'House lighting stayed off until the audience left. The dome stayed dark.',
          4,
        ],
        [
          'Backup room',
          'Experiment',
          4,
          'A second projector renders every star from the exact file used at the show.',
          2,
        ],
        [
          'Projector',
          'Visit',
          3,
          'A folded paper sky map lies across the west lens. Its edge matches the blackout.',
          1,
        ],
        ['Programmer', 'Interview', 1, 'We updated the catalogue on Tuesday. I missed the show.', 0],
        [
          'Booth cam',
          'Footage',
          4,
          'A gust lifts a folded chart onto the lens at the instant the stars vanish.',
          1,
        ],
        [
          'School group',
          'Interview',
          2,
          'We could read the exit sign. It always glows, even between shows.',
          0,
        ],
      ],
    ],
    [
      'The backwards race',
      'The results board awarded the silver medal to the runner who crossed first.',
      ['Photo finish was reversed', 'A lane penalty changed the order', 'The board swapped two names'],
      1,
      [
        [
          'Board feed',
          'Experiment',
          3,
          'Every name and lane matches the signed rankings. The board copied them exactly.',
          4,
        ],
        [
          'Finish judge',
          'Interview',
          1,
          'I sent the picture upstairs and left. Nobody told me the ruling.',
          0,
        ],
        [
          'Lane camera',
          'Footage',
          4,
          'The first runner cut inside the bend. An official raises the penalty flag.',
          2,
        ],
        [
          'Stopwatch',
          'Records',
          2,
          'The published raw times match the order of the finish photo, fastest first.',
          1,
        ],
        [
          'Meet referee',
          'Interview',
          3,
          'I added two seconds for crossing the lane line. That put the first finisher second.',
          2,
        ],
        ['Warm-up lap', 'Visit', 2, 'Tape still covers a narrow crack in the inner lane.', 0],
      ],
    ],
    [
      'The singing roof',
      'At dawn, a chord rises from the library roof. The librarian has banned rehearsals.',
      ['A hidden choir greets sunrise', 'The clock plays a new chime', 'Wind plays the vent pipes'],
      2,
      [
        [
          'Clockworks',
          'Visit',
          3,
          'The clock has no speaker or bells. Its only moving parts are the hands.',
          2,
        ],
        [
          'Air test',
          'Experiment',
          4,
          'Covering the three vent mouths silences the notes. Uncovering them restores the chord.',
          4,
        ],
        [
          'Rehearsal list',
          'Records',
          1,
          'A choir has a regular booking in the reading room after lunch.',
          0,
        ],
        [
          'Roof camera',
          'Footage',
          3,
          'The locked rooftop is empty for the entire performance. No singers enter the sealed attic.',
          1,
        ],
        [
          'Caretaker',
          'Interview',
          2,
          'The east wind whistles through the new pipe mouths. Today I felt each note vibrate there.',
          4,
        ],
        [
          'Sound archive',
          'Records',
          2,
          'The same chord was recorded yesterday. No source is listed.',
          0,
        ],
      ],
    ],
    [
      'Night of two moons',
      'Two moons appear in a single photograph taken from the ferry. Only one shows in the water.',
      ['Cabin glass made a reflection', 'The camera combined exposures', 'A lantern floated past'],
      0,
      [
        [
          'Deck watch',
          'Interview',
          2,
          'I saw a yellow lamp inside the cabin. I did not see what was outside.',
          0,
        ],
        [
          'Raw frame',
          'Records',
          3,
          'The camera stored a single unmerged exposure. The second moon is already in that frame.',
          2,
        ],
        [
          'Glass test',
          'Experiment',
          4,
          'Moving the lens against the double pane makes the duplicate slide into the moon.',
          1,
        ],
        [
          'Shore camera',
          'Footage',
          3,
          'An unobstructed side view shows clear air along the sightline. No lantern passes.',
          4,
        ],
        [
          'Window seat',
          'Visit',
          4,
          'From the exact seat the second image appears in the pane and vanishes when it opens.',
          1,
        ],
        [
          'Ticket desk',
          'Records',
          1,
          'The photographer booked the last crossing. No seat number was printed.',
          0,
        ],
      ],
    ],
    [
      'The honey heist',
      'Six jars disappeared from a locked fair tent. A trail of sticky footprints leads to the judges.',
      [
        'A bear raided the display',
        'The jars went to a blind tasting',
        'The glass shattered in the heat',
      ],
      1,
      [
        [
          'Mud cast',
          'Experiment',
          3,
          'The prints match the rubber soles of a steward. No animal tracks enter the tent.',
          1,
        ],
        ['Prize table', 'Visit', 2, 'A pale stain marks the table. It smells of lemon and sugar.', 0],
        [
          'Night guard',
          'Interview',
          2,
          'I escorted six covered jars to the tasting booth so the judges could sample them anonymously.',
          2,
        ],
        [
          'First aid log',
          'Records',
          1,
          'One exhibitor needed a bandage for a cut. The log gives no cause.',
          0,
        ],
        [
          'Booth video',
          'Footage',
          4,
          'A steward codes the missing jars with numbers and serves a spoonful of each to the panel.',
          2,
        ],
        [
          'Jar count',
          'Records',
          4,
          'The supplier recovered every jar intact at closing time. All serial numbers match.',
          4,
        ],
      ],
    ],
    [
      'Lamps beneath the ice',
      'Green lights travel under the frozen lake each night. The skating club has closed its doors.',
      [
        'Survey robots crossed the lake',
        'The yacht club installed LEDs',
        'Glowing plankton drifted past',
      ],
      0,
      [
        [
          'Diver',
          'Interview',
          3,
          'I saw two survey drones glide beneath the ice with green beacons flashing.',
          1,
        ],
        [
          'Shore hut',
          'Visit',
          2,
          'A club flag hangs by a coil of cable. Both have been here for years.',
          0,
        ],
        [
          'Water samples',
          'Experiment',
          4,
          'The entire light track is free of luminous organisms. The water stays dark when stirred.',
          4,
        ],
        [
          'Marina files',
          'Records',
          3,
          'The club returned every lamp unused and cancelled its only light installation.',
          2,
        ],
        [
          'Flight film',
          'Footage',
          4,
          'A survey team launches a pair of robots. Their lamps trace the route of the lights.',
          1,
        ],
        [
          'Skating coach',
          'Interview',
          1,
          'I cancelled the evening class. The children were too excited to practise.',
          0,
        ],
      ],
    ],
    [
      'The midnight loaf',
      'The bakery sold out before opening. The till recorded exactly one payment at midnight.',
      [
        'A festival bought every loaf',
        'A faulty till invented the sale',
        'Night workers placed a group order',
      ],
      2,
      [
        [
          'Bank ledger',
          'Records',
          4,
          'The bakery received a real payment for the full amount. The money has cleared.',
          2,
        ],
        [
          'Baker',
          'Interview',
          2,
          'The buyer wore a paper crown. I was too busy wrapping bread to ask why.',
          0,
        ],
        [
          'Packing slip',
          'Records',
          3,
          'The order names the overnight dock crew. One loaf is labelled for each of sixty workers.',
          4,
        ],
        [
          'Town office',
          'Visit',
          3,
          'The only festival was cancelled a week ago. The organisers bought no food.',
          1,
        ],
        [
          'Loading bay',
          'Footage',
          4,
          'The night shift supervisor pays with a collection envelope and hands each worker a loaf.',
          4,
        ],
        [
          'Oven check',
          'Experiment',
          2,
          'The oven can bake sixty loaves in two hours. Its temperature is normal.',
          0,
        ],
      ],
    ],
    [
      'The island that moved',
      'A little island is suddenly marked east of the harbour on every new chart. The old charts put it west.',
      ['A floating reed bed drifted', 'The new chart is mirrored', 'A second island appeared'],
      1,
      [
        [
          'Field notes',
          'Records',
          2,
          'The new survey lists one northern landmark and four buoys. It does not record bearings.',
          0,
        ],
        [
          'Rock sample',
          'Experiment',
          4,
          'The island is solid granite rooted in bedrock. It cannot have floated.',
          1,
        ],
        [
          'Print shop',
          'Visit',
          4,
          'The new printing plate has east and west reversed. The test prints swap every landmark.',
          2,
        ],
        [
          'Boat patrol',
          'Interview',
          3,
          'We circled the entire harbour this morning. There is still just one island.',
          4,
        ],
        [
          'Chart overlay',
          'Experiment',
          3,
          'Reflecting the new sheet horizontally makes every feature line up with the old survey.',
          2,
        ],
        [
          'Tour film',
          'Footage',
          1,
          'A gull blocks the view just as the camera turns toward the harbour mouth.',
          0,
        ],
      ],
    ],
  ];
  // A source mask identifies the claims it settles. A bit on the true story
  // confirms it, while a bit on a competing story rules that story out.
  const budgets = [7, 8, 8, 8, 9, 8, 8, 9, 7, 8, 8, 8];
  function lead(k) {
    const [title, intro, heads, truth, items] = stories[k];
    return { title, intro, heads, truth, items, budget: budgets[k] };
  }
  function review(l, notes, pair, h) {
    const [a, b] = pair.map((i) => l.items[i]);
    if (pair.length !== 2 || !a || !b || pair[0] === pair[1] || !pair.every((i) => notes.includes(i)))
      return 'Choose two different sources from your notes.';
    if (a[1] === b[1]) return 'The editor needs two different kinds of evidence.';
    if (!a[4] || !b[4]) return 'One of these sources gives background but settles no claim.';
    const evidence = a[4] | b[4],
      right = 1 << l.truth;
    if (!(evidence & right) && (evidence | right) !== 7)
      return 'These sources still leave more than one explanation.';
    if (h !== l.truth) return 'The reporting contradicts that headline.';
    return '';
  }
  function expense(l, notes) {
    return notes.reduce((n, i) => n + l.items[i][2], 0);
  }
  function routes(l) {
    const valid = [];
    l.items.forEach((_, i) => {
      for (let j = 0; j < i; j++) {
        const pair = [j, i];
        if (!review(l, pair, pair, l.truth) && expense(l, pair) <= l.budget) valid.push(pair);
      }
    });
    return valid;
  }
  const fresh = () => ({ notes: [], pair: [], head: 0, corrections: 0, done: false });
  function rating(l, t) {
    const par = Math.min(...routes(l).map((pair) => expense(l, pair)));
    return t.done
      ? 1 + Number(!t.corrections) + Number(!t.corrections && expense(l, t.notes) === par)
      : 0;
  }
  function pressroom(u) {
    const { s, el, stage, metrics, hotkeys, guide, score, say, button } = u;
    const paper = '#fff1d4',
      ink = '#242034',
      red = '#a1322b',
      green = '#106659';
    function style(e, o) {
      Object.assign(e.style, o);
      return e;
    }
    const desk = style(el('div', stage), {
      maxWidth: '790px',
      margin: '8px auto',
      padding: 'clamp(10px, 2vw, 18px)',
      background: paper,
      color: ink,
      font: '16px/1.3 Georgia, serif',
    });
    const banner = style(el('div', desk), {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '4px double',
      font: 'bold 12px monospace',
      paddingBottom: '5px',
      color: red,
    });
    el('span', banner, 'THE LATE EDITION');
    const stars = el('span', banner);
    const title = style(el('div', desk), {
      font: 'bold clamp(24px, 4vw, 32px) Georgia,serif',
      margin: '7px 0 2px',
    });
    const deck = el('div', desk);
    const panel = style(el('div', desk), {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,285px),1fr))',
      gap: '12px',
      marginTop: '10px',
    });
    const left = el('div', panel),
      right = el('div', panel);
    const label = (p, str) =>
      style(el('div', p, str), {
        font: 'bold 12px monospace',
        padding: '5px 0',
        borderTop: '1px solid',
      });
    label(left, '01   •   REPORTING DESK');
    const sources = style(el('div', left), {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '4px',
    });
    const note = style(el('div', left), { marginTop: '7px', fontSize: '15px', minHeight: '64px' });
    note.setAttribute('aria-live', 'polite');
    label(right, '02   •   CHOOSE A HEADLINE');
    const heads = el('div', right);
    const byline = style(el('div', right), { font: 'bold 13px monospace', marginTop: '7px' });
    const explanation = style(el('div', right), {
      font: '15px Georgia,serif',
      marginTop: '6px',
      color: green,
    });
    const make = (p, fn) =>
      style(button('', fn, p), {
        display: 'block',
        width: '100%',
        whiteSpace: 'pre-line',
        padding: '6px 7px',
        font: 'bold 14px/1.25 Georgia,serif',
        borderRadius: '2px',
        border: '1px solid #bbac97',
        textAlign: 'left',
        marginBottom: '3px',
        minHeight: '41px',
      });
    const leads = Array.from({ length: 6 }, (_, i) => make(sources, () => read(i)));
    const options = Array.from({ length: 3 }, (_, i) => make(heads, () => choose(i)));
    let t, l, selected;
    function mark(b, on, known = false) {
      b.style.background = on ? ink : known ? '#c3e4d5' : '#fffcf0';
      b.style.color = on ? paper : ink;
      b.setAttribute('aria-pressed', on);
    }
    function view(msg = '', n = 0) {
      const spent = expense(l, t.notes),
        left = l.budget - spent,
        par = Math.min(...routes(l).map((pair) => expense(l, pair)));
      metrics(
        ['Story', s.page + 1 + '/12'],
        ['Hours left', left],
        ['Spent / gold', spent + '/' + par],
        ['Stars', s.best.reduce((a, b) => a + b) + '/36'],
      );
      title.textContent = t.done ? l.heads[l.truth] : l.title;
      deck.textContent = l.intro;
      stars.textContent =
        (t.done ? 'IN PRINT  ' : 'BEST  ') +
        '★'.repeat(t.done ? rating(l, t) : s.best[s.page]) +
        '☆'.repeat(3 - (t.done ? rating(l, t) : s.best[s.page]));
      leads.forEach((b, i) => {
        const [name, kind, hours] = l.items[i],
          known = t.notes.includes(i);
        b.textContent =
          (t.pair.includes(i) ? '◆ ' : '') +
          (i + 1) +
          ' ' +
          name +
          '\n' +
          kind +
          ' · ' +
          (known ? 'read' : hours + 'h');
        b.disabled = !known && (t.done || hours > left);
        mark(b, i === selected, known);
      });
      options.forEach((b, i) => {
        b.disabled = t.done;
        b.textContent = 'ABC'[i] + '   ' + l.heads[i];
        mark(b, t.head === i);
      });
      note.textContent =
        selected < 0 ? 'Pick a lead to spend time. Reopen your notes for free.' : l.items[selected][3];
      byline.textContent = 'Cited  ' + (t.pair.map((i) => l.items[i][0]).join(' + ') || '—');
      explanation.textContent =
        msg ||
        (t.done
          ? 'The editor ran your story. Try another assignment or replay for three stars.'
          : 'Cite two useful sources of different kinds. Confirm one claim or eliminate both alternatives.');
      explanation.style.color = msg ? red : green;
      cite.disabled = selected < 0 || t.done;
      cite.textContent = t.pair.includes(selected) ? 'Uncite' : 'Cite source';
      file.disabled = t.pair.length !== 2 || t.done;
      undo.disabled = !t.notes.length || t.done;
      say(
        t.done
          ? 'Published in ' + spent + ' hours with ' + t.corrections + ' corrections.'
          : msg ||
              'Choose a lead, read it and cite it if it helps. A third citation replaces the oldest.',
      );
      score(s.best.filter(Boolean).length, n);
    }
    function open() {
      t = s.files[s.page];
      l = lead(s.page);
      if (expense(l, t.notes) > l.budget || (t.done && review(l, t.notes, t.pair, t.head)))
        t = s.files[s.page] = fresh();
      selected = t.notes.at(-1) ?? -1;
      view();
    }
    function read(i) {
      if (!t.notes.includes(i)) {
        if (t.done || expense(l, t.notes) + l.items[i][2] > l.budget) return;
        t.notes.push(i);
      }
      selected = i;
      view('', 1);
    }
    function quote() {
      if (selected < 0 || t.done) return;
      if (t.pair.includes(selected)) t.pair = t.pair.filter((i) => i !== selected);
      else t.pair = [...t.pair, selected].slice(-2);
      view('', 1);
    }
    function choose(i) {
      if (t.done) return;
      t.head = i;
      view();
    }
    function submit() {
      if (t.done || t.pair.length !== 2) return;
      const reason = review(l, t.notes, t.pair, t.head);
      if (reason) {
        t.corrections = Math.min(99, t.corrections + 1);
        view(reason, 1);
        return;
      }
      t.done = true;
      s.best[s.page] = Math.max(s.best[s.page], rating(l, t));
      view('', 1);
    }
    function back() {
      if (!t.notes.length || t.done) return;
      const i = t.notes.pop();
      t.pair = t.pair.filter((j) => j !== i);
      selected = t.notes.at(-1) ?? -1;
      t.corrections = Math.min(99, t.corrections + 1);
      view('The editor refunded the last lead. This counts as a correction.');
    }
    function reset() {
      s.files[s.page] = fresh();
      open();
    }
    const page = (d) => () => {
      s.page = (s.page + d + 12) % 12;
      open();
    };
    const cite = style(button('Cite source', quote, left), {
        background: green,
        color: paper,
        marginTop: '6px',
      }),
      file = style(button('Publish', submit, right), {
        background: red,
        color: paper,
        marginTop: '6px',
      }),
      undo = button('Refund last', back);
    button('Replay story', reset);
    button('Previous', page(-1));
    button('Next story', page(1));
    hotkeys({
      1: () => read(0),
      2: () => read(1),
      3: () => read(2),
      4: () => read(3),
      5: () => read(4),
      6: () => read(5),
      a: () => choose(0),
      b: () => choose(1),
      c: () => choose(2),
      q: quote,
      x: submit,
      z: back,
      n: page(1),
      p: page(-1),
    });
    guide(
      'Report twelve fictional stories. Spend hours on leads with 1–6. Q cites or removes the open source. Pick A, B or C and press X to publish. Both citations must settle a claim, using different methods. A correct story earns one star, a clean first submission earns a second, and matching the gold budget with no corrections earns three. Z refunds the last lead for one correction. Replay resets this draft. N/P change stories.',
    );
    open();
  }
  if (typeof module !== 'undefined')
    module.exports = { pressroom, lead, review, routes, expense, fresh, rating };
  else root.Cabinets.games.pressroom = pressroom;
})(globalThis);
