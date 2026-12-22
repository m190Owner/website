(function (root) {
  'use strict';
  const A = root.Arcade,
    M = root.Cabinets;
  function chess(s) {
    const C = root.MicroChess;
    if (
      s?.version !== 1 ||
      ![1, 2, 3].includes(s.depth) ||
      typeof s.flipped !== 'boolean' ||
      !Array.isArray(s.moves) ||
      s.moves.length > 1000
    )
      return false;
    let state = C.initial();
    const keys = [C.key(state)];
    for (const m of s.moves) {
      const move = C.legal(state).find(
        (v) => v.from === m?.from && v.to === m?.to && v.promotion === m?.promotion,
      );
      if (!move || C.outcome(state, keys)) return false;
      state = C.apply(state, move);
      keys.push(C.key(state));
    }
    return true;
  }
  const checks = new Map([
    [A.key, A.valid],
    ['m190.cache-money.v1', root.CacheEconomy.valid],
    ['m190.byte-dunes.v1', root.ByteDunes.valid],
    ['m190.pocket-gambit.v1', chess],
    ...Object.keys(M.start).map((id) => [A.file(id), (s) => M.valid(id, s)]),
  ]);
  function parse(raw) {
    if (raw.length > 5000000) throw Error('Too large');
    const data = JSON.parse(raw);
    if (data?.format !== 'm190-arcade/1' || !data.saves?.[A.key]) throw Error('Wrong file');
    for (const [key, value] of Object.entries(data.saves)) {
      if (!checks.has(key) || !checks.get(key)(value)) throw Error('Invalid save');
    }
    return data.saves;
  }
  function collect(storage) {
    const saves = {};
    for (const key of checks.keys()) {
      const raw = storage.getItem(key);
      if (raw != null) saves[key] = JSON.parse(raw);
    }
    saves[A.key] ??= A.fresh();
    const raw = JSON.stringify({ format: 'm190-arcade/1', saves });
    parse(raw);
    return raw;
  }
  function restore(storage, raw) {
    const data = parse(raw);
    const previous = Array.from(checks.keys(), (key) => [key, storage.getItem(key)]);
    // Roll back the arcade entries if the browser refuses a write.
    function apply(entries) {
      for (const [key] of previous) storage.removeItem(key);
      for (const [key, value] of entries) if (value !== null) storage.setItem(key, value);
    }
    try {
      apply(Object.entries(data).map(([key, value]) => [key, JSON.stringify(value)]));
    } catch (e) {
      apply(previous);
      throw e;
    }
  }
  root.Backups = { parse, collect, restore };
})(globalThis);
