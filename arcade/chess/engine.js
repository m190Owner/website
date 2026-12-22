/* Original, dependency-free chess rules and search. Board index 0 = a8. */
(function (root) {
  'use strict';
  const color = p => p ? (p === p.toUpperCase() ? 'w' : 'b') : null;
  const other = c => c === 'w' ? 'b' : 'w';
  const name = i => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
  const values = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 20000 };
  function fromFen(fen) {
    const [rows, turn, rights, ep, half, full] = fen.split(' '), board = [];
    for (const p of rows.replaceAll('/', '')) {
      if (/\d/.test(p)) board.push(...Array(Number(p)).fill('')); else board.push(p);
    }
    return { board, turn, rights: rights === '-' ? '' : rights, ep: ep === '-' ? -1 : (8 - Number(ep[1])) * 8 + 'abcdefgh'.indexOf(ep[0]), half: Number(half || 0), full: Number(full || 1) };
  }
  const initial = () => fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  function attacked(s, square, by) {
    const r = square >> 3, c = square % 8;
    for (let i = 0; i < 64; i++) {
      const p = s.board[i];
      if (color(p) !== by) continue;
      const dr = r - (i >> 3), dc = c - i % 8, type = p.toLowerCase();
      if (type === 'p' && dr === (by === 'w' ? -1 : 1) && Math.abs(dc) === 1) return true;
      if (type === 'n' && Math.abs(dr) * Math.abs(dc) === 2) return true;
      if (type === 'k' && Math.max(Math.abs(dr), Math.abs(dc)) === 1) return true;
      if (!['b', 'r', 'q'].includes(type)) continue;
      const diagonal = Math.abs(dr) === Math.abs(dc) && dr !== 0;
      const straight = (dr === 0) !== (dc === 0);
      if (!(diagonal && type !== 'r') && !(straight && type !== 'b')) continue;
      const step = Math.sign(dr) * 8 + Math.sign(dc);
      let j = i + step;
      while (j !== square && !s.board[j]) j += step;
      if (j === square) return true;
    }
    return false;
  }
  function inCheck(s, side = s.turn) {
    const king = s.board.indexOf(side === 'w' ? 'K' : 'k');
    return king < 0 || attacked(s, king, other(side));
  }
  function apply(s, m) {
    const n = { ...s, board: s.board.slice(), ep: -1, turn: other(s.turn), half: s.half + 1, full: s.full + (s.turn === 'b' ? 1 : 0) };
    const p = s.board[m.from], captured = s.board[m.to];
    n.board[m.to] = m.promotion ? (s.turn === 'w' ? m.promotion.toUpperCase() : m.promotion) : p;
    n.board[m.from] = '';
    if (p.toLowerCase() === 'p' || captured) n.half = 0;
    if (m.ep) n.board[m.to + (s.turn === 'w' ? 8 : -8)] = '';
    if (p.toLowerCase() === 'p' && Math.abs(m.to - m.from) === 16) n.ep = (m.to + m.from) / 2;
    if (p.toLowerCase() === 'k') {
      n.rights = n.rights.replace(s.turn === 'w' ? /[KQ]/g : /[kq]/g, '');
      if (Math.abs(m.to - m.from) === 2) {
        const rookFrom = m.to > m.from ? m.from + 3 : m.from - 4;
        n.board[(m.from + m.to) / 2] = n.board[rookFrom]; n.board[rookFrom] = '';
      }
    }
    for (const [square, right] of [[0, 'q'], [7, 'k'], [56, 'Q'], [63, 'K']]) {
      if (m.from === square || m.to === square) n.rights = n.rights.replace(right, '');
    }
    return n;
  }
  function legal(s) {
    const moves = [], side = s.turn, b = s.board;
    function add(from, to, extra = {}) {
      if (color(b[to]) === side || b[to]?.toLowerCase() === 'k') return;
      if (b[from].toLowerCase() === 'p' && (to < 8 || to >= 56)) {
        for (const promotion of ['q', 'r', 'b', 'n']) moves.push({ from, to, ...extra, promotion });
      } else moves.push({ from, to, ...extra });
    }
    for (let i = 0; i < 64; i++) {
      if (color(b[i]) !== side) continue;
      const p = b[i].toLowerCase(), r = i >> 3, c = i % 8;
      if (p === 'p') {
        const d = side === 'w' ? -1 : 1, next = i + d * 8;
        if (next < 0 || next >= 64) continue;
        if (!b[next]) {
          add(i, next);
          if (r === (side === 'w' ? 6 : 1) && !b[i + d * 16]) add(i, i + d * 16);
        }
        for (const dc of [-1, 1]) {
          if (c + dc < 0 || c + dc > 7) continue;
          const to = next + dc;
          if (color(b[to]) === other(side)) add(i, to);
          else if (to === s.ep && b[to - d * 8] === (side === 'w' ? 'p' : 'P')) add(i, to, { ep: true });
        }
        continue;
      }
      const directions = p === 'n' ? [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]] :
        p === 'b' ? [[-1,-1],[-1,1],[1,-1],[1,1]] : p === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]] :
        [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of directions) {
        let y = r + dr, x = c + dc;
        while (y >= 0 && y < 8 && x >= 0 && x < 8) {
          const to = y * 8 + x; add(i, to);
          if (b[to] || p === 'n' || p === 'k') break;
          y += dr; x += dc;
        }
      }
      const home = side === 'w' ? 60 : 4;
      if (p === 'k' && i === home && !inCheck(s)) {
        for (const [right, dir, rook] of [[side === 'w' ? 'K' : 'k', 1, home + 3], [side === 'w' ? 'Q' : 'q', -1, home - 4]]) {
          if (!s.rights.includes(right) || b[rook] !== (side === 'w' ? 'R' : 'r')) continue;
          let clear = true;
          for (let j = home + dir; j !== rook; j += dir) if (b[j]) clear = false;
          if (clear && !inCheck(apply(s, { from: home, to: home + dir }), side)) add(home, home + 2 * dir);
        }
      }
    }
    return moves.filter(m => !inCheck(apply(s, m), side));
  }
  function key(s) {
    const ep = s.ep >= 0 && legal(s).some(m => m.ep) ? s.ep : -1;
    return s.board.map(p => p || '.').join('') + s.turn + s.rights + ep;
  }
  function insufficient(s) {
    const pieces = s.board.map((p, i) => ({ p: p.toLowerCase(), i })).filter(x => x.p && x.p !== 'k');
    if (!pieces.length) return true;
    if (pieces.length === 1 && ['b', 'n'].includes(pieces[0].p)) return true;
    return pieces.every(x => x.p === 'b') && new Set(pieces.map(x => ((x.i >> 3) + x.i % 8) % 2)).size === 1;
  }
  function outcome(s, keys = []) {
    if (!legal(s).length) return inCheck(s) ? { type: 'mate', winner: other(s.turn), text: s.turn === 'b' ? 'Checkmate. You win!' : 'Checkmate. The machine wins.' } : { type: 'draw', text: 'Draw by stalemate.' };
    if (s.half >= 100) return { type: 'draw', text: 'Draw by the 50-move rule.' };
    if (insufficient(s)) return { type: 'draw', text: 'Draw: insufficient material.' };
    if (keys.filter(k => k === key(s)).length >= 3) return { type: 'draw', text: 'Draw by threefold repetition.' };
    return null;
  }
  function evaluate(s) {
    let score = 0;
    s.board.forEach((p, i) => {
      if (!p) return;
      const type = p.toLowerCase(), central = 7 - Math.abs(3.5 - i % 8) - Math.abs(3.5 - (i >> 3));
      const advance = color(p) === 'w' ? 6 - (i >> 3) : (i >> 3) - 1;
      score += (color(p) === s.turn ? 1 : -1) * (values[type] + (type === 'p' ? advance * 9 : type === 'k' ? 0 : central * 7));
    });
    return score;
  }
  function bestMove(s, depth = 2, budget = 1200) {
    const deadline = Date.now() + budget, timeout = {};
    const ordered = state => legal(state).sort((a,b) => (values[state.board[b.to]?.toLowerCase()] || 0) + (b.promotion ? 800 : 0) - (values[state.board[a.to]?.toLowerCase()] || 0) - (a.promotion ? 800 : 0));
    function search(state, d, alpha, beta, ply) {
      if (Date.now() > deadline) throw timeout;
      const moves = ordered(state);
      if (!moves.length) return inCheck(state) ? -100000 + ply : 0;
      if (state.half >= 100 || insufficient(state)) return 0;
      if (!d) return evaluate(state);
      let result = -Infinity;
      for (const m of moves) {
        const score = -search(apply(state, m), d - 1, -beta, -alpha, ply + 1);
        result = Math.max(result, score); alpha = Math.max(alpha, score);
        if (alpha >= beta) break;
      }
      return result;
    }
    let moves = ordered(s), best = moves[0] || null;
    for (let d = 1; d <= depth; d++) {
      let candidate = best, score = -Infinity;
      try {
        for (const m of moves) {
          const n = -search(apply(s, m), d - 1, -Infinity, -score, 1);
          if (n > score) { score = n; candidate = m; }
        }
        best = candidate;
        moves = [best, ...moves.filter(m => m !== best)];
      } catch (e) { if (e !== timeout) throw e; break; }
    }
    return best;
  }
  const api = { initial, fromFen, color, name, legal, apply, inCheck, key, outcome, bestMove };
  if (typeof module !== 'undefined') module.exports = api;
  else root.MicroChess = api;
})(typeof self !== 'undefined' ? self : globalThis);
