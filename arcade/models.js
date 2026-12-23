// Persistent game state and rules. Timed rounds keep only their records on the pass.
(function (root) {
  const games = {};
  const start = {
    council: () => ({
      page: 0,
      logs: Array.from({ length: 10 }, () => []),
      local: Array.from({ length: 10 }, () => []),
      duo: false,
      wins: Array(10).fill(0),
    }),
    deeds: () => ({
      page: 0,
      logs: Array.from({ length: 16 }, () => []),
      stars: Array(16).fill(0),
      tips: Array(16).fill(0),
    }),
    hatpass: () => ({
      page: 0,
      slow: false,
      rounds: Array.from({ length: 12 }, (_, i) => ({
        seed: (Date.now() + i * 7829) >>> 0,
        index: 0,
        help: 0,
        picks: [],
      })),
      stars: Array(12).fill(0),
      streak: 0,
      record: 0,
    }),
    tinparade: () => ({
      page: 0,
      motor: 0,
      bolts: 0,
      last: Date.now(),
      ribbon: Array(13).fill(0),
      belts: [
        [0, 1, 1, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
      ],
      stock: [
        [0, 0],
        [0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ],
    }),
    quarter: () => ({
      page: 0,
      logs: Array.from({ length: 10 }, () => []),
      best: Array.from({ length: 10 }, () => []),
      slow: false,
      ghost: true,
    }),
    truenorth: () => ({
      page: 0,
      fixes: Array(16).fill(0),
      errors: Array(16).fill(0),
      solved: Array(16).fill(0),
      stamps: Array(16).fill(0),
    }),
    gemtime: () => ({
      page: 0,
      duo: false,
      logs: Array.from({ length: 10 }, () => []),
      local: Array.from({ length: 10 }, () => []),
      wins: Array(10).fill(0),
    }),
    wirewalk: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      wide: false,
    }),
    knockback: () => ({
      page: 0,
      logs: Array.from({ length: 17 }, () => []),
      best: Array.from({ length: 17 }, () => []),
      pattern: [1, 2, 1, 1],
      back: 0,
      mute: false,
      chart: false,
      slow: false,
    }),
    allrise: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    bootbunny: () => ({
      page: 0,
      logs: Array.from({ length: 16 }, () => []),
      best: Array.from({ length: 16 }, () => []),
    }),
    shortstrip: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      guide: true,
    }),
    twinwake: () => ({
      page: 0,
      duo: false,
      sight: true,
      wins: Array(10).fill(0),
      logs: Array.from({ length: 10 }, () => []),
      local: Array.from({ length: 10 }, () => []),
    }),
    starlingo: () => ({
      page: 0,
      logs: Array.from({ length: 24 }, () => []),
      cost: Array(24).fill(0),
      sent: Array(24).fill(0),
      stamps: Array(24).fill(0),
    }),
    icecrew: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      up: false,
      lifted: Array(12).fill(0),
    }),
    cleanhoops: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => [0, 0, 0]),
      preview: false,
    }),
    penplot: () => ({
      page: 0,
      back: 0,
      won: Array(12).fill(0),
      logs: Array.from({ length: 13 }, () => [5, 2, 0]),
      layers: [],
    }),
    windfall: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      duo: false,
      local: Array.from({ length: 12 }, () => []),
    }),
    swatch: () => ({ page: 0, logs: Array.from({ length: 14 }, () => []), won: Array(14).fill(0) }),
    clockrace: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    topiary: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    islandgrid: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    leadtype: () => ({
      page: 0,
      logs: Array.from({ length: 16 }, () => []),
      best: Array.from({ length: 16 }, () => []),
    }),
    fieldglass: () => ({
      page: 0,
      double: true,
      pairs: Array.from({ length: 12 }, () => []),
      prints: Array.from({ length: 12 }, () => []),
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    jackal: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      duo: false,
      local: Array.from({ length: 12 }, () => []),
    }),
    opera: () => ({
      page: 0,
      logs: Array.from({ length: 10 }, () => []),
      best: Array.from({ length: 10 }, () => []),
      sound: false,
    }),
    brickbond: () => ({
      page: 0,
      logs: Array.from({ length: 13 }, () => []),
      won: Array(13).fill(0),
      pen: false,
    }),
    clothpull: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      guide: true,
    }),
    northend: () => ({
      page: 0,
      logs: Array.from({ length: 15 }, () => []),
      heard: Array(15).fill(0),
      ends: [0, 0, 0],
    }),
    crossgrain: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      duo: false,
      local: Array.from({ length: 12 }, () => []),
    }),
    pogo: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      practice: true,
    }),
    daylight: () => ({
      page: 0,
      hour: 0,
      logs: Array.from({ length: 16 }, () => []),
      won: Array(16).fill(0),
    }),
    icingwheel: () => ({
      page: 0,
      last: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      slow: false,
      lane: 1,
      cursor: 0,
      custom: Array(24).fill(0),
      history: [],
    }),
    tribute: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    hoopjet: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      preview: true,
    }),
    darkroom: () => ({
      page: 0,
      logs: Array.from({ length: 14 }, () => []),
      album: Array.from({ length: 14 }, () => []),
      frames: Array(14).fill(0),
    }),
    mush: () => ({
      page: 0,
      leads: Array(12).fill(4),
      rears: Array(12).fill(4),
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    belfry: () => ({
      page: 0,
      mute: false,
      logs: Array.from({ length: 13 }, () => []),
      best: Array.from({ length: 13 }, () => []),
      pending: Array(13).fill(0),
    }),
    wipers: () => ({ page: 0, slow: false, best: Array(12).fill(0), runs: Array(12).fill(null) }),
    snowroll: () => ({
      page: 0,
      logs: Array.from({ length: 14 }, () => []),
      best: Array.from({ length: 14 }, () => []),
    }),
    tandem: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    highwire: () => ({
      page: 0,
      fast: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    vanishing: () => ({
      page: 0,
      hints: Array(24).fill(0),
      errors: Array(24).fill(0),
      medals: Array(24).fill(0),
      logs: Array.from({ length: 24 }, () => []),
      best: Array.from({ length: 24 }, () => []),
    }),
    nestfall: () => ({
      page: 0,
      peek: 1,
      logs: Array.from({ length: 14 }, () => []),
      best: Array.from({ length: 14 }, () => []),
    }),
    decant: () => ({
      page: 0,
      pick: Array(16).fill(0),
      logs: Array.from({ length: 16 }, () => []),
      best: Array.from({ length: 16 }, () => []),
    }),
    roost: () => ({
      page: 0,
      local: 0,
      logs: Array.from({ length: 20 }, () => []),
      best: Array.from({ length: 10 }, () => []),
    }),
    understudy: () => ({ path: [], ends: Array.from({ length: 12 }, () => []) }),
    swell: () => ({
      page: 0,
      shadow: 1,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    toast: () => ({
      page: 0,
      mark: Array(16).fill(0),
      logs: Array.from({ length: 16 }, () => []),
      best: Array.from({ length: 16 }, () => []),
    }),
    hitch: () => ({
      page: 0,
      gears: Array(12).fill(4),
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    quarry: () => ({
      page: 0,
      mode: 0,
      deals: Array(20).fill(0),
      logs: Array.from({ length: 30 }, () => []),
      best: Array.from({ length: 10 }, () => []),
    }),
    teeter: () => ({
      page: 0,
      plans: Array(12).fill(17),
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    crosskeep: () => ({
      page: 0,
      logs: Array.from({ length: 16 }, () => []),
      best: Array.from({ length: 16 }, () => []),
    }),
    almanac: () => ({
      last: Date.now(),
      tick: 0,
      glass: 0,
      pollen: 0,
      drops: 9,
      page: 0,
      beds: [0, 0, 3, 2, 3, 0, 0, 3, 2],
      age: [12, 4, 0, 0, 0, 0, 0, 0, 0],
      visits: Array(16).fill(0),
    }),
    showfloor: () => ({
      page: 0,
      orders: Array(10).fill(0),
      logs: Array.from({ length: 10 }, () => []),
      best: Array.from({ length: 10 }, () => []),
    }),
    quartet: () => ({ page: 0, slow: false, mute: false, best: Array(20).fill(0) }),
    tidemail: () => ({
      page: 0,
      grids: Array(20).fill(''),
      books: Array.from({ length: 20 }, () => []),
      stars: Array(20).fill(0),
      help: Array(20).fill(0),
    }),
    ribbon: () => ({
      page: 0,
      logs: Array.from({ length: 18 }, () => []),
      best: Array.from({ length: 18 }, () => []),
      stars: Array(18).fill(0),
    }),
    vaulting: () => ({
      page: 0,
      logs: Array.from({ length: 10 }, () => []),
      records: Array.from({ length: 10 }, () => []),
      ticks: Array(10).fill(0),
      points: Array(10).fill(0),
      trace: false,
    }),
    atlasair: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
      stars: Array(12).fill(0),
      help: Array(12).fill(0),
    }),
    harp: () => ({
      page: 0,
      ear: false,
      logs: Array.from({ length: 24 }, () => []),
      best: Array.from({ length: 24 }, () => []),
      medals: Array(24).fill(0),
      help: Array(24).fill(0),
    }),
    saucer: () => ({
      page: 0,
      trays: Array(12).fill(0),
      tests: Array.from({ length: 12 }, () => []),
      stars: Array(12).fill(0),
      done: Array(12).fill(0),
      help: Array(12).fill(0),
      rounds: Array(12).fill(0),
    }),
    boomerang: () => ({
      page: 0,
      plans: Array.from({ length: 12 }, () => [0, 0, 4, 4, 4]),
      best: Array.from({ length: 12 }, () => []),
      points: Array(12).fill(0),
    }),
    strata: () => ({
      page: 0,
      paths: Array.from({ length: 14 }, () => []),
      medals: Array(14).fill(0),
      help: Array(14).fill(0),
    }),
    skates: () => ({
      page: 0,
      speed: 1,
      logs: Array.from({ length: 30 }, () => []),
      best: Array.from({ length: 20 }, () => []),
    }),
    roots: () => ({
      page: 0,
      local: false,
      logs: Array.from({ length: 20 }, () => []),
      wins: Array(10).fill(0),
    }),
    poise: () => ({
      page: 0,
      logs: Array.from({ length: 14 }, () => []),
      records: Array.from({ length: 14 }, () => []),
      best: Array(14).fill(0),
    }),
    afterglow: () => ({
      page: 0,
      practice: false,
      pages: Array.from({ length: 32 }, () => []),
      best: Array.from({ length: 32 }, () => []),
    }),
    whaleway: () => ({ page: 0, logs: Array.from({ length: 12 }, () => []), best: Array(12).fill(-1) }),
    burrow: () => ({
      page: 0,
      wild: false,
      seeds: Array(10).fill(0),
      rows: Array.from({ length: 20 }, () => []),
      high: Array(20).fill(0),
    }),
    tethers: () => ({
      page: 0,
      active: Array(14).fill(0),
      drafts: Array.from({ length: 14 }, () => []),
      best: Array(14).fill(0),
    }),
    freekick: () => ({ page: 0, shots: Array(12).fill(10237), best: Array(12).fill(-1) }),
    operator: () => ({ goal: 2, log: [], records: Array.from({ length: 10 }, () => []) }),
    ferries: () => ({
      page: 0,
      local: false,
      logs: Array.from({ length: 20 }, () => []),
      wins: Array(10).fill(0),
    }),
    railflip: () => ({
      page: 0,
      practice: false,
      logs: Array.from({ length: 24 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    bento: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      hints: Array(12).fill(0),
      best: Array(12).fill(0),
    }),
    derby: () => ({ page: 0, parts: Array(12).fill(12), best: Array(12).fill(-1) }),
    parade: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      seeds: Array(12).fill(1),
      seen: Array(12).fill(0),
      best: Array(12).fill(0),
    }),
    seam: () => ({
      page: 0,
      wild: false,
      seed: 1,
      logs: Array.from({ length: 13 }, () => []),
      best: Array.from({ length: 13 }, () => []),
    }),
    sugar: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    loopline: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      best: Array(12).fill(0),
      hints: Array(12).fill(0),
    }),
    cloudbank: () => ({
      last: Date.now(),
      page: 0,
      auto: false,
      tick: 0,
      tank: 0,
      motor: 0,
      coins: 0,
      selected: 0,
      battery: 6,
      stock: [8, 0, 0, 0, 0],
      valves: [1, 0, 0, 0],
      reserve: [0, 0, 0, 0],
      done: Array(16).fill(0),
    }),
    puppet: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      records: Array.from({ length: 12 }, () => []),
    }),
    shuttle: () => ({ page: 0, local: false, wins: 0, logs: Array.from({ length: 9 }, () => []) }),
    twins: () => ({
      page: 0,
      edition: 0,
      best: Array(30).fill(0),
      rounds: Array.from({ length: 30 }, () => ({
        found: 0,
        missed: 0,
        helped: 0,
        errors: 0,
        hints: 0,
      })),
    }),
    parcel: () => ({
      page: 0,
      edition: 0,
      duo: false,
      wins: 0,
      logs: Array.from({ length: 48 }, () => []),
      drafts: Array(48).fill(3),
    }),
    dew: () => ({
      page: 0,
      practice: false,
      logs: Array.from({ length: 20 }, () => []),
      best: Array.from({ length: 20 }, () => []),
    }),
    wick: () => ({
      page: 0,
      cleared: 0,
      pins: [1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4].map((n) => Array(n).fill(0)),
    }),
    nightfair: () => ({ log: [], seen: 0, paths: Array.from({ length: 9 }, () => []) }),
    sluice: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      records: Array.from({ length: 12 }, () => []),
    }),
    batlight: () => ({
      page: 0,
      practice: false,
      pending: Array(10).fill(0),
      logs: Array.from({ length: 20 }, () => []),
      records: Array.from({ length: 20 }, () => []),
    }),
    orbits: () => ({
      page: 0,
      level: 0,
      logs: Array.from({ length: 32 }, () => []),
      wins: Array(8).fill(0),
    }),
    squall: () => ({
      page: 0,
      practice: false,
      best: Array(20).fill(0),
      rounds: Array.from({ length: 20 }, () => ({
        seed: 0,
        clock: 0,
        ice: 0,
        miss: 0,
        chain: 0,
        points: 0,
        errors: 0,
        mask: 0,
        typed: '',
      })),
    }),
    nacre: () => ({
      last: Date.now(),
      page: 0,
      rack: 0,
      pump: 0,
      cash: 0,
      tide: 0,
      pick: 0,
      selected: 0,
      crop: [0, 1, 2, 3, 4, 5],
      growth: Array(6).fill(0),
      box: Array(12).fill(0),
      done: Array(16).fill(0),
    }),
    fox: () => ({ page: 0, logs: Array.from({ length: 12 }, () => []), best: Array(12).fill(0) }),
    icing: () => ({
      page: 0,
      fine: false,
      knives: Array.from({ length: 12 }, () => [0, 0]),
      best: Array(12).fill(null),
      tries: Array(12).fill(0),
    }),
    pollen: () => ({
      page: 0,
      logs: Array.from({ length: 18 }, () => []),
      best: Array(18).fill(0),
      help: Array(18).fill(0),
    }),
    claw: () => ({
      page: 0,
      slow: false,
      spot: false,
      logs: Array.from({ length: 10 }, () => []),
      best: Array(10).fill(0),
    }),
    vowels: () => ({
      page: 0,
      drafts: [6, 7, 8, 8, 9, 8, 9, 8, 12, 9, 12, 10, 10, 12, 11, 10, 11, 9, 10, 11, 11, 12, 13, 11].map(
        (n) => '-'.repeat(n),
      ),
      history: Array.from({ length: 24 }, () => []),
      best: Array(24).fill(0),
      help: Array(24).fill(0),
    }),
    geodes: () => ({
      page: 0,
      steps: Array.from({ length: 16 }, () => []),
      records: Array.from({ length: 16 }, () => []),
      best: Array(16).fill(0),
    }),
    inlay: () => ({
      page: 0,
      level: 0,
      logs: Array.from({ length: 32 }, () => []),
      won: Array(8).fill(0),
    }),
    meadow: () => ({ page: 0, logs: Array.from({ length: 10 }, () => []), best: Array(10).fill(0) }),
    cylinder: () => ({
      page: 0,
      bookmark: 0,
      layer: false,
      slow: false,
      won: Array(12).fill(0),
      rolls: [6, 6, 8, 8, 8, 8, 10, 10, 10, 12, 12, 12, 16].map((n) => Array(n).fill(0)),
    }),
    carom: () => ({
      page: 0,
      line: 1,
      slow: false,
      clues: Array(12).fill(0),
      ages: Array(12).fill(0),
      cues: Array.from({ length: 12 }, () => []),
      best: Array.from({ length: 12 }, () => []),
    }),
    midnight: () => ({
      page: 0,
      wild: false,
      seed: 150,
      logs: Array.from({ length: 11 }, () => []),
      best: Array(11).fill(0),
    }),
    sheepdog: () => ({ page: 0, logs: Array.from({ length: 14 }, () => []), best: Array(14).fill(0) }),
    marbles: () => ({
      page: 0,
      slow: false,
      trace: true,
      best: Array(12).fill(0),
      age: Array(12).fill(0),
      track: Array.from({ length: 12 }, () => [3, 5, 5, 4]),
      record: Array.from({ length: 12 }, () => [3, 5, 5, 4]),
      undo: Array.from({ length: 12 }, () => []),
    }),
    pressroom: () => ({
      page: 0,
      best: Array(12).fill(0),
      files: Array.from({ length: 12 }, () => ({
        notes: [],
        pair: [],
        head: 0,
        corrections: 0,
        done: false,
      })),
    }),
    shoals: () => ({
      page: 0,
      tool: 2,
      logs: Array.from({ length: 16 }, () => []),
      won: Array(16).fill(0),
      help: Array(16).fill(0),
    }),
    portals: () => ({
      page: 0,
      local: false,
      assist: false,
      won: Array(8).fill(0),
      best: Array(16).fill(0),
      matches: Array.from({ length: 16 }, () => ({
        points: [0, 0],
        y: [220, 220],
        timer: [0, 0],
        x: 80,
        py: 220,
        vx: 0,
        vy: 0,
        age: 0,
        hits: 0,
        warps: 0,
        used: false,
        aim: 0,
        side: 0,
        target: 220,
      })),
    }),
    kaiten: () => ({
      page: 0,
      rush: false,
      logs: Array.from({ length: 20 }, () => []),
      best: Array(20).fill(0),
    }),
    dominoes: () => ({
      page: 0,
      pips: false,
      moves: Array.from({ length: 16 }, () => []),
      history: Array.from({ length: 16 }, () => []),
      best: Array(16).fill(0),
      help: Array(16).fill(0),
    }),
    bullseye: () => ({
      page: 0,
      study: false,
      logs: Array.from({ length: 24 }, () => []),
      clock: Array(24).fill(0),
      best: Array(24).fill(0),
    }),
    hinges: () => ({
      page: 0,
      words: Array.from({ length: 15 }, () => Array(7).fill('')),
      best: Array(15).fill(0),
      seen: Array(15).fill(0),
      hints: Array(15).fill(0),
    }),
    halfpipe: () => ({
      page: 0,
      slow: false,
      logs: Array.from({ length: 20 }, () => []),
      record: Array.from({ length: 20 }, () => []),
      age: Array(20).fill(0),
      best: Array(20).fill(0),
      won: Array(20).fill(0),
    }),
    firewind: () => ({
      page: 0,
      local: false,
      logs: Array.from({ length: 16 }, () => []),
      won: Array(8).fill(0),
    }),
    escapement: () => ({
      page: 0,
      still: false,
      logs: Array.from({ length: 14 }, () => []),
      best: Array(14).fill(0),
    }),
    quay: () => ({
      page: 0,
      park: 0,
      seed: 0,
      free: false,
      logs: Array.from({ length: 13 }, () => []),
      best: Array(13).fill(0),
    }),
    balcony: () => ({ page: 0, logs: Array.from({ length: 10 }, () => []), best: Array(10).fill(0) }),
    pigments: () => ({
      page: 0,
      pencil: false,
      tiles: Array.from({ length: 16 }, () => Array(16).fill(0)),
      history: Array.from({ length: 16 }, () => []),
      done: Array(16).fill(0),
    }),
    ripple: () => ({
      page: 0,
      study: false,
      age: Array(24).fill(0),
      best: Array(24).fill(0),
      logs: Array.from({ length: 24 }, () => []),
      records: Array.from({ length: 24 }, () => []),
    }),
    dugout: () => ({
      page: 0,
      free: false,
      seed: 0,
      park: 0,
      logs: Array.from({ length: 13 }, () => []),
      best: Array(13).fill(0),
    }),
    stitch: () => ({
      page: 0,
      hue: 0,
      logs: Array.from({ length: 14 }, () => []),
      best: Array(14).fill(0),
    }),
    bazaar: () => ({
      page: 0,
      free: false,
      seeds: Array.from({ length: 10 }, (_, i) => 37 + i * 71),
      logs: Array.from({ length: 20 }, () => []),
      best: Array(20).fill(0),
    }),
    radiance: () => ({
      page: 0,
      logs: Array.from({ length: 14 }, () => []),
      best: Array(14).fill(0),
      extra: Array(14).fill(0),
    }),
    pinball: () => ({
      page: 0,
      slow: false,
      power: 2,
      age: Array(8).fill(0),
      logs: Array.from({ length: 8 }, () => []),
      best: Array(8).fill(0),
      record: Array.from({ length: 8 }, () => [0, []]),
    }),
    shoves: () => ({
      page: 0,
      local: false,
      logs: Array.from({ length: 16 }, () => []),
      best: Array(8).fill(0),
    }),
    marquee: () => ({
      page: 0,
      playing: false,
      logs: Array.from({ length: 18 }, () => []),
      best: Array(18).fill(0),
    }),
    angler: () => ({
      page: 0,
      timed: false,
      logs: Array.from({ length: 20 }, () => []),
      best: Array(20).fill(0),
    }),
    alibi: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      offsets: Array(12).fill(0),
      best: Array(12).fill(0),
    }),
    orrery: () => ({
      page: 0,
      fine: false,
      tethers: false,
      angles: Array.from({ length: 12 }, () => [0, 0, 0]),
      awards: Array(12).fill(0),
    }),
    glade: () => ({
      page: 0,
      forecast: true,
      logs: Array.from({ length: 12 }, () => []),
      best: Array(12).fill(0),
    }),
    velo: () => ({ page: 0, logs: Array(10).fill(''), best: Array(10).fill(0) }),
    vista: () => ({ page: 0, logs: Array.from({ length: 16 }, () => []), cleared: Array(16).fill(0) }),
    soar: () => ({ page: 0, ghost: true, logs: Array(10).fill(''), records: Array(10).fill('') }),
    chime: () => ({ page: 0, logs: Array.from({ length: 12 }, () => []), best: Array(12).fill(0) }),
    bluff: () => ({
      page: 0,
      coach: false,
      seeds: [87932, 7291831, 728333, 113897, 513018, 747933, 615449, 729781],
      logs: Array.from({ length: 8 }, () => []),
      best: Array(8).fill(0),
    }),
    span: () => ({ page: 0, logs: Array.from({ length: 10 }, () => []), best: Array(10).fill(0) }),
    sowing: () => ({ page: 0, local: false, best: Array(8).fill(0), logs: Array(16).fill('') }),
    reel: () => ({
      page: 0,
      orders: Array(12).fill(''),
      tries: Array(12).fill(0),
      awards: Array(12).fill(0),
    }),
    circus: () => ({
      page: 0,
      slow: false,
      logs: Array.from({ length: 24 }, () => []),
      best: Array(24).fill(0),
    }),
    crag: () => ({ page: 0, logs: Array.from({ length: 12 }, () => []), best: Array(12).fill(0) }),
    inn: () => ({ page: 0, logs: Array(13).fill(''), best: Array(13).fill(0) }),
    archery: () => ({
      page: 0,
      logs: Array.from({ length: 12 }, () => []),
      aim: Array.from({ length: 12 }, () => [0, 25, 80]),
      best: Array(12).fill(0),
    }),
    haul: () => ({ page: 0, logs: Array.from({ length: 10 }, () => []), best: Array(10).fill(0) }),
    ember: () => ({ page: 0, best: Array(12).fill(0), logs: Array.from({ length: 12 }, () => []) }),
    toads: () => ({ page: 0, local: false, logs: Array(16).fill(''), best: Array(8).fill(0) }),
    pip: () => ({ page: 0, logs: Array(14).fill(''), best: Array(14).fill(0) }),
    bowl: () => ({
      mode: 0,
      page: 0,
      clear: 0,
      best: 0,
      logs: [[], []],
      drafts: Array.from({ length: 4 }, () => [0, 0, 0, 300]),
    }),
    mint: () => ({
      page: 0,
      seeds: [3, 0, 6, 9, 4, 18, 7, 12, 34, 64],
      logs: Array.from({ length: 10 }, () => []),
      hints: Array(10).fill(0),
      medals: Array(10).fill(0),
      pans: [4, 6, 9, 5, 8, 12, 6, 8, 7, 9].map((n) => '0'.repeat(n)),
    }),
    fence: () => ({
      page: 0,
      local: false,
      logs: Array.from({ length: 16 }, () => []),
      medals: Array(8).fill(0),
    }),
    winch: () => ({
      page: 0,
      logs: Array.from({ length: 10 }, () => []),
      records: Array.from({ length: 10 }, () => []),
    }),
    rungs: () => ({
      page: 0,
      seed: 62451,
      show: false,
      logs: Array.from({ length: 21 }, () => []),
      best: Array(20).fill(0),
    }),
    scope: () => ({ page: 0, logs: Array(12).fill(''), best: Array(12).fill('') }),
    hundred: () => ({ page: 0, map: false, logs: Array(10).fill(''), best: Array(10).fill(0) }),
    reef: () => ({
      page: 0,
      seed: 77291,
      logs: Array.from({ length: 11 }, () => []),
      best: Array(11).fill(0),
    }),
    halo: () => ({ page: 0, slow: false, runs: Array(22).fill(''), records: Array(22).fill('') }),
    patrol: () => ({ page: 0, fast: false, cards: Array(12).fill(''), best: Array(12).fill('') }),
    radio: () => ({
      page: 0,
      medals: Array(12).fill(0),
      hints: Array(12).fill(0),
      tweaks: Array(12).fill(0),
      mixes: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5].map((n) => Array(n).fill(0)),
    }),
    trick: () => ({
      page: 0,
      seed: 58210,
      bid: 3,
      logs: Array.from({ length: 13 }, () => []),
      medals: Array(12).fill(0),
      rewind: Array(12).fill(0),
    }),
    spark: () => ({
      page: 0,
      trace: false,
      angles: Array(12).fill(0),
      logs: Array.from({ length: 12 }, () => []),
      records: Array.from({ length: 12 }, () => []),
    }),
    fossil: () => ({
      page: 0,
      boards: Array(12).fill(''),
      assist: Array(12).fill(0),
      medals: Array(12).fill(0),
    }),
    orbit: () => ({ loop: 1, notes: 0, base: 0, found: 0, log: '', context: [] }),
    hide: () => ({
      page: 0,
      meter: true,
      album: Array.from({ length: 10 }, () => []),
      drafts: Array.from({ length: 10 }, () => [0, 360, 240, 0]),
    }),
    foil: () => ({
      page: 0,
      local: false,
      medals: Array(8).fill(0),
      ready: Array(8).fill(0),
      scouted: Array(8).fill(0),
      logs: Array(16).fill(''),
      drafts: Array(16).fill(''),
    }),
    shunt: () => ({ page: 0, logs: Array(12).fill(''), best: Array(12).fill(0) }),
    rook: () => ({
      page: 0,
      logs: Array(12).fill(''),
      closed: Array(12).fill(0),
      best: Array(12).fill(0),
      notes: Array(12).fill('000000'),
    }),
    piste: () => ({
      page: 0,
      slow: false,
      shadow: true,
      runs: Array(20).fill(''),
      best: Array(10).fill(''),
    }),
    vault: () => ({ page: 0, seed: 1, logs: Array(11).fill(''), best: Array(10).fill('') }),
    silk: () => ({ page: 0, logs: Array(12).fill(''), best: Array(12).fill(0) }),
    choir: () => ({ page: 0, slow: false, runs: Array(24).fill(''), records: Array(12).fill('') }),
    pantry: () => ({ page: 0, seed: 5921, logs: Array(17).fill(''), best: Array(16).fill(0) }),
    beaver: () => ({
      page: 0,
      logs: Array(10).fill(''),
      finished: Array(10).fill(0),
      best: Array(10).fill(0),
    }),
    skyhook: () => ({
      page: 0,
      auto: true,
      runs: Array.from({ length: 10 }, () => ({ wait: 0, times: [] })),
      best: Array.from({ length: 10 }, () => []),
    }),
    bramble: () => ({ page: 0, local: false, won: 0, logs: Array(16).fill('') }),
    press: () => ({
      page: 0,
      slot: 0,
      mirror: false,
      mode: 0,
      best: Array(12).fill(0),
      paths: Array(12).fill(''),
      canvases: Array(3).fill('0'.repeat(64)),
      practice: ['', '', ''],
    }),
    regatta: () => ({ page: 0, paths: Array(10).fill(''), best: Array(10).fill('') }),
    moth: () => ({
      page: 0,
      medals: Array(12).fill(0),
      entries: [4, 4, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7].map((size) => ({
        map: '0'.repeat(size),
        assisted: false,
      })),
    }),
    griddle: () => ({
      page: 0,
      medals: Array(10).fill(0),
      streak: Array(10).fill(0),
      runs: Array.from({ length: 10 }, () => ({ slow: false, t: 0, hits: [] })),
    }),
    bids: () => ({ page: 0, deal: 0, logs: Array(24).fill(''), best: Array(24).fill(0) }),
    koi: () => ({ page: 0, paths: Array(12).fill(''), best: Array(12).fill(0) }),
    velvet: () => ({
      page: 0,
      logs: Array(10).fill(''),
      best: Array(10).fill(0),
      crown: Array(10).fill(0),
    }),
    rink: () => ({
      page: 0,
      local: false,
      won: 0,
      gold: 0,
      best: Array(10).fill(0),
      aim: Array.from({ length: 10 }, () => [0, 6, 0]),
      match: { home: 0, shots: [], aim: [0, 6, 0] },
    }),
    attic: () => ({
      story: {
        room: 0,
        bag: 0,
        journal: 0,
        flags: 0,
        dials: [0, 0, 0],
        song: '',
        valves: [2, 3, 1, 2],
        outlet: 0,
        end: -1,
      },
      endings: 0,
    }),
    crater: () => ({ page: 0, length: 1, best: Array(10).fill(0), logs: Array(10).fill('') }),
    lift: () => ({ page: 0, logs: Array(10).fill(''), best: Array(10).fill(0), gold: 0, help: 0 }),
    court: () => ({ page: 0, rival: 0, logs: Array(24).fill(''), wins: Array(6).fill(0) }),
    kiln: () => ({
      page: 0,
      lastOrder: 0,
      best: Array(12).fill(0),
      logs: Array(13).fill(''),
      gold: 0,
      help: 0,
      paint: Array(13).fill(0),
      fired: Array(12).fill(0),
      shelf: [],
    }),
    starling: () => ({ page: 0, pace: 0, best: Array(10).fill(0), gold: 0 }),
    rescue: () => ({
      page: 0,
      medals: Array(12).fill(0),
      runs: Array.from({ length: 12 }, () => ({ mask: 0, pins: [], won: false, help: false })),
    }),
    rally: () => ({ page: 0, ghost: 0, logs: Array(12).fill(''), best: Array(12).fill('') }),
    grove: () => ({ page: 0, won: 0, logs: Array(8).fill(''), best: Array(8).fill(0) }),
    loom: () => ({
      page: 0,
      records: Array(12).fill(0),
      logs: Array(12).fill(''),
      gold: 0,
      help: 0,
      plain: false,
    }),
    beats: () => ({
      page: 0,
      records: Array(12).fill(0),
      tuning: Array.from({ length: 12 }, () => [0, 0, 0, 0]),
      logs: Array(12).fill(''),
      help: 0,
      gold: 0,
      bpm: 100,
      song: ['1000100010001010', '0000100000001000', '1010101010101010', '0000000100000010'],
    }),
    ice: () => ({
      mode: 0,
      drill: 0,
      drills: 0,
      titles: 0,
      logs: [[], [], [], []],
      seeds: [4, 6, 8, 0],
    }),
    lantern: () => ({
      page: 0,
      log: Array.from({ length: 16 }, () => []),
      best: Array(16).fill(0),
      gold: 0,
      hints: 0,
    }),
    brass: () => ({ level: 0, rig: 0, records: Array(8).fill(0), moves: '', medals: 0 }),
    post: () => ({
      page: 0,
      cleared: 0,
      gold: 0,
      drafts: Array.from({ length: 8 }, (_, i) => ({
        route: '0'.repeat(i < 2 ? 4 : 5),
        assisted: false,
        sent: false,
        notes: Array(i < 2 ? 4 : 5).fill(0),
      })),
    }),
    diver: () => ({ site: 0, stamps: Array(12).fill(0) }),
    museum: () => ({ pieces: Array(12).fill(0), work: 0, drafts: Array(12).fill(0) }),
    roommate: () => ({ choices: '', order: '', round: 0, endings: 0 }),
    npc: () => ({ seed: 0, season: 0, moves: '', won: 0 }),
    sculpt: () => ({ study: 0, cleared: 0, studio: [[[0, 0]], [[4, 3]], [[8, 6]]], gears: [2, 2, 2] }),
    blink: () => ({ room: 0, cleared: 0, history: '', gold: 0 }),
    nested: () => ({ plan: 0, path: '', solved: 0, perfect: 0 }),
    cosmos: () => ({ age: 0, dust: 0, angle: 0, thrust: 95, shots: 0 }),
    walk: () => ({
      last: Date.now(),
      leg: 0,
      walking: false,
      meters: 0,
      foot: 2,
      ride: 0,
      pet: 0,
      trail: 0,
      boost: 0,
      album: Array(24).fill(0),
      laps: 0,
    }),
    moon: () => ({ yaw: 0, pitch: 0, shots: 0, mode: 0, best: 0, color: 1, grid: Array(800).fill(0) }),
    century: () => ({
      last: 0,
      born: 0,
      era: 0,
      yearbook: 0,
      best: 0,
      crown: 0,
      grid: Array(36).fill(0),
      city: Array(36).fill(0),
      order: [],
      gifts: Array(18).fill(0),
    }),
    boil: () => ({
      last: Date.now(),
      tier: 0,
      heat: 0,
      rotor: 0,
      coil: 0,
      hits: 0,
      streak: 0,
      pumps: 0,
      parts: 0,
      slow: false,
    }),
    mural: () => ({
      last: Date.now(),
      tiles: Array(1000).fill(0),
      origins: Array(1000).fill(0),
      focus: 500,
      anchor: 500500,
      lens: 0,
      scanners: 0,
      dust: 0,
      found: 0,
      chain: 0,
      fraction: 0,
    }),
    charter: () => ({
      last: Date.now(),
      turn: 0,
      people: 12,
      food: 40,
      trust: 52,
      ideas: 0,
      woods: 50,
      policy: 0,
      running: false,
      elapsed: 0,
      legacy: 0,
      end: 0,
      works: 0,
      best: 0,
      news: [],
    }),
    rail: () => ({
      last: Date.now(),
      stop: 0,
      moving: false,
      elapsed: 0,
      engine: 0,
      paint: 0,
      coins: 10,
      cars: [0, 1],
      loads: [],
      chain: 0,
      shipped: 0,
      album: 0,
      taken: 0,
      receipt: [0, 0],
    }),
    aquarium: () => ({ caves: 0, fish: 0, start: 0, done: 0, perfect: 0, history: [], born: false }),
    tower: () => ({ decor: 0, style: 0, mine: 0, built: 0, order: [], local: [] }),
    island: () => ({ changes: 0, best: 0 }),
    tree: () => ({ seeds: 0, solved: 0, given: 0 }),
    bottles: () => ({ trips: 0, posted: 0, credits: 0, outgoing: 0, seen: [], latest: [] }),
    walker: () => ({ page: 0, cleared: 0, gold: 0 }),
    keepsake: () => ({
      last: 0,
      longest: 0,
      visits: 0,
      round: 0,
      choices: [],
      step: 0,
      stars: 0,
      errors: 0,
      peeked: false,
    }),
    loading: () => ({ cleared: 0, found: 0, jammed: false }),
    foundry: () => ({
      tier: 0,
      stock: 0,
      auto: 0,
      depth: 0,
      last: Date.now(),
      wire: [0, 1, 0],
      soldered: false,
      code: [],
      task: 0,
      programs: 0,
    }),
    ridge: () => ({
      x: 60,
      width: 1,
      dust: Array(121).fill(0),
      rock: Array(121).fill(0),
      trees: Array(121).fill(0),
      season: 0,
      flags: 0,
      seed: 57,
      grains: 0,
      silt: 0,
      wind: 0,
      remainder: 0,
      last: Date.now(),
    }),
    melt: () => ({ cleared: 0, best: Array(5).fill(0) }),
    still: () => ({ cleared: 0, gold: 0 }),
    interview: () => ({ path: '', ends: 0 }),
    archive: () => ({ fixed: 0, mistakes: 0, entry: '', offset: 0, invert: false }),
    undo: () => ({ cleared: 0, room: 0, best: Array(12).fill(0) }),
    resize: () => ({ cleared: 0, room: 0, perfect: 0 }),
    sand: () => ({ world: [], discoveries: 0 }),
    tilt: () => ({ cleared: 0, room: 0, stars: Array(24).fill(0) }),
    janitor: () => ({ contracts: 0, best: 0 }),
    liquid: () => ({ cleared: 0, stage: 0, records: Array(6).fill(0) }),
    planet: () => ({
      tiles: Array(384).fill(0),
      people: 0,
      age: 0,
      tech: 0,
      last: Date.now(),
      event: 0,
    }),
    server: () => ({
      cash: 25,
      cpu: 1,
      ram: 1,
      disk: 1,
      net: 1,
      cooling: 1,
      sites: 0,
      regions: 1,
      last: Date.now(),
    }),
    download: () => ({
      mb: 0,
      line: 0,
      credits: 0,
      manager: 0,
      mirror: 0,
      fault: 0,
      next: 45,
      last: Date.now(),
    }),
    ranch: () => ({ ram: 16, coins: 12, pets: [0], last: Date.now() }),
    button: () => ({ presses: 0 }),
    escape: () => ({ step: 0, ends: 0 }),
    dig: () => ({ layer: 0, tiles: Array(40).fill(0), finds: 0, brush: 0 }),
    golf: () => ({ hole: 0, shots: 0 }),
    mines: () => ({
      x: 0,
      y: 0,
      seed: 194,
      map: {},
      safe: 0,
      gems: 0,
      blasts: 0,
      first: true,
      daily: 0,
      goal: 0,
    }),
  };
  const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
  const range = (n, max = 1e15) => Number.isFinite(n) && n >= 0 && n <= max;
  const list = (a, n, max) => Array.isArray(a) && a.length === n && a.every((x) => int(x, max));
  function valid(id, s) {
    if (
      !Object.hasOwn(start, id) ||
      !s ||
      typeof s !== 'object' ||
      Object.keys(
        id === 'fieldglass'
          ? { double: false, pairs: [], prints: [], ...s }
          : id === 'aquarium'
            ? { caves: 0, ...s }
            : id === 'tower'
              ? { decor: 0, ...s }
              : s,
      )
        .sort()
        .join() !== Object.keys(start[id]()).sort().join()
    )
      return false;
    if ('last' in s && (!Number.isSafeInteger(s.last) || s.last < 0)) return false;
    switch (id) {
      case 'undo':
        return int(s.cleared, 12) && int(s.room, Math.min(11, s.cleared)) && list(s.best, 12, 84);
      case 'resize':
        return (
          int(s.cleared, 16) &&
          int(s.room, Math.min(15, s.cleared)) &&
          int(s.perfect, (1 << s.cleared) - 1)
        );
      case 'interview':
        return int(s.ends, 127) && typeof s.path === 'string' && /^[0-3]{0,12}$/.test(s.path);
      case 'archive':
        return (
          int(s.fixed, 4) &&
          int(s.mistakes) &&
          int(s.offset, 7) &&
          typeof s.invert === 'boolean' &&
          typeof s.entry === 'string' &&
          [/^[LEAFKOPR]{0,4}$/, /^[0-3]{0,4}$/, /^$/, /^[012]{0,3}$/, /^$/][s.fixed].test(s.entry)
        );
      case 'melt':
        return int(s.cleared, 5) && list(s.best, 5, 10000);
      case 'still':
        return int(s.cleared, 5) && int(s.gold, (1 << s.cleared) - 1);
      case 'foundry':
        return (
          int(s.tier, 9) &&
          range(s.stock, 4400000) &&
          int(s.auto, 4) &&
          int(s.depth) &&
          list(s.wire, 3, 3) &&
          typeof s.soldered === 'boolean' &&
          Array.isArray(s.code) &&
          s.code.length <= 3 &&
          s.code.every((v) => int(v, 4)) &&
          int(s.task, 5) &&
          int(s.programs, 63) &&
          (!s.task || !!(s.programs & 1))
        );
      case 'ridge':
        return (
          int(s.x, 120) &&
          int(s.width, 2) &&
          int(s.season, 3) &&
          int(s.flags, 63) &&
          int(s.seed, 4294967295) &&
          int(s.wind, 6) &&
          range(s.remainder, 1) &&
          int(s.grains) &&
          int(s.silt) &&
          list(s.dust, 121, 160) &&
          list(s.rock, 121, 160) &&
          list(s.trees, 121, 1) &&
          s.rock.every((h, i) => h + s.dust[i] <= 160) &&
          s.rock.reduce((n, h, i) => n + h + s.dust[i], s.silt) === s.grains
        );
      case 'loading':
        return (
          int(s.cleared, 10) &&
          int(s.found, 7) &&
          typeof s.jammed === 'boolean' &&
          (s.cleared !== 10 || (s.found === 7 && !s.jammed))
        );
      case 'walker':
        return (
          int(s.cleared, 14) && int(s.page, Math.min(13, s.cleared)) && int(s.gold, (1 << s.cleared) - 1)
        );
      case 'keepsake':
        return (
          Number.isSafeInteger(s.longest) &&
          s.longest >= 0 &&
          int(s.visits) &&
          int(s.round, 12) &&
          Array.isArray(s.choices) &&
          s.choices.length <= 8 &&
          s.choices.length >= Math.min(8, s.round) &&
          s.choices.every((x) => int(x, 2)) &&
          int(
            s.step,
            s.round === 12 || (s.round < 8 && s.choices.length === s.round) ? 0 : Math.min(2, s.round),
          ) &&
          int(s.stars, (1 << s.round) - 1) &&
          int(s.errors) &&
          typeof s.peeked === 'boolean'
        );
      case 'island':
        return int(s.changes) && int(s.best, 80);
      case 'tree':
        return int(s.seeds) && int(s.solved) && int(s.given) && s.seeds + s.given === s.solved;
      case 'bottles':
        return (
          int(s.trips) &&
          int(s.posted) &&
          int(s.credits) &&
          s.posted + s.credits === s.trips &&
          int(s.outgoing) &&
          Array.isArray(s.seen) &&
          s.seen.length <= 64 &&
          s.seen.every((x) => int(x)) &&
          Array.isArray(s.latest) &&
          (!s.latest.length ||
            (s.latest.length === 3 && int(s.latest[0]) && int(s.latest[1], 23) && int(s.latest[2], 5)))
        );
      case 'aquarium':
        return (
          (s.caves === undefined || int(s.caves, 7)) &&
          int(s.fish, 65535) &&
          int(s.start, 65535) &&
          int(s.done) &&
          int(s.perfect, s.done) &&
          typeof s.born === 'boolean' &&
          Array.isArray(s.history) &&
          s.history.length <= 32 &&
          list(s.history, s.history.length, 65535) &&
          (s.history.length > 0 || s.fish === s.start)
        );
      case 'tower':
        return (
          (s.decor === undefined || int(s.decor, 255)) &&
          int(s.style, 7) &&
          int(s.mine) &&
          int(s.built) &&
          Array.isArray(s.order) &&
          s.order.length <= 7 &&
          list(s.order, s.order.length, 6) &&
          new Set(s.order).size === s.order.length &&
          list(s.local, Math.min(4, s.built), 0xffffffff)
        );
      case 'charter':
        return (
          int(s.turn, 24) &&
          int(s.people, 60) &&
          int(s.food, 100) &&
          int(s.trust, 100) &&
          int(s.ideas, 999) &&
          int(s.woods, 100) &&
          int(s.policy, 3) &&
          typeof s.running === 'boolean' &&
          int(s.elapsed, 14999) &&
          int(s.legacy, 63) &&
          int(s.end, 6) &&
          (s.end ? !s.running && !!(s.legacy & (1 << (s.end - 1))) : s.turn < 24) &&
          int(s.works, 31) &&
          int(s.best, 24) &&
          Array.isArray(s.news) &&
          s.news.length <= 7 &&
          s.news.every(
            (a) =>
              Array.isArray(a) &&
              a.length === 2 &&
              int(a[0], s.turn) &&
              typeof a[1] === 'string' &&
              a[1].length <= 128,
          )
        );
      case 'rail':
        return (
          int(s.stop) &&
          typeof s.moving === 'boolean' &&
          int(s.engine, 4) &&
          int(s.elapsed, s.moving ? (24 - 4 * s.engine) * 1000 - 1 : 0) &&
          int(s.paint, 5) &&
          int(s.coins, 1e13) &&
          Array.isArray(s.cars) &&
          s.cars.length >= 2 &&
          s.cars.length <= 6 &&
          list(s.cars, s.cars.length, 5) &&
          new Set(s.cars).size === s.cars.length &&
          Array.isArray(s.loads) &&
          s.loads.length <= s.cars.length &&
          s.loads.every(
            (a) =>
              Array.isArray(a) &&
              a.length === 3 &&
              int(a[0], 5) &&
              int(a[1], s.stop + 6) &&
              a[1] > s.stop &&
              int(a[2], 36),
          ) &&
          int(s.chain, 6) &&
          int(s.shipped, 1e10) &&
          int(s.album, 63) &&
          int(s.taken, 7) &&
          list(s.receipt, 2, 1000)
        );
      case 'boil':
        return (
          int(s.tier, 8) &&
          range(s.heat, [24, 115, 620, 4100, 30000, 240000, 2000000, 18000000, 160000000][s.tier]) &&
          int(s.rotor, 5) &&
          int(s.coil, 5) &&
          int(s.pumps) &&
          int(s.hits, s.pumps) &&
          int(s.streak, 5) &&
          int(s.parts) &&
          typeof s.slow === 'boolean'
        );
      case 'mural':
        return (
          list(s.tiles, 1000, 1000000) &&
          list(s.origins, 1000, 999999) &&
          int(s.focus, 999) &&
          int(s.anchor, 999999) &&
          int(s.lens, 20) &&
          int(s.scanners, 6) &&
          int(s.dust, 2e9) &&
          int(s.found, 1023) &&
          int(s.chain) &&
          range(s.fraction, 1)
        );
      case 'walk':
        return (
          int(s.leg, 24) &&
          typeof s.walking === 'boolean' &&
          range(
            s.meters,
            [
              40, 110, 180, 800, 1200, 1800, 2400, 7500, 9000, 15000, 18000, 24000, 30000, 104000,
              150000, 190000, 230000, 290000, 350000, 1040000, 1550000, 2100000, 3000000, 4500000, 0,
            ][s.leg],
          ) &&
          (!s.walking || s.leg < 24) &&
          int(s.foot, 2) &&
          int(s.ride, 4) &&
          [0, 3, 7, 13, 19][s.ride] <= s.leg &&
          int(s.pet, 3) &&
          [0, 2, 9, 15][s.pet] <= s.leg &&
          int(s.trail, 1) &&
          range(s.boost, 90) &&
          list(s.album, 24, 3) &&
          int(s.laps)
        );
      case 'moon':
        return (
          int(s.yaw, 39) &&
          int(s.pitch + 10, 19) &&
          int(s.shots) &&
          int(s.mode, 2) &&
          int(s.best, 800) &&
          int(s.color, 5) &&
          s.color > 0 &&
          list(s.grid, 800, 5) &&
          s.grid.filter(Boolean).length === s.best
        );
      case 'century':
        return (
          int(s.born, 1e14) &&
          s.last >= s.born &&
          s.last <= 1e14 &&
          int(s.era, 17) &&
          int(s.yearbook) &&
          int(s.best, 256) &&
          int(s.crown, s.best) &&
          list(s.grid, 36, 4) &&
          list(s.city, 36, 4) &&
          Array.isArray(s.order) &&
          list(s.order, s.grid.filter(Boolean).length, 35) &&
          new Set(s.order).size === s.order.length &&
          s.order.every((i) => s.grid[i]) &&
          list(s.gifts, 18, 2) &&
          s.gifts.every((v, i) => !v || i <= s.era)
        );
      case 'nested':
        return (
          int(s.plan, 11) &&
          typeof s.path === 'string' &&
          /^[0-4]{0,512}$/.test(s.path) &&
          int(s.solved, 4095) &&
          int(s.perfect, 4095) &&
          (s.solved & s.perfect) === s.perfect &&
          (s.plan === 0 || !!(s.solved & (1 << (s.plan - 1))))
        );
      case 'cosmos':
        return (
          int(s.age, 7) &&
          int(s.dust, [0, 1, 2, 3, 4, 5, 0, 0][s.age]) &&
          Number.isInteger(s.angle) &&
          Math.abs(s.angle) <= 110 &&
          int(s.thrust, 185) &&
          s.thrust >= 40 &&
          int(s.shots)
        );
      case 'sculpt':
        return (
          int(s.cleared, 12) &&
          int(s.study, Math.min(s.cleared, 11)) &&
          list(s.gears, 3, 4) &&
          Array.isArray(s.studio) &&
          s.studio.length === 3 &&
          s.studio.every(
            (path, i) =>
              Array.isArray(path) &&
              path.length > 0 &&
              path.length <= 32 &&
              path.every(
                (v, j) =>
                  list(v, 2, 8) &&
                  v[1] <= 6 &&
                  (j === 0
                    ? v[0] === 4 * i && v[1] === 3 * i
                    : Math.abs(v[0] - path[j - 1][0]) + Math.abs(v[1] - path[j - 1][1]) === 1),
              ),
          )
        );
      case 'blink':
        return (
          int(s.cleared, 12) &&
          int(s.room, Math.min(s.cleared, 11)) &&
          typeof s.history === 'string' &&
          /^[LFR]{0,250}$/.test(s.history) &&
          int(s.gold, (1 << s.cleared) - 1)
        );
      case 'npc':
        return (
          int(s.seed, 15) &&
          int(s.season, 2) &&
          int(s.won, 7) &&
          typeof s.moves === 'string' &&
          /^[a-p]{0,21}$/.test(s.moves)
        );
      case 'roommate':
        return (
          typeof s.choices === 'string' &&
          /^[012]{0,6}$/.test(s.choices) &&
          typeof s.order === 'string' &&
          (s.order === '' || (s.order.length === 4 && s.order.split('').sort().join('') === '0123')) &&
          int(s.round, 23) &&
          int(s.endings, 15)
        );
      case 'museum':
        return list(s.pieces, 12, 134217727) && int(s.work, 11) && list(s.drafts, 12, 134217727);
      case 'diver':
        return (
          list(s.stamps, 12, 2) &&
          int(s.site, 11) &&
          s.stamps.slice(0, s.site).every(Boolean) &&
          s.stamps.every((x, i) => !x || !i || s.stamps[i - 1])
        );
      case 'post':
        return (
          int(s.cleared, 8) &&
          int(s.page, Math.min(7, s.cleared)) &&
          int(s.gold, (1 << s.cleared) - 1) &&
          Array.isArray(s.drafts) &&
          s.drafts.length === 8 &&
          s.drafts.every((d, i) => {
            const n = i < 2 ? 4 : 5;
            return (
              d &&
              Object.keys(d).sort().join() === 'assisted,notes,route,sent' &&
              typeof d.assisted === 'boolean' &&
              typeof d.sent === 'boolean' &&
              list(d.notes, n, (1 << n) - 1) &&
              typeof d.route === 'string' &&
              (i < 2 ? /^[0-4]{4}$/ : /^[0-5]{5}$/).test(d.route) &&
              new Set(d.route.replaceAll('0', '')).size === d.route.replaceAll('0', '').length &&
              (!d.sent || (i < s.cleared && !d.route.includes('0') && !d.assisted))
            );
          })
        );
      case 'brass':
        return (
          int(s.level, 7) &&
          int(s.rig, 2) &&
          list(s.records, 8, 30) &&
          s.records.every((x, i) => !x || !i || s.records[i - 1]) &&
          s.level <= s.records.filter(Boolean).length &&
          typeof s.moves === 'string' &&
          /^[0-5]{0,30}$/.test(s.moves) &&
          int(s.medals, (1 << s.records.filter(Boolean).length) - 1)
        );
      case 'lantern':
        return (
          int(s.page, 15) &&
          list(s.best, 16, 9) &&
          s.best.every((x, i) => !x || !i || s.best[i - 1]) &&
          s.page <= s.best.filter(Boolean).length &&
          Array.isArray(s.log) &&
          s.log.length === 16 &&
          s.log.every((a) => Array.isArray(a) && a.length <= 14 && list(a, a.length, 80)) &&
          int(s.gold, (1 << s.best.filter(Boolean).length) - 1) &&
          int(s.hints, 65535)
        );
      case 'ice':
        return (
          int(s.mode, 4) &&
          int(s.drill, 5) &&
          int(s.drills, 63) &&
          int(s.titles, 7) &&
          list(s.seeds, 4, 999999) &&
          Array.isArray(s.logs) &&
          s.logs.length === 4 &&
          s.logs.every(
            (log) =>
              Array.isArray(log) &&
              log.length <= 30 &&
              log.every(
                (t) =>
                  Array.isArray(t) &&
                  t.length === 4 &&
                  Number.isInteger(t[0]) &&
                  Math.abs(t[0]) <= 22 &&
                  int(t[1], 125) &&
                  t[1] >= 42 &&
                  [-1, 0, 1].includes(t[2]) &&
                  Array.isArray(t[3]) &&
                  t[3].length <= 67 &&
                  list(t[3], t[3].length, 1200) &&
                  t[3].every((n, i) => !i || n > t[3][i - 1]),
              ),
          )
        );
      case 'beats':
        return (
          int(s.page, 11) &&
          list(s.records, 12, 200) &&
          s.records.every((x, i) => !x || !i || s.records[i - 1]) &&
          s.page <= s.records.filter(Boolean).length &&
          Array.isArray(s.tuning) &&
          s.tuning.length === 12 &&
          s.tuning.every((v, i) => list(v, 4, i < 5 ? 15 : i < 9 ? 23 : 31)) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (log, i) =>
              typeof log === 'string' &&
              (i < 3 ? /^[A-F]{0,200}$/ : i < 7 ? /^[A-I]{0,200}$/ : /^[A-L]{0,200}$/).test(log),
          ) &&
          int(s.help, 4095) &&
          int(s.gold, (1 << s.records.filter(Boolean).length) - 1) &&
          int(s.bpm, 160) &&
          s.bpm >= 60 &&
          s.bpm % 10 === 0 &&
          Array.isArray(s.song) &&
          s.song.length === 4 &&
          s.song.every((v) => typeof v === 'string' && /^[01]{16}$/.test(v))
        );
      case 'loom':
        return (
          int(s.page, 11) &&
          list(s.records, 12, 200) &&
          s.records.every((x, i) => !x || !i || s.records[i - 1]) &&
          s.page <= s.records.filter(Boolean).length &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (log) =>
              typeof log === 'string' && log.length % 2 === 0 && /^[A-FHJK-PRT-Y]{0,400}$/.test(log),
          ) &&
          int(s.gold, (1 << s.records.filter(Boolean).length) - 1) &&
          int(s.help, 4095) &&
          typeof s.plain === 'boolean'
        );
      case 'grove':
        return (
          int(s.page, 7) &&
          int(s.won, 255) &&
          !(s.won & (s.won + 1)) &&
          (s.page === 0 || !!(s.won & (1 << (s.page - 1)))) &&
          Array.isArray(s.logs) &&
          s.logs.length === 8 &&
          s.logs.every((v) => typeof v === 'string' && /^[0-9ab]{0,140}$/.test(v)) &&
          list(s.best, 8, 999)
        );
      case 'rally':
        return (
          int(s.page, 11) &&
          int(s.ghost, 2) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => typeof r === 'string' && /^[1-9]{0,120}$/.test(r)),
          )
        );
      case 'rescue':
        return (
          int(s.page, 11) &&
          list(s.medals, 12, 2) &&
          Array.isArray(s.runs) &&
          s.runs.length === 12 &&
          s.runs.every(
            (r, i) =>
              r &&
              int(r.mask, (1 << [4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 8, 9][i]) - 1) &&
              Array.isArray(r.pins) &&
              r.pins.length <= (i < 3 ? 1 : i < 9 ? 2 : 3) &&
              new Set(r.pins).size === r.pins.length &&
              r.pins.every((k) => int(k, 48)) &&
              typeof r.won === 'boolean' &&
              typeof r.help === 'boolean' &&
              (!r.won || s.medals[i] > 0),
          )
        );
      case 'starling':
        return (
          int(s.page, 9) &&
          int(s.pace, 2) &&
          int(s.gold, 1023) &&
          list(s.best, 10, 30) &&
          s.best.every((n, i) => {
            const t = [11, 26, 21, 24, 25, 17, 25, 24, 27, 30][i];
            return (!n || n >= Math.ceil(0.72 * t)) && n <= t && (!(s.gold & (1 << i)) || n === t);
          })
        );
      case 'kiln':
        return (
          int(s.page, 12) &&
          int(s.lastOrder, 11) &&
          int(s.gold, 4095) &&
          int(s.help, 4095) &&
          list(s.best, 12, 100) &&
          list(s.paint, 13, 15) &&
          list(s.fired, 12, 15) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          s.logs.every((l) => typeof l === 'string' && /^[a-ps-v]{0,100}$/.test(l)) &&
          Array.isArray(s.shelf) &&
          s.shelf.length <= 6 &&
          s.shelf.every(
            (v) =>
              typeof v === 'string' &&
              /^[1-9]{7}[0-9a-f]$/.test(v) &&
              [...v.slice(0, 7)].reduce((n, x) => n + Number(x), 0) === 28,
          )
        );
      case 'court':
        return (
          int(s.page, 5) &&
          int(s.rival, 3) &&
          list(s.wins, 6, 7) &&
          Array.isArray(s.logs) &&
          s.logs.length === 24 &&
          s.logs.every(
            (v, i) =>
              typeof v === 'string' && /^[A-Za-w]{0,16}$/.test(v) && (i % 4 === 3 || v.length % 2 === 0),
          )
        );
      case 'lift':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 36) &&
          int(s.gold, 1023) &&
          int(s.help, 1023) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((l) => typeof l === 'string' && /^[A-G+=-]{0,36}$/.test(l))
        );
      case 'crater':
        return (
          int(s.page, 9) &&
          [1, 2, 4].includes(s.length) &&
          list(s.best, 10, 186) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((l) => typeof l === 'string' && /^[0-5]{0,120}$/.test(l))
        );
      case 'attic':
        return (
          int(s.endings, 15) &&
          !!s.story &&
          int(s.story.room, 4) &&
          int(s.story.bag, 127) &&
          int(s.story.journal, 255) &&
          int(s.story.flags, 63) &&
          list(s.story.dials, 3, 9) &&
          list(s.story.valves, 4, 3) &&
          typeof s.story.song === 'string' &&
          (/^[012]{0,5}$/.test(s.story.song) || s.story.song === '201002') &&
          int(s.story.outlet, 2) &&
          (s.story.end === -1 ||
            (int(s.story.end, 3) && s.story.room === 4 && !!(s.endings & (1 << s.story.end))))
        );
      case 'rink':
        return (
          int(s.page, 9) &&
          typeof s.local === 'boolean' &&
          int(s.won, 1023) &&
          int(s.gold, 1023) &&
          !(s.gold & ~s.won) &&
          list(s.best, 10, 62) &&
          Array.isArray(s.aim) &&
          s.aim.length === 10 &&
          !!s.match &&
          int(s.match.home, 9) &&
          Array.isArray(s.match.shots) &&
          s.match.shots.length <= 6 &&
          [...s.aim, ...s.match.shots, s.match.aim].every(
            (v) =>
              Array.isArray(v) &&
              v.length === 3 &&
              Number.isInteger(v[0]) &&
              Math.abs(v[0]) <= 68 &&
              v[0] % 2 === 0 &&
              int(v[1], 10) &&
              v[1] > 0 &&
              int(v[2], 7),
          )
        );
      case 'velvet':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 80) &&
          list(s.crown, 10, 80) &&
          s.crown.every((x, i) => !x || (s.best[i] > 0 && s.best[i] <= x)) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((log) => typeof log === 'string' && /^[urdlwURDLW]{0,80}$/.test(log))
        );
      case 'koi':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 150) &&
          Array.isArray(s.paths) &&
          s.paths.length === 12 &&
          s.paths.every((log) => typeof log === 'string' && /^[a-t]{0,150}$/.test(log))
        );
      case 'bids':
        return (
          int(s.page, 7) &&
          int(s.deal, 2) &&
          list(s.best, 24, 100) &&
          Array.isArray(s.logs) &&
          s.logs.length === 24 &&
          s.logs.every(
            (log) =>
              typeof log === 'string' &&
              /^[0-9a-d]{0,7}$/.test(log) &&
              new Set([...log].map((c) => parseInt(c, 16) % 7)).size === log.length,
          )
        );
      case 'griddle':
        return (
          int(s.page, 9) &&
          list(s.medals, 10, 3) &&
          list(s.streak, 10, 30) &&
          Array.isArray(s.runs) &&
          s.runs.length === 10 &&
          s.runs.every(
            (r) =>
              r &&
              typeof r.slow === 'boolean' &&
              int(r.t, 3600) &&
              Array.isArray(r.hits) &&
              r.hits.length <= 90 &&
              r.hits.every(
                (v, k) =>
                  int(v, 3 * r.t + 2) && (!k || Math.floor(v / 3) >= Math.floor(r.hits[k - 1] / 3)),
              ),
          )
        );
      case 'moth':
        return (
          int(s.page, 11) &&
          list(s.medals, 12, 2) &&
          Array.isArray(s.entries) &&
          s.entries.length === 12 &&
          s.entries.every((r, i) => {
            const n = [4, 4, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7][i];
            if (
              !r ||
              typeof r.assisted !== 'boolean' ||
              typeof r.map !== 'string' ||
              r.map.length !== n ||
              !/^[0-7]+$/.test(r.map)
            )
              return false;
            const v = [...r.map].filter((c) => c !== '0');
            return v.every((c) => +c <= n) && new Set(v).size === v.length;
          })
        );
      case 'regatta':
        return (
          int(s.page, 9) &&
          [s.paths, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((log) => typeof log === 'string' && /^[0-8]{0,99}$/.test(log)),
          )
        );
      case 'press':
        return (
          int(s.page, 11) &&
          int(s.slot, 2) &&
          typeof s.mirror === 'boolean' &&
          int(s.mode, 2) &&
          list(s.best, 12, 180) &&
          Array.isArray(s.canvases) &&
          s.canvases.length === 3 &&
          s.canvases.every((v) => typeof v === 'string' && /^[0-7]{64}$/.test(v)) &&
          (s.mode !== 2 || /[1-7]/.test(s.canvases[s.slot])) &&
          [s.paths, s.practice].every(
            (a, j) =>
              Array.isArray(a) &&
              a.length === (j ? 3 : 12) &&
              a.every((v) => typeof v === 'string' && /^[a-r]{0,180}$/.test(v)),
          )
        );
      case 'bramble':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          int(s.won, 255) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((v) => typeof v === 'string' && /^(?:[a-zA-W]{2}){0,47}$/.test(v))
        );
      case 'skyhook':
        return (
          int(s.page, 9) &&
          typeof s.auto === 'boolean' &&
          [s.runs, s.best].every(
            (a, j) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((r, i) => {
                const n = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6][i],
                  times = j ? r : r?.times;
                return (
                  Array.isArray(times) &&
                  times.length <= n &&
                  (!j || !times.length || times.length === n) &&
                  times.every((t) => int(t, 1440)) &&
                  (j || int(r.wait, 1440))
                );
              }),
          )
        );
      case 'beaver':
        return (
          int(s.page, 9) &&
          list(s.finished, 10, 1) &&
          list(s.best, 10, 120) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((v) => typeof v === 'string' && /^[0-z]{0,120}$/.test(v))
        );
      case 'pantry':
        return (
          int(s.page, 16) &&
          int(s.seed, 999999999) &&
          list(s.best, 16, 52) &&
          Array.isArray(s.logs) &&
          s.logs.length === 17 &&
          s.logs.every((v) => typeof v === 'string' && /^[A-Za-v]{0,6}$/.test(v))
        );
      case 'choir':
        return (
          int(s.page, 11) &&
          typeof s.slow === 'boolean' &&
          [s.runs, s.records].every(
            (a, j) =>
              Array.isArray(a) &&
              a.length === (j ? 12 : 24) &&
              a.every((v, i) => {
                const n = [32, 48, 48, 48, 64, 64, 64, 64, 64, 64, 80, 80][i % 12] * 20;
                return (
                  typeof v === 'string' &&
                  v.length <= n &&
                  (!j || !v || v.length === n) &&
                  /^[0-6]*$/.test(v)
                );
              }),
          )
        );
      case 'silk':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 99) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every((v) => typeof v === 'string' && /^[!-z]{0,99}$/.test(v))
        );
      case 'vault':
        return (
          int(s.page, 10) &&
          int(s.seed, 999999999) &&
          [s.logs, s.best].every(
            (a, i) =>
              Array.isArray(a) &&
              a.length === 11 - i &&
              a.every(
                (v) =>
                  typeof v === 'string' &&
                  /^[012]{0,14}$/.test(v) &&
                  (!i || !v || v.length === 14) &&
                  [...v].every((c, j) => j % 2 === 0 || c !== v[j - 1]),
              ),
          )
        );
      case 'piste':
        return (
          int(s.page, 9) &&
          typeof s.slow === 'boolean' &&
          typeof s.shadow === 'boolean' &&
          [s.runs, s.best].every(
            (a, i) =>
              Array.isArray(a) &&
              a.length === (i ? 10 : 20) &&
              a.every((v) => typeof v === 'string' && /^[0-8]{0,1500}$/.test(v)),
          )
        );
      case 'rook':
        return (
          int(s.page, 11) &&
          list(s.closed, 12, 1) &&
          list(s.best, 12, 24) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every((v) => typeof v === 'string' && /^[!-k]{0,24}$/.test(v)) &&
          Array.isArray(s.notes) &&
          s.notes.length === 12 &&
          s.notes.every(
            (v, i) =>
              typeof v === 'string' &&
              /^[012]{5}[0-4]$/.test(v) &&
              Number(v[5]) < (i < 2 ? 3 : i < 6 ? 4 : 5) &&
              (i === 5 || i >= 8 || !v.slice(0, 5).includes('2')),
          )
        );
      case 'shunt':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 240) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (v) =>
              typeof v === 'string' &&
              v.length <= 120 &&
              [...v].every((c) => c.charCodeAt(0) >= 33 && c.charCodeAt(0) <= 128),
          )
        );
      case 'foil':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          list(s.medals, 8, 3) &&
          list(s.ready, 8, 1) &&
          list(s.scouted, 8, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((v) => typeof v === 'string' && /^(?:[0-5]{6}){0,9}$/.test(v)) &&
          Array.isArray(s.drafts) &&
          s.drafts.length === 16 &&
          s.drafts.every(
            (v, i) =>
              typeof v === 'string' &&
              (i >= 8 && s.ready[i - 8] ? /^[0-5]{3,6}$/ : /^[0-5]{0,3}$/).test(v),
          )
        );
      case 'hide':
        return (
          int(s.page, 9) &&
          typeof s.meter === 'boolean' &&
          [s.album, s.drafts].every(
            (a, i) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every(
                (v) =>
                  Array.isArray(v) &&
                  ((!i && v.length === 0) ||
                    (v.length === 4 &&
                      int(v[0], 719) &&
                      int(v[1], 720) &&
                      int(v[2], 430) &&
                      int(v[3], 2))),
              ),
          )
        );
      case 'orbit':
        return (
          int(s.loop, 99999) &&
          s.loop > 0 &&
          int(s.notes, 255) &&
          int(s.base, 255) &&
          int(s.found, 31) &&
          typeof s.log === 'string' &&
          /^[A-O]{0,6}$/.test(s.log) &&
          list(s.context, s.log.length, 255)
        );
      case 'fossil':
        return (
          int(s.page, 11) &&
          list(s.medals, 12, 2) &&
          list(s.assist, 12, 1) &&
          Array.isArray(s.boards) &&
          s.boards.length === 12 &&
          s.boards.every(
            (v, i) =>
              typeof v === 'string' &&
              (!v || (v.length === (i < 2 ? 25 : i < 5 ? 49 : i < 11 ? 81 : 100) && /^[012]+$/.test(v))),
          )
        );
      case 'spark':
        return (
          int(s.page, 11) &&
          typeof s.trace === 'boolean' &&
          Array.isArray(s.angles) &&
          s.angles.length === 12 &&
          s.angles.every((v) => typeof v === 'number' && int(Math.abs(v), 65)) &&
          [s.logs, s.records].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every(
                (log, i) =>
                  Array.isArray(log) &&
                  log.length <= [4, 4, 4, 5, 4, 5, 5, 4, 4, 5, 6, 6][i] &&
                  log.every((v) => typeof v === 'number' && int(Math.abs(v), 65)),
              ),
          )
        );
      case 'trick':
        return (
          int(s.page, 12) &&
          int(s.seed, 4294967295) &&
          int(s.bid, 7) &&
          list(s.medals, 12, 2) &&
          list(s.rewind, 12, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          s.logs.every(
            (row) =>
              Array.isArray(row) &&
              row.length <= 7 &&
              new Set(row).size === row.length &&
              row.every((v) => int(v, 27)),
          )
        );
      case 'radio':
        return (
          int(s.page, 11) &&
          list(s.medals, 12, 2) &&
          list(s.hints, 12, 1) &&
          list(s.tweaks, 12, 9999) &&
          Array.isArray(s.mixes) &&
          s.mixes.length === 12 &&
          s.mixes.every(
            (row, i) =>
              Array.isArray(row) &&
              row.length === [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5][i] &&
              row.every((v) => typeof v === 'number' && int(Math.abs(v), 3)),
          )
        );
      case 'patrol':
        return (
          int(s.page, 11) &&
          typeof s.fast === 'boolean' &&
          [s.best, s.cards].every(
            (cards) =>
              Array.isArray(cards) &&
              cards.length === 12 &&
              cards.every(
                (c, i) =>
                  typeof c === 'string' &&
                  /^[FLRP]*$/.test(c) &&
                  c.length <= [3, 5, 3, 5, 6, 6, 7, 7, 8, 8, 8, 9][i],
              ),
          )
        );
      case 'halo':
        return (
          int(s.page, 10) &&
          typeof s.slow === 'boolean' &&
          [s.runs, s.records].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 22 &&
              a.every(
                (log, i) =>
                  typeof log === 'string' &&
                  log.length <= [388, 418, 430, 392, 425, 410, 416, 440, 441, 512, 1928][i % 11] &&
                  /^[0-9a-v]*$/.test(log),
              ),
          )
        );
      case 'reef':
        return (
          int(s.page, 10) &&
          int(s.seed, 4294967295) &&
          list(s.best, 11, 216) &&
          Array.isArray(s.logs) &&
          s.logs.length === 11 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 9 && a.every((v) => int(v, 288)))
        );
      case 'hundred':
        return (
          int(s.page, 9) &&
          typeof s.map === 'boolean' &&
          list(s.best, 10, 900) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((row) => typeof row === 'string' && /^[FLRB]{0,900}$/.test(row))
        );
      case 'scope':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((t) => typeof t === 'string' && /^[0-9abc]{0,90}$/.test(t)),
          )
        );
      case 'rungs':
        return (
          int(s.page, 20) &&
          int(s.seed, 4294967295) &&
          typeof s.show === 'boolean' &&
          list(s.best, 20, 247) &&
          Array.isArray(s.logs) &&
          s.logs.length === 21 &&
          s.logs.every(
            (a) =>
              Array.isArray(a) &&
              a.length <= 247 &&
              a.every((v) => int(v, 497)) &&
              new Set(a.map((n) => n % 249)).size === a.length,
          )
        );
      case 'winch':
        return (
          int(s.page, 9) &&
          [s.logs, s.records].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every(
                (row, i) =>
                  Array.isArray(row) &&
                  row.length <= [270, 440, 280, 440, 460, 460, 630, 630, 650, 670][i] &&
                  row.every((v) => int(v, 380600) && v >= 54040 && v % 1000 >= 40 && v % 1000 <= 600),
              ),
          )
        );
      case 'fence':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          list(s.medals, 8, 64) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every(
            (a, i) =>
              Array.isArray(a) &&
              a.length <= 40 &&
              new Set(a).size === a.length &&
              a.every((v) => int(v, [16, 23, 23, 30, 30, 39, 39, 39][i % 8])),
          )
        );
      case 'mint':
        return (
          int(s.page, 9) &&
          list(s.medals, 10, 2) &&
          list(s.hints, 10, 1) &&
          list(s.seeds, 10, 71) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          Array.isArray(s.pans) &&
          s.pans.length === 10 &&
          s.logs.every((a, i) => {
            const validPan = (w) =>
              typeof w === 'string' &&
              w.length === [4, 6, 9, 5, 8, 12, 6, 8, 7, 9][i] &&
              /^[012]+$/.test(w);
            return (
              validPan(s.pans[i]) &&
              Array.isArray(a) &&
              a.length <= [2, 2, 2, 3, 3, 3, 3, 4, 4, 5][i] &&
              a.every(
                (w) => validPan(w) && w.includes('1') && w.split('1').length === w.split('2').length,
              )
            );
          })
        );
      case 'bowl':
        return (() => {
          const shot = (v) =>
            Array.isArray(v) &&
            v.length === 4 &&
            v.every(Number.isInteger) &&
            int(v[0] + 100, 200) &&
            v[0] % 10 === 0 &&
            int(v[1] + 120, 240) &&
            v[1] % 10 === 0 &&
            int(v[2] + 3, 6) &&
            [240, 300, 360].includes(v[3]);
          return (
            int(s.mode, 2) &&
            int(s.page, 10) &&
            int(s.clear, 2047) &&
            int(s.best, 150) &&
            Array.isArray(s.drafts) &&
            s.drafts.length === 4 &&
            s.drafts.every(shot) &&
            Array.isArray(s.logs) &&
            s.logs.length === 2 &&
            s.logs.every((l, i) => Array.isArray(l) && l.length <= 11 * (1 + i) && l.every(shot))
          );
        })();
      case 'pip':
        return (
          int(s.page, 13) &&
          list(s.best, 14, 250) &&
          Array.isArray(s.logs) &&
          s.logs.length === 14 &&
          s.logs.every((v) => typeof v === 'string' && /^[urdl]{0,250}$/.test(v))
        );
      case 'toads':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          list(s.best, 8, 160) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every(
            (v) =>
              typeof v === 'string' &&
              /^[0-7]{0,16}$/.test(v) &&
              [...v].every((m, j) => {
                for (let i = j - 2; i >= j - (j % 8); i -= 2) if (+v[i] % 4 === +m % 4) return false;
                return true;
              }),
          )
        );
      case 'ember':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 57) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (l, i) =>
              Array.isArray(l) &&
              l.length <= [5, 5, 5, 6, 6, 6, 6, 6, 7, 7, 7, 7][i] &&
              l.every((m) => int(m, 112)),
          )
        );
      case 'haul':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 43) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every(
            (l, i) =>
              Array.isArray(l) &&
              l.length <= [9, 9, 9, 9, 8, 9, 9, 10, 10, 11][i] &&
              l.every((v) => int(v, 63) && [3, 5, 6, 9, 10, 12].includes(v % 16)),
          )
        );
      case 'archery':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 30) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          Array.isArray(s.aim) &&
          s.aim.length === 12 &&
          s.logs.every((l, k) => {
            const shot = (v) =>
              list(v, 3, 310) &&
              v[0] < [200, 200, 240, 190, 310, 270, 200, 230, 240, 193, 180, 311][k] &&
              v[1] >= 5 &&
              v[1] <= 60 &&
              v[2] >= 60 &&
              v[2] <= 100 &&
              v[2] % 5 === 0;
            return (
              shot(s.aim[k]) &&
              Array.isArray(l) &&
              l.length <= 3 &&
              l.every(shot) &&
              new Set(l.map((x) => x[2])).size === l.length
            );
          })
        );
      case 'inn':
        return (
          int(s.page, 12) &&
          list(s.best, 13, 150) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          s.logs.every((l) => typeof l === 'string' && /^[0-9ab]{0,150}$/.test(l))
        );
      case 'crag':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 20) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (v) => Array.isArray(v) && v.length <= 20 && v.every((m) => int(m, 247) && m % 64 < 56),
          )
        );
      case 'circus':
        return (
          int(s.page, 11) &&
          typeof s.slow === 'boolean' &&
          list(s.best, 24, 72) &&
          Array.isArray(s.logs) &&
          s.logs.length === 24 &&
          s.logs.every(
            (l, i) =>
              Array.isArray(l) &&
              l.length <= [13, 14, 15, 18, 18, 18, 21, 20, 21, 24, 24, 24][i % 12] &&
              l.every((m) => int(m, 767) && (m === 0 || (m >= 129 && m % 100 >= 29 && m % 100 <= 67))),
          )
        );
      case 'reel':
        return (
          int(s.page, 11) &&
          list(s.awards, 12, 2) &&
          list(s.tries, 12, 999) &&
          Array.isArray(s.orders) &&
          s.orders.length === 12 &&
          s.orders.every(
            (v, i) =>
              typeof v === 'string' &&
              /^[0-7]{0,8}$/.test(v) &&
              v.length === new Set(v).size &&
              [...v].every((c) => +c < [5, 5, 5, 6, 6, 6, 7, 7, 7, 7, 8, 8][i]),
          )
        );
      case 'sowing':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          list(s.best, 8, 48) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((v) => typeof v === 'string' && /^[0-5]{0,100}$/.test(v))
        );
      case 'span':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 56) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 240 && v.every((m) => int(m, 45)))
        );
      case 'bluff':
        return (
          int(s.page, 7) &&
          typeof s.coach === 'boolean' &&
          list(s.best, 8, 5) &&
          list(s.seeds, 8, 2147483646) &&
          s.seeds.every(Boolean) &&
          Array.isArray(s.logs) &&
          s.logs.length === 8 &&
          s.logs.every(
            (v) =>
              Array.isArray(v) &&
              v.length <= 300 &&
              v.every((m) => int(m + 2, 62) && typeof m === 'number'),
          )
        );
      case 'chime':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 108) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 36 && v.every((m) => int(m, 7)))
        );
      case 'soar':
        return (
          int(s.page, 9) &&
          typeof s.ghost === 'boolean' &&
          [s.logs, s.records].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((v) => typeof v === 'string' && /^[0-3]{0,300}$/.test(v)),
          )
        );
      case 'vista':
        return (
          int(s.page, 15) &&
          list(s.cleared, 16, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 200 && a.every((m) => int(m, 149)))
        );
      case 'velo':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 270) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((a) => typeof a === 'string' && /^[0-3]{0,18}$/.test(a))
        );
      case 'glade':
        return (
          int(s.page, 11) &&
          typeof s.forecast === 'boolean' &&
          list(s.best, 12, 36) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (a) =>
              Array.isArray(a) &&
              a.length <= 6 &&
              a.every(
                (v) =>
                  Array.isArray(v) &&
                  v.length === 4 &&
                  int(v[0], 300) &&
                  int(v[1], 700) &&
                  int(v[2], 400) &&
                  v[2] >= 50 &&
                  int(v[3], 2),
              ),
          )
        );
      case 'orrery':
        return (
          int(s.page, 11) &&
          typeof s.fine === 'boolean' &&
          typeof s.tethers === 'boolean' &&
          list(s.awards, 12, 2) &&
          Array.isArray(s.angles) &&
          s.angles.length === 12 &&
          s.angles.every(
            (a) =>
              Array.isArray(a) &&
              a.length === 3 &&
              a.every((v) => typeof v === 'number' && int(v + 180, 359) && v % 5 === 0),
          )
        );
      case 'alibi':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 100239) &&
          list(s.offsets, 12, 99999) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 240 && a.every((m) => int(m, 10)))
        );
      case 'angler':
        return (
          int(s.page, 9) &&
          typeof s.timed === 'boolean' &&
          list(s.best, 20, 52) &&
          Array.isArray(s.logs) &&
          s.logs.length === 20 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 52 && a.every((m) => int(m, 11)))
        );
      case 'marquee':
        return (
          int(s.page, 17) &&
          typeof s.playing === 'boolean' &&
          list(s.best, 18, 6) &&
          Array.isArray(s.logs) &&
          s.logs.length === 18 &&
          s.logs.every(
            (a) =>
              Array.isArray(a) &&
              a.length <= 6 &&
              a.every((m, j) => int(m, 319) && Math.floor(m / 8) % 8 < j + 3 && m % 8 < j + 3),
          )
        );
      case 'shoves':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          list(s.best, 8, 20) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 40 && a.every((m) => int(m, 113)))
        );
      case 'pinball':
        return (
          int(s.page, 3) &&
          typeof s.slow === 'boolean' &&
          int(s.power, 5) &&
          s.power > 0 &&
          list(s.age, 8, 21600) &&
          list(s.best, 8, 1e8) &&
          Array.isArray(s.logs) &&
          s.logs.length === 8 &&
          Array.isArray(s.record) &&
          s.record.length === 8 &&
          s.record.every((v) => Array.isArray(v) && v.length === 2 && int(v[0], 21600)) &&
          [...s.logs, ...s.record.map((v) => v[1])].every(
            (a) =>
              Array.isArray(a) &&
              a.length <= 4400 &&
              a.every((m) => int(m, 345610) && m % 16 >= 1 && m % 16 <= 10),
          )
        );
      case 'radiance':
        return (
          int(s.page, 13) &&
          list(s.best, 14, 100179) &&
          list(s.extra, 14, 99999) &&
          Array.isArray(s.logs) &&
          s.logs.length === 14 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 180 && a.every((m) => int(m, 8)))
        );
      case 'bazaar':
        return (
          int(s.page, 9) &&
          typeof s.free === 'boolean' &&
          list(s.seeds, 10, 9000) &&
          list(s.best, 20, 999) &&
          Array.isArray(s.logs) &&
          s.logs.length === 20 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 9 && a.every((m) => int(m, 28)))
        );
      case 'stitch':
        return (
          int(s.page, 13) &&
          int(s.hue, 3) &&
          list(s.best, 14, 60) &&
          Array.isArray(s.logs) &&
          s.logs.length === 14 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 23 && v.every((m) => int(m, 24)))
        );
      case 'dugout':
        return (
          int(s.page, 11) &&
          int(s.park, 11) &&
          typeof s.free === 'boolean' &&
          int(s.seed, 900000) &&
          (!s.free || s.seed > 0) &&
          list(s.best, 13, 11) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 11 && v.every((m) => int(m, 7)))
        );
      case 'ripple':
        return (
          int(s.page, 11) &&
          typeof s.study === 'boolean' &&
          list(s.age, 24, 800) &&
          list(s.best, 24, 3) &&
          [s.logs, s.records].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 24 &&
              a.every(
                (v) =>
                  Array.isArray(v) &&
                  v.length <= 27 &&
                  v.every((m, j) =>
                    j === 0
                      ? int(m, 1)
                      : int(m, 2400) && m % 3 !== 0 && Math.floor(m / 3) > Math.floor(v[j - 1] / 3),
                  ),
              ),
          )
        );
      case 'pigments':
        return (
          int(s.page, 15) &&
          typeof s.pencil === 'boolean' &&
          list(s.done, 16, 1) &&
          Array.isArray(s.tiles) &&
          s.tiles.length === 16 &&
          s.tiles.every((v) => list(v, 16, 127)) &&
          Array.isArray(s.history) &&
          s.history.length === 16 &&
          s.history.every(
            (v, k) =>
              Array.isArray(v) &&
              v.length <= 128 &&
              v.every(
                (m) =>
                  int(m, 2047) && m >> 7 < [5, 5, 6, 7, 8, 8, 9, 10, 11, 12, 12, 13, 14, 15, 15, 16][k],
              ),
          )
        );
      case 'balcony':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 80) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every(
            (v, k) =>
              Array.isArray(v) &&
              v.length <= [5, 6, 6, 6, 7, 7, 7, 8, 8, 8][k] &&
              v.every((m) => int(m, k < 4 ? 4 : 6)),
          )
        );
      case 'quay':
        return (
          int(s.page, 11) &&
          int(s.park, 11) &&
          int(s.seed, 99999) &&
          typeof s.free === 'boolean' &&
          (!s.free || s.seed > 0) &&
          list(s.best, 13, 49) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 27 && a.every((v) => int(v, 10)))
        );
      case 'escapement':
        return (
          int(s.page, 13) &&
          typeof s.still === 'boolean' &&
          list(s.best, 14, 150) &&
          Array.isArray(s.logs) &&
          s.logs.length === 14 &&
          s.logs.every(
            (a) =>
              Array.isArray(a) &&
              a.length <= 150 &&
              a.every((v) => int(v, 83) && (v >= 80 || (v % 10 <= 7 && v % 10 > Math.floor(v / 10)))),
          )
        );
      case 'firewind':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          list(s.won, 8, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 16 && a.every((v) => int(v, 49)))
        );
      case 'halfpipe':
        return (
          int(s.page, 9) &&
          typeof s.slow === 'boolean' &&
          list(s.age, 20, 1500) &&
          list(s.best, 20, 2000) &&
          list(s.won, 20, 1) &&
          [s.logs, s.record].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 20 &&
              a.every(
                (v) =>
                  Array.isArray(v) &&
                  v.length <= 60 &&
                  v.every((m, j) => int(m, 4502) && (!j || m >= v[j - 1])),
              ),
          )
        );
      case 'hinges':
        return (
          int(s.page, 14) &&
          list(s.best, 15, 3) &&
          list(s.seen, 15, 127) &&
          list(s.hints, 15, 99) &&
          Array.isArray(s.words) &&
          s.words.length === 15 &&
          s.words.every(
            (a) =>
              Array.isArray(a) &&
              a.length === 7 &&
              a.every((v) => typeof v === 'string' && /^[A-Z]{0,6}$/.test(v)),
          )
        );
      case 'bullseye':
        return (
          int(s.page, 11) &&
          typeof s.study === 'boolean' &&
          list(s.clock, 24, 719) &&
          list(s.best, 24, 6) &&
          Array.isArray(s.logs) &&
          s.logs.length === 24 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 6 && v.every((m) => int(m, 719)))
        );
      case 'dominoes':
        return (
          int(s.page, 15) &&
          typeof s.pips === 'boolean' &&
          list(s.best, 16, 2) &&
          list(s.help, 16, 99) &&
          [s.moves, s.history].every(
            (a, k) =>
              Array.isArray(a) &&
              a.length === 16 &&
              a.every(
                (v, j) =>
                  Array.isArray(v) &&
                  v.length <= (k ? 120 : 21) &&
                  v.every((m) => int(m, [16, 30, 48, 70][Math.floor(j / 4)])),
              ),
          )
        );
      case 'kaiten':
        return (
          int(s.page, 9) &&
          typeof s.rush === 'boolean' &&
          list(s.best, 20, 260) &&
          Array.isArray(s.logs) &&
          s.logs.length === 20 &&
          s.logs.every(
            (v, k) =>
              Array.isArray(v) &&
              v.length <= (k % 10 < 2 ? 11 : k % 10 < 7 ? 14 : 17) &&
              v.every((m) => int(m, 7)),
          )
        );
      case 'portals':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          typeof s.assist === 'boolean' &&
          list(s.won, 8, 1) &&
          list(s.best, 16, 1e9) &&
          Array.isArray(s.matches) &&
          s.matches.length === 16 &&
          s.matches.every(
            (t) =>
              t &&
              list(t.points, 2, 5) &&
              !t.points.every((p) => p === 5) &&
              Array.isArray(t.y) &&
              t.y.length === 2 &&
              t.y.every((y) => range(y, 382) && y >= 58) &&
              Array.isArray(t.timer) &&
              t.timer.length === 2 &&
              t.timer.every((n) => range(n, 1.4)) &&
              range(t.x, 720) &&
              range(t.py, 440) &&
              Number.isFinite(t.vx) &&
              Math.abs(t.vx) <= 756 &&
              Number.isFinite(t.vy) &&
              Math.abs(t.vy) <= 756 &&
              range(t.age, 1e9) &&
              int(t.hits) &&
              int(t.warps) &&
              typeof t.used === 'boolean' &&
              Number.isInteger(t.aim) &&
              Math.abs(t.aim) <= 5 &&
              int(t.side, 1) &&
              Number.isFinite(t.target) &&
              Math.abs(t.target) <= 1000,
          )
        );
      case 'shoals':
        return (
          int(s.page, 15) &&
          int(s.tool, 2) &&
          list(s.won, 16, 1) &&
          list(s.help, 16, 999) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every(
            (a, k) =>
              Array.isArray(a) &&
              a.length <= 350 &&
              a.every((m) =>
                int(m, [16, 16, 16, 20, 20, 20, 25, 25, 30, 30, 36, 36, 42, 42, 49, 49][k] * 3 - 1),
              ),
          )
        );
      case 'pressroom':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 3) &&
          Array.isArray(s.files) &&
          s.files.length === 12 &&
          s.files.every(
            (t) =>
              t &&
              int(t.head, 2) &&
              int(t.corrections, 99) &&
              typeof t.done === 'boolean' &&
              Array.isArray(t.notes) &&
              t.notes.length <= 6 &&
              t.notes.every((i) => int(i, 5)) &&
              new Set(t.notes).size === t.notes.length &&
              Array.isArray(t.pair) &&
              t.pair.length <= 2 &&
              new Set(t.pair).size === t.pair.length &&
              t.pair.every((i) => t.notes.includes(i)),
          )
        );
      case 'marbles':
        return (
          int(s.page, 11) &&
          typeof s.trace === 'boolean' &&
          typeof s.slow === 'boolean' &&
          list(s.age, 12, 850) &&
          list(s.best, 12, 4) &&
          [s.track, s.record].every(
            (a) => Array.isArray(a) && a.length === 12 && a.every((v) => list(v, 4, 8)),
          ) &&
          Array.isArray(s.undo) &&
          s.undo.length === 12 &&
          s.undo.every((a) => Array.isArray(a) && a.length <= 40 && a.every((v) => list(v, 4, 8)))
        );
      case 'sheepdog':
        return (
          int(s.page, 13) &&
          list(s.best, 14, 250) &&
          Array.isArray(s.logs) &&
          s.logs.length === 14 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 250 && a.every((i) => int(i, 5)))
        );
      case 'midnight':
        return (
          int(s.page, 9) &&
          int(s.seed, 99999) &&
          s.seed > 0 &&
          typeof s.wild === 'boolean' &&
          list(s.best, 11, 32) &&
          Array.isArray(s.logs) &&
          s.logs.length === 11 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 32 && a.every((i) => int(i, 6)))
        );
      case 'carom':
        return (
          int(s.page, 11) &&
          int(s.line, 2) &&
          typeof s.slow === 'boolean' &&
          list(s.clues, 12, 3) &&
          list(s.ages, 12, 500) &&
          [s.cues, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every(
                (v) =>
                  Array.isArray(v) &&
                  (!v.length ||
                    (v.length === 3 &&
                      int(v[0], 359) &&
                      int(v[1], 10) &&
                      v[1] >= 4 &&
                      [-1, 0, 1].includes(v[2]))),
              ),
          )
        );
      case 'cylinder':
        return (
          int(s.page, 12) &&
          int(s.bookmark, 11) &&
          typeof s.layer === 'boolean' &&
          typeof s.slow === 'boolean' &&
          list(s.won, 12, 1) &&
          Array.isArray(s.rolls) &&
          s.rolls.length === 13 &&
          s.rolls.every((v, i) => list(v, [6, 6, 8, 8, 8, 8, 10, 10, 10, 12, 12, 12, 16][i], 5))
        );
      case 'meadow':
        return (
          int(s.page, 9) &&
          list(s.best, 10, 36) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every(
            (v, i) => Array.isArray(v) && v.length <= 8 + Math.floor(i / 2) && v.every((m) => int(m, 4)),
          )
        );
      case 'inlay':
        return (
          int(s.page, 7) &&
          int(s.level, 3) &&
          list(s.won, 8, 3) &&
          Array.isArray(s.logs) &&
          s.logs.length === 32 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 14 && v.every((i) => int(i, 302)))
        );
      case 'geodes':
        return (
          int(s.page, 15) &&
          list(s.best, 16, 900) &&
          [s.steps, s.records].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 16 &&
              a.every(
                (v, k) =>
                  Array.isArray(v) &&
                  v.length <= 15 &&
                  v.every((i) =>
                    int(i, [12, 12, 12, 16, 16, 16, 20, 20, 20, 25, 25, 24, 24, 30, 30, 30][k] - 1),
                  ),
              ),
          )
        );
      case 'vowels':
        return (
          int(s.page, 23) &&
          list(s.best, 24, 2) &&
          list(s.help, 24, 99) &&
          Array.isArray(s.drafts) &&
          s.drafts.length === 24 &&
          Array.isArray(s.history) &&
          s.history.length === 24 &&
          s.drafts.every(
            (v, i) =>
              Array.isArray(s.history[i]) &&
              s.history[i].length <= 40 &&
              [v, ...s.history[i]].every(
                (t) =>
                  typeof t === 'string' &&
                  t.length ===
                    [
                      6, 7, 8, 8, 9, 8, 9, 8, 12, 9, 12, 10, 10, 12, 11, 10, 11, 9, 10, 11, 11, 12, 13,
                      11,
                    ][i] &&
                  /^[AEIOU-]+$/.test(t),
              ),
          )
        );
      case 'claw':
        return (
          int(s.page, 9) &&
          typeof s.slow === 'boolean' &&
          typeof s.spot === 'boolean' &&
          list(s.best, 10, 160) &&
          Array.isArray(s.logs) &&
          s.logs.length === 10 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 6 && v.every((m) => int(m, 2399)))
        );
      case 'pollen':
        return (
          int(s.page, 17) &&
          list(s.best, 18, 2) &&
          list(s.help, 18, 99) &&
          Array.isArray(s.logs) &&
          s.logs.length === 18 &&
          s.logs.every(
            (v) =>
              Array.isArray(v) &&
              v.length <= 24 &&
              v.every((m) => int(m, 48)) &&
              new Set(v).size === v.length,
          )
        );
      case 'icing':
        return (
          int(s.page, 11) &&
          typeof s.fine === 'boolean' &&
          list(s.tries, 12, 9999) &&
          [s.knives, s.best].every(
            (rows, j) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every(
                (v) =>
                  (j === 1 && v === null) ||
                  (Array.isArray(v) &&
                    v.length === 2 &&
                    int(v[0], 359) &&
                    Number.isInteger(v[1]) &&
                    Math.abs(v[1]) <= 210),
              ),
          )
        );
      case 'fox':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 20) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (v) => Array.isArray(v) && v.length <= 20 && v.every((m) => int(m, 8191) && m > 0),
          )
        );
      case 'nacre':
        return (
          int(s.page, 15) &&
          int(s.rack, 3) &&
          int(s.pump, 5) &&
          int(s.cash, 999999) &&
          int(s.tide, 2 + s.rack) &&
          int(s.pick, 11) &&
          int(s.selected, 2 + s.rack) &&
          list(s.crop, 6, 11) &&
          list(s.growth, 6, 2399999) &&
          s.growth.every((v, i) => v < (s.crop[i] < 3 ? 96000 : s.crop[i] < 6 ? 480000 : 2400000)) &&
          list(s.box, 12, 999999) &&
          list(s.done, 16, 1)
        );
      case 'squall':
        return (
          int(s.page, 9) &&
          typeof s.practice === 'boolean' &&
          list(s.best, 20, 1200) &&
          Array.isArray(s.rounds) &&
          s.rounds.length === 20 &&
          s.rounds.every(
            (r) =>
              r &&
              int(r.seed, 999999) &&
              int(r.clock, 5690) &&
              int(r.ice, 200) &&
              int(r.miss, 3) &&
              int(r.chain, 12) &&
              int(r.points, 1200) &&
              int(r.errors, 9999) &&
              int(r.mask, 4095) &&
              typeof r.typed === 'string' &&
              /^[a-z]{0,7}$/.test(r.typed),
          )
        );
      case 'orbits':
        return (
          int(s.page, 7) &&
          int(s.level, 3) &&
          list(s.wins, 8, 3) &&
          Array.isArray(s.logs) &&
          s.logs.length === 32 &&
          s.logs.every((log) => Array.isArray(log) && log.length <= 36 && log.every((v) => int(v, 71)))
        );
      case 'batlight':
        return (
          int(s.page, 9) &&
          list(s.pending, 10, 1) &&
          typeof s.practice === 'boolean' &&
          [s.logs, s.records].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 20 &&
              rows.every((log) => Array.isArray(log) && log.length <= 22 && log.every((v) => int(v, 7))),
          )
        );
      case 'sluice':
        return (
          int(s.page, 11) &&
          [s.logs, s.records].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every(
                (log) => Array.isArray(log) && log.length <= 160 && log.every((v) => int(v, 13)),
              ),
          )
        );
      case 'nightfair':
        return (
          int(s.seen, 511) &&
          Array.isArray(s.log) &&
          s.log.length <= 7 &&
          s.log.every((n) => int(n, 26)) &&
          Array.isArray(s.paths) &&
          s.paths.length === 9 &&
          s.paths.every(
            (v, i) =>
              Array.isArray(v) &&
              v.length <= 7 &&
              v.every((n) => int(n, 26)) &&
              !!(s.seen & (1 << i)) === !!v.length &&
              (!v.length || v.at(-1) === 18 + i),
          )
        );
      case 'wick':
        return (
          int(s.page, 11) &&
          int(s.cleared, 4095) &&
          Array.isArray(s.pins) &&
          s.pins.length === 12 &&
          s.pins.every(
            (p, i) =>
              list(p, [1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4][i], 9) &&
              p.every((n, j) => !n || p.indexOf(n) === j),
          )
        );
      case 'dew':
        return (
          int(s.page, 9) &&
          typeof s.practice === 'boolean' &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 20 &&
              a.every((v) => Array.isArray(v) && v.length <= 500 && v.every((n) => int(n, 121))),
          )
        );
      case 'parcel':
        return (
          int(s.page, 7) &&
          int(s.edition, 2) &&
          typeof s.duo === 'boolean' &&
          int(s.wins, 16777215) &&
          list(s.drafts, 48, 30) &&
          Array.isArray(s.logs) &&
          s.logs.length === 48 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 6 && v.every((n) => int(n, 14) && n > 0))
        );
      case 'twins':
        return (
          int(s.page, 9) &&
          int(s.edition, 2) &&
          list(s.best, 30, 3) &&
          Array.isArray(s.rounds) &&
          s.rounds.length === 30 &&
          s.rounds.every(
            (v) =>
              v &&
              int(v.found, 262143) &&
              int(v.missed, 262143) &&
              !(v.found & v.missed) &&
              int(v.helped, 262143) &&
              int(v.errors, 18) &&
              int(v.hints, 8),
          )
        );
      case 'shuttle':
        return (
          int(s.page, 7) &&
          typeof s.local === 'boolean' &&
          int(s.wins, 255) &&
          Array.isArray(s.logs) &&
          s.logs.length === 9 &&
          s.logs.every((v) => Array.isArray(v) && v.length <= 126 && v.every((n) => int(n, 32)))
        );
      case 'puppet':
        return (
          int(s.page, 11) &&
          [s.logs, s.records].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((v) => Array.isArray(v) && v.length <= 100 && v.every((n) => int(n, 4))),
          )
        );
      case 'cloudbank':
        return (
          int(s.page, 15) &&
          typeof s.auto === 'boolean' &&
          int(s.tick, 11) &&
          int(s.tank, 4) &&
          int(s.motor, 4) &&
          int(s.coins, 820) &&
          int(s.selected, 4) &&
          int(s.battery, 6) &&
          list(s.stock, 5, 30 * 2 ** s.tank) &&
          list(s.valves, 4, 2) &&
          list(s.reserve, 4, 5) &&
          list(s.done, 16, 1)
        );
      case 'loopline':
        return (
          int(s.page, 11) &&
          list(s.best, 12, 3) &&
          list(s.hints, 12, 300) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (v, i) => Array.isArray(v) && v.length <= 300 && v.every((n) => int(n, i < 4 ? 71 : 119)),
          )
        );
      case 'sugar':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (arr) =>
              Array.isArray(arr) &&
              arr.length === 12 &&
              arr.every(
                (a, i) =>
                  Array.isArray(a) &&
                  a.length <= [4, 8, 12, 12, 11, 14, 16, 12, 12, 16, 17, 24][i] &&
                  a.every((c, j) =>
                    int(c, j + 1 === [4, 8, 12, 12, 11, 14, 16, 12, 12, 16, 17, 24][i] ? 120 : 241),
                  ),
              ),
          )
        );
      case 'seam':
        return (
          int(s.page, 11) &&
          typeof s.wild === 'boolean' &&
          int(s.seed, 9999) &&
          s.seed > 0 &&
          [s.logs, s.best].every(
            (arr) =>
              Array.isArray(arr) &&
              arr.length === 13 &&
              arr.every((a) => Array.isArray(a) && a.length <= 91 && a.every((c) => int(c, 3))),
          )
        );
      case 'parade':
        return (
          int(s.page, 11) &&
          list(s.seeds, 12, 9999) &&
          s.seeds.every(Boolean) &&
          list(s.seen, 12, 1) &&
          list(s.best, 12, 3) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (a, i) =>
              Array.isArray(a) &&
              a.length <= 200 &&
              a.every(
                (c) => int(c, 25) && (c >= 24 || c < [6, 8, 12, 12, 12, 16, 16, 16, 20, 20, 24, 24][i]),
              ),
          )
        );
      case 'derby':
        return (
          int(s.page, 11) &&
          list(s.parts, 12, 1124) &&
          Array.isArray(s.best) &&
          s.best.length === 12 &&
          s.best.every((c) => c === -1 || int(c, 1124))
        );
      case 'bento':
        return (
          int(s.page, 11) &&
          list(s.hints, 12, 99) &&
          list(s.best, 12, 3) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (a, i) =>
              Array.isArray(a) &&
              a.length <= 150 &&
              a.every(
                (n) =>
                  int(n, 1791) &&
                  Math.floor(n / 256) < [4, 5, 4, 5, 5, 5, 6, 6, 5, 7, 7, 7][i] &&
                  (n % 256 === 31 || n % 32 < [12, 16, 16, 20, 20, 20, 25, 25, 25, 30, 30, 30][i]),
              ),
          )
        );
      case 'railflip':
        return (
          int(s.page, 11) &&
          typeof s.practice === 'boolean' &&
          [s.logs, s.best].every(
            (v, j) =>
              Array.isArray(v) &&
              v.length === (j ? 12 : 24) &&
              v.every(
                (a, i) =>
                  Array.isArray(a) &&
                  a.length <= [306, 370, 396, 418, 405, 435, 431, 452, 480, 499, 514, 562][i % 12] &&
                  a.every((c) => int(c, 2)),
              ),
          )
        );
      case 'ferries':
        return (
          int(s.page, 9) &&
          typeof s.local === 'boolean' &&
          list(s.wins, 10, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 20 &&
          s.logs.every(
            (a, i) =>
              Array.isArray(a) &&
              a.length <= 36 &&
              new Set(a).size === a.length &&
              a.every((c) => int(c, i % 10 < 3 ? 15 : i % 10 < 7 ? 24 : 35)),
          )
        );
      case 'operator':
        return (
          int(s.goal, 9) &&
          Array.isArray(s.log) &&
          s.log.length <= 7 &&
          s.log.every((c) => int(c, 22)) &&
          Array.isArray(s.records) &&
          s.records.length === 10 &&
          s.records.every(
            (v) => Array.isArray(v) && (v.length === 0 || v.length === 7) && v.every((n) => int(n, 22)),
          )
        );
      case 'freekick':
        return (
          int(s.page, 11) &&
          list(s.shots, 12, 27539) &&
          Array.isArray(s.best) &&
          s.best.length === 12 &&
          s.best.every((v) => v === -1 || int(v, 27539))
        );
      case 'tethers':
        return (
          int(s.page, 13) &&
          list(s.active, 14, 1) &&
          list(s.best, 14, 268435455) &&
          Array.isArray(s.drafts) &&
          s.drafts.length === 14 &&
          s.drafts.every(
            (row) => Array.isArray(row) && row.length <= 128 && row.every((n) => int(n, 268435455)),
          )
        );
      case 'burrow':
        return (
          int(s.page, 9) &&
          typeof s.wild === 'boolean' &&
          list(s.seeds, 10, 2147483646) &&
          list(s.high, 20, 255) &&
          Array.isArray(s.rows) &&
          s.rows.length === 20 &&
          s.rows.every((row) => Array.isArray(row) && row.length <= 1024 && row.every((k) => int(k, 7)))
        );
      case 'whaleway':
        return (
          int(s.page, 11) &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every(
            (a, i) =>
              Array.isArray(a) &&
              a.length <= 100 &&
              a.every((n) => int(n, 5 ** (i < 2 ? 4 : i < 6 ? 6 : 8) - 1)),
          ) &&
          Array.isArray(s.best) &&
          s.best.length === 12 &&
          s.best.every((n, i) => n === -1 || int(n, 5 ** (i < 2 ? 4 : i < 6 ? 6 : 8) - 1))
        );
      case 'afterglow':
        return (
          int(s.page, 15) &&
          typeof s.practice === 'boolean' &&
          [s.pages, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 32 &&
              rows.every(
                (row) => Array.isArray(row) && row.length <= 768 && row.every((n) => int(n, 222144)),
              ),
          )
        );
      case 'poise':
        return (
          int(s.page, 13) &&
          list(s.best, 14, 128) &&
          [s.logs, s.records].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 14 &&
              rows.every(
                (row) => Array.isArray(row) && row.length <= 128 && row.every((n) => int(n, 63)),
              ),
          )
        );
      case 'roots':
        return (
          int(s.page, 9) &&
          typeof s.local === 'boolean' &&
          list(s.wins, 10, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 20 &&
          s.logs.every((row) => Array.isArray(row) && row.length <= 20 && row.every((n) => int(n, 11)))
        );
      case 'skates':
        return (
          int(s.page, 9) &&
          int(s.speed, 2) &&
          [s.logs, s.best].every(
            (a, i) =>
              Array.isArray(a) &&
              a.length === (i ? 20 : 30) &&
              a.every((row) => Array.isArray(row) && row.length <= 120 && row.every((n) => int(n, 7))),
          )
        );
      case 'strata':
        return (
          int(s.page, 13) &&
          list(s.medals, 14, 2) &&
          list(s.help, 14, 1) &&
          Array.isArray(s.paths) &&
          s.paths.length === 14 &&
          s.paths.every(
            (row) =>
              Array.isArray(row) &&
              row.length <= 8 &&
              row.every((n) => int(n, 7)) &&
              new Set(row).size === row.length,
          )
        );
      case 'boomerang':
        return (
          int(s.page, 11) &&
          list(s.points, 12, 100) &&
          [s.plans, s.best].every(
            (a, i) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every(
                (v, j) =>
                  Array.isArray(v) &&
                  ((i === 1 && v.length === 0) ||
                    (v.length === 5 &&
                      v.every((n, k) => int(n, k < 2 ? 12 : 8) && (k < 2 || j >= 3 || n === 4)))),
              ),
          )
        );
      case 'saucer':
        return (
          int(s.page, 11) &&
          list(s.stars, 12, 3) &&
          list(s.done, 12, 3) &&
          list(s.help, 12, 1) &&
          list(s.rounds, 12, 11) &&
          list(s.trays, 12, 80) &&
          Array.isArray(s.tests) &&
          s.tests.length === 12 &&
          s.tests.every(
            (row, i) =>
              Array.isArray(row) &&
              row.length <= 11 &&
              new Set(row).size === row.length &&
              row.every((n) => int(n, 80) && n > 0) &&
              [...row, s.trays[i]].every(
                (n) => [1, 3, 9, 27].reduce((v, d) => v + (Math.floor(n / d) % 3), 0) <= 5,
              ),
          )
        );
      case 'harp':
        return (
          int(s.page, 11) &&
          typeof s.ear === 'boolean' &&
          list(s.medals, 24, 3) &&
          list(s.help, 24, 1) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 24 &&
              rows.every(
                (row, i) =>
                  Array.isArray(row) &&
                  row.length <= 100 &&
                  row.every((n) => int(n, 5 + 2 * Math.floor((i % 12) / 4))),
              ),
          )
        );
      case 'atlasair':
        return (
          int(s.page, 11) &&
          list(s.stars, 12, 3) &&
          list(s.help, 12, 1) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((row) => Array.isArray(row) && row.length <= 22 && row.every((n) => int(n, 3))),
          )
        );
      case 'vaulting':
        return (
          int(s.page, 9) &&
          typeof s.trace === 'boolean' &&
          list(s.points, 10, 100) &&
          list(s.ticks, 10, 160) &&
          [s.logs, s.records].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 10 &&
              rows.every(
                (row) => Array.isArray(row) && row.length <= 3 && row.every((n) => int(n, 160)),
              ),
          )
        );
      case 'ribbon':
        return (
          int(s.page, 17) &&
          list(s.stars, 18, 3) &&
          [s.logs, s.best].every(
            (rows, j) =>
              Array.isArray(rows) &&
              rows.length === 18 &&
              rows.every((row, i) => {
                const size = [4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 9, 9][i];
                return (
                  Array.isArray(row) &&
                  row.length <= size &&
                  (!j || !row.length || row.length === size) &&
                  row.every((n) => int(n, j ? 8 : 17) && n % 9 < size) &&
                  new Set(row.map((n) => n % 9)).size === row.length
                );
              }),
          )
        );
      case 'tidemail':
        return (
          int(s.page, 19) &&
          list(s.stars, 20, 3) &&
          list(s.help, 20, 2) &&
          Array.isArray(s.grids) &&
          s.grids.length === 20 &&
          Array.isArray(s.books) &&
          s.books.length === 20 &&
          s.books.every((row, i) => {
            const size = (5 + Math.floor(i / 4)) ** 2,
              ok = (str) => typeof str === 'string' && str.length === size && /^[012]+$/.test(str);
            return (
              (s.grids[i] === '' || ok(s.grids[i])) &&
              Array.isArray(row) &&
              row.length <= 12 &&
              row.every(ok)
            );
          })
        );
      case 'quartet':
        return (
          int(s.page, 9) &&
          typeof s.slow === 'boolean' &&
          typeof s.mute === 'boolean' &&
          list(s.best, 20, 100)
        );
      case 'showfloor':
        return (
          int(s.page, 9) &&
          list(s.orders, 10, 79) &&
          [s.logs, s.best].every(
            (rows, j) =>
              Array.isArray(rows) &&
              rows.length === 10 &&
              rows.every(
                (r) =>
                  Array.isArray(r) &&
                  r.length <= 4 &&
                  (!j || !r.length || r.length === 4) &&
                  r.every((n) => int(n, 79)),
              ),
          )
        );
      case 'almanac':
        return (
          int(s.tick, 23) &&
          int(s.glass, 3) &&
          int(s.pollen, 9999) &&
          int(s.drops, 9) &&
          int(s.page, 15) &&
          list(s.beds, 9, 3) &&
          list(s.age, 9, 12) &&
          list(s.visits, 16, 14) &&
          s.visits.every((v, i) => v <= [1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 11, 14][i])
        );
      case 'crosskeep':
        return (
          int(s.page, 15) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 16 &&
              a.every((r) => Array.isArray(r) && r.length <= 60 && r.every((n) => int(n, 4))),
          )
        );
      case 'teeter':
        return (
          int(s.page, 11) &&
          list(s.plans, 12, 34) &&
          [s.logs, s.best].every(
            (rows, j) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every(
                (r, i) =>
                  Array.isArray(r) &&
                  r.length <= 4 + Math.floor(i / 3) &&
                  (!j || !r.length || r.length === 4 + Math.floor(i / 3)) &&
                  r.every((n) => int(n, 34)),
              ),
          )
        );
      case 'quarry':
        return (
          int(s.page, 9) &&
          int(s.mode, 2) &&
          list(s.deals, 20, 9999) &&
          [s.logs, s.best].every(
            (rows, j) =>
              Array.isArray(rows) &&
              rows.length === (j ? 10 : 30) &&
              rows.every(
                (r) =>
                  Array.isArray(r) &&
                  r.length <= 21 &&
                  (!j || !r.length || r.length === 21) &&
                  new Set(r).size === r.length &&
                  r.every((n) => int(n, 20)),
              ),
          )
        );
      case 'hitch':
        return (
          int(s.page, 11) &&
          list(s.gears, 12, 5) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((r) => Array.isArray(r) && r.length <= 60 && r.every((n) => int(n, 5))),
          )
        );
      case 'toast':
        return (
          int(s.page, 15) &&
          list(s.mark, 16, 8) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 16 &&
              rows.every(
                (r, i) =>
                  Array.isArray(r) &&
                  r.length <= 60 &&
                  r.every((n) => int(n, 55) && Math.floor(n / 8) < n % 8 && n % 8 < (i < 6 ? 6 : 8)),
              ),
          )
        );
      case 'swell':
        return (
          int(s.page, 11) &&
          int(s.shadow, 1) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((r) => Array.isArray(r) && r.length <= 50 && r.every((n) => int(n, 2))),
          )
        );
      case 'understudy':
        return (
          Array.isArray(s.ends) &&
          s.ends.length === 12 &&
          [s.path, ...s.ends].every(
            (a, i) =>
              Array.isArray(a) &&
              a.length <= 8 &&
              (!i || !a.length || a.length === 8) &&
              a.every((p) => int(p, 3) && a.filter((k) => k === p).length <= 2),
          )
        );
      case 'roost':
        return (
          int(s.page, 9) &&
          int(s.local, 1) &&
          [s.logs, s.best].every(
            (rows, j) =>
              Array.isArray(rows) &&
              rows.length === (j ? 10 : 20) &&
              rows.every((r) => Array.isArray(r) && r.length <= 23 && r.every((n) => int(n, 624))),
          )
        );
      case 'decant':
        return (
          int(s.page, 15) &&
          list(s.pick, 16, 4) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 16 &&
              rows.every(
                (r) =>
                  Array.isArray(r) &&
                  r.length <= 60 &&
                  r.every((n) => int(n, 16) && (n === 16 || n % 5 !== 0)),
              ),
          )
        );
      case 'nestfall':
        return (
          int(s.page, 13) &&
          int(s.peek, 1) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 14 &&
              rows.every(
                (r) =>
                  Array.isArray(r) &&
                  r.length <= 12 &&
                  new Set(r).size === r.length &&
                  r.every((n) => int(n, 11)),
              ),
          )
        );
      case 'vanishing':
        return (
          int(s.page, 23) &&
          list(s.hints, 24, 1) &&
          list(s.errors, 24, 1) &&
          list(s.medals, 24, 3) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 24 &&
              rows.every((r) => Array.isArray(r) && r.length <= 10 && r.every((n) => int(n, 7))),
          )
        );
      case 'highwire':
        return (
          int(s.page, 11) &&
          int(s.fast, 1) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((r) => Array.isArray(r) && r.length <= 28 && r.every((n) => int(n, 2))),
          )
        );
      case 'tandem':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((r) => Array.isArray(r) && r.length <= 57 && r.every((n) => int(n, 10))),
          )
        );
      case 'snowroll':
        return (
          int(s.page, 13) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 14 &&
              rows.every((r) => Array.isArray(r) && r.length <= 80 && r.every((n) => int(n, 3))),
          )
        );
      case 'wipers':
        return (
          int(s.page, 11) &&
          typeof s.slow === 'boolean' &&
          list(s.best, 12, 27000) &&
          Array.isArray(s.runs) &&
          s.runs.length === 12 &&
          s.runs.every(
            (r) =>
              r === null ||
              (r &&
                int(r.pos, 34) &&
                int(r.to, 34) &&
                int(r.jump, 15) &&
                int(r.t, 27000) &&
                int(r.bugs, 7) &&
                typeof r.hit === 'boolean'),
          )
        );
      case 'belfry':
        return (
          int(s.page, 12) &&
          typeof s.mute === 'boolean' &&
          list(s.pending, 13, 31) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 13 &&
              rows.every((r) => Array.isArray(r) && r.length <= 8 && r.every((n) => int(n, 31))),
          )
        );
      case 'mush':
        return (
          int(s.page, 11) &&
          list(s.leads, 12, 4) &&
          list(s.rears, 12, 4) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((r) => Array.isArray(r) && r.length <= 15 && r.every((n) => int(n, 16))),
          )
        );
      case 'darkroom':
        return (
          int(s.page, 13) &&
          list(s.frames, 14, 29) &&
          [s.logs, s.album].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 14 &&
              a.every((r) => Array.isArray(r) && r.length <= 6 && r.every((i) => int(i, 29))),
          )
        );
      case 'hoopjet':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 120 && r.every((i) => int(i, 3))),
          ) &&
          typeof s.preview === 'boolean'
        );
      case 'tribute':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 12 && r.every((i) => int(i, 48))),
          )
        );
      case 'icingwheel':
        return (
          int(s.page, 12) &&
          int(s.last, 11) &&
          typeof s.slow === 'boolean' &&
          int(s.lane, 3) &&
          int(s.cursor, 23) &&
          list(s.custom, 24, 3) &&
          Array.isArray(s.history) &&
          s.history.length <= 32 &&
          s.history.every(
            (a) => Array.isArray(a) && a.length === 2 && int(a[0], 23) && list(a[1], 24, 3),
          ) &&
          [s.logs, s.best].every(
            (rows) =>
              Array.isArray(rows) &&
              rows.length === 12 &&
              rows.every((r) => Array.isArray(r) && r.length <= 28 && r.every((i) => int(i, 3))),
          )
        );
      case 'daylight':
        return (
          int(s.page, 15) &&
          int(s.hour, 4) &&
          list(s.won, 16, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 80 && a.every((n) => int(n, 29)))
        );
      case 'pogo':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 24 && r.every((i) => int(i, 4))),
          ) &&
          typeof s.practice === 'boolean'
        );
      case 'crossgrain':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 25 && r.every((i) => int(i, 49))),
          ) &&
          typeof s.duo === 'boolean' &&
          Array.isArray(s.local) &&
          s.local.length === 12 &&
          s.local.every((r) => Array.isArray(r) && r.length <= 25 && r.every((n) => int(n, 49)))
        );
      case 'northend':
        return (
          int(s.page, 14) &&
          list(s.heard, 15, 1) &&
          list(s.ends, 3, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 15 &&
          s.logs.every((r) => Array.isArray(r) && r.length <= 12 && r.every((n) => int(n, 1)))
        );
      case 'clothpull':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 24 && r.every((i) => int(i, 3))),
          ) &&
          typeof s.guide === 'boolean'
        );
      case 'brickbond':
        return (
          int(s.page, 12) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 300 && a.every((i) => int(i, 168))) &&
          Array.isArray(s.won) &&
          s.won.length === 13 &&
          s.won.every((v) => int(v, 1)) &&
          typeof s.pen === 'boolean'
        );
      case 'opera':
        return (
          int(s.page, 9) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((r) => Array.isArray(r) && r.length <= 1 && r.every((i) => int(i, 7679))),
          ) &&
          typeof s.sound === 'boolean'
        );
      case 'jackal':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 24 && r.every((i) => int(i, 24))),
          ) &&
          typeof s.duo === 'boolean' &&
          Array.isArray(s.local) &&
          s.local.length === 12 &&
          s.local.every((a) => Array.isArray(a) && a.length <= 24 && a.every((v) => int(v, 24)))
        );
      case 'fieldglass':
        return (
          int(s.page, 11) &&
          ((s.double === undefined && s.pairs === undefined && s.prints === undefined) ||
            (typeof s.double === 'boolean' &&
              [s.pairs, s.prints].every(
                (a) =>
                  Array.isArray(a) &&
                  a.length === 12 &&
                  a.every((r) => Array.isArray(r) && r.length <= 5 && r.every((i) => int(i, 800))),
              ))) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 4 && r.every((i) => int(i, 800))),
          )
        );
      case 'leadtype':
        return (
          int(s.page, 15) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 16 &&
              a.every((r) => Array.isArray(r) && r.length <= 18 && r.every((i) => int(i, 14))),
          )
        );
      case 'islandgrid':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 12 && r.every((i) => int(i, 4))),
          )
        );
      case 'topiary':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 36 && r.every((i) => int(i, 295090))),
          )
        );
      case 'clockrace':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 48 && r.every((i) => int(i, 3))),
          )
        );
      case 'swatch':
        return (
          int(s.page, 13) &&
          Array.isArray(s.logs) &&
          s.logs.length === 14 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 180 && a.every((i) => int(i, 89))) &&
          Array.isArray(s.won) &&
          s.won.length === 14 &&
          s.won.every((v) => int(v, 1))
        );
      case 'windfall':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 12 && r.every((i) => int(i, 9))),
          ) &&
          typeof s.duo === 'boolean' &&
          Array.isArray(s.local) &&
          s.local.length === 12 &&
          s.local.every((a) => Array.isArray(a) && a.length <= 12 && a.every((v) => int(v, 9)))
        );
      case 'penplot':
        return (
          int(s.page, 12) &&
          int(s.back, 11) &&
          list(s.won, 12, 1) &&
          Array.isArray(s.logs) &&
          s.logs.length === 13 &&
          Array.isArray(s.layers) &&
          s.layers.length <= 6 &&
          [...s.logs, ...s.layers].every(
            (a) => Array.isArray(a) && a.length === 3 && int(a[0], 9) && int(a[1], 4) && int(a[2], 11),
          )
        );
      case 'cleanhoops':
        return (
          int(s.page, 11) &&
          typeof s.preview === 'boolean' &&
          Array.isArray(s.logs) &&
          s.logs.length === 12 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 1 && a.every((i) => int(i, 12993))) &&
          Array.isArray(s.best) &&
          s.best.length === 12 &&
          s.best.every((a) => list(a, 3, 12994))
        );
      case 'icecrew':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 120 && r.every((i) => int(i, 7))),
          ) &&
          list(s.lifted, 12, 1) &&
          typeof s.up === 'boolean'
        );
      case 'starlingo':
        return (
          int(s.page, 23) &&
          Array.isArray(s.logs) &&
          s.logs.length === 24 &&
          s.logs.every((r) => Array.isArray(r) && r.length <= 9 && r.every((v) => int(v, 9))) &&
          list(s.cost, 24, 2) &&
          list(s.sent, 24, 1) &&
          list(s.stamps, 24, 3)
        );
      case 'twinwake':
        return (
          int(s.page, 9) &&
          typeof s.duo === 'boolean' &&
          typeof s.sight === 'boolean' &&
          list(s.wins, 10, 1) &&
          [s.logs, s.local].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((r) => Array.isArray(r) && r.length <= 32 && r.every((v) => int(v, 89))),
          )
        );
      case 'shortstrip':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 48 && r.every((i) => int(i, 2))),
          ) &&
          typeof s.guide === 'boolean'
        );
      case 'bootbunny':
        return (
          int(s.page, 15) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 16 &&
              a.every((r) => Array.isArray(r) && r.length <= 96 && r.every((i) => int(i, 24))),
          )
        );
      case 'allrise':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 16 && r.every((i) => int(i, 5))),
          )
        );
      case 'knockback':
        return (
          int(s.page, 16) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 17 &&
              a.every((r) => Array.isArray(r) && r.length <= 10 && r.every((i) => int(i, 4000))),
          ) &&
          int(s.back, 15) &&
          [s.mute, s.chart, s.slow].every((v) => typeof v === 'boolean') &&
          Array.isArray(s.pattern) &&
          s.pattern.length >= 3 &&
          s.pattern.length <= 10 &&
          s.pattern.every((v) => int(v, 3) && v > 0)
        );
      case 'wirewalk':
        return (
          int(s.page, 11) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 12 &&
              a.every((r) => Array.isArray(r) && r.length <= 7 && r.every((i) => int(i, 1000000000))),
          ) &&
          typeof s.wide === 'boolean'
        );
      case 'gemtime':
        return (
          int(s.page, 9) &&
          typeof s.duo === 'boolean' &&
          list(s.wins, 10, 1) &&
          [s.local, s.logs].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((r) => Array.isArray(r) && r.length <= 14 && r.every((v) => int(v, 6))),
          )
        );
      case 'truenorth':
        return (
          int(s.page, 15) &&
          list(s.fixes, 16, 511) &&
          list(s.errors, 16, 2) &&
          list(s.solved, 16, 1) &&
          list(s.stamps, 16, 3)
        );
      case 'quarter':
        return (
          int(s.page, 9) &&
          [s.logs, s.best].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((r) => Array.isArray(r) && r.length <= 3600 && r.every((i) => int(i, 19720))),
          ) &&
          typeof s.slow === 'boolean' &&
          typeof s.ghost === 'boolean'
        );
      case 'tinparade':
        return (
          int(s.page, 12) &&
          int(s.motor, 4) &&
          int(s.bolts, 99999) &&
          list(s.ribbon, 13, 2) &&
          Array.isArray(s.belts) &&
          s.belts.length === 13 &&
          s.belts.every((a, i) => list(a, [5, 6, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8][i], 2)) &&
          Array.isArray(s.stock) &&
          s.stock.length === 13 &&
          [
            [2, 2],
            [3, 3],
            [5, 5, 5],
            [6, 6, 12],
            [8, 8, 8],
            [10, 10, 10, 10],
            [12, 12, 24],
            [28, 14, 14, 14],
            [17, 17, 34, 17],
            [40, 20, 20, 20, 20],
            [48, 48, 24, 24],
            [27, 27, 54, 27, 27],
            [96, 32, 32, 32, 32],
          ].every(
            (caps, i) =>
              list(s.stock[i], caps.length, 96) && caps.every((cap, j) => s.stock[i][j] <= cap),
          )
        );
      case 'hatpass':
        return (
          int(s.page, 11) &&
          typeof s.slow === 'boolean' &&
          list(s.stars, 12, 3) &&
          int(s.streak) &&
          int(s.record) &&
          s.record >= s.streak &&
          Array.isArray(s.rounds) &&
          s.rounds.length === 12 &&
          s.rounds.every((r, i) => {
            const end = [3, 4, 5, 5, 5, 6, 5, 6, 7, 7, 8, 9][i];
            return (
              r &&
              int(r.seed, 4294967295) &&
              int(r.index, end) &&
              int(r.help, 2) &&
              Array.isArray(r.picks) &&
              r.picks.length <= (r.index === end ? [1, 1, 1, 1, 1, 2, 1, 2, 2, 1, 2, 3][i] : 0) &&
              new Set(r.picks).size === r.picks.length &&
              r.picks.every((k) => int(k, i === 0 ? 2 : i < 7 ? 3 : 4))
            );
          })
        );
      case 'deeds':
        return (
          int(s.page, 15) &&
          list(s.tips, 16, 2) &&
          list(s.stars, 16, 3) &&
          Array.isArray(s.logs) &&
          s.logs.length === 16 &&
          s.logs.every((a) => Array.isArray(a) && a.length <= 13 && a.every((n) => int(n, 4095)))
        );
      case 'council':
        return (
          int(s.page, 9) &&
          typeof s.duo === 'boolean' &&
          list(s.wins, 10, 1) &&
          [s.logs, s.local].every(
            (a) =>
              Array.isArray(a) &&
              a.length === 10 &&
              a.every((b) => Array.isArray(b) && b.length <= 8 && b.every((i) => int(i, 31))),
          )
        );
      case 'sand':
        return (list(s.world, 0, 11) || list(s.world, 160 * 88, 11)) && int(s.discoveries, 255);
      case 'tilt':
        return int(s.cleared, 24) && int(s.room, Math.min(s.cleared, 23)) && list(s.stars, 24, 3);
      case 'janitor':
        return int(s.contracts, 5) && int(s.best);
      case 'liquid':
        return int(s.cleared, 6) && int(s.stage, Math.min(s.cleared, 5)) && list(s.records, 6, 100);
      case 'planet':
        return (
          list(s.tiles, 384, 4) &&
          range(s.people, 2000) &&
          int(s.age) &&
          int(s.tech, 5) &&
          int(s.event, 3)
        );
      case 'server':
        return (
          range(s.cash) &&
          ['cpu', 'ram', 'disk', 'net', 'cooling', 'regions'].every(
            (k) => int(s[k], k === 'regions' ? 5 : 25) && s[k] > 0,
          ) &&
          int(s.sites, 100) &&
          s.sites <= hosting(s).capacity
        );
      case 'download':
        return (
          range(s.mb, 1e6) &&
          int(s.line, lines.length - 1) &&
          range(s.credits) &&
          int(s.manager, 4) &&
          int(s.mirror, 4) &&
          int(s.fault, 2) &&
          range(s.next, 120)
        );
      case 'ranch':
        return (
          range(s.coins) &&
          int(s.ram, 256) &&
          s.ram >= 16 &&
          Array.isArray(s.pets) &&
          s.pets.length > 0 &&
          s.pets.length <= 6 &&
          s.pets.every((n) => int(n, 3)) &&
          usage(s) <= s.ram
        );
      case 'button':
        return int(s.presses, 250);
      case 'escape':
        return int(s.step, 5) && int(s.ends, 3);
      case 'dig':
        return int(s.layer, 3) && list(s.tiles, 40, 2) && int(s.finds, 4095) && int(s.brush, 1);
      case 'golf':
        return int(s.hole, 6) && int(s.shots);
      case 'mines':
        return (
          Number.isInteger(s.x) &&
          Number.isInteger(s.y) &&
          Math.abs(s.x) <= 1e7 &&
          Math.abs(s.y) <= 1e7 &&
          int(s.seed) &&
          int(s.safe) &&
          int(s.gems) &&
          int(s.blasts) &&
          typeof s.first === 'boolean' &&
          int(s.daily) &&
          int(s.goal) &&
          s.map &&
          typeof s.map === 'object' &&
          !Array.isArray(s.map) &&
          Object.entries(s.map).every(
            ([k, v]) => /^-?\d{1,8},-?\d{1,8}$/.test(k) && [1, 2, 3].includes(v),
          )
        );
      default:
        return false;
    }
  }
  const lines = [
    ['Dial-up', 0.007, 0],
    ['ADSL', 0.75, 28],
    ['Cable', 8, 100],
    ['Fibre', 125, 400],
    ['Laser relay', 1250, 1750],
    ['Quantum link', 10000, 7200],
  ];
  function hosting(s) {
    const heat = s.sites * 2 + s.cpu + s.ram + s.disk + s.net,
      limit = 10 * s.cooling;
    const capacity = Math.min(s.cpu, s.ram, s.disk, s.net) * 4;
    const power = (heat + s.cooling * 2) * 0.09;
    const revenue = s.sites * 3 * (1 + 0.4 * (s.regions - 1)) * (heat > limit ? 0.32 : 1);
    return { heat, limit, capacity, power, revenue, profit: revenue - power };
  }
  const usage = (s) => s.pets.reduce((a, n) => a + 2 ** (n + 2), 0);
  const speed = (s) => lines[s.line][1] * (1 + s.manager * 0.4) * (1 + s.mirror * 0.75);
  function ecology(s) {
    const counts = [0, 0, 0, 0, 0];
    for (const t of s.tiles) counts[t]++;
    return {
      water: counts[2],
      plants: counts[3],
      animals: counts[4],
      capacity: Math.min(counts[2] * 30, counts[3] * 20, counts[4] * 50, counts[1] * 25, 2000),
    };
  }
  function settle(id, s, now = Date.now()) {
    const dt = Math.min(86400, Math.floor((now - s.last) / 1000));
    if (dt < 1) return;
    s.last = now - ((now - s.last) % 1000);
    if (id === 'server') s.cash = Math.max(0, Math.min(1e15, s.cash + hosting(s).profit * dt));
    if (id === 'ranch')
      s.coins = Math.min(1e15, s.coins + s.pets.reduce((n, t) => n + 1 + t * 2, 0) * dt);
    if (id === 'download' && !s.fault && s.mb < 1e6) {
      const elapsed = s.manager >= 2 ? dt : Math.min(dt, s.next);
      s.mb = Math.min(1e6, s.mb + speed(s) * elapsed);
      s.credits = Math.min(1e15, s.credits + elapsed * (1 + s.line ** 2));
      s.next = Math.max(0, s.next - elapsed);
      if (s.next === 0 && s.manager < 2 && s.mb < 1e6) {
        s.fault = Math.random() < 0.5 ? 1 : 2;
        if (s.fault === 2) s.mb *= 0.98;
      }
    }
    if (id === 'planet') {
      let budget = dt;
      while (budget) {
        const step = Math.min(budget, 90 - (s.age % 90));
        const cap = ecology(s).capacity;
        s.people = Math.min(cap, s.people + step * (1 + s.tech) * Math.ceil(cap / 200) * 0.5);
        s.tech = Math.max(s.tech, Math.min(5, Math.floor(s.people / 100)));
        s.age += step;
        budget -= step;
        if (s.age % 90 === 0 && s.people > 0) {
          s.event = ((s.age / 90) % 3) + 1;
          if (s.event === 1) s.people *= 0.9;
          if (s.event === 2 && ecology(s).plants > 3) {
            const i = s.tiles.indexOf(3);
            if (i >= 0) s.tiles[i] = 1;
          }
          if (s.event === 3) s.people = Math.min(cap, s.people + 30);
          // A growing settlement reclaims a coastal tile at each season change.
          if (s.people >= 25) {
            const k = s.tiles.findIndex(
              (t, i) =>
                !t &&
                (s.tiles[i - 24] ||
                  s.tiles[i + 24] ||
                  (i % 24 && s.tiles[i - 1]) ||
                  (i % 24 < 23 && s.tiles[i + 1])),
            );
            if (k >= 0) s.tiles[k] = [1, 2, 3, 4, 3, 1][(s.age / 90) % 6];
          }
        }
      }
    }
  }
  function hash(x, y, seed) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1013);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }
  const bomb = (s, x, y) => hash(x, y, s.seed) % 100 < 17;
  const gem = (s, x, y) => hash(y, x, s.seed + 99) % 41 === 0;
  function around(x, y) {
    const cells = [];
    for (let j = y - 1; j <= y + 1; j++)
      for (let i = x - 1; i <= x + 1; i++) if (x !== i || y !== j) cells.push([i, j]);
    return cells;
  }
  function nearby(s, x, y) {
    return around(x, y).filter(([i, j]) => bomb(s, i, j)).length;
  }
  function reveal(s, x, y) {
    if (s.map[[x, y]]) return 0;
    if (s.first) {
      while (bomb(s, x, y) || nearby(s, x, y)) s.seed++;
      s.first = false;
    }
    if (bomb(s, x, y)) {
      s.map[[x, y]] = 3;
      s.blasts++;
      return -1;
    }
    const queue = [[x, y]],
      before = s.safe;
    for (let k = 0; k < queue.length && s.safe - before < 14; k++) {
      const [i, j] = queue[k];
      if (s.map[[i, j]]) continue;
      s.map[[i, j]] = 1;
      s.safe++;
      if (gem(s, i, j)) s.gems++;
      if (!nearby(s, i, j)) queue.push(...around(i, j));
    }
    return s.safe - before;
  }
  const api = {
    games,
    start,
    valid,
    lines,
    hosting,
    usage,
    speed,
    ecology,
    settle,
    hash,
    bomb,
    gem,
    nearby,
    reveal,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cabinets = api;
})(globalThis);
