(() => {
  'use strict';
  const C = MicroChess, $ = id => document.getElementById(id), KEY = 'm190.pocket-gambit.v1';
  const report = Arcade.track('chess');
  const glyphs = { K:'♔', Q:'♕', R:'♖', B:'♗', N:'♘', P:'♙', k:'♚', q:'♛', r:'♜', b:'♝', n:'♞', p:'♟' };
  const names = { k:'king', q:'queen', r:'rook', b:'bishop', n:'knight', p:'pawn' };
  let state = C.initial(), history = [], keys = [C.key(state)], selected = -1, flipped = false;
  let thinking = false, worker = null, pending = [], saveError = false, focusSquare = 52;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ version:1, moves:history.map(h => h.move), depth:Number($('difficulty').value), flipped })); }
    catch { saveError = true; }
    $('save-status').textContent = saveError ? 'Storage unavailable. This match lasts until you leave.' : 'Your game saves automatically in this browser.';
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.version === 1 && Array.isArray(saved.moves) && saved.moves.length <= 1000) {
      for (const m of saved.moves) {
        const legal = C.legal(state).find(x => x.from === m.from && x.to === m.to && x.promotion === m.promotion);
        if (!legal || C.outcome(state, keys)) break;
        history.push({ state, move:legal }); state = C.apply(state, legal); keys.push(C.key(state));
      }
      if ([1,2,3].includes(saved.depth)) $('difficulty').value = String(saved.depth);
      flipped = saved.flipped === true;
    }
  } catch { saveError = true; }
  const squares = Array.from({ length:64 }, (_, i) => {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.square = i;
    button.addEventListener('click', () => { focusSquare = i; choose(i); });
    return button;
  });
  function notation(h) {
    const m = h.move, piece = h.state.board[m.from];
    if (piece.toLowerCase() === 'k' && Math.abs(m.from - m.to) === 2) return m.to > m.from ? 'O-O' : 'O-O-O';
    return C.name(m.from) + (h.state.board[m.to] || m.ep ? '×' : '–') + C.name(m.to) + (m.promotion ? '=' + m.promotion.toUpperCase() : '');
  }
  function render() {
    const end = C.outcome(state, keys), legal = C.legal(state), checked = C.inCheck(state);
    const targets = legal.filter(m => m.from === selected), last = history.at(-1)?.move;
    const focused = $('board').contains(document.activeElement);
    const order = flipped ? [...squares].reverse() : squares;
    order.forEach(button => {
      const i = Number(button.dataset.square), p = state.board[i], target = targets.some(m => m.to === i);
      button.className = 'square' + (((i >> 3) + i % 8) % 2 ? ' dark' : '') + (C.color(p) === 'b' ? ' black-piece' : '') + (p ? ' occupied' : '') + (last && [last.from,last.to].includes(i) ? ' last' : '') + (selected === i ? ' selected' : '') + (target ? ' destination' : '') + (checked && p === (state.turn === 'w' ? 'K' : 'k') ? ' check' : '');
      button.textContent = glyphs[p] || '';
      const r = i >> 3, c = i % 8;
      if (c === (flipped ? 7 : 0)) { const rank = document.createElement('span'); rank.className = 'coordinate rank'; rank.textContent = 8-r; rank.setAttribute('aria-hidden','true'); button.append(rank); }
      if (r === (flipped ? 0 : 7)) { const file = document.createElement('span'); file.className = 'coordinate file'; file.textContent = 'abcdefgh'[c]; file.setAttribute('aria-hidden','true'); button.append(file); }
      button.setAttribute('aria-label', C.name(i) + (p ? ', ' + (C.color(p) === 'w' ? 'white ' : 'black ') + names[p.toLowerCase()] : ', empty') + (target ? ', legal destination' : ''));
      button.setAttribute('aria-pressed', String(selected === i)); button.tabIndex = i === focusSquare ? 0 : -1;
    });
    if ($('board').firstElementChild !== order[0]) $('board').replaceChildren(...order);
    if (focused) squares[focusSquare].focus({ preventScroll:true });
    $('game-status').textContent = end ? end.text : thinking ? 'The machine is thinking…' : checked ? 'You are in check. Protect your king.' : 'Your move. Select a piece.';
    $('machine-state').textContent = end ? 'MATCH COMPLETE' : thinking ? 'COMPUTING…' : 'STANDING BY';
    $('turn-counter').textContent = 'MOVE ' + String(state.full).padStart(2,'0');
    $('undo').disabled = history.length === 0;
    $('move-count').textContent = history.length + ' PLIES';
    $('empty-log').hidden = history.length > 0; $('move-list').hidden = history.length === 0;
    const list = $('move-list'); list.replaceChildren();
    for (let i = 0; i < history.length; i += 2) {
      const li = document.createElement('li');
      [String(i/2+1).padStart(2,'0'), notation(history[i]), history[i+1] ? notation(history[i+1]) : '…'].forEach((text,j) => { const span = document.createElement('span'); span.textContent = text; if (!j) span.className = 'number'; li.append(span); });
      list.append(li);
    }
    list.scrollTop = list.scrollHeight;
    const captures = history.filter(h => C.color(h.state.board[h.move.from]) === 'w' && (h.state.board[h.move.to] || h.move.ep)).length;
    $('captured').textContent = captures ? captures + ' PIECE' + (captures === 1 ? '' : 'S') + ' CAPTURED' : 'GOOD LUCK.';
  }
  function play(move) {
    history.push({ state, move }); state = C.apply(state, move); keys.push(C.key(state)); selected = -1;
    save(); render();
    if (state.turn === 'b') reportPosition(1);
    if (state.turn === 'b' && !C.outcome(state, keys)) respond();
  }
  function choose(i) {
    if (thinking || state.turn !== 'w' || C.outcome(state, keys)) return;
    const moves = C.legal(state).filter(m => m.from === selected && m.to === i);
    if (moves.length > 1) { pending = moves; $('promotion').showModal(); return; }
    if (moves.length) { play(moves[0]); return; }
    selected = C.color(state.board[i]) === 'w' && selected !== i ? i : -1; render();
  }
  function stopWorker() { if (worker) worker.terminate(); worker = null; thinking = false; }
  function respond() {
    thinking = true; render();
    function finish(move) {
      stopWorker();
      const valid = move && C.legal(state).find(m => m.from === move.from && m.to === move.to && m.promotion === move.promotion);
      if (valid) play(valid); else render();
    }
    try {
      worker = new Worker('worker.js');
      worker.onmessage = e => finish(e.data.move);
      worker.onerror = () => { const move = C.bestMove(state,1,250); finish(move); };
      worker.postMessage({ state, depth:Number($('difficulty').value) });
    } catch { finish(C.bestMove(state,1,250)); }
  }
  $('board').addEventListener('keydown', e => {
    if (e.key === 'Escape') { selected = -1; render(); return; }
    const directions = { ArrowUp:-8, ArrowDown:8, ArrowLeft:-1, ArrowRight:1 };
    if (!(e.key in directions)) return;
    e.preventDefault();
    const delta = directions[e.key] * (flipped ? -1 : 1), next = focusSquare + delta;
    if (next < 0 || next > 63 || (Math.abs(delta) === 1 && (next >> 3) !== (focusSquare >> 3))) return;
    squares[focusSquare].tabIndex = -1; focusSquare = next; squares[next].tabIndex = 0; squares[next].focus();
  });
  document.querySelectorAll('[data-promotion]').forEach(button => button.addEventListener('click', () => {
    const move = pending.find(m => m.promotion === button.dataset.promotion); $('promotion').close(); pending = []; if (move) play(move);
  }));
  $('promotion').addEventListener('cancel', () => { pending = []; });
  $('undo').addEventListener('click', () => {
    stopWorker(); if (!history.length) return;
    let item = history.pop(); keys.pop(); state = item.state;
    if (state.turn === 'b' && history.length) { item = history.pop(); keys.pop(); state = item.state; }
    selected = -1; save(); render();
  });
  $('flip').addEventListener('click', () => { flipped = !flipped; save(); render(); });
  $('difficulty').addEventListener('change', save);
  $('new-game').addEventListener('click', () => $('restart').showModal());
  $('cancel-restart').addEventListener('click', () => $('restart').close());
  $('confirm-restart').addEventListener('click', () => { stopWorker(); state = C.initial(); history = []; keys = [C.key(state)]; selected = -1; save(); render(); $('restart').close(); });
  window.addEventListener('pagehide', stopWorker);
  window.addEventListener('pageshow', e => { if (e.persisted && state.turn === 'b' && !C.outcome(state, keys)) respond(); });
  function reportPosition(actions) {
    const won = C.outcome(state, keys)?.winner === 'w';
    if (won) report.exhibit(Math.ceil(history.length / 2), actions, true, state.board.map(p => p || '.').join(''));
    else report(Math.ceil(history.length / 2), actions);
  }
  if (history.length) reportPosition(0);
  save(); render(); if (state.turn === 'b' && !C.outcome(state, keys)) respond();
})();
