// A dune is a height map of individual grains. Only the current dune needs saving.
(function (root) {
  'use strict';
  const WIDTH = 200,
    SIZE = 10000,
    GOAL = 1000000,
    OFFLINE = 4 * 3600000;
  const tools = {
    scoop: {
      name: 'Scoop',
      values: [1, 2, 3, 5, 7, 10, 14, 19, 25, 32, 40, 50],
      costs: [24, 120, 500, 1800, 6000, 16000, 36000, 65000, 110000, 175000, 240000],
    },
    speed: {
      name: 'Quick hands',
      values: [2, 2.5, 3, 3.5, 4, 4.5, 5],
      costs: [64, 650, 4000, 18000, 65000, 145000],
    },
    wind: {
      name: 'Wind catcher',
      values: [0, 0.2, 0.5, 1, 2, 3, 5, 8, 12],
      costs: [160, 900, 3600, 12000, 29000, 60000, 95000, 180000],
    },
  };
  const value = (s, id) => tools[id].values[s[id]];
  const price = (s, id) => tools[id].costs[s[id]];
  const dune = (s) => Math.min(100, Math.floor(s.total / SIZE) + 1);
  const remaining = (s) => (s.total === GOAL ? 0 : SIZE - (s.total % SIZE));
  function terrain(number) {
    const phase = number * 1.8;
    // Whole periods with opposing pairs sum to exactly 10,000 grains.
    return Array.from({ length: WIDTH }, (_, i) => {
      const t = (i * Math.PI * 2) / WIDTH;
      return (
        50 + Math.round(10 * Math.sin(t + phase) + 5 * Math.sin(t * 3 + phase / 2) + 2 * Math.sin(t * 5))
      );
    });
  }
  function create(now = Date.now()) {
    return {
      version: 1,
      total: 0,
      balance: 0,
      scoop: 0,
      speed: 0,
      wind: 0,
      columns: terrain(1),
      last: now,
      carry: 0,
      boost: 0,
      manual: 0,
    };
  }
  function valid(s) {
    if (
      !s ||
      s.version !== 1 ||
      !Number.isSafeInteger(s.total) ||
      s.total < 0 ||
      s.total > GOAL ||
      !Number.isSafeInteger(s.manual) ||
      s.manual < 0 ||
      s.manual > s.total ||
      !Number.isSafeInteger(s.last) ||
      s.last < 0 ||
      !Number.isInteger(s.carry) ||
      s.carry < 0 ||
      s.carry >= 10000 ||
      !Number.isInteger(s.boost) ||
      s.boost < 0 ||
      s.boost > 12
    )
      return false;
    let spent = 0;
    for (const id of Object.keys(tools)) {
      if (!Number.isInteger(s[id]) || s[id] < 0 || s[id] >= tools[id].values.length) return false;
      spent += tools[id].costs.slice(0, s[id]).reduce((a, b) => a + b, 0);
    }
    return (
      s.balance === s.total - spent &&
      s.balance >= 0 &&
      Array.isArray(s.columns) &&
      s.columns.length === WIDTH &&
      s.columns.every((n) => Number.isInteger(n) && n >= 0 && n <= 67) &&
      s.columns.reduce((a, b) => a + b, 0) === remaining(s)
    );
  }
  // Loosen steep edges without creating or losing a grain.
  function settle(columns, from, to) {
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (let i = Math.max(0, from - pass - 1); i <= Math.min(WIDTH - 2, to + pass); i++) {
        const d = columns[i] - columns[i + 1];
        if (Math.abs(d) <= 2) continue;
        const n = Math.trunc(d / 2);
        columns[i] -= n;
        columns[i + 1] += n;
        moved = true;
      }
      if (!moved) break;
    }
  }
  function remove(s, count, x, onGrain) {
    const amount = Math.min(count, GOAL - s.total);
    let left = amount;
    while (left > 0) {
      const n = Math.min(remaining(s), left);
      const heights = s.columns;
      if (x === null) {
        // Idle catch-up can cross many dunes. Strip rows in batches.
        if (n === remaining(s)) heights.fill(0);
        else {
          let budget = n;
          while (budget) {
            const band = Math.max(1, Math.floor(budget / WIDTH));
            for (let i = 0; i < WIDTH && budget; i++) {
              const take = Math.min(band, heights[i], budget);
              heights[i] -= take;
              budget -= take;
            }
          }
          settle(heights, 0, WIDTH - 1);
        }
      } else {
        const radius = Math.ceil(Math.sqrt(n)) - 1;
        let lo = x,
          hi = x;
        for (let j = 0; j < n; j++) {
          let best = -1,
            score = -Infinity;
          for (let r = 0; r < WIDTH && (r <= radius || best < 0); r++) {
            for (const i of r ? [x - r, x + r] : [x]) {
              if (!heights[i]) continue;
              const priority = heights[i] - r * 0.7;
              if (priority > score) {
                score = priority;
                best = i;
              }
            }
          }
          if (best < 0) throw Error('Missing grain');
          onGrain?.(best, heights[best]);
          heights[best]--;
          lo = Math.min(lo, best);
          hi = Math.max(hi, best);
        }
        settle(heights, lo, hi);
      }
      s.total += n;
      s.balance += n;
      left -= n;
      if (!(s.total % SIZE) && s.total < GOAL) s.columns = terrain(dune(s));
    }
    return amount;
  }
  function dig(s, x, onGrain) {
    if (s.total >= GOAL) return 0;
    const count = value(s, 'scoop') * (s.boost ? 2 : 1);
    if (s.boost) s.boost--;
    const n = remove(s, count, Math.max(0, Math.min(WIDTH - 1, Math.floor(x))), onGrain);
    // Every 100 hand scoops, hit a rich seam for the next 12.
    if (++s.manual % 100 === 0) s.boost = 12;
    return n;
  }
  function harvest(s, now = Date.now()) {
    const elapsed = Math.min(OFFLINE, Math.max(0, now - s.last));
    s.last = Math.max(now, s.last);
    if (!s.wind || !elapsed || s.total === GOAL) return 0;
    const units = elapsed * Math.round(value(s, 'wind') * 10) + s.carry;
    s.carry = units % 10000;
    const n = Math.floor(units / 10000);
    if (!n) return 0;
    // Spread live wind collection across the surface.
    return remove(s, n, n > 25 ? null : (s.total * 73 + 17) % WIDTH);
  }
  function buy(s, id, now = Date.now()) {
    harvest(s, now);
    if (!Object.hasOwn(tools, id) || s.total === GOAL) return false;
    const cost = price(s, id);
    if (cost === undefined || s.balance < cost) return false;
    s.balance -= cost;
    s[id]++;
    return true;
  }
  const api = {
    WIDTH,
    SIZE,
    GOAL,
    OFFLINE,
    tools,
    value,
    price,
    dune,
    remaining,
    create,
    valid,
    dig,
    harvest,
    buy,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ByteDunes = api;
})(globalThis);
