(function (root) {
  const entries = [
    [
      'sky',
      'Visitor Universe',
      'Explore',
      'Every visitor adds a star. Pick one to see the worlds it has touched.',
      'Visit a star system.',
      'city',
    ],
    [
      'city',
      'Lantern City',
      'Build',
      'Follow a citizen through a day or spend energy on a public landmark.',
      'Help build a landmark or follow a resident.',
      'under',
    ],
    [
      'under',
      'Behind the Internet',
      'Explore',
      'Meet the night shift. Take the maintenance lift down and try pulling the arcade plug.',
      'Visit all three lift stops.',
      'deep',
    ],
    [
      'deep',
      'Beneath the Website',
      'Explore',
      'Scroll through a buried web, past lost terminals and into the molten core.',
      'Travel through the core to the other side.',
      'clock',
    ],
    [
      'clock',
      'Time Machine',
      'Play',
      'Dial through eight editions of the site, from a green terminal to the last surviving page.',
      'Find a time capsule in each era.',
      'lens',
    ],
    [
      'lens',
      'Scale of Everything',
      'Explore',
      'Zoom from a tiny transistor to the edge of the cosmos, then go one step further.',
      'Reach the pixel beyond the universe.',
      'friend',
    ],
    [
      'friend',
      'Your companion',
      'Play',
      'Meet a little sky courier shaped by your travels and your Micro Arcade record.',
      'Teach your courier its first trick.',
      'split',
    ],
    [
      'split',
      'Window Between Worlds',
      'Play',
      'Fling light, pour water and pass your courier between browser windows.',
      'Light all three receivers.',
      'lab',
    ],
    [
      'lab',
      'Reality Control',
      'Build',
      'Try gravity, temperature, wind and time on a miniature copy of this website.',
      'Create a frozen storm.',
      'echoes',
    ],
    [
      'echoes',
      'Ghost Room',
      'Play',
      'Draw with the trails of past visitors. Work across time to wake the three bells.',
      'Ring all three bells in one replay.',
      'radio',
    ],
    [
      'radio',
      'The Signal',
      'Explore',
      'Tune the brass receiver. Collect coordinates and decode a transmission from the far shore.',
      'Log all six frequencies.',
      'dream',
    ],
    [
      'dream',
      'The Website Dreams',
      'Play',
      'Watch the interface fall asleep and set loose the creatures inside.',
      'Start a dream and find the sleeping moon.',
      'web',
    ],
    [
      'web',
      'Pocket Internet',
      'Build',
      'Design a tiny three-page site, hide a secret room and link to a neighbor.',
      'Save an original site and enter its secret room.',
      'sky',
    ],
  ].map(([id, title, group, desc, quest, next], i) => ({
    id,
    title,
    group,
    desc,
    quest,
    next,
    n: i + 1,
  }));
  const byId = (id) => entries.find((e) => e.id === id);
  const key = 'm190.atlas.v1';
  const count = (n) => n.toString(2).replace(/0/g, '').length;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const rng = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const blank = (seed) => ({
    seed,
    stamps: 0,
    visited: 0,
    tuned: 0,
    era: 0,
    floors: 0,
    training: 0,
    partner: false,
    last: 'sky',
    sleep: true,
  });
  function load(raw, seed) {
    const a = blank(seed);
    try {
      const obj = JSON.parse(raw);
      for (const k of ['seed', 'stamps', 'visited', 'tuned', 'era', 'floors', 'training'])
        if (
          Number.isInteger(obj[k]) &&
          obj[k] >= 0 &&
          obj[k] <=
            {
              stamps: 8191,
              visited: 8191,
              tuned: 63,
              era: 255,
              floors: 7,
              training: 7,
              seed: 4294967295,
            }[k]
        )
          a[k] = obj[k];
      for (const k of ['sleep', 'partner']) if (typeof obj[k] === 'boolean') a[k] = obj[k];
      if (byId(obj.last)) a.last = obj.last;
    } catch {}
    return a;
  }
  function combine(a, b) {
    for (const k of ['stamps', 'visited', 'tuned', 'era', 'floors', 'training']) a[k] |= b[k];
    return a;
  }
  function achievements(raw, types = {}) {
    let games = 0,
      badges = 0,
      puzzles = 0,
      action = 0;
    try {
      for (const [id, r] of Object.entries(JSON.parse(raw).records)) {
        if (!r?.played) continue;
        games++;
        if (r.won) badges++;
        if (types[id] === 'Puzzle') puzzles++;
        if (types[id] === 'Action') action++;
      }
    } catch {}
    return { games, badges, puzzles, action };
  }
  function companion(p, a) {
    const n = p.seed,
      level = count(p.stamps) + count(p.training) + Math.min(12, a.games + a.badges);
    const form =
      a.puzzles > Math.max(a.action, count(p.visited))
        ? 'Scholar'
        : a.action > count(p.visited)
          ? 'Racer'
          : 'Scout';
    return {
      name:
        ['Orr', 'Pip', 'Ari', 'Bee', 'Ivo', 'Sol', 'Kir', 'Zee'][n % 8] +
        ['lo', 'fin', 'la', 'win', 'sy', 'ka', 'ri', 'bell'][(n >>> 3) % 8],
      form,
      level,
      seed: n,
      rare: level >= 12 || n % 31 === 0,
    };
  }
  const name = (id) =>
    ['Aster', 'Ember', 'Halo', 'Rook', 'Lumen', 'Vesper', 'Echo', 'Lyra'][id % 8] +
    ' ' +
    String(id).padStart(4, '0');
  const slots = [83, 217, 361, 504, 682, 917];
  const codes = ['T', 'H', 'R', 'E', 'A', 'D'];
  function station(dial, minute, era) {
    const index = slots.findIndex((n) => Math.abs(n - dial) <= 3);
    return { index, open: index >= 0 && (index !== 5 || minute % 2 === 0 || era === 9999) };
  }
  function dayPhase(t, i) {
    const phase = (t / 1000 / 90 + i * 0.13) % 1;
    const j = Math.floor(phase * 4);
    return {
      j,
      t: phase * 4 - j,
      label: ['Heading to work', 'At work', 'On the way home', 'At home'][j],
    };
  }
  const bells = [
    [156, 300],
    [398, 132],
    [644, 300],
  ];
  function touches(path) {
    let mask = 0;
    path.forEach(([x, y], i) => {
      const [a, b] = path[i - 1] || [x, y],
        dx = x - a,
        dy = y - b;
      bells.forEach(([u, v], k) => {
        const t = clamp(((u - a) * dx + (v - b) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        if (Math.hypot(u - a - dx * t, v - b - dy * t) <= 46) mask |= 1 << k;
      });
    });
    return mask;
  }
  const api = {
    entries,
    byId,
    clamp,
    rng,
    load,
    key,
    count,
    combine,
    achievements,
    companion,
    name,
    station,
    slots,
    codes,
    dayPhase,
    bells,
    touches,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.AtlasModel = api;
})(globalThis);
