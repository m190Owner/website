const assert = require('node:assert/strict');
const C = require('../arcade/chess/engine.js');
const E = require('../arcade/reload/economy.js');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS ' + name); }
const move = (s, from, to, promotion) => {
  const m = C.legal(s).find(m => C.name(m.from) === from && C.name(m.to) === to && m.promotion === promotion);
  assert.ok(m, `Expected legal move ${from}-${to}`); return C.apply(s,m);
};
function perft(s,d) { return d ? C.legal(s).reduce((n,m)=>n+perft(C.apply(s,m),d-1),0) : 1; }
test('Opening move-tree counts through depth 3',()=>{ const s=C.initial(); assert.equal(perft(s,1),20); assert.equal(perft(s,2),400); assert.equal(perft(s,3),8902); });
test('Castling moves the rook and removes rights',()=>{ let s=C.fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); s=move(s,'e1','g1'); assert.equal(s.board[61],'R'); assert.equal(s.board[63],''); assert.equal(s.rights,'kq'); });
test('Cannot castle through an attacked square',()=>{ const s=C.fromFen('k4r2/8/8/8/8/8/8/4K2R w K - 0 1'); assert.ok(!C.legal(s).some(m=>C.name(m.from)==='e1' && C.name(m.to)==='g1')); });
test('En passant removes the bypassed pawn',()=>{ let s=C.fromFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2'); s=move(s,'e5','d6'); assert.equal(s.board[27],''); assert.equal(s.board[19],'P'); });
test('En passant cannot expose the king',()=>{ const s=C.fromFen('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2'); assert.ok(!C.legal(s).some(m=>m.ep)); });
test('All four promotion choices are available',()=>{ const s=C.fromFen('4k3/P7/8/8/8/8/8/4K3 w - - 0 1'); assert.equal(C.legal(s).filter(m=>m.from===8 && m.to===0).length,4); assert.equal(move(s,'a7','a8','n').board[0],'N'); });
test('Fools mate is detected and king is never captured',()=>{ let s=C.initial(); for(const pair of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]) s=move(s,...pair); assert.equal(C.outcome(s).type,'mate'); assert.equal(C.outcome(s).winner,'b'); assert.equal(C.legal(s).length,0); });
test('Stalemate and insufficient material',()=>{ assert.equal(C.outcome(C.fromFen('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1')).type,'draw'); assert.equal(C.outcome(C.fromFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1')).type,'draw'); });
test('Repetition ignores an unusable en passant target',()=>{ const a=C.initial(), b={...a,ep:20}; assert.equal(C.key(a),C.key(b)); assert.equal(C.outcome(a,[C.key(a),C.key(a),C.key(a)]).type,'draw'); });
test('Search chooses a legal move and finds mate in one',()=>{ const s=C.fromFen('7k/8/5KQ1/8/8/8/8/8 w - - 0 1'); const m=C.bestMove(s,2,1500); assert.ok(C.legal(s).some(x=>x.from===m.from&&x.to===m.to)); assert.equal(C.outcome(C.apply(s,m)).type,'mate'); });
test('A reload awards the upgraded payout once',()=>{ let s=E.initial(1000); s=E.boot(s,1000); assert.equal(s.bytes,1); assert.equal(s.reloads,1); s.levels.packet=2; s.levels.cache=2; const next=E.boot(s,1000); assert.equal(next.bytes,13); assert.equal(next.reloads,2); });
test('Purchases deduct balance, preserve earned total, and cannot overspend',()=>{ let s={...E.initial(0),bytes:8,earned:8}; s=E.buy(s,'packet',0); assert.equal(s.bytes,0); assert.equal(s.earned,8); assert.equal(s.levels.packet,1); assert.equal(E.buy(s,'packet',0).levels.packet,1); assert.equal(E.buy(s,'unknown',0).bytes,0); });
test('Idle income is capped at 8 hours and only credited once',()=>{ let s=E.initial(0); s.levels.worker=2; s=E.settle(s,24*3600000); assert.equal(s.bytes,57600); assert.equal(E.settle(s,24*3600000).bytes,57600); assert.equal(E.settle(s,0).bytes,57600); });
test('Upgrade caps and auto-refresh minimum interval',()=>{ const s={...E.initial(0),bytes:1e9,earned:1e9}; s.levels.auto=4; assert.equal(E.buy(s,'auto',0).levels.auto,4); assert.equal(E.interval(s),5000); });
test('Save validation rejects malformed or unsafe values',()=>{ assert.equal(E.valid(E.initial()),true); assert.equal(E.valid({...E.initial(),bytes:NaN}),false); assert.equal(E.valid({...E.initial(),levels:{}}),false); assert.equal(E.valid({...E.initial(),bytes:-1}),false); assert.equal(E.valid(null),false); });
console.log(`\n${passed} arcade tests passed.`);
