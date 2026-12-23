(function (root) {
  'use strict';
  const roles = ['Queen', 'Thief', 'Wolf', 'Moon'];
  const paints = ['#ffba64', '#f29cae', '#8de2d4', '#bcb5ff'];
  // Each actor can enter twice. Earlier scenes leave physical props on stage.
  // Branches test the state before the current line, then add their own prop.
  const script = [
    [
      'An empty throne',
      'Someone has stolen the sea. In its place, past the palace steps, lies a mile of spoons.',
      [
        [
          'Sign a decree',
          '“Every spoon must be polished by dawn.” Your signature leaves a gold seal on the paper.',
          'seal',
        ],
        [
          'Pocket a spoon',
          'You slip a spoon up your sleeve. Something tickles. A silver fish is hiding in the bowl.',
          'fish',
        ],
        [
          'Follow the scent',
          'The wet paw prints stop at the footlights. A frayed rope runs under the stage.',
          'rope',
        ],
        [
          'Light the sand',
          'A strip of blue silk gleams under the spoons. A costume label reads SEA, SIZE SMALL.',
          'silk',
        ],
      ],
    ],
    [
      'A knocking below',
      'Three knocks come from the trapdoor. A voice beneath your feet asks for proof of office.',
      [
        [
          'Show your hand',
          'The guard asks to see a seal. You give him a royal wave instead. He laughs.',
          'laugh',
          'seal',
          'The seal fits a dent in the wood. The guard slides you a key through a crack.',
          'key',
        ],
        [
          'Try the lock',
          'A hairpin goes in. A little brass key comes out. You prefer this arrangement.',
          'key',
        ],
        [
          'Bark an order',
          'The guard drops his lantern. The flame rolls uphill to join you.',
          'flame',
          'rope',
          'You tug on the rope. The three knocks come back louder, trapped in a paper cup.',
          'echo',
        ],
        [
          'Borrow the echo',
          'You catch the last knock in a paper cup. It keeps tapping in your hand.',
          'echo',
        ],
      ],
    ],
    [
      'The glass harbor',
      'The curtain parts. A whole harbor hangs upside down in a bottle. A painted sailor waves from the neck.',
      [
        [
          'Give a speech',
          'You promise to rebuild the docks. The sailor salutes with a tiny red flag.',
          'flag',
          'fish',
          'The fish wriggles free to argue for open water. The sailor flips a latch on the bottle.',
          'open',
        ],
        [
          'Pick the stopper',
          'The stopper is locked. You take the sailor’s flag as a consolation prize.',
          'flag',
          'key',
          'One turn and the stopper lifts. The sailor breathes in a lungful of orchestra.',
          'open',
        ],
        [
          'Bite the glass',
          'Your teeth make a perfect circle in the glass. The sailor dives through it.',
          'open',
          'silk',
          'Your teeth catch the painted canvas instead. It tears to reveal a second sky.',
          'shadow',
        ],
        [
          'Turn the tides',
          'The harbor rocks. A ship tips a net of silver fish into the stalls.',
          'fish',
          'silk',
          'You pull the silk. A second painted sky unfolds behind the first. Someone is hiding there.',
          'shadow',
        ],
      ],
    ],
    [
      'An unscheduled duet',
      'A second voice starts singing all your lines. Behind the scenery, a child in a paper crown is shaking.',
      [
        [
          'Hand over the crown',
          '“You have the better voice.” The child takes the heavy crown in both hands.',
          'heir',
        ],
        [
          'Steal the song',
          'You whistle the high note and tuck it inside a locket. The child stares at you.',
          'song',
          'laugh',
          'You imitate the guard’s laugh. The child joins in and teaches you the chorus.',
          'duet',
        ],
        [
          'Offer a ride',
          'The child climbs onto your back. For a moment even the stagehands believe in wolves.',
          'friend',
        ],
        [
          'Share the spotlight',
          'You tilt a beam to light two faces. You sing the low notes together.',
          'duet',
          'shadow',
          'The child steps out of the second sky. Her paper crown reads DIRECTOR. She offers you a script.',
          'script',
        ],
      ],
    ],
    [
      'A storm in the wings',
      'A gust lifts the painted palace off its hooks. The conductor is tangled in the ropes.',
      [
        [
          'Call the guard',
          'The guard braces the scenery. You have a clear path to the orchestra pit.',
          'pit',
          'heir',
          'The new queen calls for a ladder. The conductor climbs down and gives her his baton.',
          'baton',
        ],
        [
          'Cut a cord',
          'A sandbag hits the big drum. Three hundred people jump at once.',
          'drum',
          'key',
          'You unlock the counterweight. The palace settles and the conductor drops his baton into your hand.',
          'baton',
        ],
        [
          'Catch the wall',
          'You lean one shoulder against the palace. A secret passage opens to the pit.',
          'pit',
          'rope',
          'You knot the rope into a ladder. The conductor lands on his feet. The audience howls.',
          'baton',
        ],
        [
          'Raise the wind',
          'The canvas tears down the middle. You can see a wheel turning behind the clouds.',
          'wheel',
          'flame',
          'The flame becomes lightning. In the flash you see a wheel labeled TIDE.',
          'wheel',
        ],
      ],
    ],
    [
      'The wooden sea',
      'Under the stage, a hundred wooden waves sit still. A sign says the tide runs on music.',
      [
        [
          'Order the tide in',
          'The waves creak as they try to obey. One bows so low its hinge breaks.',
          'wreck',
          'baton',
          'With one beat of the baton the waves lift in a perfect blue line.',
          'tide',
        ],
        [
          'Crank the machine',
          'You turn a handle marked INTERVAL. The house lights flicker on and off.',
          'house',
          'wheel',
          'The wheel spins under your fingers. A small wave licks the painted shore.',
          'tide',
        ],
        [
          'Sing to the rafters',
          'Your howl wakes every wooden wave. Each one sings a little out of tune.',
          'tide',
          'friend',
          'The child howls too. A real whitecap curls at your paws.',
          'spray',
        ],
        [
          'Conduct a waltz',
          'The waves sway but cannot remember the steps. The first violin looks up at you.',
          'pit',
          'duet',
          'Two voices find the tune. The wooden waves come to life, three beats to a bar.',
          'tide',
        ],
      ],
    ],
    [
      'A real leak',
      'A bead of salt water appears at the edge of the stage. The front row puts its feet up.',
      [
        [
          'Evacuate the house',
          'You stand by the exit until everyone is safe. Someone leaves a rose on the last chair.',
          'rose',
          'open',
          '“All aboard!” The little sailor steers a ship out of the bottle to collect the audience.',
          'ship',
        ],
        [
          'Catch the drop',
          'You catch the bead on your finger. It hardens into a pearl with a world inside.',
          'pearl',
          'fish',
          'You hold the bead out to the fish. It swims inside and blows a bubble big enough to sail in.',
          'ship',
        ],
        [
          'Dig a channel',
          'You scratch a little harbor into the floorboards. The drop rolls in and becomes a pool.',
          'pool',
          'pit',
          'You dig all the way to the orchestra. The bass drum floats up like a boat.',
          'ship',
        ],
        [
          'Lift the drop',
          'The bead rises into the air. Its reflection paints a second moon on the ceiling.',
          'twin',
          'echo',
          'The knock in your cup answers the dripping water. A door appears in the ceiling.',
          'door',
        ],
      ],
    ],
    [
      'The last line',
      'The prompter has gone home. A single word is chalked on the floor. “Again?”',
      [
        ['Declare the show over', 'You lift the crown. There is a wet ring on your forehead.', 'finale'],
        ['Take the word', 'You rub out the chalk and write a much smaller word. “Mine.”', 'finale'],
        ['Call for an encore', 'Your howl rattles every loose nail in the theater.', 'finale'],
        ['Dim the lights', 'The last lamp goes out. The dark smells of oranges and salt.', 'finale'],
      ],
    ],
  ];
  const endings = [
    [
      'A floating kingdom',
      'Close as Queen with a ship and a moving tide.',
      'The tide carries the whole audience out to sea. You count heads twice, then declare the ship a country. Its first law is that everyone gets a turn at the wheel.',
    ],
    [
      'The smallest crown',
      'Close as Queen after casting an heir.',
      'You lift the child onto the throne. Her first royal order is for a shorter throne. Her second is for you to stay until she falls asleep.',
    ],
    [
      'House seats',
      'Close as Queen without an heir or a voyage.',
      'You bow to a row of empty coats. The guard helps you fold the palace. Tomorrow night you have tickets to see it from the other side.',
    ],
    [
      'The ocean in a pocket',
      'Close as Thief with a pearl and an open bottle.',
      'The whole harbor pours through the hole in the glass and into your pearl. For years, crossing the street, people hear foghorns in your coat.',
    ],
    [
      'A borrowed orchestra',
      'Close as Thief holding the baton.',
      'You steal the downbeat. All the music in town follows you home, where it settles in the kitchen drawers. Breakfast will be loud.',
    ],
    [
      'The admission price',
      'Close as Thief with neither prize.',
      'A child catches you taking the chalk. You give it back. She draws a door for you, and you walk through it into a very different play.',
    ],
    [
      'A wild duet',
      'Close as Wolf after a ride or a duet with the child.',
      'Two voices rise from the boards. People walking home under the balconies stop to listen. For the rest of the winter, nobody in town is afraid to sing.',
    ],
    [
      'The harbor dog',
      'Close as Wolf with an open bottle and no singing partner.',
      'The painted sailor offers you a job. Your duties are to bark at the horizon and to sleep under a warm coil of rope. You accept.',
    ],
    [
      'Four paws down',
      'Close as Wolf without a partner or open bottle.',
      'A single whistle answers. It belongs to the guard, who has packed two suppers. You walk together past the spoons, all the way to the end of the sand.',
    ],
    [
      'The upstairs sea',
      'Close as Moon after finding the ceiling door.',
      'You turn the handle. The stolen sea is up there, asleep in the attic. You let it sleep another hour before you call the tide.',
    ],
    [
      'The second sky',
      'Close as Moon after discovering the hidden sky.',
      'You lower the second sky over the first. Behind it, the stagehands are eating soup. You join them. The stars turn out to be pinholes made with a fork.',
    ],
    [
      'A night for spoons',
      'Close as Moon without the door or second sky.',
      'You look down on a mile of tiny shining moons. One by one they go dark as the tide of morning comes in. The spoons are still warm when the children find them.',
    ],
  ];
  const props = {
    seal: 'Seal',
    fish: 'Fish',
    rope: 'Rope',
    silk: 'Silk',
    laugh: 'Laugh',
    key: 'Key',
    flame: 'Flame',
    echo: 'Echo',
    flag: 'Flag',
    open: 'Open bottle',
    shadow: 'Hidden sky',
    heir: 'Heir',
    song: 'Song',
    duet: 'Duet',
    friend: 'Ride',
    script: 'Script',
    pit: 'Pit',
    baton: 'Baton',
    drum: 'Drum',
    wheel: 'Wheel',
    wreck: 'Wreck',
    tide: 'Tide',
    house: 'Lights',
    spray: 'Spray',
    rose: 'Rose',
    ship: 'Ship',
    pearl: 'Pearl',
    pool: 'Pool',
    twin: 'Twin moon',
    door: 'Door',
  };
  function ending(p, cast) {
    const has = (k) => cast.includes(k);
    if (p === 0) return has('ship') && (has('tide') || has('spray')) ? 0 : has('heir') ? 1 : 2;
    if (p === 1) return has('open') && has('pearl') ? 3 : has('baton') ? 4 : 5;
    if (p === 2) return has('friend') || has('duet') ? 6 : has('open') ? 7 : 8;
    return has('door') ? 9 : has('shadow') ? 10 : 11;
  }
  function play(path) {
    const left = [2, 2, 2, 2],
      bag = [],
      lines = [];
    let result = -1;
    for (const p of path) {
      if (!Number.isInteger(p) || !left[p]) break;
      const [title, lead, cards] = script[lines.length],
        [label, text, prop, need, bonus, extra] = cards[p],
        linked = bag.includes(need);
      const item = linked ? extra : prop;
      lines.push({ title, lead, p, label, text: linked ? bonus : text, item, linked });
      left[p]--;
      if (item === 'finale') result = ending(p, bag);
      else bag.push(item);
    }
    return { left, bag, lines, result };
  }
  function understudy(u) {
    const { s, canvas, guide, button, metrics, say, score, hotkeys, stage, el } = u;
    const { c, rect, dot, line, text, point } = canvas('Four masks under the footlights', 800, 150);
    const ink = '#19172c',
      ivory = '#ffeac2',
      red = '#913756',
      gold = '#ffcb67';
    const page = el('div', stage, undefined, 'story-paper');
    const header = el('h2', page),
      copy = el('p', page),
      lead = el('p', page),
      options = el('div', page, undefined, 'story-choices');
    const shelf = el('div', page);
    Object.assign(shelf.style, { font: 'bold 14px/1.6 Consolas,monospace', marginTop: '10px' });
    let r,
      view = -1,
      focus = -1;
    function masks() {
      rect(0, 0, 800, 150, ink);
      for (let i = 0; i < 19; i++) dot(i * 45, 0, 22, i % 2 ? red : '#702442');
      for (let j = 0; j < 12; j++) dot(33 + 67 * j, 142, 4, gold);
      for (let p = 0; p < 4; p++) {
        const x = 100 + 200 * p,
          a = paints[p],
          active = view >= 0 ? Math.floor(view / 3) === p : focus === p;
        if (active) {
          dot(x, 66, 54, '#f9bb4828');
          dot(x, 66, 47, '#f9bb4828');
        }
        if (p === 2) for (const d of [-1, 1]) line(x + 22 * d, 54, x + 31 * d, 32, a, 14);
        dot(x, 66, 32, a);
        if (p === 0) {
          rect(x - 23, 30, 46, 16, gold);
          for (let i = -1; i <= 1; i++) dot(x + i * 20, 28, 7, ivory);
        }
        if (p === 1) {
          rect(x - 36, 50, 72, 18, '#432139');
          line(x - 26, 58, x - 44, 44, '#432139', 7);
        }
        if (p === 3) {
          dot(x + 15, 55, 24, ink);
          text('✦', x + 16, 53, 22, ivory);
        }
        for (const d of [-1, 1]) {
          if (p === 3 && d === 1) continue;
          dot(x + d * 13, 59, 7, ivory);
          dot(x + d * 13, 60, 4, ink);
        }
        if (p === 2) {
          dot(x, 79, 12, ivory);
          dot(x, 74, 6, ink);
        } else if (p !== 3) line(x - 7, 80, x + 7, 80, ink, 4);
        text(p + 1 + ' ' + roles[p], x - 17, 116, 21, a);
        const count =
          view < 0 ? r.left[p] : s.ends.slice(3 * p, 3 * p + 3).filter((a) => a.length).length;
        for (let k = 0; k < (view < 0 ? 2 : 3); k++)
          dot(x + 41 + k * 14, 115, 5, k < count ? gold : '#49435e');
      }
    }
    function choose(p) {
      if (view >= 0) {
        view = 3 * p;
        show();
        return;
      }
      if (!r.left[p]) return;
      focus = p;
      s.path.push(p);
      show(1);
    }
    const parts = roles.map((name, p) => button(name, () => choose(p), options));
    const back = button('Undo', () => {
      s.path.pop();
      focus = s.path.at(-1) ?? -1;
      show();
    });
    const retry = button('New show', () => {
      s.path = [];
      focus = -1;
      show();
    });
    const journal = button('Playbill', () => {
      view =
        view < 0
          ? Math.max(
              0,
              s.ends.findIndex((a) => !a.length),
            )
          : -1;
      show();
    });
    const prev = button('←', () => browse(-1)),
      next = button('→', () => browse(1));
    const restore = button('Load cast', () => {
      s.path = s.ends[view].slice();
      focus = s.path.at(-1);
      view = -1;
      show();
    });
    function browse(d) {
      if (view >= 0) {
        view = (view + d + 12) % 12;
        show();
      }
    }
    function show(actions = 0) {
      r = play(s.path);
      const j = r.result,
        done = j >= 0,
        reading = view >= 0;
      if (done && !s.ends[j].length) s.ends[j] = s.path.slice();
      const found = s.ends.filter((a) => a.length).length,
        scene = s.path.length,
        last = r.lines.at(-1);
      const mode = reading ? 'Playbill' : 'Scene';
      metrics(
        [mode, reading ? view + 1 + '/12' : Math.min(8, scene + 1) + '/8'],
        ['Props', r.bag.length],
        ['Cues', r.lines.filter((l) => l.linked).length],
        ['Endings', found + '/12'],
      );
      journal.textContent = reading ? 'Return' : 'Playbill';
      back.disabled = reading || !scene;
      retry.disabled = reading || !scene;
      restore.hidden = next.hidden = prev.hidden = !reading;
      restore.disabled = !reading || !s.ends[view].length || (!done && scene > 0);
      options.hidden = done || reading;
      parts.forEach((b, p) => {
        b.disabled = reading || !r.left[p];
        b.hidden = done || reading;
      });
      shelf.textContent = 'Props · ' + (r.bag.map((k) => props[k]).join(' / ') || 'empty stage');
      if (reading) {
        const [title, clue, epilogue] = endings[view],
          record = s.ends[view];
        header.textContent = record.length ? title : 'Missing ending ' + (view + 1);
        copy.textContent = record.length ? epilogue : clue;
        lead.textContent = record.length ? clue : advice[view];
        shelf.textContent = record.length
          ? 'Cast · ' + record.map((k) => roles[k]).join(' / ')
          : 'Final mask · ' + roles[Math.floor(view / 3)];
        say(
          record.length
            ? restore.disabled
              ? 'Finish this show before loading a cast.'
              : 'Load this cast, then undo to change the last scenes.'
            : 'Use the arrows to browse endings. Return resumes your show.',
        );
      } else {
        header.textContent = done ? endings[j][0] : script[scene][0];
        copy.textContent = last
          ? roles[last.p] + ' · ' + last.text + (done ? '' : ' (+' + props[last.item] + ')')
          : 'Tonight you are the entire cast. Each mask can enter twice.';
        lead.textContent = done ? endings[j][2] : script[scene][1];
        if (!done)
          parts.forEach((b, p) => {
            const [label, , , need] = script[scene][2][p];
            b.textContent =
              p +
              1 +
              ' · ' +
              roles[p] +
              ' · ' +
              (r.left[p] ? label + (need && r.bag.includes(need) ? ' ✦' : '') : 'offstage');
          });
        say(
          done
            ? 'Ending ' + (j + 1) + ' of 12. ' + endings[j][1]
            : 'Gold dots count entrances left. A star means an earlier prop changes this line.',
        );
      }
      masks();
      score(found, actions);
    }
    const advice = [
      'Start with the Queen, use the Thief twice, then let the Moon conduct the duet.',
      'Hand the crown to the child in the fourth scene.',
      'Keep the crown. Try catching the leak as a pearl.',
      'Bite through the bottle and save the Thief for the last two scenes. Leave the fish alone.',
      'Get the key in scene two and use it to unlock the counterweight.',
      'Seal the decree, flash it at the trapdoor, then pick the stopper. Leave the baton behind.',
      'Take the child for a ride in scene four. Keep a Wolf entrance for the encore.',
      'Open the bottle and give the child the crown.',
      'Keep the stopper in the bottle. Hand over the crown.',
      'Play the Wolf twice at the start to catch an echo. Save both Moon entrances for the end.',
      'Find silk in the first scene. Let the Wolf tear the canvas in scene three.',
      'Leave the echo and the hidden sky alone. End with the Moon.',
    ];
    hotkeys({
      1: () => choose(0),
      2: () => choose(1),
      3: () => choose(2),
      4: () => choose(3),
      u: () => back.click(),
      r: () => retry.click(),
      v: () => journal.click(),
      ArrowLeft: () => browse(-1),
      ArrowRight: () => browse(1),
      g: () => restore.click(),
    });
    c.onpointerdown = (e) => {
      const [x] = point(e);
      choose(Math.min(3, Math.max(0, Math.floor(x / 200))));
    };
    guide(
      'Perform eight scenes as four characters. Each mask has two entrances. Keep an eye on the props and save the right actor for the last line. Tap a choice or use 1–4. U rewinds one scene, R starts over. V opens your playbill with hints for missing endings. Browse with the arrows. G loads a past cast from a finished or empty stage.',
    );
    s.path.length = play(s.path).lines.length;
    focus = s.path.at(-1) ?? -1;
    s.ends.forEach((path, i) => {
      if (play(path).result !== i) s.ends[i] = [];
    });
    show();
  }
  if (typeof module !== 'undefined')
    module.exports = { understudy, play, ending, script, endings, props, roles };
  else root.Cabinets.games.understudy = understudy;
})(globalThis);
