// The catalogue is also the allowlist for saves, launches and desktop shortcuts.
(function (root) {
  'use strict';
  const rows = [
    [
      'chess',
      'Pocket Gambit',
      'Puzzle',
      'Outplay the machine. Put the black king in checkmate.',
      'moves',
      1,
      'Grandmaster',
      '#e4edac',
    ],
    [
      'reload',
      'Cache Money',
      'Idle',
      'Turn real page reloads into a megabyte empire.',
      'bytes',
      1048576,
      'Boot legend',
      '#abe95c',
    ],
    [
      'dunes',
      'Byte Dunes',
      'Idle',
      'Scoop a million grains across 100 desert dunes.',
      'bytes',
      1000000,
      'Caravan',
      '#ffb667',
    ],
    [
      'packet',
      'Packet Panic',
      'Action',
      'Switch the router before each packet reaches the fork.',
      'packets',
      30,
      'Switchboard',
      '#4cebdd',
    ],
    [
      'planet',
      'Pixel Planet',
      'Sim',
      'Grow a living planet from one pixel of dry land.',
      'people',
      500,
      'World builder',
      '#8ce085',
    ],
    [
      'escape',
      '404 Escape',
      'Puzzle',
      'Repair a broken page and find both ways out.',
      'endings',
      2,
      'Ghost link',
      '#ffa9bd',
    ],
    [
      'server',
      'Server Tycoon',
      'Sim',
      'Take your first hosting clients from a bedroom to a global network.',
      'regions',
      5,
      'Cloud nine',
      '#75ccff',
    ],
    [
      'battery',
      'The Last Battery',
      'Strategy',
      'Keep a distress call alive on one percent charge.',
      'seconds',
      60,
      'Power saver',
      '#e7fc65',
    ],
    [
      'mines',
      'Infinite Minesweeper',
      'Puzzle',
      'Chart an endless minefield and unearth hidden gems.',
      'safe tiles',
      250,
      'Prospector',
      '#ffc965',
    ],
    [
      'download',
      'Download Simulator',
      'Idle',
      'Get a mysterious terabyte file over a dial-up line.',
      'MB',
      1000000,
      'Full signal',
      '#86bcff',
    ],
    [
      'golf',
      'Cursor Golf',
      'Action',
      'Flick a cursor past browser windows and into the cup.',
      'holes',
      6,
      'Pin perfect',
      '#7fe1b9',
    ],
    [
      'ranch',
      'RAM Ranch',
      'Sim',
      'Feed memory to a herd of tiny evolving digital pets.',
      'evolutions',
      9,
      'Byte breeder',
      '#ffb1d1',
    ],
    [
      'gravity',
      'Gravity Sandbox',
      'Sim',
      'Slingshot asteroids around stars and keep them in orbit.',
      'orbital seconds',
      45,
      'Stargazer',
      '#c7a3ff',
    ],
    [
      'dungeon',
      'One Button Dungeon',
      'Action',
      'Time your strike to battle through ten floors.',
      'floors',
      10,
      'Delver',
      '#ff9768',
    ],
    [
      'dig',
      'Internet Archaeology',
      'Puzzle',
      'Brush away old layers of the web and curate a museum.',
      'artifacts',
      12,
      'Archivist',
      '#efd18e',
    ],
    [
      'button',
      'The Button',
      'Idle',
      'One big red button. Each press changes something.',
      'presses',
      250,
      'Unstoppable',
      '#ff7e7e',
    ],
    [
      'rain',
      'Binary Rain',
      'Action',
      'Catch the right falling bits to decode a message.',
      'letters',
      8,
      'Translator',
      '#88f787',
    ],
    [
      'defence',
      'Desktop Defence',
      'Strategy',
      'Deploy security bots to protect a desktop from rogue pop-ups.',
      'waves',
      10,
      'Guardian',
      '#98aaff',
    ],
    [
      'echo',
      'Echo Chamber',
      'Secret',
      'Repeat the sequence on four glowing pads.',
      'rounds',
      8,
      'Perfect echo',
      '#fcbcf8',
    ],
    [
      'pulse',
      'Pulse Stop',
      'Secret',
      'Stop the dial inside a shrinking arc.',
      'hits',
      12,
      'Clockwork',
      '#77efe2',
    ],
  ];
  rows.push(
    [
      'sand',
      'Sand Engine',
      'Sim',
      'Build a volcanic laboratory. Turn sand into glass, wire a spark and condense rain.',
      'discoveries',
      8,
      'Alchemist',
      '#ffc27e',
      'elements',
    ],
    [
      'tilt',
      'Gravity Is Optional',
      'Puzzle',
      'Turn the room to guide a little robot through switches, portals and spikes.',
      'rooms',
      24,
      'Axis pilot',
      '#80edf2',
      'tilt',
    ],
    [
      'janitor',
      'Black Hole Janitor',
      'Action',
      'Sweep up space junk, grow your orbit and keep the research ships intact.',
      'contracts',
      5,
      'Event horizon',
      '#cc9bff',
      'janitor',
    ],
    [
      'liquid',
      'Liquid Desktop',
      'Strategy',
      'Flood a desktop and move windows to channel water into the recycle bin.',
      'desktops',
      6,
      'Flow state',
      '#66c5ff',
      'liquid',
    ],
  );
  rows.push(
    [
      'undo',
      'Undo Universe',
      'Puzzle',
      'Rewind your route. Coordinate three past selves to unlock the door home.',
      'rooms',
      12,
      'Time chorus',
      '#bd9bff',
      'undo',
    ],
    [
      'resize',
      'Resize Reality',
      'Puzzle',
      'Drag a window edge to fold the path and recover three scattered files.',
      'pages',
      16,
      'Perfect fit',
      '#83eaff',
      'resize',
    ],
  );
  rows.push(
    [
      'interview',
      'The Interview',
      'Sim',
      'Apply for a job at the Ministry of Minutes. Seven futures hide in your answers.',
      'endings',
      7,
      'Overtime',
      '#ffc580',
      'interview',
    ],
    [
      'archive',
      'The Forgotten Server',
      'Puzzle',
      'Restore a 2003 radio club website and find out why the last show cut out.',
      'fragments',
      4,
      'On air',
      '#84f4ca',
      'archive',
    ],
  );
  rows.push(
    [
      'melt',
      'The Website Is Melting',
      'Action',
      'Catch a runaway menu, rescue a photo and freeze the page before it crashes.',
      'pages',
      5,
      'Hotfix',
      '#ff9373',
      'melt',
    ],
    [
      'still',
      'Please Remain Still',
      'Action',
      'Keep the camera steady. Ignore distractions and time the shutter to collect five constellations.',
      'skies',
      5,
      'Stargazer',
      '#a1d7ff',
      'still',
    ],
  );
  rows.push(
    [
      'foundry',
      'Build a Computer From Sand',
      'Idle',
      'Refine quartz, wire a half adder and program a tiny processor. Can your machine simulate a universe?',
      'inventions',
      9,
      'World builder',
      '#ffc685',
      'foundry',
    ],
    [
      'ridge',
      'Grow a Mountain',
      'Sim',
      'Sculpt a peak grain by grain. Bring back the forest and carve a meadow under a glacier.',
      'landmarks',
      6,
      'Above the clouds',
      '#aaf2cb',
      'ridge',
    ],
  );
  rows.push(
    [
      'tabs',
      'Tab Wars',
      'Strategy',
      'Push armies across three fronts. Challenge the computer or play a friend in a second tab.',
      'battle points',
      7,
      'Tab commander',
      '#7cf1c4',
      'tabs',
    ],
    [
      'loading',
      'The Loading Screen',
      'Puzzle',
      'Unpack a night train. Solve ten strange interruptions and rescue the passengers hidden in the interface.',
      'repairs',
      10,
      'All aboard',
      '#ffc99c',
      'loading',
    ],
  );
  rows.push(
    [
      'walker',
      'Window Walker',
      'Puzzle',
      'Carry a tiny visitor between sliding windows. Join the doors, collect two keys and escape.',
      'desks',
      14,
      'Window seat',
      '#add4ff',
      'walker',
    ],
    [
      'keepsake',
      'The Website Remembers',
      'Sim',
      'Give a lighthouse keeper eight memories. Guide the boat home when the fog takes them away.',
      'crossings',
      12,
      'Keeper of the light',
      '#ffcea4',
      'keepsake',
    ],
  );
  rows.push(
    [
      'island',
      'One Shared Island',
      'Strategy',
      'Make one daily change to a shared coast. Plan a thriving habitat in a six-move private survey.',
      'survey points',
      16,
      'Island planner',
      '#89ebcf',
      'island',
    ],
    [
      'tree',
      'The Last Tree',
      'Puzzle',
      'Twist roots into living circuits and give water, light or soil to a tree shared by everyone.',
      'root puzzles',
      9,
      'Grove keeper',
      '#ade187',
      'tree',
    ],
    [
      'bottles',
      'Messages in Bottles',
      'Puzzle',
      'Navigate currents, rescue letters and send sealed notes to other shores.',
      'voyages',
      7,
      'Post captain',
      '#ffcf86',
      'bottles',
    ],
  );
  rows.push(
    [
      'aquarium',
      'Internet Aquarium',
      'Sim',
      'Breed four traits into a requested fish, then release its twin into a shared reef.',
      'matches',
      12,
      'Reef keeper',
      '#7af1da',
      'aquarium',
    ],
    [
      'tower',
      'The Infinite Tower',
      'Strategy',
      'Balance seven rooms against the wind and build a permanent floor above other players.',
      'floors',
      8,
      'Master builder',
      '#ffc27e',
      'tower',
    ],
  );
  rows.push(
    [
      'charter',
      'Civilization.exe',
      'Strategy',
      'Write laws for a river city, commission public works and let the council govern while you’re away.',
      'years',
      240,
      'Keeper of the delta',
      '#ffd79b',
      'charter',
    ],
    [
      'rail',
      'The Eternal Train',
      'Sim',
      'Route freight through five ages of rail. Chain deliveries and arrange your cars for triple fares.',
      'shipments',
      30,
      'Night conductor',
      '#8ad6ff',
      'rail',
    ],
  );
  rows.push(
    [
      'boil',
      'Boil the Ocean',
      'Idle',
      'Catch the gold pressure window and turn a kitchen kettle into a planetary furnace.',
      'heat',
      180274859,
      'Cloud maker',
      '#ffb875',
      'boil',
    ],
    [
      'mural',
      'One Billion Pixels',
      'Idle',
      'Uncover a hidden seascape one pixel at a time. Locate ten clues and zoom all the way in.',
      'pixels',
      1000000000,
      'Restorer',
      '#c2a6ff',
      'mural',
    ],
  );
  rows.push(
    [
      'walk',
      'The Longest Walk',
      'Idle',
      'Circle Aster in real time. Discover 24 landmarks, collect keepsakes and travel with three companions.',
      'meters',
      13614030,
      'Meridian walker',
      '#9de3c7',
      'walk',
    ],
    [
      'moon',
      'Paint the Moon',
      'Action',
      'Compensate for crosswinds, turn the globe and cover its far side with bright capsules.',
      'patches',
      800,
      'Lunar artist',
      '#f8aedb',
      'moon',
    ],
    [
      'century',
      'The 100-Year Game',
      'Strategy',
      'Plan a town today. Watch a century of real anniversaries change its island.',
      'harmony',
      45,
      'Timekeeper',
      '#fed298',
      'century',
    ],
  );
  rows.push(
    [
      'nested',
      'Recursive Rooms',
      'Puzzle',
      'Step inside a miniature room. Open doors across copies and carry every star back home.',
      'houses',
      12,
      'Housekeeper',
      '#9cebdc',
      'nested',
    ],
    [
      'cosmos',
      'Pocket Universe',
      'Action',
      'Bend particle paths around debris, grow a galaxy and guide a seed into a life-bearing orbit.',
      'ages',
      7,
      'World maker',
      '#c4a5ff',
      'cosmos',
    ],
  );
  rows.push(
    [
      'sculpt',
      'Time Sculptor',
      'Puzzle',
      'Draw paths and set a separate clock for each drop. Make them arrive together without colliding.',
      'studies',
      12,
      'Kinetic artist',
      '#82ebdc',
      'sculpt',
    ],
    [
      'blink',
      'Do Not Look Away',
      'Puzzle',
      'Signal a shadow through dark corridors. It only moves when you blink or leave the game.',
      'watches',
      12,
      'Night watch',
      '#bcf8b7',
      'blink',
    ],
  );
  rows.push([
    'npc',
    'You Are the NPC',
    'Strategy',
    'Feed a village for seven days while adventurers loot the place. Give them a side quest to buy some peace.',
    'seasons',
    3,
    'Unsung hero',
    '#97f4bb',
    'npc',
  ]);
  rows.push([
    'roommate',
    'Something Lives in Your Desktop',
    'Puzzle',
    'A small visitor has rearranged six virtual folders. Read its clues and decide whether it should stay.',
    'endings',
    4,
    'Roommates',
    '#c3ee9c',
    'roommate',
  ]);
  rows.push([
    'museum',
    'The Museum of You',
    'Puzzle',
    'Walk through your arcade history in 3D. Rebuild lost sculptures from three views and uncover hidden galleries.',
    'sculptures',
    12,
    'Curator',
    '#87ebdc',
    'museum',
  ]);
  rows.push([
    'diver',
    'Bell Diver',
    'Action',
    'Swing from a research boat, ring submerged bells and ride twisting currents back to the surface.',
    'dive sites',
    12,
    'Lost choir',
    '#73f2dc',
    'diver',
  ]);
  rows.push([
    'post',
    'Dead Letter Office',
    'Puzzle',
    'Recover a flooded town’s lost mail. Match clues to houses and piece together a lighthouse mystery.',
    'cases',
    8,
    'Postmaster',
    '#ffd283',
    'post',
  ]);
  rows.push([
    'brass',
    'Brasswing',
    'Strategy',
    'Read two turns ahead in a sky duel. Dodge, redirect volleys and line up a steam-powered lance.',
    'rivals',
    8,
    'Ace pilot',
    '#87f8df',
    'brass',
  ]);
  rows.push([
    'lantern',
    'Lantern Press',
    'Puzzle',
    'Fold, punch and unfold paper lanterns. Light a street festival with sixteen intricate paper designs.',
    'lanterns',
    16,
    'Paper artisan',
    '#ffd16c',
    'lantern',
  ]);
  rows.push([
    'ice',
    'Pebble Ice',
    'Strategy',
    'Curl around guards, sweep the ice and steal the last point against three clubs or a friend.',
    'wins',
    9,
    'Skip',
    '#a4dcff',
    'ice',
  ]);
  rows.push([
    'beats',
    'Night Bus',
    'Puzzle',
    'Shift and reverse drum loops to match the beat at each stop. Write your own music in the studio.',
    'mixes',
    12,
    'Night conductor',
    '#ff87c7',
    'beats',
  ]);
  rows.push([
    'loom',
    'Word Loom',
    'Puzzle',
    'Trade letter tiles to stitch six crossing words into a single quilt. Solve 72 clues and aim for a perfect weave.',
    'quilts',
    12,
    'Wordsmith',
    '#afa0fe',
    'loom',
  ]);
  rows.push([
    'grove',
    'The Mushroom Market',
    'Strategy',
    'Forage a woodland trail, cash in recipe bonuses and decide when to head home before the rain.',
    'weeks',
    8,
    'Forest merchant',
    '#9ce6a3',
    'grove',
  ]);
  rows.push([
    'rally',
    'Velocity Rally',
    'Strategy',
    'Plan a racing line through hairpins, ice and gravel. Chase gold or race your own ghost.',
    'courses',
    12,
    'Pace setter',
    '#ffad79',
    'rally',
  ]);
  rows.push([
    'rescue',
    'Sounding Line',
    'Puzzle',
    'Bounce sonar around reefs and piece together overlapping echoes to find a missing fleet.',
    'rescues',
    12,
    'Harbour pilot',
    '#73e1de',
    'rescue',
  ]);
  rows.push([
    'starling',
    'Starling Post',
    'Action',
    'Steer seven birds through moving gates. Spread out to catch letters and split around the posts.',
    'routes',
    10,
    'Golden wings',
    '#ffc378',
    'starling',
  ]);
  rows.push([
    'kiln',
    'Wheel & Fire',
    'Puzzle',
    'Throw a pot from a fixed lump of clay, glaze the finished piece and curate your own shelf.',
    'orders',
    12,
    'Master potter',
    '#ffae76',
    'kiln',
  ]);
  rows.push([
    'court',
    'Lantern Court',
    'Strategy',
    'Place lanterns, divert beams and contest a courtyard against three rivals or a friend.',
    'courts',
    6,
    'Keeper of light',
    '#ffba69',
    'court',
  ]);
  rows.push([
    'lift',
    'Lobby Rush',
    'Strategy',
    'Run a three-space hotel lift. Juggle luggage, staggered pickups and tight deadlines across six floors.',
    'shifts',
    10,
    'Golden key',
    '#ffc082',
    'lift',
  ]);
  rows.push([
    'crater',
    'Crater Courier',
    'Action',
    'Plan short thruster burns, ride crosswinds and land fragile cargo with fuel to spare.',
    'sites',
    10,
    'Soft touch',
    '#ffc478',
    'crater',
  ]);
  rows.push([
    'attic',
    'The Rainkeeper’s Attic',
    'Puzzle',
    'Search a weather house, repair an old rain machine and decide where the first drops fall.',
    'endings',
    4,
    'Rainkeeper',
    '#98e5cd',
    'attic',
  ]);
  rows.push([
    'rink',
    'Magnet League',
    'Action',
    'Bank a puck through moving gates, bend its path around magnets and challenge a friend.',
    'rinks',
    10,
    'Rail master',
    '#6ee1ed',
    'rink',
  ]);
  rows.push([
    'velvet',
    'The Velvet Job',
    'Strategy',
    'Read the patrols, cut the lights and slip out with ten museum diamonds. Risk the crown for a perfect haul.',
    'heists',
    10,
    'Night fox',
    '#97efcc',
    'velvet',
  ]);
  rows.push([
    'koi',
    'Clockwork Koi',
    'Puzzle',
    'Bend a mechanical fish around rocks, line up head and tail and light every lantern in twelve ponds.',
    'ponds',
    12,
    'Golden carp',
    '#79ead2',
    'koi',
  ]);
  rows.push([
    'bids',
    'Skyline Auction',
    'Strategy',
    'Bid against three rival builders. Spend seven cards to shape a skyline, earn city bonuses and win the contract.',
    'deals',
    24,
    'City planner',
    '#8fc4ff',
    'bids',
  ]);
  rows.push([
    'griddle',
    'Midnight Griddle',
    'Action',
    'Run three hot pans in a late-night diner. Flip pancakes, finish bacon and chase a perfect breakfast rush.',
    'shifts',
    10,
    'Short order ace',
    '#ffbd75',
    'griddle',
  ]);
  rows.push([
    'moth',
    'The Moth Dictionary',
    'Puzzle',
    'Translate a language found on moth wings. Compare torn notes, untangle ink stains and read a lost expedition’s journal.',
    'pages',
    12,
    'Field linguist',
    '#8debd3',
    'moth',
  ]);
  rows.push([
    'regatta',
    'Tack & Tide',
    'Strategy',
    'Race a shifting wind around rocky islands. Read the currents, build speed and race your best ghost across ten charts.',
    'races',
    10,
    'Fleet captain',
    '#89d8ff',
    'regatta',
  ]);
  rows.push([
    'press',
    'Print Run',
    'Puzzle',
    'Slide and rotate three ink plates to recreate twelve posters. Draw your own design and turn it into a puzzle.',
    'posters',
    12,
    'Master printer',
    '#f79ebe',
    'press',
  ]);
  rows.push([
    'bramble',
    'Bramble Crown',
    'Strategy',
    'Slide across the orchard, plant trees and trap the other gardener. Challenge three rivals or play a local duel.',
    'groves',
    8,
    'Orchard monarch',
    '#9deabc',
    'bramble',
  ]);
  rows.push([
    'skyhook',
    'Skyhook Express',
    'Action',
    'Swing above the cloud forest, catch the next hook and deliver airmail. Race your best run across ten ravines.',
    'routes',
    10,
    'Airmail ace',
    '#ffcf80',
    'skyhook',
  ]);
  rows.push([
    'beaver',
    'The Beaver Bureau',
    'Strategy',
    'Place dams and divert the spring flood. Fill every pond, keep the lodges dry and save ten river valleys.',
    'valleys',
    10,
    'River engineer',
    '#89ead6',
    'beaver',
  ]);
  rows.push([
    'pantry',
    'Witch’s Pantry',
    'Strategy',
    'Brew potions with pairs of dice. Charm a spare for the next roll and chain recipes across sixteen market deals.',
    'orders',
    16,
    'Master brewer',
    '#d6afff',
    'pantry',
  ]);
  rows.push([
    'choir',
    'Cloud Choir',
    'Action',
    'Fly a songbird through twelve melodies. Glide along sustained notes and dive into rests to keep the flock in tune.',
    'songs',
    12,
    'Dawn soloist',
    '#ffcf76',
    'choir',
  ]);
  rows.push([
    'silk',
    'Spider Silk',
    'Puzzle',
    'Swap knots on a moonlit trellis. Dodge thorns, untangle twelve webs and bring back the fireflies.',
    'webs',
    12,
    'Silk spinner',
    '#83f3d3',
    'silk',
  ]);
  rows.push([
    'vault',
    'Gemblade Vaults',
    'Strategy',
    'Pick two cards per chamber, steal the gems of fallen monsters and survive the crowned guardians of ten vaults.',
    'vaults',
    10,
    'Gem hunter',
    '#ffbd85',
    'vault',
  ]);
  rows.push([
    'piste',
    'Powder Dash',
    'Action',
    'Carve through ten alpine slaloms. Collect speed stars, dodge pines and race your own ghost.',
    'slopes',
    10,
    'Alpine ace',
    '#84d9ff',
    'piste',
  ]);
  rows.push([
    'rook',
    'Rook Court',
    'Puzzle',
    'Interview a flock of unreliable witnesses. Expose liars and prove who did it in twelve courtroom mysteries.',
    'cases',
    12,
    'Feather detective',
    '#ffce73',
    'rook',
  ]);
  rows.push([
    'shunt',
    'Shunt Yard',
    'Puzzle',
    'Couple freight cars, change ends and assemble twelve trains against the railway timetable.',
    'yards',
    12,
    'Yardmaster',
    '#85dfce',
    'shunt',
  ]);
  rows.push([
    'foil',
    'Three Beats',
    'Strategy',
    'Read the gap and secretly plan three fencing moves. Outwit eight rivals or challenge a friend on one device.',
    'rivals',
    8,
    'Blade master',
    '#75d8ff',
    'foil',
  ]);
  rows.push([
    'hide',
    'Marshlight',
    'Sim',
    'Frame otters, foxes and birds in a living wetland. Find ten cover shots and collect your strongest prints.',
    'prints',
    10,
    'Wildlife editor',
    '#ffca89',
    'hide',
  ]);
  rows.push([
    'orbit',
    'Six Minutes to June',
    'Sim',
    'A rescue call is coming from your future. Explore five station modules, keep a journal and change the ending of a six-minute loop.',
    'endings',
    5,
    'Timekeeper',
    '#ffda81',
    'orbit',
  ]);
  rows.push([
    'fossil',
    'Fossil Atlas',
    'Puzzle',
    'Read the strata, dig out twelve fossil silhouettes and mount your best solo finds.',
    'exhibits',
    12,
    'Field Curator',
    '#ffdf94',
    'fossil',
  ]);
  rows.push([
    'spark',
    'Chain Lightning',
    'Action',
    'Bank sparks off bumpers and cascade through linked pegs. Light every storm lantern before your last shot.',
    'tables',
    12,
    'Storm Chaser',
    '#69eaff',
    'spark',
  ]);
  rows.push([
    'trick',
    'Fair Weather',
    'Strategy',
    'Win exactly the right number of tricks. Read the forecast as the trump suit changes and count the cards still in play.',
    'forecasts',
    12,
    'Weather Reader',
    '#8affd6',
    'trick',
  ]);
  rows.push([
    'radio',
    'Signal Found',
    'Sim',
    'Mix waves on a shortwave radio to recover twelve calls about a ship that vanished in a lighthouse beam.',
    'calls',
    12,
    'Airwave Archivist',
    '#5af0c9',
    'radio',
  ]);
  rows.push([
    'patrol',
    'Punchcard Patrol',
    'Puzzle',
    'Program up to three robots with one repeating card. Step through tricky turns and switch on every lamp.',
    'yards',
    12,
    'Loop Engineer',
    '#96f7b1',
    'patrol',
  ]);
  rows.push([
    'halo',
    'Solstice Guard',
    'Action',
    'Shield a tiny planet from ice while letting sunshine through. Read curved approaches, time a flare and survive the century storm.',
    'orbits',
    10,
    'Sunkeeper',
    '#84e9ff',
    'halo',
  ]);
  rows.push([
    'reef',
    'Tidepool Draft',
    'Strategy',
    'Choose one tray each tide. Grow kelp forests, find shells for crabs and keep water open for anemones.',
    'pools',
    10,
    'Reef Keeper',
    '#afffeb',
    'reef',
  ]);
  rows.push([
    'hundred',
    'The Hundredth Door',
    'Puzzle',
    'Explore a shuttered arcade in first person. Cross mirrors, reverse gates and recover ten lost keepsakes to bring the lights back.',
    'gifts',
    10,
    'Keeper of the Keys',
    '#ffda7a',
    'hundred',
  ]);
  rows.push([
    'scope',
    'Control Tower',
    'Strategy',
    'Route four planes with a single radio. Turn or hold one flight per tick and steer everyone clear of storms.',
    'sectors',
    12,
    'Air Marshal',
    '#86ecff',
    'scope',
  ]);
  rows.push([
    'rungs',
    'Letter Ferry',
    'Puzzle',
    'Link two words by changing one letter per step. Solve clues from either bank and meet in the middle.',
    'bridges',
    20,
    'Wordsmith',
    '#ffcf7f',
    'rungs',
  ]);
  rows.push([
    'winch',
    'Ridge Rescue',
    'Action',
    'Fly a helicopter across ten mountain passes. Steady a swinging basket in crosswinds and bring stranded climbers home.',
    'ridges',
    10,
    'Alpine Pilot',
    '#85ffc8',
    'winch',
  ]);
  rows.push([
    'fence',
    'Fence Fair',
    'Strategy',
    'Enclose the richest fields, chain extra turns and steal the last orchard. Play three farmhands or share your device with a friend.',
    'farms',
    8,
    'Land Steward',
    '#83e9fc',
    'fence',
  ]);
  rows.push([
    'mint',
    'The Crooked Mint',
    'Puzzle',
    'Find forged coins with a brass balance. Weigh rival theories and expose pairs that cancel each other out.',
    'cases',
    10,
    'Royal Assayer',
    '#ffcf70',
    'mint',
  ]);
  rows.push([
    'bowl',
    'Neon Lanes',
    'Action',
    'Hook a bowling ball across five changing lanes. Chase 150, play a friend or master eleven spare challenges.',
    'points',
    100,
    'Century Club',
    '#6dedf2',
    'bowl',
  ]);
  rows.push([
    'pip',
    'Pip Pilgrim',
    'Puzzle',
    'Roll a golden die across shattering glass, slippery ice and spinning floors. Match each shrine and find the shortest trail home.',
    'trails',
    14,
    'Wayfinder',
    '#ffd76b',
    'pip',
  ]);
  rows.push([
    'toads',
    'Hitch a Hop',
    'Strategy',
    'Leap onto rival frogs for a free ride. Race two frogs at once, save your best jumps for springs and double the points of your slower frog.',
    'ponds',
    8,
    'Pond Champion',
    '#b6f481',
    'toads',
  ]);
  rows.push([
    'ember',
    'Ember Watch',
    'Strategy',
    'Read the wind, cut firebreaks and drop water across a moving fire front. Protect the cabins in twelve forest valleys.',
    'valleys',
    12,
    'Fire Warden',
    '#ffae4b',
    'ember',
  ]);
  rows.push([
    'haul',
    'Freight of Stars',
    'Strategy',
    'Build a deck of ship modules to reach ten distant ports. Outrun a storm, buy shields or jump through a rift to skip the danger.',
    'ports',
    10,
    'Star Freighter',
    '#6bdbff',
    'haul',
  ]);
  rows.push([
    'archery',
    'Crescent Archery',
    'Action',
    'Time three arrows through swinging gates. Account for wind and falling shots, then hit a moving bullseye at three different draw strengths.',
    'ranges',
    12,
    'Moon Archer',
    '#ffe387',
    'archery',
  ]);
  rows.push([
    'inn',
    'The Restless Inn',
    'Puzzle',
    'Slide whole floors and columns of a haunted hotel. Read nine ghosts’ room requests and put everyone to sleep on thirteen strange nights.',
    'nights',
    13,
    'Night Porter',
    '#bba5ff',
    'inn',
  ]);
  rows.push([
    'crag',
    'Chalk & Crag',
    'Puzzle',
    'Place each hand and foot on a climbing wall. Reach for stars, manage your balance and find a low-energy line to the summit.',
    'walls',
    12,
    'Crag Guide',
    '#b6f299',
    'crag',
  ]);
  rows.push([
    'circus',
    'Velvet Circus',
    'Action',
    'Juggle three to five balls in twelve real juggling patterns. Time each catch and send the next ball across the stage or back to the same hand.',
    'acts',
    12,
    'Ringmaster',
    '#ffda78',
    'circus',
  ]);
  rows.push([
    'reel',
    'After the Splice',
    'Puzzle',
    'Restore twelve surreal silent films. Track props across scenes, swap mismatched frames and screen your finished cut.',
    'films',
    12,
    'Projectionist',
    '#ffd477',
    'reel',
  ]);
  rows.push([
    'sowing',
    'Seed & Shell',
    'Strategy',
    'Sow seeds around a carved board and chain captures without stripping the far row. Challenge eight gardeners or a friend.',
    'rivals',
    8,
    'Master Gardener',
    '#9df4c2',
    'sowing',
  ]);
  rows.push([
    'span',
    'Span Works',
    'Sim',
    'Build trusses across ten valleys and watch each beam take the weight of a moving cart.',
    'bridges',
    10,
    'Ironwright',
    '#89ead6',
    'span',
  ]);
  rows.push([
    'bluff',
    'Feather Bluff',
    'Strategy',
    'Read eight birds at a dice table. Catch a lie, raise the stakes or call the exact count.',
    'rivals',
    8,
    'Sharp Beak',
    '#ffc959',
    'bluff',
  ]);
  rows.push([
    'chime',
    'Glass Bells',
    'Puzzle',
    'Flip half-full hourglasses to ring a sequence of bells at exactly the right moments.',
    'scores',
    12,
    'Timekeeper',
    '#7fecee',
    'chime',
  ]);
  rows.push([
    'soar',
    'Thermal Run',
    'Action',
    'Race a sailplane through mountain gates. Climb in rising air, dive for speed and race your ghost.',
    'legs',
    10,
    'Cloud Surfer',
    '#95ffbb',
    'soar',
  ]);
  rows.push([
    'vista',
    'Skyline Survey',
    'Puzzle',
    'Build a city from its street views. Taller towers hide everything behind them.',
    'cities',
    16,
    'City Surveyor',
    '#75f5d3',
    'vista',
  ]);
  rows.push([
    'velo',
    'Breakaway Club',
    'Strategy',
    'Outride three rivals across ten timed stages. Draft in headwinds and save energy for the break.',
    'wins',
    10,
    'Yellow Jersey',
    '#ffd264',
    'velo',
  ]);
  rows.push([
    'glade',
    'Glow Garden',
    'Action',
    'Sweep up fireflies at dusk. Cast a quick net or predict where the whole swarm will land.',
    'gardens',
    12,
    'Keeper of Lights',
    '#afff97',
    'glade',
  ]);
  rows.push([
    'orrery',
    'Parallax Atlas',
    'Puzzle',
    'Rotate a three-dimensional star field until the scattered lights form a kite, a swan or a dragon.',
    'maps',
    12,
    'Star Cartographer',
    '#80dfff',
    'orrery',
  ]);
  rows.push([
    'alibi',
    'The Alibi Club',
    'Puzzle',
    'Question five unreliable witnesses. Identify the liars and the person behind each disappearance.',
    'cases',
    12,
    'Truth Teller',
    '#ffcc67',
    'alibi',
  ]);
  rows.push([
    'angler',
    'Silverline',
    'Action',
    'Follow the fish, watch your tension and land ten catches in timed or turn-based play.',
    'catches',
    10,
    'Reel Master',
    '#71f9c4',
    'angler',
  ]);
  rows.push([
    'marquee',
    'Marquee Maker',
    'Puzzle',
    'Wire stage lights with logic gates. Reuse your circuits to match eighteen patterns in six gates or fewer.',
    'shows',
    18,
    'Light Engineer',
    '#ffd66c',
    'marquee',
  ]);
  rows.push([
    'shoves',
    'Ring Rush',
    'Strategy',
    'Push opposing stones out of a hexagonal ring. Build a stronger line or spring a trap beside a pit.',
    'rings',
    8,
    'Ring Champion',
    '#86f0ca',
    'shoves',
  ]);
  rows.push([
    'pinball',
    'Prism Pinball',
    'Action',
    'Light every bumper, build a combo and keep three balls alive across four neon tables.',
    'tables',
    4,
    'Flipper Ace',
    '#83dcff',
    'pinball',
  ]);
  rows.push([
    'radiance',
    'Spectrum Lab',
    'Puzzle',
    'Turn mirrors and split colored beams to light fourteen optical benches. Trace one color at a time.',
    'labs',
    14,
    'Light Weaver',
    '#ff93ff',
    'radiance',
  ]);
  rows.push([
    'bazaar',
    'Caravan Ledger',
    'Strategy',
    'Scout desert markets and trade dates, tea, silk and salt before the tolls eat your profit.',
    'contracts',
    10,
    'Trade Prince',
    '#ffcf66',
    'bazaar',
  ]);
  rows.push([
    'stitch',
    'Needlework',
    'Puzzle',
    'Sew fourteen designs from both sides of the cloth. Find the shortest hidden path between stitches.',
    'designs',
    14,
    'Golden Needle',
    '#ffcca3',
    'stitch',
  ]);
  rows.push([
    'dugout',
    'Dugout Dice',
    'Strategy',
    'Swing one die and face the other as your next pitch. Bring runners home across twelve ballparks.',
    'parks',
    12,
    'Pennant Winner',
    '#8cf0ad',
    'dugout',
  ]);
  rows.push([
    'ripple',
    'Ripple Run',
    'Action',
    'Skip a stone through sunset lakes. Flick over reeds, slip under bridges and fly through golden rings.',
    'lakes',
    12,
    'Lake Hopper',
    '#94eddb',
    'ripple',
  ]);
  rows.push([
    'pigments',
    'Border & Brush',
    'Puzzle',
    'Color every province without matching its neighbors. Each pot has exactly enough ink.',
    'maps',
    16,
    'Royal Cartographer',
    '#ffcf56',
    'pigments',
  ]);
  rows.push([
    'balcony',
    'Balcony Blooms',
    'Sim',
    'Chase the sun on ten rooftops. Rearrange potted plants to shade your ferns and coax berries into bloom.',
    'gardens',
    10,
    'Roof Gardener',
    '#b2ee96',
    'balcony',
  ]);
  rows.push([
    'quay',
    'Quayside Solitaire',
    'Strategy',
    'Clear the cargo stacks onto two counting docks. Reverse the tide and alternate deliveries for extra points.',
    'deals',
    12,
    'Harbormaster',
    '#7eedce',
    'quay',
  ]);
  rows.push([
    'escapement',
    'The Clocksmith',
    'Puzzle',
    'Swap brass pulleys and cross their belts to set fourteen clocks spinning at just the right speed.',
    'clocks',
    14,
    'Master Mechanic',
    '#ffd26e',
    'escapement',
  ]);
  rows.push([
    'firewind',
    'Firefly Foray',
    'Strategy',
    'Turn one arrow, then watch every swarm move. Outscore a rival lantern across eight twilight fields.',
    'fields',
    8,
    'Firefly Keeper',
    '#85f1fb',
    'firewind',
  ]);
  rows.push([
    'halfpipe',
    'Halfpipe Nights',
    'Action',
    'Pump through a neon bowl, grab the deck and land a signature sequence of spins over six jumps.',
    'parks',
    10,
    'Vert Champion',
    '#ff7ea6',
    'halfpipe',
  ]);
  rows.push([
    'hinges',
    'The Missing Middle',
    'Puzzle',
    'Supply one word that fits two expressions. Unjumble the highlighted letters to finish each edition.',
    'issues',
    15,
    'Sunday Editor',
    '#ffce79',
    'hinges',
  ]);
  rows.push([
    'bullseye',
    'Spinning Darts',
    'Action',
    'Time a shot on a spinning wheel. Plan the exact finish before your last dart leaves your hand.',
    'boards',
    12,
    'Double Out',
    '#ffcf72',
    'bullseye',
  ]);
  rows.push([
    'dominoes',
    'Domino Archive',
    'Puzzle',
    'Find the hidden borders in a tray of loose pips. Rebuild every tile exactly once.',
    'trays',
    16,
    'Set Curator',
    '#8ff1c4',
    'dominoes',
  ]);
  rows.push([
    'kaiten',
    'Sushi Carousel',
    'Sim',
    'Plan a sushi shift, save a plate from the end of the belt and keep your serving streak alive.',
    'shops',
    10,
    'Sushi Chef',
    '#ff9980',
    'kaiten',
  ]);
  rows.push([
    'portals',
    'Portal Hockey',
    'Action',
    'Lunge into a return, bend shots through paired portals and guard your line against a rival or a friend.',
    'rinks',
    8,
    'Warp Champion',
    '#70f4ef',
    'portals',
  ]);
  rows.push([
    'shoals',
    'Lighthouse Charts',
    'Puzzle',
    'Paint islands to the sizes on their towers. Keep a single connected sea without a square of deep water.',
    'charts',
    16,
    'Island Cartographer',
    '#75edc9',
    'shoals',
  ]);
  rows.push([
    'pressroom',
    'The Late Edition',
    'Strategy',
    'Chase leads on a deadline, weigh conflicting claims and defend your headline with two independent sources.',
    'stories',
    12,
    'Editor in Chief',
    '#efc278',
    'pressroom',
  ]);
  rows.push([
    'marbles',
    'Marble Workshop',
    'Sim',
    'Reshape four rails, collect brass rings and launch your marble through the wind into a striped cup.',
    'runs',
    12,
    'Track Designer',
    '#90ffd4',
    'marbles',
  ]);
  rows.push([
    'sheepdog',
    'Sheepdog School',
    'Puzzle',
    'Guide the whole flock with barks and bells. Line up a chain of sheep and fill every pen at once.',
    'fields',
    14,
    'Flank Master',
    '#96ffd2',
    'sheepdog',
  ]);
  rows.push([
    'midnight',
    'Midnight Maintenance',
    'Strategy',
    'Restore the first 150 arcade cabinets before opening time. Pair matching repairs, cool the cart and manage spare parts.',
    'cabinets',
    150,
    'Keeper of the Arcade',
    '#ffdb75',
    'midnight',
  ]);
  rows.push([
    'carom',
    'Carom Club',
    'Action',
    'Hit both balls in one billiards shot. Bank off cushions, use side spin and chase a low-power clear.',
    'tables',
    12,
    'Rail Artist',
    '#98efd4',
    'carom',
  ]);
  rows.push([
    'cylinder',
    'Echo Music Box',
    'Puzzle',
    'Pin a melody to a looping roll. Use delayed harmonies to restore twelve scores or compose your own in the studio.',
    'scores',
    12,
    'Music Box Maker',
    '#ffbf75',
    'cylinder',
  ]);
  rows.push([
    'meadow',
    'Meadow Watch',
    'Sim',
    'Balance grass, hares and foxes through frost and drought. Spend limited supplies to keep the food chain intact.',
    'reserves',
    10,
    'Meadow Keeper',
    '#9af5b5',
    'meadow',
  ]);
  rows.push([
    'inlay',
    'Mosaic Market',
    'Strategy',
    'Draft a shared supply of tiles. Cover stars, finish lines and deny a rival the piece they need.',
    'markets',
    8,
    'Master Tiler',
    '#e99ac6',
    'inlay',
  ]);
  rows.push([
    'geodes',
    'Turning Crystals',
    'Puzzle',
    'Break crystal clusters before gravity turns. Preview each fall and save the big groups for a perfect clear.',
    'caves',
    16,
    'Crystal Cutter',
    '#bf9cff',
    'geodes',
  ]);
  rows.push([
    'vowels',
    'Postcards Without Vowels',
    'Puzzle',
    'Restore twenty-four odd little messages using an exact tray of missing letters. Swap vowels to fix the printer’s mistakes.',
    'cards',
    24,
    'Postmaster',
    '#ffcf78',
    'vowels',
  ]);
  rows.push([
    'claw',
    'Claw Parade',
    'Action',
    'Lead a swinging claw over two moving shelves to pack four plush toys in six drops.',
    'points',
    480,
    'Plush Collector',
    '#ffbd85',
    'claw',
  ]);
  rows.push([
    'pollen',
    'Honeycomb Trail',
    'Puzzle',
    'Visit every hex on a single flight through numbered blooms, gusts and underground shortcuts.',
    'stars',
    18,
    'Honey Hunter',
    '#ffc55e',
    'pollen',
  ]);
  rows.push([
    'icing',
    'Fair Slice',
    'Puzzle',
    'Cut twelve cakes to order. Estimate the area, keep every berry whole and save your closest slices.',
    'stars',
    24,
    'Pastry Chef',
    '#ffbfa3',
    'icing',
  ]);
  rows.push([
    'fox',
    'Fox by Moonlight',
    'Strategy',
    'Track an elusive fox through twelve woods. Listen for its footing, coordinate rangers and replay its escape route.',
    'stars',
    18,
    'Night Ranger',
    '#9cf4cd',
    'fox',
  ]);
  rows.push([
    'nacre',
    'Pearl Nursery',
    'Idle',
    'Raise layered pearls on a tide rack. Mix neighboring colors for faster harvests and string sixteen pieces for the gallery.',
    'pieces',
    16,
    'Pearl Diver',
    '#f9a7b4',
    'nacre',
  ]);
  rows.push([
    'squall',
    'Letter Squall',
    'Action',
    'Type falling words to guard the lighthouse. Chase clean chains, catch ice and repair the light through ten storms.',
    'points',
    4000,
    'Storm Writer',
    '#85ddff',
    'squall',
  ]);
  rows.push([
    'orbits',
    'Orbit Four',
    'Strategy',
    'Drop a sun into a turning ring and line up four. Save your brake for a decisive turn against a rival or friend.',
    'stars',
    8,
    'Ringmaster',
    '#ffcf70',
    'orbits',
  ]);
  rows.push([
    'batlight',
    'Batlight',
    'Action',
    'Fly by sonar, dodge cave spiders and string together a trail of golden moths across ten dark caverns.',
    'points',
    1500,
    'Echo Pilot',
    '#a99aff',
    'batlight',
  ]);
  rows.push([
    'sluice',
    'Canal Keeper',
    'Puzzle',
    'Float two-way traffic through three locks. Balance water, double up small boats and use the side dock to beat the cost target.',
    'stars',
    18,
    'Lockmaster',
    '#8fe9c6',
    'sluice',
  ]);
  rows.push([
    'nightfair',
    'The Borrowed Hour',
    'Sim',
    'Trade memories by lantern light. Find nine endings in a market that closes at one.',
    'endings',
    9,
    'Keeper of Keys',
    '#ffb484',
    'nightfair',
  ]);
  rows.push([
    'wick',
    'Fuse Festival',
    'Puzzle',
    'Time a fireworks display with staggered matches and branching fuses. Make twelve perfect shows.',
    'shows',
    12,
    'Pyrotechnician',
    '#ffbe70',
    'wick',
  ]);
  rows.push([
    'dew',
    'Dewdrop Drift',
    'Action',
    'Steer a growing droplet down ten greenhouse windows. Split to slip between thorns or take a wider route.',
    'stars',
    18,
    'Rainmaker',
    '#74eadb',
    'dew',
  ]);
  rows.push([
    'parcel',
    'Parcel Pact',
    'Strategy',
    'Split four parcels into two bundles. Your rival picks first. Trade roles across eight ports or share a game with a friend.',
    'wins',
    12,
    'Harbor Broker',
    '#e6adf8',
    'parcel',
  ]);
  rows.push([
    'twins',
    'Second Glance',
    'Puzzle',
    'Spot subtle changes in ten illustrated streets. Flip between views and collect a perfect album.',
    'stars',
    60,
    'Keen Eye',
    '#89dcf4',
    'twins',
  ]);
  rows.push([
    'shuttle',
    'Shuttle Club',
    'Strategy',
    'Alternate clears, drops and drives to wear down eight badminton rivals. Set up a smash or challenge a friend.',
    'clubs',
    8,
    'Court Champion',
    '#84f4cf',
    'shuttle',
  ]);
  rows.push([
    'puppet',
    'Pocket Theatre',
    'Puzzle',
    'Pull shared strings to guide a fox, frog and owl through twelve plays. Beware the mark that reverses every arrow.',
    'stars',
    24,
    'Puppet Master',
    '#faaa71',
    'puppet',
  ]);
  rows.push([
    'cloudbank',
    'Cloudbank',
    'Idle',
    'Turn spring water into weather. Route five tanks through changing skies and rebuild a mountain valley while away.',
    'projects',
    16,
    'Weather Maker',
    '#9ce4ff',
    'cloudbank',
  ]);
  rows.push([
    'loopline',
    'Loopline',
    'Puzzle',
    'Lay a single tram loop through every station. Match the tracks around each block to its number.',
    'stars',
    24,
    'Line Inspector',
    '#ffb45c',
    'loopline',
  ]);
  rows.push([
    'sugar',
    'Sugar Switch',
    'Action',
    'Bank sweets off the rails, swap flavors and send entire clusters tumbling in one shot.',
    'stars',
    24,
    'Sugar Rush',
    '#ff83aa',
    'sugar',
  ]);
  rows.push([
    'seam',
    'Faultline Freight',
    'Strategy',
    'Dig a one-way tunnel. Ship full loads, chase ore bonuses and keep enough power to reach a lift.',
    'stars',
    24,
    'Deep Surveyor',
    '#7ae6bc',
    'seam',
  ]);
  rows.push([
    'parade',
    'Night Parade',
    'Puzzle',
    'Match the masks before they change places. Follow moving rows, mirrors and a revolving rim to collect all twelve faces.',
    'stars',
    24,
    'Night Watch',
    '#c5a0ff',
    'parade',
  ]);
  rows.push([
    'derby',
    'Windup Derby',
    'Sim',
    'Build a windup car. Tune two gears, a shift marker, tyres and a spring, then race your ghost across twelve tracks.',
    'stars',
    24,
    'Pit Chief',
    '#ffcc63',
    'derby',
  ]);
  rows.push([
    'bento',
    'Bento Studio',
    'Puzzle',
    'Pack a perfect lunch. Rotate and flip each portion around the sauce cups and cover its numbered stamps.',
    'stars',
    24,
    'Lunch Artist',
    '#ffad7e',
    'bento',
  ]);
  rows.push([
    'railflip',
    'Railflip',
    'Action',
    'Flip a magnetic train between floor and ceiling. Brake in midair to catch rings through moving gates.',
    'stars',
    24,
    'Night Express',
    '#72efd5',
    'railflip',
  ]);
  rows.push([
    'ferries',
    'Ferry Flags',
    'Strategy',
    'Connect opposite shores before Coral crosses the bay. Claim both ends of a ferry to jump across the board.',
    'charts',
    10,
    'Harbor Pilot',
    '#79dfff',
    'ferries',
  ]);
  rows.push([
    'operator',
    'Seven Calls',
    'Sim',
    'Run a coastal switchboard with seven calls left before the lights go out.',
    'endings',
    8,
    'Night Operator',
    '#ffcd84',
    'operator',
  ]);
  rows.push([
    'freekick',
    'Bend the Match',
    'Action',
    'Bend a free kick around the wall, wrong-foot the keeper and put the ball through the gold ring.',
    'stars',
    24,
    'Set Piece Artist',
    '#86ffc5',
    'freekick',
  ]);
  rows.push([
    'tethers',
    'Star Tethers',
    'Puzzle',
    'Stretch bands around stars. Avoid red sparks and find the shortest loops on fourteen night skies.',
    'medals',
    28,
    'Star Weaver',
    '#99edff',
    'tethers',
  ]);
  rows.push([
    'burrow',
    'Mole Patrol',
    'Strategy',
    'Choose one die to drill and two to find a shaft. Bank gems before your next roll strands the crew.',
    'contracts',
    10,
    'Deep Shift',
    '#ffcb6c',
    'burrow',
  ]);
  rows.push([
    'whaleway',
    'Whale Way',
    'Puzzle',
    'Draw currents to guide a whale pod home. Time the turning eddies and gather both schools of fish.',
    'stars',
    24,
    'Pod Pilot',
    '#84eddb',
    'whaleway',
  ]);
  rows.push([
    'afterglow',
    'Afterglow',
    'Action',
    'Follow a glowing pen, then redraw its path from memory. Compare both strokes and replay your closest match.',
    'stars',
    32,
    'Light Writer',
    '#96ffe0',
    'afterglow',
  ]);
  rows.push([
    'poise',
    'Perfect Poise',
    'Puzzle',
    'Swap weighted ornaments on hanging mobiles. Level all three bars in the fewest moves.',
    'stars',
    28,
    'In Balance',
    '#ffd779',
    'poise',
  ]);
  rows.push([
    'roots',
    'Root Rivals',
    'Strategy',
    'Grow two roots across a shared garden. Steal springs, cut off rival tips and score the richest soil.',
    'gardens',
    10,
    'Root Champion',
    '#92ffc6',
    'roots',
  ]);
  rows.push([
    'skates',
    'Shadow Skates',
    'Action',
    'Race through ten neon rinks while your shadows copy every turn. Phase through your past on the beat.',
    'rinks',
    10,
    'Midnight Skater',
    '#69fff3',
    'skates',
  ]);
  rows.push([
    'strata',
    'Written in Stone',
    'Puzzle',
    'Read the layers of fourteen cliffs. Rewind floods, ash falls and earthquakes to reconstruct their histories.',
    'stars',
    28,
    'Deep Time',
    '#ffd47b',
    'strata',
  ]);
  rows.push([
    'boomerang',
    'Boomerang Bay',
    'Action',
    'Thread a boomerang through every ring and catch it on the beach. Bend each third of the flight through changing winds.',
    'stars',
    24,
    'Return Ticket',
    '#8bffd9',
    'boomerang',
  ]);
  rows.push([
    'saucer',
    'Flying Saucer Café',
    'Strategy',
    'Taste-test a menu for twelve alien diners. Prove their secret preferences, then serve a fresh plate to order.',
    'stars',
    30,
    'Galactic Chef',
    '#c6a8ff',
    'saucer',
  ]);
  rows.push([
    'harp',
    'The Tangled Harp',
    'Puzzle',
    'Tune a harp whose pegs pull several strings at once. Watch the beats settle and hear twelve original melodies.',
    'stars',
    36,
    'Concert Ready',
    '#86ffcf',
    'harp',
  ]);
  rows.push([
    'atlasair',
    'Balloon Atlas',
    'Strategy',
    'Ride five layers of wind across twelve mail routes. Trade fuel and sandbags for altitude, then find a safe landing.',
    'stars',
    24,
    'Air Post',
    '#ffda75',
    'atlasair',
  ]);
  rows.push([
    'vaulting',
    'Over the Bar',
    'Action',
    'Plant a flexing pole, release into the wind and tuck over the bar. Chase perfect landings in ten meets.',
    'stars',
    24,
    'Vault Champion',
    '#ff99b3',
    'vaulting',
  ]);
  rows.push([
    'ribbon',
    'Ribbon Type',
    'Puzzle',
    'Print a chain from either end. Share letters across word blocks to fit eighteen rolls of paper.',
    'stars',
    42,
    'Master Typesetter',
    '#ffbf92',
    'ribbon',
  ]);
  rows.push([
    'tidemail',
    'Tide Mail',
    'Puzzle',
    'Read the numbers along each shore. Paint the hidden sea creatures and collect twenty full-color stamps.',
    'stars',
    45,
    'Ocean Postmaster',
    '#80f3d6',
    'tidemail',
  ]);
  rows.push([
    'quartet',
    'Neon Quartet',
    'Action',
    'Play ten original synth tracks on four pads. Learn each hook at practice speed and chase a perfect take.',
    'stars',
    22,
    'House Headliner',
    '#87e7fb',
    'quartet',
  ]);
  rows.push([
    'showfloor',
    'The 200 Club',
    'Strategy',
    'Run a traveling arcade. Pick tonight’s lineup, study the queues and book real Micro Arcade titles for ten venues.',
    'stars',
    22,
    'Arcade Impresario',
    '#ffda81',
    'showfloor',
  ]);
  rows.push([
    'almanac',
    'The Butterfly Almanac',
    'Idle',
    'Tend nine pots from sunrise to moonrise. Grow trails for sixteen butterflies and collect pollen while away.',
    'species',
    16,
    'Keeper of Wings',
    '#aaf2b3',
    'almanac',
  ]);
  rows.push([
    'crosskeep',
    'Crossfire Keep',
    'Strategy',
    'Bait castle cannons into firing at each other. Dodge the locked volleys and save a single reflection for the right moment.',
    'stars',
    36,
    'Mirror Knight',
    '#8cf4ce',
    'crosskeep',
  ]);
  rows.push([
    'teeter',
    'Big Top Bounce',
    'Action',
    'Steer two acrobats through the stars. Slide the seesaw to catch each landing and set up the next leap.',
    'stars',
    105,
    'Top Billing',
    '#ffb17d',
    'teeter',
  ]);
  rows.push([
    'quarry',
    'The Crown Quarry',
    'Strategy',
    'Draft a pyramid of gems. Spend your hook to reach a blocked stone and outscore ten rivals or a friend.',
    'wins',
    8,
    'Crown Jeweler',
    '#e6b1ff',
    'quarry',
  ]);
  rows.push([
    'hitch',
    'Hitch Shift',
    'Sim',
    'Back a trailer around freight containers. Watch the hitch angle and park on the mark in twelve yards.',
    'stars',
    30,
    'Dock Master',
    '#ffcc68',
    'hitch',
  ]);
  rows.push([
    'toast',
    'A Toast to Ghosts',
    'Puzzle',
    'Seat eight opinionated spirits at a midnight feast. Read their wishes and swap guests to unravel a ghost story.',
    'stars',
    36,
    'Ghost Host',
    '#f6accc',
    'toast',
  ]);
  rows.push([
    'swell',
    'Breakwater',
    'Action',
    'Dive for speed and carve up the face of twelve waves. Race the foam live or plan one beat at a time.',
    'stars',
    27,
    'Wave Rider',
    '#77e8f5',
    'swell',
  ]);
  rows.push([
    'understudy',
    'The Understudy',
    'Sim',
    'Play four roles in a theater where the sea has gone missing. Save your entrances, follow prop cues and uncover twelve endings.',
    'endings',
    9,
    'Curtain Call',
    '#efacc9',
    'understudy',
  ]);
  rows.push([
    'roost',
    'Roost Raiders',
    'Strategy',
    'Jump stacks of birds to steal the flock. Send four flying to score against ten rivals or a friend.',
    'wins',
    8,
    'Flock Captain',
    '#85e4ff',
    'roost',
  ]);
  rows.push([
    'decant',
    'Flip & Fizz',
    'Puzzle',
    'Pour layers of soda, then invert the entire rack. Match sixteen orders using the fewest pours and flips.',
    'stars',
    36,
    'Soda Artist',
    '#9be9c0',
    'decant',
  ]);
  rows.push([
    'nestfall',
    'Nestfall',
    'Puzzle',
    'Pull beams from fourteen treetop towers. Settle every egg into its nest without a long drop.',
    'stars',
    33,
    'Nest Keeper',
    '#ffcf74',
    'nestfall',
  ]);
  rows.push([
    'vanishing',
    'Vanishing Ink',
    'Puzzle',
    'Erase letters to solve a shrinking chain of clues. Rearrange every scrap to find the last word on each of 24 pages.',
    'stars',
    54,
    'Copy Chief',
    '#ffc392',
    'vanishing',
  ]);
  rows.push([
    'highwire',
    'Highwire Heights',
    'Action',
    'Balance over the skyline. Lean into gusts and ring the bells on twelve wires, live or one step at a time.',
    'stars',
    27,
    'Sky Walker',
    '#8ceaf1',
    'highwire',
  ]);
  rows.push([
    'tandem',
    'Tandem Salvage',
    'Strategy',
    'Share one tank between two divers. Manage the tether and the weight of each find to get both divers home.',
    'stars',
    28,
    'Salvage Captain',
    '#85e5df',
    'tandem',
  ]);
  rows.push([
    'snowroll',
    'Snowbound',
    'Puzzle',
    'Roll over fresh snow, freeze ponds and squeeze through narrow gates. Reach fourteen flags at the exact size.',
    'stars',
    33,
    'Snow Roller',
    '#8de9ff',
    'snowroll',
  ]);
  rows.push([
    'wipers',
    'Wiper Rider',
    'Action',
    'Jump a tiny frog over swinging windshield wipers. Hunt three flies and escape the glass on twelve rainy drives.',
    'stars',
    27,
    'Road Toad',
    '#b5fa76',
    'wipers',
  ]);
  rows.push([
    'belfry',
    'Belfry',
    'Puzzle',
    'Weave six bells through twelve changing scores. Hear your best take or compose an original peal in the studio.',
    'stars',
    28,
    'Bell Captain',
    '#ffce6d',
    'belfry',
  ]);
  rows.push([
    'mush',
    'Aurora Relay',
    'Strategy',
    'Manage a four-dog sled team across twelve races. Match terrain, promote your wheel dog and time your camp stop.',
    'stars',
    29,
    'Trail Captain',
    '#7be2b2',
    'mush',
  ]);
  rows.push([
    'darkroom',
    'Darkroom',
    'Puzzle',
    'Combine moving lights on one negative. Avoid double exposures and develop fourteen night prints.',
    'prints',
    11,
    'Night Photographer',
    '#ffb954',
    'darkroom',
  ]);
  rows.push([
    'hoopjet',
    'Pocket Tide',
    'Action',
    'Pump two water jets to float a hoop onto pegs. Read the currents and bank off bumpers in twelve pocket tanks.',
    'stars',
    28,
    'Ring Wrangler',
    '#63dcf7',
    'hoopjet',
  ]);
  rows.push([
    'tribute',
    'Goblin Toll',
    'Strategy',
    'Choose a coin and pay the goblin its smaller divisors. Win a majority in twelve vaults and learn when to spend your seal.',
    'stars',
    26,
    'Toll Keeper',
    '#82ecbe',
    'tribute',
  ]);
  rows.push([
    'icingwheel',
    'Spun Sugar',
    'Action',
    'Pipe flowers on a spinning cake. Change lanes to match twelve orders, then invent a design in your own studio.',
    'stars',
    29,
    'Pastry Artist',
    '#ff84ab',
    'icingwheel',
  ]);
  rows.push([
    'daylight',
    'Hours of Sun',
    'Puzzle',
    'Plant oaks and firs to cast moving shadows. Give every flower precisely the daylight it needs in sixteen gardens.',
    'gardens',
    12,
    'Sun Gardener',
    '#98f5a6',
    'daylight',
  ]);
  rows.push([
    'pogo',
    'Pogo District',
    'Action',
    'Carry speed across city roofs on a pogo stick. Bounce off springs, brake on rubber and glide across ice.',
    'medals',
    28,
    'Skyline Hopper',
    '#ffdb72',
    'pogo',
  ]);
  rows.push([
    'crossgrain',
    'Crossgrain',
    'Strategy',
    'Two carpenters share a board. Cut across while Rose cuts down. Claim the best timber and save a nail cut for a steal.',
    'stars',
    25,
    'Master Carpenter',
    '#ffca79',
    'crossgrain',
  ]);
  rows.push([
    'northend',
    'North End Radio',
    'Puzzle',
    'Untangle two radio messages at a station that closed last winter. Find the missing train and choose between three endings.',
    'discoveries',
    16,
    'Station Keeper',
    '#ff9c95',
    'northend',
  ]);
  rows.push([
    'clothpull',
    'The Tablecloth Trick',
    'Sim',
    'Whisk the cloth out from under the dishes. Balance grip and momentum to land every cup and plate on a coaster.',
    'stars',
    28,
    'Sleight of Hand',
    '#ffcd64',
    'clothpull',
  ]);
  rows.push([
    'brickbond',
    'Brick Bonds',
    'Puzzle',
    'Chisel thirteen walls into bricks of the right lengths. Stagger every joint and match the column counts.',
    'walls',
    10,
    'Master Mason',
    '#ffbb86',
    'brickbond',
  ]);
  rows.push([
    'opera',
    'Bubble Opera',
    'Action',
    'Start a chain reaction in a moving choir. Catch the golden basses and keep the red voices quiet.',
    'stars',
    22,
    'Conductor',
    '#72ffe1',
    'opera',
  ]);
  rows.push([
    'jackal',
    'Jackal Steps',
    'Strategy',
    'Raid twelve ruins with a shared jackal. Every jewel sets the next player’s range. Trap a rival or a friend.',
    'stars',
    22,
    'Vault Keeper',
    '#ffdb84',
    'jackal',
  ]);
  rows.push([
    'fieldglass',
    'Fieldglass',
    'Action',
    'Lock a tripod between two exposures. Combine animals from different moments into a single woodland print.',
    'stars',
    25,
    'Trail Camera',
    '#8dffe2',
    'fieldglass',
  ]);
  rows.push([
    'leadtype',
    'Lead Type',
    'Puzzle',
    'Solve three clues from five stacks of letters. Save switches by finishing one answer before starting the next.',
    'stars',
    35,
    'Typesetter',
    '#ffd586',
    'leadtype',
  ]);
  rows.push([
    'islandgrid',
    'Island Grid',
    'Sim',
    'Keep the island lit through twelve shifts. Store spare wind power and time the laundry to cut generator costs.',
    'stars',
    26,
    'Grid Operator',
    '#abf099',
    'islandgrid',
  ]);
  rows.push([
    'topiary',
    'Topiary Club',
    'Sim',
    'Sculpt twelve hedges with straight cuts. Preview the clippings and match a golden outline in as few snips as possible.',
    'stars',
    24,
    'Garden Artist',
    '#92ffbd',
    'topiary',
  ]);
  rows.push([
    'clockrace',
    'Clockwork Orbit',
    'Action',
    'Switch orbital tracks to collect three beacons. Double your speed to skip meteors and catch a moving dock.',
    'stars',
    25,
    'Orbital Pilot',
    '#6ee9ff',
    'clockrace',
  ]);
  rows.push([
    'swatch',
    'Swatch Detective',
    'Puzzle',
    'Restore fourteen faded swatches. Match each surviving stitch by working out the loom settings along two edges.',
    'swatches',
    10,
    'Master Weaver',
    '#ffcf6b',
    'swatch',
  ]);
  rows.push([
    'windfall',
    'Windfall',
    'Strategy',
    'Race a robin or a friend to the ripest fruit. Pick a tree, feed its neighbors and use one frost to stop the harvest clock.',
    'stars',
    22,
    'Orchard Keeper',
    '#aff79a',
    'windfall',
  ]);
  rows.push([
    'penplot',
    'Petal Plotter',
    'Sim',
    'Tune a pair of spinning arms to draw twelve precise curves. Layer six inks in a free drawing studio.',
    'prints',
    9,
    'Curve Artist',
    '#81f1de',
    'penplot',
  ]);
  rows.push([
    'cleanhoops',
    'Nothing but Net',
    'Action',
    'Make three clean shots on each of twelve courts. Bank off glass, bounce off the floor and deflect off bumpers.',
    'shots',
    24,
    'Street Legend',
    '#ffbb79',
    'cleanhoops',
  ]);
  rows.push([
    'icecrew',
    'Ice Crew',
    'Puzzle',
    'Drive a twin-brush resurfacer across twelve rinks. Clean the scratches and get home without turning onto wet ice.',
    'stars',
    27,
    'Smooth Operator',
    '#6de6e1',
    'icecrew',
  ]);
  rows.push([
    'starlingo',
    'The Third Ring',
    'Puzzle',
    'Learn an orbital radio language from intercepted calls. Transmit 24 new sentences and find out who answers.',
    'stars',
    54,
    'First Contact',
    '#7bf7c1',
    'starlingo',
  ]);
  rows.push([
    'twinwake',
    'Twin Wake',
    'Strategy',
    'Sail through ten rival fleets. Line up two ships for crossfire or slip through for a crossing bonus. Play solo or with a friend.',
    'wins',
    7,
    'Fleet Captain',
    '#67eaff',
    'twinwake',
  ]);
  rows.push([
    'shortstrip',
    'Short Final',
    'Sim',
    'Flare over twelve short runways. Read wind shifts, touch down softly and brake into the parking box in live or step mode.',
    'stars',
    27,
    'Bush Pilot',
    '#87cbe5',
    'shortstrip',
  ]);
  rows.push([
    'bootbunny',
    'Borrowed Boots',
    'Puzzle',
    'Trade boots to change the way a rabbit moves. Collect every carrot and hop home on your own paws in sixteen gardens.',
    'stars',
    36,
    'Garden Grandmaster',
    '#89ffd5',
    'bootbunny',
  ]);
  rows.push([
    'allrise',
    'All Rise',
    'Strategy',
    'Run one oven through twelve bakery rushes. Stagger three loaves, time a burst of steam and serve the entire tray at once.',
    'stars',
    27,
    'Head Baker',
    '#ffca66',
    'allrise',
  ]);
  rows.push([
    'knockback',
    'Knock Back',
    'Action',
    'Echo sixteen drum calls at your own tempo. Compare timing, replay your best takes and compose a rhythm in the studio.',
    'stars',
    36,
    'Pocket Percussionist',
    '#ee98ac',
    'knockback',
  ]);
  rows.push([
    'wirewalk',
    'Wire Walk',
    'Action',
    'Trace twelve twisting wires without a buzz. Widen your ring at tight joints and weave through crossings to beat the clock.',
    'stars',
    27,
    'Steady Hand',
    '#ffda77',
    'wirewalk',
  ]);
  rows.push([
    'gemtime',
    'Closing Time',
    'Strategy',
    'Race another jeweler to closing time. Work fewer hours to play again or rush an order to complete a set. Face ten rivals or a friend.',
    'wins',
    7,
    'Master Jeweler',
    '#9cdbff',
    'gemtime',
  ]);
  rows.push([
    'truenorth',
    'Two North Stars',
    'Puzzle',
    'Find a missing surveyor on sixteen maps. Plot bearings, measure distances and recover a lost heading from a trail of field notes.',
    'stars',
    36,
    'Pathfinder',
    '#9df0cd',
    'truenorth',
  ]);
  rows.push([
    'quarter',
    'The Lost Quarter',
    'Action',
    'Tilt ten arcade trays to roll a quarter into the slot. Hunt tickets, dodge red sliders and race your best run for a perfect 250.',
    'points',
    190,
    'High Roller',
    '#ffd55c',
    'quarter',
  ]);
  rows.push([
    'tinparade',
    'Tin Parade',
    'Idle',
    'Build tiny robots from a looping paint belt. Fill thirteen orders, upgrade the motor and let your crew work while you’re away.',
    'stars',
    30,
    'Toy Engineer',
    '#7aecc3',
    'tinparade',
  ]);
  rows.push([
    'hatpass',
    'Hat Pass',
    'Action',
    'Follow hidden prizes through swaps, feints and secret handoffs. Find the right hats in order across twelve carnival acts.',
    'stars',
    27,
    'Keeper of Secrets',
    '#ff90b6',
    'hatpass',
  ]);
  rows.push([
    'deeds',
    'Harvest Deeds',
    'Puzzle',
    'Fence sixteen orchards into rectangles. Give every barn its share of apples and leave no meadow outside the fences.',
    'stars',
    36,
    'Orchard Keeper',
    '#b5f39f',
    'deeds',
  ]);
  rows.push([
    'council',
    'Candle Council',
    'Strategy',
    'Light four candles around the council table. Outshine your neighbors to claim the halls between you against ten rivals or a friend.',
    'wins',
    8,
    'Chandler',
    '#ffda73',
    'council',
  ]);
  const games = rows.map(([id, name, type, info, unit, target, badge, color, pack], i) => ({
    id,
    pack,
    name,
    type,
    info,
    unit,
    target,
    badge,
    color,
    num: String(i + 1).padStart(2, '0'),
    url: '/arcade/' + (i < 3 ? id + '/' : 'play.html?game=' + id),
  }));
  const catalogue = new Map(games.map((g) => [g.id, g]));
  const get = (id) => catalogue.get(id);
  const day = () => Math.floor(Date.now() / 86400000);
  const tasks = [
    ['packet', 8, 'Route 8 packets'],
    ['mines', 16, 'Reveal 16 safe tiles'],
    ['dunes', 30, 'Dig 30 bytes by hand'],
    ['rain', 8, 'Catch 8 correct bits'],
    ['button', 35, 'Press the button 35 times'],
    ['golf', 2, 'Finish 2 holes'],
    ['chess', 4, 'Play 4 white moves'],
    ['defence', 6, 'Stop 6 pop-ups'],
    ['dungeon', 4, 'Clear 4 floors'],
    ['reload', 4, 'Boot 4 times'],
  ];
  function daily(d = day()) {
    const [id, count, label] = tasks[d % tasks.length];
    return { id, count, label, d };
  }
  const key = 'm190.arcade.v1';
  const file = (id) => 'm190.arcade.' + id + '.v1';
  function fresh() {
    return { version: 1, records: {}, installed: ['dunes'], days: 0, day: day(), count: 0 };
  }
  function record(p, id) {
    return p.records[id] || { best: 0, ms: 0, played: false, won: false };
  }
  const played = (p) => games.filter((g) => record(p, g.id).played).length;
  const badges = (p) => games.filter((g) => record(p, g.id).won).length;
  const unlocked = (p, id) => (id === 'echo' ? played(p) >= 3 : id === 'pulse' ? badges(p) >= 3 : true);
  const percent = (p, g) => {
    const r = record(p, g.id);
    return r.won
      ? 100
      : g.id === 'chess'
        ? Math.min(90, r.best * 3)
        : Math.min(99, Math.floor((100 * r.best) / g.target));
  };
  const xp = (p) =>
    p.days * 75 +
    games.reduce((n, g) => n + (record(p, g.id).played ? 10 : 0) + Math.floor(percent(p, g) / 5) * 5, 0);
  function advance(
    p,
    id,
    best,
    actions = 0,
    won = false,
    ms = 0,
    today = day(),
    started = false,
    now = Date.now(),
  ) {
    const g = get(id),
      r = record(p, id),
      task = daily(today);
    if (!g || !unlocked(p, id)) return;
    if (p.day !== today) {
      p.day = today;
      p.count = 0;
    }
    r.ms += ms;
    r.best = Math.max(r.best, Math.floor(best));
    if (!r.played && (started || actions > 0 || best > 0)) r.first = now;
    if (!r.won && (won || (id !== 'chess' && best >= g.target))) r.medal = now;
    r.played ||= started || actions > 0 || best > 0;
    r.won ||= won || (id !== 'chess' && best >= g.target);
    p.records[id] = r;
    if (task.id === id && p.count < task.count && actions > 0) {
      p.count = Math.min(task.count, p.count + actions);
      if (p.count === task.count) p.days++;
    }
  }
  const uint = (n) => Number.isSafeInteger(n) && n >= 0;
  const stamp = (n) => uint(n) && n <= 8640000000000000;
  const boardOK = (b) =>
    typeof b === 'string' &&
    /^[.kqrbnpKQRBNP]{64}$/.test(b) &&
    b.split('k').length === 2 &&
    b.split('K').length === 2;
  // Artifacts live on the pass so restarting a game does not empty the collection.
  function preserve(p, id, item) {
    const r = p.records[id];
    if (!r) return;
    if (id === 'chess' && r.won && boardOK(item)) {
      const boards = (r.boards ??= []);
      if (!boards.includes(item)) {
        boards.unshift(item);
        boards.length = Math.min(24, boards.length);
      }
    }
    if (
      id === 'dunes' &&
      r.best === 1 &&
      Array.isArray(item) &&
      item.length === 2 &&
      item.every((n) => uint(n) && n < 200)
    )
      r.grain ??= item.slice();
  }
  function valid(p) {
    return (
      p?.version === 1 &&
      [p.days, p.day, p.count].every(uint) &&
      p.count <= daily(p.day).count &&
      Array.isArray(p.installed) &&
      p.installed.every((id) => get(id)) &&
      new Set(p.installed).size === p.installed.length &&
      p.records &&
      !Array.isArray(p.records) &&
      typeof p.records === 'object' &&
      Object.entries(p.records).every(
        ([id, r]) =>
          get(id) &&
          uint(r?.ms) &&
          uint(r.best) &&
          (r.first === undefined || stamp(r.first)) &&
          (r.medal === undefined || stamp(r.medal)) &&
          (r.grain === undefined ||
            (id === 'dunes' &&
              Array.isArray(r.grain) &&
              r.grain.length === 2 &&
              r.grain.every((n) => uint(n) && n < 200))) &&
          (r.boards === undefined ||
            (id === 'chess' &&
              Array.isArray(r.boards) &&
              r.boards.length <= 24 &&
              r.boards.every(boardOK))) &&
          typeof r.won === 'boolean' &&
          typeof r.played === 'boolean',
      )
    );
  }
  let memory = fresh(),
    failed = false;
  function fail() {
    failed = true;
    const notice = document.getElementById('saveNotice');
    if (notice) notice.textContent = 'Storage unavailable. Progress lasts for this page only.';
  }
  function read() {
    if (!failed)
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const p = JSON.parse(raw);
          if (!valid(p)) throw Error();
          memory = p;
        } else memory = fresh();
      } catch {
        fail();
      }
    return memory;
  }
  function write(p) {
    memory = p;
    if (!failed)
      try {
        localStorage.setItem(key, JSON.stringify(p));
      } catch {
        fail();
      }
  }
  function track(id) {
    let last = performance.now(),
      lastScore = -1,
      visible = !document.hidden;
    if (window.frameElement)
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting && !document.hidden;
        last = performance.now();
      }).observe(window.frameElement);
    function log(best = 0, actions = 0, won = false, clock = false, started = false, artifact) {
      if (!started && !clock && !actions && best === lastScore && !won) return;
      if (!clock && !started) lastScore = best;
      const p = read(),
        was = record(p, id).won,
        days = p.days,
        now = performance.now();
      advance(
        p,
        id,
        best,
        actions,
        won,
        visible ? Math.min(30000, Math.round(now - last)) : 0,
        day(),
        started,
      );
      if (artifact) preserve(p, id, artifact);
      last = now;
      write(p);
      const msg =
        !was && record(p, id).won
          ? 'Badge earned · ' + get(id).badge
          : p.days > days
            ? 'Daily complete · +75 XP'
            : null;
      if (msg) {
        let box = document.getElementById('reward');
        if (!box) {
          box = document.createElement('div');
          box.id = 'reward';
          box.setAttribute('role', 'status');
          box.style.cssText =
            'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);padding:14px 20px;background:#edff91;color:#171421;z-index:500;font:bold 14px system-ui;border-radius:10px;white-space:nowrap;pointer-events:none';
          document.body.append(box);
        }
        box.textContent = msg;
        clearTimeout(box.timer);
        box.timer = setTimeout(() => box.remove(), 3200);
      }
    }
    const tick = () => {
      if (visible) log(0, 0, false, true);
    };
    setInterval(() => {
      if (!document.hidden && visible) tick();
    }, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) tick();
      visible = !document.hidden;
      last = performance.now();
    });
    window.addEventListener('pagehide', tick);
    window.addEventListener('pageshow', () => (last = performance.now()));
    log.exhibit = (score, actions, won, item) => log(score, actions, won, false, false, item);
    log.start = () => log(0, 0, false, false, true);
    return log;
  }
  const api = {
    games,
    get,
    day,
    daily,
    key,
    file,
    fresh,
    record,
    played,
    badges,
    unlocked,
    percent,
    xp,
    advance,
    preserve,
    valid,
    read,
    write,
    track,
    fail,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Arcade = api;
})(globalThis);
