(function (root) {
  'use strict';
  const lanes = ['Cache', 'Core', 'Port'];
  const orders = [
    ['Deploy', 2, 'Add three units. Switch fronts or orders before deploying here again.'],
    ['Advance', 1, 'Strike first. Trade units, then spend two survivors to take a sector.'],
    ['Barrage', 3, 'Remove four enemy units on this front.'],
    ['Flank', 2, 'Pull two units from a neighboring front. Gain three here.'],
    ['Charge', 0, 'Bank two extra power for your next turn.'],
  ];
  function start() {
    return {
      turn: 0,
      power: [5, 5],
      units: [
        [2, 3, 2],
        [2, 3, 2],
      ],
      front: [0, 0, 0],
      hp: [7, 7],
      last: 'Select a lane and issue an order.',
      winner: null,
    };
  }
  function outcome(a, p) {
    const sign = p === 0 ? 1 : -1;
    return (
      100 * (a.hp[p] - a.hp[1 - p]) +
      a.front.reduce((v, x) => v + sign * x * 8, 0) +
      a.units[p].reduce((v, x, i) => v + x - a.units[1 - p][i], 0)
    );
  }
  // A single order is atomic. Neither a stale tab nor an invalid move can consume the turn.
  function order(a, p, lane, id) {
    if (
      a.winner !== null ||
      p !== a.turn % 2 ||
      !Number.isInteger(lane) ||
      lane < 0 ||
      lane > 2 ||
      !Number.isInteger(id) ||
      !orders[id]
    )
      return null;
    const [name, cost] = orders[id],
      q = 1 - p;
    if (cost > a.power[p]) return null;
    if (id === 0 && a.previous?.[p] === lane) return null;
    const b = {
      ...a,
      previous: (a.previous || [-1, -1]).slice(),
      units: a.units.map((v) => v.slice()),
      front: a.front.slice(),
      hp: a.hp.slice(),
      power: a.power.slice(),
    };
    const own = b.units[p],
      enemy = b.units[q],
      sign = p ? -1 : 1;
    b.previous[p] = id === 0 ? lane : -1;
    let result = '';
    if (id === 0) {
      if (own[lane] >= 9) return null;
      own[lane] = Math.min(9, own[lane] + 3);
      result = 'reinforced';
    }
    if (id === 1) {
      if (own[lane] < 2) return null;
      if (enemy[lane] > 0) {
        const bonus = 1 + Math.floor(a.turn / 16);
        const hits = Math.min(own[lane], Math.max(0, enemy[lane] - bonus));
        own[lane] -= hits;
        enemy[lane] = Math.max(0, enemy[lane] - hits - bonus);
        result = 'defences weakened';
      }
      if (own[lane] >= 2) {
        own[lane] -= 2;
        b.front[lane] += sign;
        result = 'sector captured';
        if (Math.abs(b.front[lane]) === 3) {
          b.hp[q] = Math.max(0, b.hp[q] - (lane === 1 ? 4 : 3));
          b.front[lane] = 0;
          own[lane] = 1;
          enemy[lane] = 2;
          result = 'base hit!';
        }
      }
    }
    if (id === 2) {
      if (!enemy[lane]) return null;
      enemy[lane] = Math.max(0, enemy[lane] - 4);
      result = 'defence hit';
    }
    if (id === 3) {
      const source = [0, 1, 2]
        .filter((i) => Math.abs(lane - i) === 1)
        .sort((i, j) => own[j] - own[i])[0];
      if (own[source] < 2 || own[lane] > 6) return null;
      own[source] -= 2;
      own[lane] += 3;
      result = 'from ' + lanes[source];
    }
    if (id === 4) {
      b.power[p] = Math.min(9, b.power[p] + 2);
      result = '+2 power';
    }
    b.power[p] -= cost;
    b.turn++;
    const supply = b.front.filter((x) => x * sign < 0).length;
    b.power[q] = Math.min(9, b.power[q] + 2 + (supply >= 2 ? 1 : 0));
    b.last =
      (p ? 'Rose' : 'Mint') + ' · ' + name + (id === 4 ? '' : ' / ' + lanes[lane]) + ' · ' + result;
    // Overextended supply lines leave the base exposed every six rounds.
    if (b.turn % 12 === 0 && b.hp[q]) {
      const balance = b.front.reduce((v, x) => v + x, 0);
      if (balance) {
        const side = balance > 0 ? 1 : 0;
        b.hp[side] = Math.max(0, b.hp[side] - 1);
        b.last += ' · Siege −1 ' + (side ? 'Rose' : 'Mint');
      }
    }
    if (!b.hp[0] || !b.hp[1]) b.winner = b.hp[0] ? 0 : 1;
    else if (b.turn === 48) {
      const margin = outcome(b, 0);
      b.winner = margin === 0 ? 2 : margin > 0 ? 0 : 1;
    }
    return b;
  }
  function moves(s) {
    const result = [];
    for (let lane = 0; lane < 3; lane++)
      for (let id = 0; id < orders.length; id++) {
        if (lane && id === 4) continue;
        const next = order(s, s.turn % 2, lane, id);
        if (next) result.push({ lane, id, next });
      }
    return result;
  }
  function evaluate(a, p) {
    if (a.winner !== null) return a.winner === 2 ? 0 : a.winner === p ? 10000 : -10000;
    const q = 1 - p,
      sign = p ? -1 : 1;
    let points = 55 * (a.hp[p] - a.hp[q]) + 0.8 * (a.power[p] - a.power[q]);
    for (let i = 0; i < 3; i++) {
      const x = sign * a.front[i],
        u = a.units[p][i],
        v = a.units[q][i];
      points += x * (i === 1 ? 18 : 14) + (u - v) * 2;
      if (x === 2 && u > v + 1) points += 45;
      if (x === -2 && v > u + 1) points -= 45;
      if (!v && u >= 2) points += 4;
      if (!u && v >= 2) points -= 4;
    }
    return points;
  }
  function computer(a, hard = false, rng = Math.random) {
    const p = a.turn % 2;
    let best = null,
      high = -Infinity;
    for (const m of moves(a)) {
      let value = evaluate(m.next, p);
      if (hard && m.next.winner === null) {
        const worst = Math.min(...moves(m.next).map((k) => evaluate(k.next, p)));
        value = value * 0.28 + worst * 0.72 + rng() * 5;
      } else if (!hard) value += rng() * 13;
      if (value > high) {
        high = value;
        best = m;
      }
    }
    return best;
  }
  function accept(a, packet) {
    if (packet?.turn !== a.turn) return null;
    return order(a, 1, packet.lane, packet.id);
  }
  function tabs(u) {
    const { canvas, metrics, button, guide, say, score, el, stage } = u;
    const { c, point, bg, rect, line, dot, text } = canvas(
      'Three fronts between Mint and Rose. Tap a row to select it.',
      720,
      353,
    );
    const mint = '#7cf1c4',
      rose = '#ff8aab';
    let a = start(),
      lane = 1,
      mode = 'solo',
      hard = false,
      channel = null,
      code = '',
      joined = false,
      client = '',
      ticket = '',
      pending = false,
      waiting = false;
    const status = el('div', stage, undefined, 'recipe-list');
    const choices = lanes.map((label, i) =>
      button(
        label,
        () => {
          lane = i;
          render();
        },
        status,
      ),
    );
    const row = el('div', stage, undefined, 'recipe-list');
    const actions = orders.map(([name, cost, help], id) => {
      const b = button(name + ' · ' + cost, () => issue(id), row);
      b.title = help;
      return b;
    });
    const note = el('div', stage);
    note.style.cssText =
      'padding:0 14px 14px;text-align:center;font:14px/1.5 Consolas,monospace;color:#cbdaf5';
    guide(
      'Push three sectors to hit the other base. Core deals 4 damage, outer lanes deal 3. Advance knocks out one defender for free, then trades units one for one before spending two survivors to move. The free hit rises to two on turn 17 and three on turn 33. Deploy adds three units. You cannot deploy twice in a row to the same lane. Barrage removes four. Flank pulls two from the strongest adjacent lane and brings three. Charge banks two power. Regain two power each turn, plus one for leading on two lanes. Every 12 turns the side behind on territory loses 1 HP. At 48 turns, health, territory and units decide the winner. Host a duel and use the second tab link in the same browser. Only the active side can give orders. Use Reconnect guest if the other tab closes. Mint earns a point per damage or all seven for a win.',
    );
    const difficulty = button('Solo · Scout', () => {
      hard = !hard;
      solo();
    });
    let round = 0;
    const reset = button('New match', () => {
      if (mode === 'host' && joined) {
        a = start();
        round++;
        sendState();
        render();
      } else solo();
    });
    const host = button('Host duel', create);
    const reconnect = button('Reconnect guest', () => {
      if (mode !== 'host' || !joined) return;
      channel.postMessage({ kind: 'leave', ticket: '' });
      client = '';
      joined = false;
      round++;
      render();
    });
    const exit = button('Leave duel', solo);
    const link = el('a', u.keys, 'Open second tab ↗', 'primary');
    link.target = '_blank';
    link.rel = 'noopener';
    button('Orders', () => {
      note.hidden = !note.hidden;
    });
    note.textContent = orders.map(([n, , detail]) => n + ' · ' + detail).join('  ');
    note.hidden = true;
    const player = () => (mode === 'guest' ? 1 : 0);
    function close() {
      if (channel) {
        channel.postMessage({ kind: 'leave', ticket });
        channel.close();
      }
      channel = null;
      joined = false;
      pending = false;
      waiting = false;
      client = '';
      ticket = '';
    }
    function solo() {
      close();
      mode = 'solo';
      a = start();
      lane = 1;
      if (window.location?.hash.startsWith('#duel-'))
        history.replaceState(null, '', location.pathname + location.search);
      render();
    }
    function sendState() {
      channel.postMessage({ kind: 'state', ticket: client, state: a, round });
    }
    function connect(key) {
      try {
        channel = new window.BroadcastChannel('m190.tabs.' + key);
        return true;
      } catch {
        mode = 'solo';
        render();
        say('Two tabs are unavailable here. Solo play is ready.');
        return false;
      }
    }
    function create() {
      close();
      a = start();
      mode = 'host';
      code = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
      if (!connect(code)) return;
      link.href = u.g.url + '#duel-' + code;
      channel.onmessage = ({ data }) => {
        if (!data) return;
        if (data.kind === 'join') {
          if (!client || client === data.ticket) {
            client = data.ticket;
            joined = true;
            sendState();
            render();
          } else channel.postMessage({ kind: 'busy', ticket: data.ticket });
          return;
        }
        if (client && data.ticket === client) {
          if (data.kind === 'leave') {
            joined = false;
            client = '';
            render();
          } else if (data.kind === 'order') {
            const b = round === data.round && accept(a, data);
            if (b) a = b;
            sendState();
            render();
          }
        }
      };
      render();
    }
    function join(key) {
      mode = 'guest';
      ticket = Math.random().toString(36).slice(2);
      if (!connect(key)) return;
      channel.onmessage = ({ data }) => {
        if (data?.kind === 'leave' && !data.ticket) {
          joined = false;
          pending = false;
          render();
          say('The host left. Select Leave duel for solo play.');
          return;
        }
        if (data?.ticket !== ticket) return;
        if (data.kind === 'busy') {
          say('This duel already has a second player.');
          return;
        }
        if (data.kind === 'state') {
          a = data.state;
          round = data.round;
          joined = true;
          pending = false;
          render();
        }
      };
      channel.postMessage({ kind: 'join', ticket });
      render();
    }
    function issue(id) {
      if (waiting || pending || (mode !== 'solo' && !joined)) return;
      const b = order(a, player(), lane, id);
      if (!b) return;
      if (mode === 'guest') {
        pending = true;
        channel.postMessage({ kind: 'order', ticket, turn: a.turn, lane, id, round });
      } else {
        a = b;
        if (mode === 'host') sendState();
        else if (a.winner === null) {
          const previous = a;
          waiting = true;
          window.setTimeout(() => {
            if (previous !== a || mode !== 'solo') return;
            a = computer(a, hard).next;
            waiting = false;
            render();
          }, 480);
        }
      }
      render();
    }
    c.onpointerdown = (e) => {
      const y = point(e)[1];
      if (y >= 51 && y < 321) {
        lane = Math.floor((y - 51) / 90);
        render();
      }
    };
    u.hotkeys({
      1: () => {
        lane = 0;
        render();
      },
      2: () => {
        lane = 1;
        render();
      },
      3: () => {
        lane = 2;
        render();
      },
      d: () => issue(0),
      a: () => issue(1),
      b: () => issue(2),
      f: () => issue(3),
      c: () => issue(4),
    });
    function render() {
      const me = player(),
        playable = !pending && !waiting && (mode === 'solo' || joined);
      const done = a.winner !== null;
      metrics(
        ['Turn', Math.min(48, a.turn + 1) + ' / 48'],
        ['Mint base', a.hp[0] + ' HP'],
        ['Rose base', a.hp[1] + ' HP'],
        ['Your power', a.power[me] + ' / 9'],
      );
      difficulty.hidden = mode !== 'solo';
      difficulty.textContent = hard ? 'Solo · Captain' : 'Solo · Scout';
      reset.hidden = mode === 'guest' || (mode === 'host' && !joined);
      host.hidden = mode !== 'solo' || !window.BroadcastChannel;
      reconnect.hidden = mode !== 'host' || !joined;
      link.hidden = mode !== 'host' || joined;
      exit.hidden = mode === 'solo';
      choices.forEach((b, i) => b.setAttribute('aria-pressed', lane === i));
      actions.forEach((b, i) => (b.disabled = !playable || !order(a, me, lane, i)));
      const name = me ? 'Rose' : 'Mint';
      reset.disabled = mode === 'host' && !done;
      const status =
        mode !== 'solo' && !joined
          ? mode === 'host'
            ? 'Open the second tab in this browser. You play Mint.'
            : 'Waiting for your host. Use Leave duel for solo play.'
          : done
            ? (a.winner === 2 ? 'Draw' : a.winner === me ? 'Victory!' : 'Defeat') + ' · ' + a.last
            : waiting
              ? hard
                ? 'Captain is thinking…'
                : 'Scout is thinking…'
              : pending
                ? 'Sending order…'
                : (me === a.turn % 2 ? 'Your move, ' + name : 'Waiting for ' + (me ? 'Mint' : 'Rose')) +
                  ' · ' +
                  a.last;
      say(status);
      if (mode !== 'guest' && a.turn > 0) score(a.winner === 0 ? 7 : 7 - a.hp[1]);
      bg('#13152c');
      text('MINT   ' + a.power[0] + ' ⚡', 96, 27, 23, mint);
      text('ROSE   ' + a.power[1] + ' ⚡', 624, 27, 23, rose);
      text(done ? 'FINAL' : (a.turn % 2 ? 'ROSE' : 'MINT') + ' TO MOVE', 360, 27, 21, '#fff');
      lanes.forEach((name, i) => {
        const y = 94 + 90 * i,
          v = a.front[i];
        rect(8, y - 42, 704, 84, i === lane ? '#433866' : '#22243e');
        if (i === lane) {
          rect(8, y - 41, 5, 82, '#fff1a6');
          rect(707, y - 41, 5, 82, '#fff1a6');
        }
        text(
          name.toUpperCase() + '  ' + (i === 1 ? '4' : '3') + ' DMG',
          360,
          y - 23,
          17,
          i === lane ? '#fff3ad' : '#d5d4eb',
        );
        line(197, y + 10, 523, y + 10, '#606087', 4);
        for (let j = -3; j <= 3; j++) {
          const x = 360 + j * 54;
          if (Math.abs(j) === 3) rect(x - 12, y - 3, 24, 27, j < 0 ? mint : rose);
          else dot(x, y + 10, j === v ? 17 : 8, j === v ? '#fff' : j < v ? mint : rose);
          if (j === v) text('◆', x, y + 10, 18, '#2e2848');
        }
        for (let k = 0; k < 2; k++) {
          const n = a.units[k][i],
            x = k ? 670 : 50,
            col = k ? rose : mint;
          text(n, x, y, 36, col);
          for (let j = 0; j < 9; j++)
            rect(
              (k ? 621 : 82) + (k ? -1 : 1) * (j % 3) * 19,
              y - 24 + Math.floor(j / 3) * 19,
              14,
              14,
              j < n ? col : '#454761',
            );
        }
      });
      text('UNITS', 87, 335, 16, mint);
      text(
        'ADVANCE  +' + (1 + Math.floor(Math.min(a.turn, 47) / 16)) + ' FIRST HIT',
        360,
        335,
        17,
        '#cbc9ec',
      );
      text('UNITS', 633, 335, 16, rose);
    }
    const hash = window.location?.hash.match(/^#duel-([a-z0-9]{8})$/);
    if (hash) join(hash[1]);
    else render();
    window.addEventListener('pagehide', close);
    window.addEventListener('pageshow', (e) => {
      if (e.persisted && mode !== 'solo') solo();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { tabs, start, orders, order, accept, computer, moves, outcome };
  else root.Cabinets.games.tabs = tabs;
})(globalThis);
