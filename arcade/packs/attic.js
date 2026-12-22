(function (root) {
  'use strict';
  const rooms = ['The potting shed', 'Glasshouse', 'Weather loft', 'Bell tower', 'The reservoir'];
  const visits = [
    ['Writing desk', 'Tool cupboard', 'Empty watering can', 'Glass door'],
    ['Vine curtain', 'Stone basin', 'Fern label', 'Roof stairs'],
    ['Telescope', 'Roof vane', 'Storm cabinet', 'Bell rope'],
    ['Hanging bells', 'Listening horn', 'Carved panel', 'Spiral stair'],
    ['Return pipe', 'Bottle rack', 'Rain engine', 'Release wheel'],
  ];
  const letters = [
    'The last order',
    'A torn label',
    'Weather report',
    'Storm cabinet',
    'A family tune',
    'The nameplate',
    'The second pipe',
    'Two addresses',
  ];
  const notes = [
    'Mara, I sealed the sky when the river rose. I meant to come back after a week. If the garden is still standing, turn the three weather dials in order. Leaf, drop, star. — Nan',
    'The fern has six leaves. I scratched a leaf on the left dial so I would always know where to start.',
    'Four drops are etched into the vane. Through the telescope I can see two stars cut into its tail.',
    'A square peg fits the wind motor in the tower. Nan drew three bells. Small is high, middle is mid, big is low.',
    'The horn plays two phrases. High, low, mid. Then low, low, high. The panel has six spaces.',
    'M. VALE & FAMILY. Municipal rain service. Someone added a tiny brass fish under the word FAMILY.',
    'The return pipe was built after the flood. With it open, a second outlet carries water to the dry riverbed.',
    'One bottle says TOWN. The other says MARSH. A half turn feeds both outlets, if the return pipe works.',
  ];
  const endings = [
    [
      'The umbrella parade',
      'By evening, the town smells of wet stone. The bakery puts a bucket under the same leak it had when you were small. Far downriver, the old reeds still rattle.',
      'Open the town outlet.',
    ],
    [
      'The long way home',
      'The first fish arrives before the river does, flipping in a ribbon of water. You carry it in your hat until the marsh rises to meet you. The town waits another day.',
      'Find a way back to the river.',
    ],
    [
      'Two kinds of music',
      'Rain drums on the copper roofs. From the marsh, frogs answer in a different key. You put Nan’s nameplate back on the door, with room underneath for yours.',
      'Reconnect the two outlets.',
    ],
    [
      'The first drop',
      'A single drop lands on the paper fish. Ink runs across the empty page in Nan’s hand. “I knew you would look under the nameplate.” You leave the machine running gently and go downstairs to tell them.',
      'Bring the family fish to a shared rain.',
    ],
  ];
  const objects = ['Brass key', 'Shears', 'Tin cup', 'Lens', 'Square peg', 'Spanner', 'Paper fish'];
  const has = (a, i) => !!(a.bag & (1 << i)),
    knows = (a, i) => !!(a.journal & (1 << i)),
    flag = (a, i) => !!(a.flags & (1 << i));
  const limits = [0, 0, 0, 1, 2];
  function initial() {
    return {
      room: 0,
      bag: 0,
      journal: 0,
      flags: 0,
      dials: [0, 0, 0],
      song: '',
      valves: [2, 3, 1, 2],
      outlet: 0,
      end: -1,
    };
  }
  function accessible(a, i) {
    return Number.isInteger(i) && i >= 0 && i < 5 && (i < 2 || flag(a, limits[i]));
  }
  function action(old, key) {
    if (/^\d[a-d]$/.test(key) && +key[0] !== old.room)
      return { a: old, msg: 'Travel to the object first.', panel: '' };
    const a = { ...old, valves: [...old.valves], dials: [...old.dials] };
    let msg = '',
      panel = '';
    const note = (i) => {
      a.journal |= 1 << i;
      return notes[i];
    };
    const take = (i) => {
      a.bag |= 1 << i;
      return 'Found ' + objects[i].toLowerCase() + '. ';
    };
    const set = (i) => {
      a.flags |= 1 << i;
    };
    if (a.end >= 0) return { a, msg: endings[a.end][1], panel: 'end' };
    if (key[0] === 'r' && accessible(a, +key[1])) {
      a.room = +key[1];
      return { a, msg: 'Choose a numbered object to inspect.', panel };
    }
    switch (key) {
      case '0a':
        msg = (!has(a, 0) ? take(0) : '') + note(0);
        break;
      case '0b':
        msg = !has(a, 0)
          ? 'Locked. I remember Nan hanging the key under something we were never allowed to write on.'
          : !has(a, 1)
            ? take(1) + 'The old spring still works.'
            : 'The cupboard smells of oil and cut grass.';
        break;
      case '0c':
        msg = !has(a, 2)
          ? take(2) + 'The can is dry. A little water might loosen the dust on the stone basin.'
          : 'A line of rust shows how deep the last rain was.';
        break;
      case '0d':
        msg = 'Through the cracked pane I can see a greenhouse. The door slides easily.';
        break;
      case '1a':
        if (!has(a, 1)) msg = 'A curtain of vines hides the steps. The stems are too tough to tear.';
        else {
          set(0);
          msg = 'You clip a narrow passage. Light pours down the stairs from the weather loft.';
        }
        break;
      case '1b':
        msg = !has(a, 2)
          ? 'A lens glints under the grate. I need a small cup to float it up with the water left in the pipe.'
          : !has(a, 3)
            ? take(3) + 'A cup of water lifts a cork with a glass lens tucked inside.'
            : 'The cork bobs in the basin.';
        break;
      case '1c':
        msg = note(1);
        break;
      case '1d':
        msg = flag(a, 0) ? 'The steps lead to the loft.' : 'The steps disappear behind a wall of green.';
        break;
      case '2a':
        msg = has(a, 3)
          ? note(2)
          : 'The eyepiece is empty. A maker’s mark shows a cork floating in a bowl.';
        break;
      case '2b':
        msg =
          'A swallow turns in the wind. Four drops hang below its beak. There is something too small to read on the tail.';
        break;
      case '2c':
        if (flag(a, 1)) msg = note(3);
        else {
          msg = 'Turn the dials to the three numbers from Nan’s notes.';
          panel = 'lock';
        }
        break;
      case '2d':
        msg = flag(a, 1)
          ? 'The bell tower hatch is open.'
          : 'The bell rope ends inside the storm cabinet.';
        break;
      case '3a':
        if (flag(a, 2)) msg = 'The bells are still. The stairs to the reservoir stand open.';
        else if (!flag(a, 3))
          msg =
            'The middle clapper is missing. A square socket beneath the horn may power the mechanism.';
        else {
          panel = 'bells';
          msg = 'Play the tune from the horn. Each bell moves one pin.';
        }
        break;
      case '3b':
        if (!has(a, 4)) {
          msg = 'The motor needs its peg.';
          break;
        }
        set(3);
        msg = note(4);
        break;
      case '3c':
        if (!knows(a, 5)) msg = note(5);
        else if (!has(a, 5)) msg = 'Two rusted bolts hold the nameplate. I need a tool.';
        else
          msg = !has(a, 6)
            ? take(6) + 'The brass fish was a handle. Nan hid a folded paper fish behind the plate.'
            : 'The fish-shaped handle turns in the breeze.';
        break;
      case '3d':
        msg = flag(a, 2)
          ? 'A narrow stair winds up to a pair of enormous glass bottles.'
          : 'Six brass pins bar the door. Each has a little bell stamped into it.';
        break;
      case '4a':
        if (!knows(a, 6)) msg = note(6);
        else if (!has(a, 5)) msg = 'The pipe is jammed. I need a spanner.';
        else if (flag(a, 4)) msg = 'A cool mist rises from the return pipe.';
        else {
          panel = 'pipe';
          msg = 'Turn all four arrows up. The first valve drives the second, and so on.';
        }
        break;
      case '4b':
        msg = note(7);
        break;
      case '4c':
        if (!has(a, 5)) msg = take(5) + 'A spanner was wedged under the brass wheel.';
        else if (has(a, 6)) {
          set(5);
          msg = 'You slide the paper fish into the empty tray under the drip feed.';
        } else msg = 'The tray under the drip feed is shaped like a little fish.';
        break;
      case '4d':
        panel = 'wheel';
        msg = 'Choose where the water goes, then release it. You can rewind this decision.';
        break;
      case 'check':
        if (a.room !== 2 || flag(a, 1)) break;
        if (a.dials.join('') === '642') {
          set(1);
          msg = take(4) + note(3) + ' The tower hatch opens.';
        } else {
          panel = 'lock';
          msg = 'The lock holds. Check the order of the symbols and look closely at the vane.';
        }
        break;
      case 'release':
        if (a.room !== 4) break;
        if (a.outlet && !flag(a, 4)) {
          panel = 'wheel';
          msg = 'The return pipe is stuck. Check the rain engine for a tool.';
          break;
        }
        a.end = a.outlet === 2 && flag(a, 5) ? 3 : a.outlet;
        msg = endings[a.end][1];
        panel = 'end';
        break;
      default:
        if (/^v[0-3]$/.test(key) && a.room === 4 && has(a, 5) && knows(a, 6) && !flag(a, 4)) {
          const i = +key[1];
          a.valves[i] = (a.valves[i] + 1) % 4;
          if (i < 3) a.valves[i + 1] = (a.valves[i + 1] + 1) % 4;
          panel = 'pipe';
          msg = 'The gears turn together. Line up all four arrows.';
          if (a.valves.join('') === '0000') {
            set(4);
            panel = '';
            msg = 'The pipe opens with a cough of silver mist.';
          }
        } else if (/^d[0-2]$/.test(key) && a.room === 2 && !flag(a, 1)) {
          const i = +key[1];
          a.dials[i] = (a.dials[i] + 1) % 10;
          panel = 'lock';
          msg = 'The dials click into place.';
        } else if (/^m[0-2]$/.test(key) && a.room === 3 && flag(a, 3) && !flag(a, 2)) {
          panel = 'bells';
          a.song += key[1];
          msg = 'The next pin rises.';
          if (a.song === '201002') {
            set(2);
            panel = '';
            msg = 'Six pins slide back. Above you, water surges behind glass. The reservoir is open.';
          } else if (a.song.length === 6) {
            a.song = '';
            msg = 'The pins drop back. Listen to the two phrases again.';
          }
        } else if (key === 'erase' && a.room === 3) {
          a.song = '';
          panel = 'bells';
          msg = 'The pins reset.';
        } else if (/^o[0-2]$/.test(key) && a.room === 4) {
          a.outlet = +key[1];
          panel = 'wheel';
          msg = [
            'The arrow points to town.',
            'The arrow points to the marsh.',
            'The arrow rests between the two outlets.',
          ][a.outlet];
        }
    }
    return { a, msg, panel };
  }
  const fixtures = [
    [
      [122, 249],
      [302, 174],
      [426, 303],
      [562, 181],
    ],
    [
      [93, 194],
      [257, 304],
      [401, 241],
      [548, 186],
    ],
    [
      [122, 214],
      [263, 125],
      [412, 247],
      [565, 201],
    ],
    [
      [118, 187],
      [281, 235],
      [402, 245],
      [550, 254],
    ],
    [
      [125, 283],
      [226, 205],
      [348, 296],
      [553, 210],
    ],
  ];
  const tunes = ['Low', 'Mid', 'High'],
    outlets = ['Town', 'Marsh', 'Both'];
  function attic(u) {
    const { s, stage, el, keys, canvas, metrics, score, say, guide, button, hotkeys } = u;
    const { rect, dot, text, line, c, point } = canvas(
      'Explore the house. Tap the four numbered objects or use the named controls.',
      640,
      366,
    );
    const scene = el('div', stage),
      actions = el('div', stage),
      pack = el('div', stage),
      journal = el('div', stage);
    for (const [i, node] of [scene, actions, pack, journal].entries())
      Object.assign(node.style, {
        padding: i === 1 ? '8px' : '10px 16px',
        fontSize: i === 2 ? '13px' : '15px',
        lineHeight: '1.5',
        maxWidth: '720px',
        margin: 'auto',
        textAlign: 'center',
        color: i === 2 ? '#9be7d2' : '#ffe9c4',
        background: i === 0 ? '#372b40' : '#19182a',
      });
    Object.assign(actions.style, {
      display: 'flex',
      justifyContent: 'center',
      gap: '5px',
      flexWrap: 'wrap',
    });
    const travel = rooms.map((n, i) =>
      button(
        n.replace(/^The (.)/, (_, c) => c.toUpperCase()),
        () => visit(i),
      ),
    );
    const read = button('Journal', book),
      rewind = button('Rewind', restore),
      restart = button('New story', reset);
    let a = s.story,
      panel = '',
      msg = '',
      reading = false,
      ask = false;
    const cream = '#fff3d0',
      gold = '#ffc25c',
      sea = '#78e4d1',
      ink = '#19182a';
    function book() {
      reading = !reading;
      ask = false;
      display();
    }
    function reset() {
      if (!ask) {
        ask = true;
        display();
        return;
      }
      s.story = a = initial();
      panel = '';
      reading = false;
      ask = false;
      msg = 'You turn the key in the garden gate.';
      display();
    }
    function restore() {
      if (a.end < 0) return;
      a.end = -1;
      a.flags &= ~32;
      a.outlet = 0;
      panel = '';
      ask = false;
      msg = has(a, 6)
        ? 'Back before the rain. The fish is in your bag again.'
        : 'Back before the rain. You can still explore the house.';
      display();
    }
    function act(key) {
      if (a.end >= 0) return;
      const result = action(a, key);
      s.story = a = result.a;
      panel = result.panel;
      msg = key.startsWith('r') && key !== 'release' ? '' : result.msg;
      ask = false;
      if (a.end >= 0) s.endings |= 1 << a.end;
      display(1);
    }
    function visit(i) {
      if (accessible(a, i) && a.end < 0) act('r' + i);
    }
    function inspect(i) {
      act(a.room + 'abcd'[i]);
    }
    function pick(i) {
      if (panel === 'lock') {
        if (i < 3) act('d' + i);
        else act('check');
      } else if (panel === 'bells') {
        if (i < 3) act('m' + i);
        else act('erase');
      } else if (panel === 'wheel') {
        if (i < 3) act('o' + i);
        else act('release');
      } else if (panel === 'pipe') act('v' + i);
      else inspect(i);
    }
    function close() {
      panel = '';
      msg = '';
      ask = false;
      reading = false;
      display();
    }
    function display(actionCount = 0) {
      const count = (n) => n.toString(2).replaceAll('0', '').length;
      metrics(
        ['Room', a.room + 1 + '/5'],
        ['Clues', count(a.journal) + '/8'],
        ['Items', count(a.bag)],
        ['Endings', count(s.endings) + '/4'],
      );
      const done = a.end >= 0;
      scene.textContent = done
        ? endings[a.end][1]
        : msg ||
          [
            'It has been forty days since the last rain. Nan left you the keys to the town’s weather house. Where did she hide the sky?',
            'It smells of green tomatoes. A trail of copper pipes runs from the basin to the roof.',
            'The brass swallow on the vane squeaks in the breeze. Three dials guard the cabinet.',
            'Below the bells a small horn points at Nan’s chair. The steps above it lead to the reservoir.',
            'The reservoir hums. Two bottles catch the moonlight. The pipes are hot to the touch.',
          ][a.room];
      actions.replaceChildren();
      if (!done) {
        const labels =
          panel === 'lock'
            ? ['Leaf ' + a.dials[0], 'Drop ' + a.dials[1], 'Star ' + a.dials[2], 'Unlock']
            : panel === 'bells'
              ? [...tunes, 'Reset tune']
              : panel === 'pipe'
                ? a.valves.map((v, i) => 'Valve ' + (i + 1) + ' ' + '↑→↓←'[v])
                : panel === 'wheel'
                  ? [...outlets, 'Release']
                  : visits[a.room];
        labels.forEach((label, i) => {
          const b = button(i + 1 + ' · ' + label, () => pick(i), actions);
          if (panel === 'wheel' && i === a.outlet) b.setAttribute('aria-pressed', 'true');
        });
        if (panel) button('Back to room', close, actions);
      }
      travel.forEach((b, i) => {
        b.disabled = done || !accessible(a, i);
        b.setAttribute('aria-pressed', i === a.room);
      });
      rewind.hidden = !done;
      read.textContent = reading ? 'Close journal' : 'Journal';
      restart.textContent = ask ? 'Confirm new story' : 'New story';
      pack.textContent = 'Bag · ' + (objects.filter((_, i) => has(a, i)).join(' · ') || 'Empty');
      journal.hidden = !reading;
      journal.replaceChildren();
      if (reading) {
        for (let i = 0; i < 8; i++)
          if (knows(a, i)) {
            el('strong', journal, letters[i]);
            const p = el('p', journal, notes[i]);
            p.style.margin = '4px 0 14px';
          }
        for (let j = 0; j < 4; j++)
          el('div', journal, s.endings & (1 << j) ? '★ ' + endings[j][0] : '◇ ' + endings[j][2]);
      }
      say(
        ask
          ? 'Confirm to clear this story and keep discovered endings. Press Escape to cancel.'
          : done
            ? 'Rewind to make a different choice. Your endings stay in the journal.'
            : panel === 'bells'
              ? 'Pins · ' + ([...a.song].map((n) => tunes[n]).join(' / ') || 'Play six notes')
              : panel === 'pipe'
                ? 'Each turn also rotates the next valve down the pipe. The last valve turns alone.'
                : panel === 'lock'
                  ? 'Each press advances one digit. Check Journal for clues.'
                  : panel === 'wheel'
                    ? 'Selected outlet · ' + outlets[a.outlet]
                    : 'Inspect objects above. Change rooms below. The journal keeps your clues.',
      );
      score(count(s.endings), actionCount);
      draw();
    }
    function box(x, y, w, h, col) {
      rect(x - 4, y - 4, w + 8, h + 8, ink);
      rect(x, y, w, h, col);
    }
    function plant(x, y) {
      rect(x - 18, y - 32, 36, 30, '#c87553');
      rect(x - 23, y - 36, 46, 9, '#eda369');
      for (let i = -2; i <= 2; i++) {
        line(x, y - 36, x + i * 13, y - 86 + Math.abs(i) * 9, '#52967e', 5);
        dot(x + i * 13, y - 86 + Math.abs(i) * 9, 12, i % 2 ? '#85bc74' : '#448e73');
      }
    }
    function draw() {
      const room = a.room;
      rect(0, 0, 640, 366, ['#61404a', '#275451', '#302844', '#5d3a49', '#324360'][room]);
      for (let x = 0; x < 640; x += 32) rect(x, 30, 3, 300, '#00000017');
      rect(0, 307, 640, 59, '#473042');
      for (let y = 312; y < 366; y += 17) rect(0, y, 640, 3, '#b57a573f');
      const windowX = [88, 312, 152, 305, 435][room];
      box(windowX - 61, 62, 122, 144, '#263252');
      dot(windowX + 19, 108, 28, '#ffe2a1');
      for (let j = 0; j < 9; j++)
        rect(windowX - 59 + j * 13, 170 - ((j * j) % 26), 13, 36 + ((j * j) % 26), '#496076');
      rect(windowX - 4, 61, 8, 145, ink);
      rect(windowX - 60, 133, 120, 6, ink);
      if (room === 0) {
        box(32, 253, 179, 29, '#bc7950');
        for (const x of [41, 185]) rect(x, 280, 13, 50, ink);
        rect(61, 235, 102, 16, cream);
        line(78, 235, 112, 214, ink, 5);
        box(242, 88, 119, 216, '#995440');
        rect(299, 89, 5, 212, ink);
        dot(285, 203, 6, gold);
        dot(318, 203, 6, gold);
        rect(397, 272, 62, 56, '#84bfb3');
        line(449, 301, 488, 261, sea, 10);
        box(506, 70, 108, 234, '#426279');
        for (let j = 0; j < 3; j++) rect(520, 84 + j * 64, 79, 49, '#7aa4a6');
        dot(594, 218, 6, gold);
      } else if (room === 1) {
        for (let j = 0; j < 5; j++) {
          plant(51 + j * 89, 320);
          if (!flag(a, 0))
            for (let k = 0; k < 7; k++)
              dot(50 + j * 22 + 9 * Math.sin(k), 48 + k * 27, 18, k % 2 ? '#37725e' : '#77a755');
        }
        box(198, 270, 119, 47, '#687782');
        rect(203, 267, 108, 8, sea);
        for (let j = 0; j < 6; j++) dot(370 + (j % 3) * 25, 152 + Math.floor(j / 3) * 41, 15, '#94c571');
        rect(365, 212, 73, 22, cream);
        for (let j = 0; j < 8; j++) rect(487 + j * 9, 295 - j * 31, 112 - j * 8, 22, '#bd8156');
      } else if (room === 2) {
        line(118, 205, 65, 314, ink, 9);
        line(118, 205, 180, 314, ink, 9);
        line(63, 233, 211, 146, ink, 37);
        line(63, 233, 211, 146, gold, 26);
        dot(207, 148, 17, has(a, 3) ? sea : ink);
        line(274, 111, 274, 294, gold, 6);
        line(234, 106, 313, 106, cream, 7);
        dot(311, 106, 9, gold);
        box(336, 147, 146, 152, '#a15c46');
        a.dials.forEach((n, j) => {
          dot(366 + j * 43, 201, 19, ink);
          text(n, 366 + j * 43, 201, 23, gold);
        });
        line(565, 42, 565, 289, gold, 5);
        dot(565, 283, 14, '#da7544');
      } else if (room === 3) {
        for (let j = 0; j < 3; j++) {
          const x = 50 + j * 67;
          line(x, 45, x, 144, ink, 6);
          dot(x, 144, 30 - j * 4, gold);
          rect(x - 30 + j * 4, 145, 60 - j * 8, 35, gold);
          rect(x - 34 + j * 4, 178, 68 - j * 8, 9, cream);
          dot(x, 192, 7, ink);
        }
        box(229, 248, 109, 57, '#90624b');
        line(283, 245, 251, 209, gold, 26);
        dot(241, 203, 26, ink);
        dot(241, 203, 20, '#cb9051');
        box(360, 206, 100, 93, gold);
        text('VALE', 410, 231, 20, ink);
        dot(406, 268, 10, ink);
        for (let j = 0; j < 9; j++) rect(500 + 29 * Math.sin(j * 0.7), 305 - 29 * j, 102, 15, '#bc866b');
      } else {
        for (let j = 0; j < 4; j++) {
          if (!j) rect(75, 67, 20, 230, '#b6784c');
          dot(85, 88 + 59 * j, 22, ink);
          text('↑→↓←'[a.valves[j]], 85, 88 + 59 * j, 26, cream);
        }
        for (let j = 0; j < 2; j++) {
          const x = 155 + j * 78;
          box(x, 129, 59, 165, '#548db1');
          rect(x + 14, 93, 31, 46, '#548db1');
          rect(x + 10, 86, 40, 14, gold);
          rect(x + 6, 158, 6, 107, sea);
        }
        box(342, 228, 117, 77, '#937356');
        rect(369, 251, 65, 33, ink);
        if (flag(a, 5)) text('><>', 399, 265, 21, cream);
        dot(551, 188, 65, ink);
        dot(551, 188, 56, '#ba6041');
        dot(551, 188, 41, ink);
        const ang = (a.outlet === 2 ? 0 : a.outlet === 1 ? 1 : -1) * 0.9;
        line(551, 188, 551 + 51 * Math.sin(ang), 188 - 51 * Math.cos(ang), gold, 10);
        dot(551, 188, 12, cream);
      }
      rect(0, 0, 640, 43, ink);
      text(rooms[room].toUpperCase(), 320, 22, 23, cream);
      if (a.end >= 0) {
        for (let j = 0; j < 112; j++) {
          const x = (j * 73) % 640,
            y = ((j * j * 17) % 319) + 44;
          line(x, y, x - 5, y + 13, '#91d8ff91', 3);
        }
        rect(0, 143, 640, 83, '#171728ea');
        text(endings[a.end][0], 320, 185, 29, cream);
      } else
        fixtures[room].forEach(([x, y], i) => {
          dot(x, y, 21, ink);
          dot(x, y, 16, gold);
          text(i + 1, x, y, 21, ink);
        });
    }
    c.onpointerdown = (e) => {
      if (a.end >= 0) return;
      const [x, y] = point(e),
        i = fixtures[a.room].findIndex(([u, v]) => Math.hypot(x - u, y - v) < 56);
      if (a.room === 4 && panel === 'pipe' && Math.abs(x - 85) < 29 && y >= 60 && y < 295) {
        pick(Math.round((y - 88) / 59));
        return;
      }
      if (i >= 0) inspect(i);
    };
    hotkeys({
      1: () => pick(0),
      2: () => pick(1),
      3: () => pick(2),
      4: () => pick(3),
      Escape: close,
      j: book,
      r: restore,
      ArrowRight: () => visit(a.room + 1),
      ArrowLeft: () => visit(a.room - 1),
    });
    guide(
      'Inspect a numbered object or use 1–4. Those keys operate an open puzzle too. Escape closes it. Use room buttons or ← → to travel. Items work automatically. J opens the journal. Keep exploring after a discovery. Some objects change when you return with new tools. R rewinds an ending. New story preserves your endings.',
    );
    display();
  }
  if (typeof module !== 'undefined')
    module.exports = { attic, initial, action, accessible, rooms, endings };
  else root.Cabinets.games.attic = attic;
})(globalThis);
