(function (root) {
  'use strict';
  const cases = [
    [
      'The silver button',
      'A single button has vanished from the mayor’s coat. The culprit hid it under a nest.',
      'A magpie tailor sews it back on with a strand of gold.',
    ],
    [
      'Cold breakfast',
      'A whole stack of toast disappeared before the kettle boiled.',
      'All that remains is a trail of crumbs and one apologetic note.',
    ],
    [
      'The broken reed',
      'Someone has taken the reed from the bandleader’s clarinet.',
      'The culprit gives a remarkably good solo on a borrowed oboe.',
    ],
    [
      'Six blue eggs',
      'An artist swapped six painted eggs for six painted stones.',
      'A small exhibition opens in the square. Nobody can tell the difference.',
    ],
    [
      'Loose change',
      'The ferryman’s coin box jingles with acorns. Where are the coins?',
      'The missing fare pays for a bridge made of twigs.',
    ],
    [
      'Ink storm',
      'Somebody left the printing press running all night.',
      'The city wakes up to a thousand copies of a very short poem.',
    ],
    [
      'The sundial',
      'The shadow on the courthouse lawn points the wrong way.',
      'The culprit turns the dial back. Lunch is officially over.',
    ],
    [
      'A stolen star',
      'The brass star is missing from the observatory roof.',
      'A nest full of chicks has been using it as a night light.',
    ],
    [
      'The empty frame',
      'The gallery’s favorite portrait flew away during a blackout.',
      'The artist agrees to repaint the entire flock from memory.',
    ],
    [
      'Paper crown',
      'A paper replica sits on the throne. The real crown is missing.',
      'A young crow returns the crown, now lined with moss.',
    ],
    [
      'Night train',
      'The conductor’s whistle vanished between two tunnels.',
      'The whistle turns up in a tea tin beside the tracks.',
    ],
    [
      'Last bell',
      'The courtroom bell is gone. There can be no adjournment until it rings.',
      'The bell rings once. Twelve black feathers drift down onto your desk.',
    ],
  ];
  const birds = ['Pip', 'Ash', 'Dot', 'Rye', 'Kit'];

  const answers = [5, 6, 11, 6, 17, 32, 34, 13, 66, 82, 90, 144];
  const opener = [0, 5, 22, 3, 12, 24, 33, 61, 37, 14, 48, 74];
  // Questions test membership in a set of suspects. The role of each speaker
  // stays fixed throughout a case. Alternating birds tell the truth first.
  function trial(page) {
    const n = page < 2 ? 3 : page < 6 ? 4 : 5;
    const cast = birds.slice(0, n);
    const masks = [];
    for (let i = 0; i < n; i++) masks.push(1 << i);
    if (page >= 2) for (let i = 0; i < n; i++) masks.push((1 << i) | (1 << ((i + 1) % n)));
    if (page >= 7) for (let i = 0; i < n; i++) masks.push((1 << i) | (1 << ((i + 2) % n)));
    const types =
      page < 3
        ? [1]
        : page < 5
          ? [1, 1]
          : page === 5
            ? [1, 2]
            : page < 8
              ? [1, 1]
              : page < 10
                ? [1, 2]
                : [1, 1, 2];
    const worlds = [];
    function assign(a, left) {
      if (a.length === n) {
        if (!left.length)
          for (let culprit = 0; culprit < n; culprit++) worlds.push({ cast: a, culprit });
        return;
      }
      if (n - a.length > left.length) assign([...a, 0], left);
      for (const v of new Set(left)) {
        const copy = left.slice();
        copy.splice(copy.indexOf(v), 1);
        assign([...a, v], copy);
      }
    }
    assign([], types);
    const [name, caseText, ending] = cases[page];
    return {
      page,
      n,
      cast,
      masks,
      types,
      worlds,
      name,
      caseText,
      ending,
      answer: worlds[answers[page]],
    };
  }
  function reply(p, world, q, prior) {
    const who = q % p.n,
      mask = p.masks[Math.floor(q / p.n)],
      type = world.cast[who];
    const lies = type === 1 || (type === 2 && prior.filter((x) => x % p.n === who).length % 2);
    return !!(mask & (1 << world.culprit)) !== !!lies;
  }
  function question(p, q) {
    const list = p.cast.filter((_, i) => p.masks[Math.floor(q / p.n)] & (1 << i));
    return p.cast[q % p.n] + ' · Was it ' + list.join(' or ') + '?';
  }
  function replay(p, log) {
    const history = [],
      prior = [];
    let left = p.worlds;
    for (const c of String.fromCharCode(opener[p.page] + 33) + log) {
      const q = c.charCodeAt(0) - 33;
      if (
        q < 0 ||
        q >= p.n * p.masks.length ||
        (!p.types.includes(2) && prior.includes(q)) ||
        left.length === 1
      )
        break;
      const yes = reply(p, p.answer, q, prior);
      left = left.filter((w) => reply(p, w, q, prior) === yes);
      history.push({ q, yes, left: left.length });
      prior.push(q);
    }
    return { left, history, prior };
  }
  function advise(p, { left, prior }) {
    let best = null;
    for (let q = 0; q < p.n * p.masks.length; q++) {
      if (!p.types.includes(2) && prior.includes(q)) continue;
      const yes = left.filter((w) => reply(p, w, q, prior)).length;
      const cut = Math.min(yes, left.length - yes);
      if (!best || cut > best.cut) best = { q, cut, yes };
    }
    if (!best?.cut && left.length > 1 && p.types.includes(2)) {
      // The alternating witness can currently sound like an honest bird or a liar.
      // Advance just that witness by one answer to distinguish the next response.
      for (let i = 0; i < p.n; i++)
        if (left.some((w) => w.cast[i] === 2) && left.some((w) => w.cast[i] !== 2))
          return { q: i, cut: 0, setup: true };
    }
    return best;
  }
  function check(p, r, roles, culprit) {
    if (
      roles.filter((v) => v === 1).length !== p.types.filter((v) => v === 1).length ||
      roles.filter((v) => v === 2).length !== p.types.filter((v) => v === 2).length
    )
      return { msg: 'Your witness roles must match the headcount above.' };
    const candidate = { cast: roles, culprit };
    const j = r.history.findIndex(
      ({ q, yes }, i) => reply(p, candidate, q, r.prior.slice(0, i)) !== yes,
    );
    if (j !== -1) return { j, msg: 'That conflicts with answer ' + (j + 1) + '. Check the transcript.' };
    if (r.left.length > 1)
      return {
        msg:
          'This fits, but ' +
          r.left.length +
          ' theories still match. Ask another question to rule out the others.',
      };
    return { won: true };
  }
  const targets = [3, 3, 3, 4, 4, 4, 5, 5, 7, 6, 6, 6];
  function rook(u) {
    const { s, canvas, button, stage, el, score, metrics, say, guide, hotkeys } = u;
    const { point, c, text, rect, line, dot, bg } = canvas(
      'Rook Court. Select a crow to question. In verdict mode tap a crow to change its role.',
      680,
      219,
    );
    const ink = '#171529',
      paper = '#fff0c7',
      gold = '#ffce73',
      mint = '#91f4bb',
      red = '#ff958e',
      lilac = '#b99bff';
    const head = el('div', stage),
      notes = el('div', stage),
      actions = el('div', stage);
    Object.assign(head.style, {
      background: '#3c3148',
      textAlign: 'center',
      fontSize: '14px',
      color: paper,
      padding: '6px',
    });
    Object.assign(notes.style, {
      maxWidth: '680px',
      margin: 'auto',
      padding: '6px 10px',
      font: '14px/1.5 monospace',
      background: '#241f36',
      color: paper,
    });
    Object.assign(actions.style, {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '6px',
      marginTop: '8px',
    });
    let p,
      r,
      who = 0,
      mask = 0,
      offset = 0,
      verdict = false,
      confirm = false,
      flag = -1;
    const page = () => s.page,
      log = () => s.logs[page()],
      done = () => !!s.closed[page()],
      draft = () => s.notes[page()].split('').map(Number);
    const culprit = () => draft()[5],
      rolesNow = () => draft().slice(0, p.n),
      q = () => p.n * mask + who;
    const cycle = button('Witness ›', nextBird, actions),
      left = button('‹', () => topic(-1), actions),
      main = button('Ask', submit, actions, 'primary'),
      right = button('›', () => topic(1), actions);
    const switcher = button('Verdict', switchMode),
      undo = button('Undo', back),
      hint = button('Lead', hintQuestion),
      older = button('Older', () => scroll(-3)),
      newer = button('Newer', () => scroll(3)),
      reset = button('Retry', retry),
      prev = button('‹ Case', () => pageBy(-1)),
      next = button('Case ›', () => pageBy(1));
    function load() {
      p = trial(page());
      if (culprit() >= p.n) s.notes[page()] = s.notes[page()].slice(0, 5) + '0';
      who = 1;
      mask = 0;
      flag = -1;
      verdict = false;
      restore();
    }
    function restore() {
      r = replay(p, log());
      s.logs[page()] = log().slice(0, r.history.length - 1);
      if (done() && (!check(p, r, rolesNow(), culprit()).won || culprit() >= p.n)) s.closed[page()] = 0;
      offset = Math.max(0, r.history.length - 3);
      update();
    }
    function pageBy(n) {
      if (cases[page() + n]) {
        s.page += n;
        load();
      }
    }
    function back() {
      if (!log()) return;
      s.closed[page()] = 0;
      verdict = false;
      flag = -1;
      const last = r.prior.at(-1);
      who = last % p.n;
      mask = Math.floor(last / p.n);
      s.logs[page()] = log().slice(0, -1);
      restore();
    }
    function retry() {
      if (!log()) return;
      if (!done() && !confirm) {
        update('Retry again to restart this case. Your record stays.', 0, true);
        return;
      }
      s.logs[page()] = '';
      s.notes[page()] = '000000';
      s.closed[page()] = 0;
      load();
    }
    function scroll(n) {
      offset = Math.max(0, Math.min(r.history.length - 3, offset + n));
      update();
    }
    function switchMode() {
      if (done()) return;
      verdict = !verdict;
      flag = -1;
      update();
    }
    function select(i) {
      if (i >= p.n || i < 0 || done()) return;
      who = i;
      if (verdict) {
        const d = draft();
        d[i] = (d[i] + 1) % (p.types.includes(2) ? 3 : 2);
        s.notes[page()] = d.join('');
        flag = -1;
      }
      update();
    }
    function nextBird() {
      select(verdict ? who : (who + 1) % p.n);
    }
    function topic(n) {
      if (done()) return;
      if (verdict) {
        const d = draft();
        d[5] = (culprit() + p.n + n) % p.n;
        s.notes[page()] = d.join('');
        flag = -1;
      } else mask = (mask + p.masks.length + n) % p.masks.length;
      update();
    }
    function hintQuestion() {
      if (done()) return;
      if (r.left.length === 1) {
        verdict = true;
        update('One theory fits. Choose the culprit with the arrows. Tap each bird to set its role.');
        return;
      }
      verdict = false;
      const h = advise(p, r);
      who = h.q % p.n;
      mask = Math.floor(h.q / p.n);
      update(
        h.setup
          ? 'Question this bird now and again next turn to test for alternation.'
          : 'This question rules out at least ' + h.cut + ' theories. Press Ask to put it on record.',
      );
    }
    function submit() {
      if (done()) return;
      if (verdict) {
        const result = check(p, r, rolesNow(), culprit());
        if (!result.won) {
          flag = result.j ?? -1;
          if (flag >= 0) offset = Math.min(flag, Math.max(0, r.history.length - 3));
          update(result.msg);
          return;
        }
        s.closed[page()] = 1;
        s.best[page()] = Math.min(s.best[page()] || 25, log().length);
        update('', 1);
        return;
      }
      if (r.left.length === 1) {
        verdict = true;
        update();
        return;
      }
      if (log().length >= 24) {
        update('The court has room for 24 questions. Undo one or retry.');
        return;
      }
      if (!p.types.includes(2) && r.prior.includes(q())) {
        update('Already asked. Choose another topic or witness.');
        return;
      }
      flag = -1;
      s.logs[page()] += String.fromCharCode(q() + 33);
      restore();
      if (r.left.length === 1)
        update('Only one theory fits. Open Verdict to name the culprit and set the roles.', 1);
      else update('', 1);
    }
    function update(msg = '', action = 0, ask = false) {
      confirm = ask;
      const closed = done(),
        unique = r.left.length === 1;
      metrics(
        ['Case', page() + 1 + '/12'],
        ['Theories', r.left.length],
        ['Asked', log().length + '/24'],
        ['Gold', targets[page()]],
      );
      head.textContent = closed
        ? (log().length <= targets[page()] ? 'Gold verdict! ' : 'Case closed. ') + p.ending
        : p.caseText;
      notes.replaceChildren();
      for (const [i, v] of r.history.entries()) {
        if (i < offset || i >= offset + 3) continue;
        const row = el('div', notes, i + 1 + '. ' + question(p, v.q) + ' ' + (v.yes ? 'YES' : 'NO'));
        row.style.color = i === flag ? red : i === r.history.length - 1 ? gold : paper;
      }
      cycle.hidden = left.hidden = right.hidden = main.hidden = closed;
      cycle.textContent = verdict ? 'Change ' + p.cast[who] : 'Witness ›';
      main.textContent = verdict ? 'File verdict' : unique ? 'Open verdict' : 'Ask';
      switcher.disabled = closed;
      switcher.textContent = verdict ? 'Question' : 'Verdict';
      undo.disabled = reset.disabled = !log();
      reset.textContent = ask ? 'Confirm retry' : 'Retry';
      hint.disabled = closed;
      older.disabled = !offset;
      newer.disabled = offset + 3 >= r.history.length;
      prev.disabled = !page();
      next.disabled = page() === 11;
      next.className = closed ? 'primary' : '';
      say(
        msg ||
          (closed
            ? 'Best ' + s.best[page()] + ' questions. The opening statement is free.'
            : verdict
              ? 'Tap each crow to cycle its role. Use ‹ and › to name the culprit, then file your verdict.'
              : unique
                ? 'One theory left! Name the culprit and set the roles under Verdict.'
                : !log()
                  ? 'The opening answer is free. Pick a bird and use ‹ and › to choose a question.'
                  : p.types.includes(2)
                    ? 'The alternating bird answers honestly first, then lies, then tells the truth again.'
                    : 'An honest crow tells the truth. A liar reverses every answer. The culprit can be either.'),
      );
      score(s.best.filter(Boolean).length, action);
      draw();
    }
    function draw() {
      bg(ink);
      rect(0, 0, 680, 44, '#3d314c');
      text(p.name.toUpperCase(), 14, 23, 21, paper, 'left');
      text(
        p.types.filter((v) => v === 1).length +
          ' LIAR' +
          (p.types.filter((v) => v === 1).length === 1 ? '' : 'S') +
          (p.types.includes(2) ? ' · 1 FLIPS' : ''),
        665,
        23,
        20,
        gold,
        'right',
      );
      const theory = rolesNow(),
        w = 680 / p.n;
      for (let i = 0; i < p.n; i++) {
        const x = w * (i + 0.5),
          col = [gold, mint, lilac, red, '#94cfff'][i];
        if (done() || verdict) {
          if (i === culprit()) rect(x - w / 2 + 5, 48, w - 10, 119, '#664350');
        } else if (who === i) rect(x - w / 2 + 5, 48, w - 10, 119, '#494264');
        dot(x, 101, 29, '#343449');
        dot(x - 3, 84, 23, '#545373');
        dot(x + 10, 83, 19, '#27253f');
        line(x - 22, 95, x - 33, 120, '#525477', 11);
        rect(x - 19, 102, 39, 7, col);
        for (let j = 0; j < 10; j++) rect(x + 19, 83 + j, 22 - 2 * j, 2, gold);
        dot(x + 14, 77, 6, paper);
        dot(x + 16, 77, 3, ink);
        if (i === 1) rect(x - 26, 61, 50, 6, col);
        if (i === 2) dot(x - 14, 65, 7, col);
        if (i === 3) {
          rect(x - 18, 54, 33, 14, col);
          rect(x - 25, 65, 50, 6, col);
        }
        if (i === 4) line(x - 22, 53, x, 69, col, 6);
        text(i + 1 + ' ' + p.cast[i], x, 135, 24, col);
        text(
          verdict || done()
            ? ['Honest', 'Liar', 'Flips'][theory[i]]
            : r.prior.filter((v) => v % p.n === i).length + ' asked',
          x,
          160,
          22,
          paper,
        );
      }
      rect(0, 173, 680, 46, '#352b4a');
      text(done() || verdict ? 'Culprit · ' + p.cast[culprit()] : question(p, q()), 340, 196, 25, gold);
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 44 && y < 171) select(Math.floor((x * p.n) / 680));
    };
    hotkeys({
      ...Object.fromEntries(birds.map((_, i) => [i + 1, () => select(i)])),
      ArrowLeft: () => topic(-1),
      ArrowRight: () => topic(1),
      x: submit,
      v: switchMode,
      z: back,
      h: hintQuestion,
      r: retry,
      b: () => pageBy(-1),
      n: () => pageBy(1),
      ArrowUp: () => scroll(-3),
      ArrowDown: () => scroll(3),
    });
    guide(
      'Prove who did it and identify every role. The headcount lists liars and any alternating bird. The rest are honest. A liar always reverses the truth. Flips starts honest and alternates on its own answers, including the opening statement. Each question asks if the culprit is one of the names. Select a bird with 1–5, arrows choose the topic, X asks. V opens Verdict. Tap birds to set roles, arrows name the culprit, X files. H suggests a question. Z undoes. B and N switch cases.',
    );
    load();
  }
  if (typeof module !== 'undefined')
    module.exports = { rook, trial, check, reply, replay, advise, question, targets };
  else root.Cabinets.games.rook = rook;
})(globalThis);
