/* Pure economy functions shared by the browser and regression tests. */
(function(root) {
  'use strict';
  const upgrades = [
    { id:'packet', name:'Bigger packets', icon:'↑', description:'+1 byte per reload, before multiplier.', base:8, growth:1.65, max:30 },
    { id:'cache', name:'Cache multiplier', icon:'×', description:'Double every reload’s payout.', base:45, growth:3.2, max:12 },
    { id:'worker', name:'Background worker', icon:'⌁', description:'+1 byte per second. Works while away.', base:25, growth:1.85, max:30 },
    { id:'auto', name:'Auto refresh', icon:'↻', description:'Unlock auto reload, then shorten its timer.', base:100, growth:2.5, max:4 }
  ];
  const milestones = [32,128,512,2048,8192,32768,131072,1048576];
  const initial = (now = Date.now()) => ({ version:1, bytes:0, earned:0, reloads:0, levels:{packet:0,cache:0,worker:0,auto:0}, autoOn:false, last:now });
  function valid(s) {
    return s?.version === 1 && [s.bytes,s.earned,s.reloads,s.last].every(n => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER) && typeof s.autoOn === 'boolean' && upgrades.every(u => Number.isInteger(s.levels?.[u.id]) && s.levels[u.id] >= 0 && s.levels[u.id] <= u.max);
  }
  const payout = s => (1 + s.levels.packet) * 2 ** s.levels.cache;
  const rate = s => s.levels.worker;
  const cost = (s, id) => { const u = upgrades.find(x => x.id === id); return u ? Math.ceil(u.base * u.growth ** s.levels[id]) : Infinity; };
  const interval = s => [0,20,12,8,5][s.levels.auto] * 1000;
  const cap = n => Math.min(Number.MAX_SAFE_INTEGER, n);
  function credit(s, amount) { return { ...s, bytes:cap(s.bytes+amount), earned:cap(s.earned+amount) }; }
  function settle(s, now = Date.now()) {
    const elapsed = Math.max(0,Math.min(8*3600*1000,now-s.last));
    return { ...credit(s,elapsed/1000*rate(s)), last:now };
  }
  function boot(s, now = Date.now()) {
    const next = credit(settle(s,now), payout(s));
    return { ...next, reloads:cap(next.reloads+1) };
  }
  function buy(s, id, now = Date.now()) {
    const next = settle(s,now), u = upgrades.find(x => x.id === id);
    if (!u || next.levels[id] >= u.max || next.bytes < cost(next,id)) return next;
    return { ...next, bytes:next.bytes-cost(next,id), levels:{ ...next.levels, [id]:next.levels[id]+1 } };
  }
  const api = { upgrades, milestones, initial, valid, payout, rate, cost, interval, settle, boot, buy };
  if (typeof module !== 'undefined') module.exports = api; else root.CacheEconomy = api;
})(typeof self !== 'undefined' ? self : globalThis);
