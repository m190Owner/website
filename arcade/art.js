// Small hand-drawn pixel scenes for the library. No external fonts or images.
function cover(canvas, id, color) {
  const hero = id === 'hero',
    w = hero ? 580 : 240,
    h = hero ? 150 : 120;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  const white = '#fff6de',
    dark = '#12122c',
    pink = '#ff598a',
    lime = '#c6f875',
    blue = '#63ddff',
    gold = '#ffca63';
  const r = (x, y, a, b, col) => {
    c.fillStyle = col;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b));
  };
  const dot = (x, y, n, col) => {
    for (let i = -n; i <= n; i += 2) {
      const dx = Math.sqrt(n * n - i * i);
      r(x - dx, y + i, dx * 2, 2, col);
    }
  };
  const txt = (str, x, y, size, col) => {
    c.fillStyle = col;
    c.font = 'bold ' + size + 'px Consolas, monospace';
    c.textAlign = 'center';
    c.fillText(str, x, y);
  };
  const line = (x, y, a, b, col, t = 2) => {
    c.strokeStyle = col;
    c.lineWidth = t;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  };
  function sprite(pattern, x, y, k, col) {
    pattern.forEach((row, j) =>
      row.split('').forEach((v, i) => {
        if (v !== ' ') r(x + i * k, y + j * k, k, k, v === 'x' ? col : v === 'o' ? dark : white);
      }),
    );
  }
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, hero ? '#23194c' : '#191933');
  sky.addColorStop(1, hero ? '#ef6691' : color);
  r(0, 0, w, h, sky);
  if (!hero) r(0, 0, w, h, '#0f142653');
  for (let i = 0; i < 85; i++) {
    const x = (i * i * 71 + i * 7) % w,
      y = (i * 97) % h;
    r(x, y, 1, 1, '#ffffff85');
    if (i % 15 === 0) {
      r(x - 2, y, 5, 1, white);
      r(x, y - 2, 1, 5, white);
    }
  }
  if (hero || id === 'dunes') {
    const x = hero ? 436 : 154,
      y = hero ? 69 : 55;
    dot(x, y, hero ? 53 : 34, gold);
    for (let i = 0; i < 9; i++) r(x - 60, y + i * 7, 120, 1 + i * 0.5, '#e35582');
    if (hero) {
      for (let i = 0; i < 60; i++) {
        const a = (i * 39) % w,
          b = 77 + ((i * 17) % 45);
        r(a, b, 18, 150, '#432263');
        r(a + 4, b - 5, 3, 6, '#432263');
        for (let j = 0; j < 6; j++)
          r(a + 4 + (j % 2) * 7, b + 6 + Math.floor(j / 2) * 9, 4, 3, j % 3 ? '#cd5596' : '#ffbf92');
      }
      r(0, 112, w, 38, '#231e4a');
      for (let i = -12; i <= 12; i++) line(433 + i * 16, 112, 433 + i * 40, 150, '#82468b', 1);
      for (const a of [113, 117, 124, 135, 149]) r(0, a, w, 1, '#ae4d9b');
      // Arcade cabinet
      r(381, 34, 88, 107, dark);
      r(390, 24, 75, 10, dark);
      r(465, 31, 12, 106, '#723c89');
      r(469, 45, 4, 72, '#f7709d');
      r(387, 34, 75, 15, '#f86d9d');
      txt('M190', 425, 46, 14, dark);
      r(388, 54, 72, 41, '#4e3883');
      r(391, 57, 66, 35, '#142238');
      sprite(
        ['  x   x  ', '   xxx   ', ' xxxxxxx ', 'xxooxooox', 'xxxxxxxxx', 'x x   x x', '  xx xx  '],
        408,
        60,
        4,
        lime,
      );
      r(375, 100, 92, 14, '#714087');
      r(375, 100, 92, 4, '#fa91c8');
      r(396, 92, 3, 10, white);
      dot(397, 90, 5, pink);
      r(428, 97, 9, 4, lime);
      r(442, 97, 9, 4, blue);
      r(409, 121, 19, 12, '#4b3c69');
      r(417, 124, 3, 6, pink);
      const fade = c.createLinearGradient(0, 0, w * 0.75, 0);
      fade.addColorStop(0, '#14152c');
      fade.addColorStop(0.53, '#14152cfa');
      fade.addColorStop(1, '#14152c00');
      r(0, 0, w, h, fade);
    } else
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < w; i += 2) {
          const t = 66 + j * 20 + 12 * Math.sin(i * 0.035 + j * 2);
          r(i, t, 2, h - t, ['#da7471', '#8e4765', '#462b54'][j]);
          r(i, t, 2, 2, '#ffd189');
        }
  }
  if (id === 'chess') {
    for (let i = 0; i < 40; i++)
      r(
        0 + (i % 8) * 30,
        80 + Math.floor(i / 8) * 10,
        30,
        10,
        i % 2 === Math.floor(i / 8) % 2 ? dark : '#afab92',
      );
    sprite(
      [
        '    xxx  ',
        '  xxxxx  ',
        ' xxoxxxx ',
        'xxxxxxxx ',
        'xxx  xxx ',
        '    xxxx ',
        '  xxxxxx ',
        ' xxxxxxx ',
        'xxxxxxxxx',
      ],
      83,
      17,
      8,
      white,
    );
  }
  if (id === 'reload') {
    for (let i = 0; i < 3; i++) {
      dot(90 + i * 32, 73 - i * 13, 30, dark);
      dot(90 + i * 32, 69 - i * 13, 27, gold);
      dot(90 + i * 32, 69 - i * 13, 20, '#e19831');
      txt('B', 90 + i * 32, 80 - i * 13, 31, white);
    }
  }
  if (id === 'planet' || id === 'gravity') {
    dot(121, 60, 44, dark);
    dot(121, 58, 42, color);
    for (let i = 0; i < 100; i++) {
      const x = ((i * 71) % 80) - 40,
        y = ((i * i * 13) % 80) - 40;
      if (x * x + y * y < 1300) r(116 + x, 55 + y, 12, 7, id === 'planet' ? '#248c8d' : '#885bae');
    }
    if (id === 'gravity') {
      c.beginPath();
      c.ellipse(121, 61, 83, 15, -0.33, 0, Math.PI * 2);
      c.strokeStyle = white;
      c.lineWidth = 3;
      c.stroke();
      dot(58, 91, 7, gold);
    } else {
      dot(51, 39, 12, white);
      r(130, 31, 14, 4, white);
      r(90, 67, 23, 4, white);
    }
  }
  if (id === 'server') {
    for (let j = 0; j < 3; j++) {
      const x = 47 + j * 53;
      r(x, 16, 49, 95, dark);
      for (let i = 0; i < 7; i++) {
        r(x + 4, 20 + i * 13, 41, 9, '#496690');
        r(x + 7, 23 + i * 13, 22, 3, blue);
        r(x + 37, 23 + i * 13, 4, 4, i === j ? pink : lime);
      }
    }
  }
  if (id === 'packet') {
    for (let i = 0; i < 3; i++) {
      const col = [blue, gold, pink][i],
        y = 24 + i * 36;
      line(12, 60, 105, 60, white, 5);
      line(105, 60, 170, y, col, 4);
      r(163, y - 12, 31, 24, col);
      txt('ABC'[i], 178, y + 6, 18, dark);
      r(26 + i * 26, 51, 18, 18, col);
    }
  }
  if (id === 'escape' || id === 'dig' || id === 'defence' || id === 'download') {
    for (let i = id === 'defence' ? 3 : 1; i >= 0; i--) {
      const x = 49 + i * 9,
        y = 26 - i * 6;
      r(x, y, 126, 76, dark);
      r(x + 3, y + 3, 120, 70, white);
      r(x + 3, y + 3, 120, 14, i % 2 ? pink : '#6866cb');
      txt('×', x + 114, y + 14, 14, white);
    }
    txt({ escape: '404', dig: 'www.', defence: '!', download: '↓  1 TB' }[id], 111, 86, 35, dark);
    if (id === 'dig') for (let i = 0; i < 30; i++) r(i * 8, 87 + Math.sin(i) * 6, 9, 40, '#bd7d57');
  }
  if (id === 'battery') {
    r(49, 32, 134, 60, white);
    r(182, 49, 10, 26, white);
    r(55, 38, 122, 48, dark);
    r(60, 42, 14, 40, pink);
    txt('1%', 128, 75, 38, white);
  }
  if (id === 'mines') {
    for (let i = 0; i < 15; i++) {
      const x = 48 + (i % 5) * 30,
        y = 17 + Math.floor(i / 5) * 30;
      r(x, y, 28, 28, dark);
      r(x + 2, y + 2, 25, 24, i % 3 ? '#55688e' : '#303652');
      txt(
        ['1', '', '2', '⚑', '', '', '1', '✹', '', '', '2', '3', '', '1', ''][i],
        x + 14,
        y + 21,
        21,
        i === 7 ? pink : gold,
      );
    }
  }
  if (id === 'golf') {
    r(0, 76, 240, 48, '#338268');
    r(161, 26, 3, 60, white);
    r(164, 26, 34, 16, pink);
    r(151, 84, 23, 5, dark);
    for (let i = 0; i < 15; i++) dot(72 + i * 6, 77 - Math.sin(i * 0.218) * 42, 2, white);
    sprite(['x    ', 'xx   ', 'xxx  ', 'xxxx ', 'xxxxx', 'xx   ', 'x x  '], 46, 57, 6, white);
  }
  if (id === 'ranch' || id === 'dungeon') {
    sprite(
      [
        'xx     xx',
        'xxx   xxx',
        'xxxxxxxxx',
        'xxoxxxoxx',
        'xxxxxxxxx',
        ' xxxoxxx ',
        '  xxxxx  ',
        ' xx   xx ',
      ],
      84,
      29,
      8,
      color,
    );
    if (id === 'dungeon') txt('♥ ♥ ♥', 120, 22, 17, pink);
    else txt('✦', 120, 25, 20, gold);
  }
  if (id === 'button' || id === 'pulse' || id === 'locked') {
    dot(120, 66, 46, dark);
    dot(120, 57, 40, id === 'locked' ? '#473969' : color);
    dot(120, 56, 33, id === 'locked' ? '#27253d' : '#d9425b');
    txt(id === 'locked' ? '?' : '○', 120, 74, 51, white);
  }
  if (id === 'janitor') {
    for (let i = 0; i < 6; i++) dot(120, 60, 53 - i * 4, '#cc71ff34');
    dot(120, 60, 32, '#ffe3ff');
    dot(120, 60, 29, dark);
    c.beginPath();
    c.ellipse(120, 60, 81, 13, -0.36, 0, Math.PI * 2);
    c.lineWidth = 4;
    c.strokeStyle = '#ffb2ef';
    c.stroke();
    for (let i = 0; i < 9; i++)
      r(19 + i * 23, 12 + ((i * 33) % 93), 5 + (i % 4), 6, i % 3 ? gold : pink);
  }
  if (id === 'undo') {
    for (let i = 0; i < 4; i++) {
      let x = 40 + 42 * i,
        y = 44 + Math.round(Math.sin(i * 1.7) * 22);
      if (i) line(x - 24, y + 14, x - 4, y + 14, '#ffe4ff', 3);
      sprite(
        ['xxxxxxx', 'xooooox', 'xowowox', 'xooooox', 'xxxxxxx', ' x   x '],
        x,
        y,
        5,
        ['#73ebca', '#ffac71', '#da94ff', white][i],
      );
    }
    txt('↶', 126, 37, 42, white);
  }
  if (id === 'resize') {
    r(47, 15, 145, 90, dark);
    r(47, 15, 145, 13, blue);
    for (let i = 0; i < 15; i++)
      r(
        52 + (i % 5) * 27,
        33 + Math.floor(i / 5) * 23,
        24,
        20,
        [1, 8, 9, 13].includes(i) ? '#453f6a' : '#21486b',
      );
    for (const [j, k] of [2, 5, 14].entries())
      txt(j + 1, 64 + (k % 5) * 27, 49 + Math.floor(k / 5) * 23, 17, [gold, lime, white][j]);
    r(184, 41, 30, 50, blue);
    txt('↔', 199, 72, 23, dark);
  }
  if (id === 'interview') {
    r(72, 72, 96, 42, dark);
    r(101, 73, 38, 37, white);
    r(114, 80, 12, 30, pink);
    dot(120, 48, 37, dark);
    dot(120, 48, 32, gold);
    dot(120, 48, 28, white);
    for (let j = 0; j < 12; j++)
      dot(120 + 24 * Math.sin((j * Math.PI) / 6), 48 + 24 * Math.cos((j * Math.PI) / 6), 2, dark);
    line(120, 48, 120, 26, pink, 3);
    line(120, 48, 103, 48, dark, 5);
    r(0, 105, 240, 15, '#713947');
    r(82, 95, 76, 20, gold);
    txt('08:59', 120, 110, 15, dark);
  }
  if (id === 'archive') {
    r(21, 21, 198, 78, dark);
    r(26, 26, 188, 68, '#3e5490');
    r(32, 32, 80, 56, dark);
    for (let j = 0; j < 6; j++)
      line(
        38 + j * 12,
        50 + 16 * Math.sin(j * 2),
        50 + j * 12,
        50 + 16 * Math.sin((j + 1) * 2),
        lime,
        3,
      );
    txt('FM  42', 165, 51, 18, white);
    for (let x of [139, 169, 199]) {
      dot(x, 73, 12, dark);
      dot(x, 73, 8, blue);
      r(x - 1, 64, 3, 10, white);
    }
    line(46, 21, 111, 1, white);
  }
  if (id === 'melt') {
    r(39, 14, 158, 75, dark);
    r(44, 19, 148, 11, white);
    for (let i = 0; i < 3; i++) {
      dot(51 + i * 10, 24, 3, [pink, gold, lime][i]);
      r(46, 38 + 15 * i, 66 - i * 9, 9, '#805778');
    }
    r(124, 38, 64, 29, blue);
    r(114, 78, 82, 21, pink);
    for (let i = 0; i < 5; i++) r(118 + i * 16, 96, 7, 5 + i * 3, pink);
    txt('MENU', 154, 94, 15, dark);
  }
  if (id === 'still') {
    dot(120, 60, 49, white);
    dot(120, 60, 46, dark);
    dot(120, 60, 37, '#334471');
    dot(120, 60, 33, '#1d224c');
    const points = [
      [43, 26],
      [88, 67],
      [120, 41],
      [145, 74],
      [175, 30],
      [211, 44],
    ];
    points.forEach(([x, y], i) => {
      if (i) line(...points[i - 1], x, y, blue);
      dot(x, y, 4, white);
      line(x, y - 8, x, y + 8, white);
    });
    r(176, 83, 25, 14, dark);
    r(180, 86, 17, 8, lime);
  }
  if (id === 'foundry') {
    dot(171, 46, 32, gold);
    for (let j = 0; j < 7; j++) {
      r(32, 24 + j * 10, 124, 5, gold);
      r(139, 50 + j * 5, 72, 2, '#d7776f');
    }
    r(48, 13, 90, 85, dark);
    r(56, 21, 74, 68, '#325067');
    txt('CPU', 92, 63, 26, lime);
    for (let j = 0; j < 12; j++) r(0, 91 + j * 3, 96 + j * 14, 4, j % 2 ? '#ffbe73' : '#ffd486');
  }
  if (id === 'ridge') {
    dot(166, 45, 32, gold);
    for (let x = 0; x < 240; x += 3) {
      const h = Math.floor(
        Math.max(14, 93 - Math.abs(x - 93) * 0.8, 65 - Math.abs(x - 155) * 0.63) +
          Math.sin(x * 0.125) * 3,
      );
      r(x, 120 - h, 3, h, '#534461');
      r(x, 120 - h, 3, Math.min(h, 15), h > 70 ? white : h > 38 ? '#97758b' : '#85d2ad');
    }
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++) r(12 + i * 13 - j * 2, 79 - i * 4 + j * 6, 3 + j * 4, 6, '#285557');
  }
  if (id === 'tabs') {
    for (let i = 0; i < 2; i++) {
      const x = 19 + 105 * i,
        col = i ? pink : '#7df2bc';
      r(x, 21, 98, 79, dark);
      r(x, 21, 51, 12, col);
      r(x, 33, 98, 5, col);
      for (let j = 0; j < 3; j++) {
        const y = 49 + j * 17;
        r(x + 10, y, 78, 10, '#383254');
        for (let k = 0; k < 3 - j + i; k++) r(x + 11 + k * 13, y + 1, 9, 8, col);
      }
    }
    dot(120, 65, 20, gold);
    txt('VS', 120, 71, 18, dark);
  }
  if (id === 'loading') {
    dot(178, 32, 24, white);
    r(15, 84, 210, 8, dark);
    for (let i = 0; i < 3; i++) {
      const x = 23 + i * 61;
      r(x, 45, 58, 34, '#ec6664');
      r(x, 41, 58, 5, '#ffd782');
      for (let j = 0; j < 3; j++) r(x + 6 + j * 17, 51, 12, 16, white);
      dot(x + 10, 80, 6, dark);
      dot(x + 48, 80, 6, dark);
    }
    r(21, 99, 194, 6, dark);
    r(21, 99, 138, 6, lime);
  }
  if (id === 'walker') {
    for (let i = 0; i < 3; i++) {
      let x = 19 + i * 68,
        y = 20 + (i % 2) * 28;
      r(x, y, 60, 56, [blue, gold, lime][i]);
      r(x + 3, y + 12, 54, 41, dark);
      r(x + 4, y + 4, 6, 5, dark);
      if (i < 2) r(x + 55, y + (i ? 16 : 43), 17, 6, white);
    }
    sprite(['xxxxxx', 'xoooox', 'xowwox', 'xxxxxx', ' x  x '], 38, 42, 4, blue);
    dot(117, 80, 7, gold);
    r(117, 78, 16, 4, gold);
    r(129, 80, 4, 6, gold);
    txt('→', 185, 61, 24, lime);
  }
  if (id === 'keepsake') {
    dot(180, 33, 23, white);
    r(0, 80, 240, 40, '#314a73');
    for (let i = 0; i < 19; i++) r((i * 49) % 231, 82 + ((i * 11) % 36), 19, 3, blue);
    for (let i = 0; i < 7; i++) r(3, 79 + i * 6, 112 + i * 9, 7, '#364063');
    for (let i = 0; i < 7; i++) r(54 - i, 33 + i * 7, 29 + i * 2, 7, i % 4 < 2 ? white : pink);
    r(47, 22, 43, 14, dark);
    r(56, 24, 24, 10, gold);
    r(51, 16, 35, 7, pink);
    for (let i = 0; i < 94; i += 3) r(80 + i, 29 - i * 0.14, 3, 3 + i * 0.3, '#ffd09d55');
  }
  if (id === 'island') {
    r(0, 48, 240, 72, '#237091');
    dot(172, 37, 22, gold);
    for (let j = 0; j < 5; j++) r(22 + j * 14, 75 - j * 7, 196 - j * 28, 12, j === 0 ? gold : '#85d692');
    for (const x of [58, 154, 178]) {
      r(x, 42, 6, 29, dark);
      for (let j = 0; j < 4; j++) r(x - 12 + j * 3, 47 - j * 6, 30 - j * 6, 8, '#214c4e');
    }
    r(103, 30, 26, 35, white);
    r(103, 42, 26, 10, pink);
    r(97, 20, 38, 11, dark);
    r(108, 21, 16, 8, gold);
  }
  if (id === 'tree') {
    dot(164, 38, 27, gold);
    for (let x = 0; x < 240; x += 3) r(x, 85 + 8 * Math.cos(x * 0.05), 3, 50, dark);
    r(111, 37, 19, 65, '#773f4d');
    for (let x of [62, 86, 150, 182]) line(121, 71, x, 51, '#80475a', 9);
    for (let j = 0; j < 11; j++)
      dot(61 + j * 12, 40 + 15 * Math.cos(j * 0.62), 17, j % 2 ? '#68ca91' : lime);
    for (let k = 0; k < 6; k++) line(119, 87, 43 + k * 30, 115 - (k % 2) * 8, '#bd7a64', 4);
  }
  if (id === 'bottles') {
    r(0, 56, 240, 64, '#216185');
    for (let j = 0; j < 31; j++) r((j * 37) % 238, 60 + ((j * 13) % 58), 17, 3, blue);
    r(96, 36, 48, 64, '#8ff2d7');
    r(109, 19, 22, 24, '#8ff2d7');
    r(106, 15, 28, 12, '#a65843');
    r(103, 48, 34, 38, white);
    r(109, 56, 20, 3, dark);
    r(109, 63, 13, 3, dark);
    dot(128, 77, 6, pink);
  }
  if (id === 'aquarium') {
    r(0, 0, 240, 120, '#116576');
    for (let i = 0; i < 30; i++) dot((i * 17) % 240, (i * 23) % 120, 2 + (i % 3), '#ffffff55');
    for (let i = 0; i < 19; i++) r(i * 14, 98 + 12 * Math.cos(i), 9, 42, i % 3 ? '#13354e' : '#6adb9a');
    for (const [x, y, k, col] of [
      [37, 29, 8, gold],
      [149, 71, 4, pink],
      [174, 23, 3, blue],
    ]) {
      sprite(
        ['x   xxx    ', 'xx x.x.xxx ', ' xxx.x.xoxx', ' xxx.x.x.xx', 'xx x.x.xxx ', 'x   xxx    '],
        x,
        y,
        k,
        col,
      );
    }
  }
  if (id === 'tower') {
    dot(186, 44, 33, gold);
    for (let i = 0; i < 14; i++) r(i * 19, 78 + Math.sin(i) * 20, 17, 80, dark);
    r(17, 16, 163, 5, gold);
    r(27, 7, 6, 98, gold);
    line(114, 18, 114, 39, dark);
    r(96, 37, 36, 21, blue);
    r(100, 40, 27, 13, dark);
    r(103, 45, 11, 7, gold);
    for (let j = 0; j < 3; j++) {
      r(60, 64 + j * 21, 127, 20, [pink, white, blue][j]);
      for (let i = 0; i < 6; i++) {
        r(64 + i * 20, j * 21 + 67, 18, 14, dark);
        r(66 + i * 20, j * 21 + 71, 9, 8, (i + j) % 3 ? gold : lime);
      }
    }
  }
  if (id === 'charter') {
    dot(164, 39, 28, gold);
    r(0, 72, 240, 48, '#83ab7f');
    for (let i = 0; i < 24; i++) r(97 + 23 * Math.cos(i * 0.23), 72 + i * 2, 34 + i, 2, blue);
    for (let i = 0; i < 8; i++) {
      const x = i < 4 ? 10 + i * 20 : 82 + i * 19,
        y = 35 + ((i * 13) % 30);
      r(x, y, 16, 81 - y, white);
      r(x - 3, y, 22, 6, '#bf684e');
      for (let j = 0; j < 2; j++) r(x + 4, y + 10 + j * 10, 7, 6, dark);
    }
    r(72, 91, 110, 7, '#504252');
    r(57, 16, 5, 50, white);
    r(61, 16, 26, 11, pink);
  }
  if (id === 'rail') {
    dot(51, 36, 22, gold);
    r(0, 82, 240, 40, dark);
    r(0, 92, 240, 4, white);
    for (let i = 0; i < 3; i++) {
      r(9 + i * 74, 49, 69, 32, [blue, pink, gold][i]);
      for (let j = 0; j < 4; j++) r(14 + i * 74 + j * 16, 55, 12, 15, white);
      for (let x of [24, 61]) {
        dot(x + 74 * i, 82, 9, dark);
        dot(x + 74 * i, 82, 5, white);
      }
    }
    r(157, 32, 38, 28, gold);
    r(163, 36, 25, 15, dark);
    r(209, 33, 9, 20, dark);
    for (let i = 0; i < 6; i++) dot(212 - 14 * i, 24 - i * 3, 6 + i, '#ffffff65');
  }
  if (id === 'boil') {
    dot(184, 40, 30, gold);
    r(0, 74, 240, 50, '#31588d');
    for (let i = 0; i < 28; i++) r((i * 47) % 235, 79 + ((i * 23) % 41), 24, 3, blue);
    dot(144, 60, 25, dark);
    dot(144, 60, 17, '#db7f70');
    line(95, 65, 58, 38, white, 12);
    dot(110, 59, 32, white);
    r(78, 56, 64, 29, white);
    r(81, 32, 58, 6, dark);
    r(105, 23, 12, 9, dark);
    r(70, 84, 80, 10, dark);
    for (let j = 0; j < 7; j++) {
      dot(78 + j * 10, 89, 3, gold);
      dot(55 + Math.sin(j) * 6, 30 - j * 6, 5, '#ffffff80');
    }
  }
  if (id === 'mural') {
    r(0, 0, 240, 120, '#45316e');
    dot(168, 50, 38, gold);
    r(0, 75, 240, 45, '#245075');
    for (let j = 0; j < 5; j++) r(142 + j * 3, 78 + j * 9, 56 - 6 * j, 4, gold);
    r(62, 29, 28, 66, white);
    r(62, 46, 28, 13, pink);
    r(62, 73, 28, 13, pink);
    r(57, 18, 38, 16, dark);
    r(65, 21, 22, 9, gold);
    for (let i = 0; i < 90; i++) r(((i * 13) % 29) * 8, ((i * 7) % 15) * 8, 8, 8, dark);
    for (let x = 0; x < 240; x += 8)
      for (let y = 0; y < 120; y += 8) if (x + y < 69 || x - y > 153) r(x, y, 8, 8, dark);
  }
  if (id === 'walk') {
    dot(163, 40, 33, gold);
    for (let a = 0; a < 3; a++)
      for (let x = 0; x < 240; x += 4)
        r(x, 60 + a * 18 + Math.cos(x * 0.046 + a) * 13, 4, 80, ['#507b88', '#385967', dark][a]);
    sprite(
      ['   ooo  ', '  ooooo ', '  xxo   ', ' xxoo   ', ' xxx    ', ' xxx    ', ' o o    ', 'oo  oo  '],
      76,
      42,
      7,
      '#ff805c',
    );
    dot(57, 68, 7, gold);
    line(44, 63, 50, 66, white, 2);
  }
  if (id === 'moon') {
    dot(137, 60, 53, white);
    dot(124, 41, 16, '#b6a6c1');
    dot(163, 76, 21, '#b6a6c1');
    for (let i = 0; i < 17; i++)
      dot(
        120 + Math.cos(i * 11) * 31,
        60 + Math.sin(17 * i) * 33,
        6 + (i % 8),
        [pink, blue, gold, lime][i % 4],
      );
    for (let i = 0; i < 16; i++) dot(12 + 5 * i, 91 - 71 * Math.sin(i * 0.133), 2, gold);
    r(0, 85, 27, 20, dark);
    dot(87, 27, 8, pink);
  }
  if (id === 'century') {
    dot(170, 48, 37, gold);
    dot(170, 48, 33, dark);
    for (let i = 0; i < 12; i++)
      dot(170 + 28 * Math.sin((i * Math.PI) / 6), 48 + 28 * Math.cos((i * Math.PI) / 6), 2, white);
    line(170, 48, 170, 27, gold, 4);
    line(170, 48, 188, 55, gold, 4);
    r(0, 86, 240, 34, '#37587d');
    for (let i = 0; i < 5; i++) r(19 + i * 7, 95 - i * 4, 150 - i * 14, 9, '#5e9e86');
    for (const x of [38, 78, 105]) {
      r(x, 55, 26, 28, white);
      r(x + 8, 66, 9, 17, dark);
      for (let i = 0; i < 6; i++) r(x - 4 + i * 3, 55 - 3 * i, 34 - 6 * i, 4, pink);
    }
  }
  if (id === 'nested') {
    for (let i = 0; i < 5; i++) {
      const x = 55 + i * 18,
        y = 6 + i * 12,
        w = 141 - i * 30,
        h = 111 - i * 24;
      r(x, y, w, h, [blue, pink, gold, lime, white][i]);
      r(x + 4, y + 4, w - 8, h - 8, dark);
    }
    txt('★', 92, 96, 27, gold);
    sprite(['  xxxx ', '  xoxo ', '  xxxx ', ' xxxxxx', ' xxx xx', ' xx  xx'], 21, 66, 6, lime);
  }
  if (id === 'cosmos') {
    for (let i = 0; i < 180; i++) {
      const a = i * 0.065 + (i % 3) * 2.094,
        b = 105 - i * 0.43;
      dot(122 + b * Math.cos(a), 60 + 0.49 * b * Math.sin(a), i % 11 ? 2 : 4, i % 5 ? blue : gold);
    }
    dot(122, 60, 26, '#cd97ff');
    dot(122, 60, 20, pink);
    dot(122, 60, 12, white);
    dot(187, 38, 9, gold);
  }
  if (id === 'sculpt') {
    r(12, 6, 216, 108, dark);
    for (let i = 0; i < 60; i++) dot(27 + (i % 10) * 20, 13 + Math.floor(i / 10) * 18, 1, white);
    for (const [a, b, c, col] of [
      [31, 126, 96, blue],
      [57, 86, 66, pink],
      [87, 165, 27, gold],
    ]) {
      line(28, a, b, a, col, 5);
      line(b, a, b, c, col, 5);
      line(b, c, 208, c, col, 5);
      dot(28, a, 8, col);
      dot(208, c, 10, col);
      dot(208, c, 6, dark);
    }
  }
  if (id === 'blink') {
    r(0, 0, 240, 120, '#172c2a');
    for (let i = 0; i < 10; i++) r(9, 6 + i * 11, 222, 1, '#34574d');
    for (let i = -10; i <= 10; i++)
      r(120 + i * 6, 28 + Math.abs(i) * 2, 6, 72 + 11 * Math.sin(i * 1.9), dark);
    for (const n of [-1, 1]) {
      line(120 + n * 28, 46, 120 + n * 47, 10, dark, 14);
      dot(120 + n * 25, 57, 11, white);
      dot(124 + n * 25, 57, 6, dark);
    }
    dot(20, 19, 5, pink);
    txt('REC', 43, 24, 12, lime);
  }
  if (id === 'npc') {
    dot(191, 27, 15, gold);
    r(0, 95, 240, 25, '#5a784f');
    for (const a of [32, 178]) {
      r(a, 60, 40, 35, white);
      r(a + 13, 76, 11, 19, dark);
      for (let j = 0; j < 6; j++) r(a - 6 + j * 4, 60 - j * 5, 52 - j * 8, 6, pink);
    }
    sprite(
      [
        '   xxx   ',
        ' xxxxxxx ',
        '  +++++  ',
        '  +o+o+  ',
        '  +++++  ',
        ' xx+++xx ',
        ' x+++++x ',
        '  xxxxx  ',
        '  oo oo  ',
      ],
      82,
      29,
      8,
      gold,
    );
    txt('!', 118, 24, 24, gold);
  }
  if (id === 'roommate') {
    r(30, 18, 180, 90, dark);
    r(30, 18, 180, 13, '#464572');
    for (let j = 0; j < 3; j++) dot(40 + j * 9, 24, 2, [pink, gold, lime][j]);
    sprite(
      ['xx     xx', 'xxx   xxx', 'xxxxxxxxx', 'xxooxooox', 'xx +x +xx', 'xxxxxxxxx', ' xx   xx '],
      76,
      34,
      9,
      lime,
    );
    for (const a of [40, 165]) {
      r(a, 79, 33, 21, gold);
      r(a, 74, 15, 6, gold);
      r(a, 81, 33, 3, white);
    }
  }
  if (id === 'museum') {
    r(0, 95, 240, 25, dark);
    for (let i = 0; i < 4; i++) r(22 + i * 6, 112 - i * 5, 196 - i * 12, 4, white);
    for (let x of [44, 75, 150, 181]) {
      r(x, 48, 14, 47, white);
      r(x + 8, 48, 5, 47, '#8a82ae');
      r(x - 3, 46, 20, 6, gold);
      r(x - 3, 90, 20, 5, gold);
    }
    for (let i = 0; i < 15; i++) {
      r(27 + i * 6, 43 - i * 2, 186 - i * 12, 3, white);
      if (i < 11) r(50 + i * 6, 40 - i * 2, 140 - i * 12, 3, dark);
    }
    r(100, 83, 40, 12, white);
    sprite([' xxxxx ', ' xxoxx ', '  xxx  ', '   x   ', '  xxx  '], 103, 53, 5, gold);
  }
  if (id === 'diver') {
    r(0, 0, w, h, '#116782');
    for (let i = 0; i < 30; i++) {
      r(i * 8, 0, 8, 17 + Math.sin(i * 0.52) * 5, '#fca483');
      dot(4 + ((i * 53) % 230), 24 + ((i * 29) % 92), (i % 3) + 1, '#80ddd5');
    }
    r(68, 6, 89, 9, dark);
    r(79, 15, 66, 7, dark);
    r(98, 0, 30, 7, white);
    line(115, 18, 84, 65, white, 2);
    line(84, 63, 66, 84, gold, 5);
    line(84, 63, 87, 86, gold, 5);
    dot(84, 61, 16, dark);
    dot(84, 61, 13, '#ff864e');
    r(74, 54, 19, 11, dark);
    r(76, 56, 9, 6, white);
    for (const [x, y] of [
      [149, 81],
      [201, 49],
    ]) {
      dot(x, y + 8, 5, gold);
      dot(x, y - 4, 11, gold);
      r(x - 11, y - 4, 22, 12, gold);
      r(x - 15, y + 5, 30, 4, gold);
      r(x - 7, y - 8, 4, 8, white);
    }
    for (let i = 0; i < 24; i++) r(i * 10, 105 + 6 * Math.sin(i), 10, 22, dark);
  }
  if (id === 'post') {
    r(0, 0, 240, 120, '#e29a7a');
    dot(56, 32, 22, '#ffefb6');
    r(0, 74, 240, 46, '#50797d');
    for (let i = 0; i < 34; i++) r((i * 67) % 237, 77 + ((i * 23) % 43), 14, 2, '#b2dad4');
    r(43, 45, 26, 47, white);
    r(43, 53, 26, 10, pink);
    r(43, 75, 26, 10, pink);
    r(39, 30, 34, 18, dark);
    r(44, 33, 24, 10, gold);
    r(49, 23, 14, 7, dark);
    r(91, 34, 123, 73, dark);
    r(94, 37, 117, 67, '#ffeec0');
    line(94, 37, 152, 79, '#ae795c', 4);
    line(211, 37, 152, 79, '#ae795c', 4);
    dot(152, 73, 17, '#ac3834');
    txt('A', 152, 80, 22, white);
  }
  if (id === 'brass') {
    for (let i = 0; i < 8; i++) r((i * 71) % 240, (i * 37) % 120, 41, 8, '#d4f9fb70');
    for (let i of [-1, 1]) {
      const x = 120 + i * 55,
        y = 60 + i * 25,
        col = i === 1 ? lime : pink;
      r(x - 41, y - 7, 82, 14, dark);
      r(x - 38, y - 4, 76, 7, col);
      r(x - 14, y - 20, 28, 40, dark);
      r(x - 11, y - 16, 22, 32, col);
      r(x - 9, y - 9, 18, 17, dark);
      for (let k of [-1, 1]) {
        r(x + 33 * k - 5, y - 12, 10, 24, dark);
        r(x + 33 * k - 3, y - 7, 6, 13, col);
        r(x + 5 * k - 2, y - 3, 4, 5, white);
      }
    }
    for (let i = 0; i < 4; i++) line(82 + 18 * i, 42 + 8 * i, 94 + 18 * i, 47 + 8 * i, gold, 4);
  }
  if (id === 'lantern') {
    r(0, 0, 240, 120, '#201931');
    for (let j = 0; j < 3; j++) {
      const x = 46 + 74 * j,
        y = j === 1 ? 60 : 39;
      line(x, 0, x, y, gold, 2);
      r(x - 30, y - 28, 60, 56, j === 1 ? '#bb4455' : '#893964');
      for (const n of [-1, 1]) {
        r(x - 33, y + 28 * n - 3, 66, 6, gold);
        line(x + 10 * n, y + 32, x + 10 * n, y + 52, pink, 3);
      }
      for (let i = -2; i <= 2; i++)
        for (let k = -2; k <= 2; k++)
          if (Math.abs(i) + Math.abs(k) === (j === 1 ? 2 : 1) || (!i && !k)) {
            dot(x + 11 * i, y + k * 10, 5, gold);
            dot(x + 11 * i, y + k * 10, 3, white);
          }
    }
  }
  if (id === 'ice') {
    r(0, 0, 240, 120, '#bed7e6');
    for (const [k, col] of [
      [54, '#476cbd'],
      [39, white],
      [27, pink],
      [12, white],
    ])
      dot(170, 60, k, col);
    line(170, 0, 170, 120, '#283b5a44');
    line(0, 60, 240, 60, '#283b5a44');
    for (let i = 0; i < 9; i++) dot(12 + i * 12, 28 + i * i * 0.5, 2, dark);
    for (const [x, y, col] of [
      [126, 70, pink],
      [181, 50, '#476cbd'],
      [61, 86, '#476cbd'],
    ]) {
      dot(x, y + 2, 16, dark);
      dot(x, y, 14, col);
      r(x - 8, y - 3, 16, 6, white);
    }
  }
  if (id === 'beats') {
    r(0, 0, 240, 120, '#19192e');
    for (let i = 0; i < 16; i++) {
      const y = 40 + ((i * 13) % 42);
      r(i * 15, y, 13, 120 - y, '#38315a');
      for (let j = 0; j < 4; j++) {
        r(i * 15 + 4, y + 5 + j * 10, 5, 4, '#817d9a');
        if ((i * 3 + j * 2) % 7 < 3) r(9 + i * 14, 7 + j * 13, 11, 9, [pink, gold, lime, blue][j]);
      }
    }
    r(62, 67, 112, 38, gold);
    for (let j = 0; j < 5; j++) r(67 + j * 21, 72, 16, 15, dark);
    for (const j of [81, 153]) {
      dot(j, 105, 9, dark);
      dot(j, 105, 4, white);
    }
  }
  if (id === 'loom') {
    r(0, 0, w, h, '#17233c');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        if (i % 2 && j % 2) continue;
        const x = 62 + i * 24,
          y = 2 + j * 24;
        r(x, y, 22, 21, (i + j) % 2 ? white : '#94e9bd');
        txt(['GUEST', 'R A R', 'ANGLE', 'N L E', 'DRESS'][j][i], x + 11, y + 16, 16, dark);
      }
    for (let i = 0; i < 5; i++) {
      line(18, 14 + i * 22, 49, 14 + i * 22, pink, 3);
      line(193, 14 + i * 22, 224, 14 + i * 22, gold, 3);
    }
  }
  if (id === 'grove') {
    r(0, 0, 240, 120, '#477667');
    dot(169, 35, 25, white);
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 10; j++)
        r(i * 19 - 2 * j, 10 + ((i * 29) % 44) + 6 * j, 4 * j + 2, 8, i % 2 ? '#224039' : '#2a5748');
    r(0, 100, 240, 20, '#192d32');
    for (const [x, y, k, col] of [
      [74, 72, 3, '#ff886d'],
      [131, 83, 2, gold],
      [178, 92, 1, pink],
    ]) {
      r(x - 3 * k, y, 6 * k, 11 * k, white);
      dot(x, y - 4 * k, 8 * k, col);
      r(x - 11 * k, y - 4 * k, 22 * k, 6 * k, col);
      for (let i of [-5, 0, 5]) dot(x + i * k, y - (i === 0 ? 8 : 3) * k, 2 * k, white);
    }
  }
  if (id === 'rally') {
    r(0, 0, 240, 120, '#28574b');
    for (let i = 0; i < 14; i++) {
      dot((i * 73) % 240, (i * 21) % 120, 10, '#19384a');
      dot((i * 73) % 240, ((i * 21) % 120) - 4, 9, '#448c5f');
    }
    for (const [col, width] of [
      [white, 78],
      ['#404862', 69],
    ]) {
      line(-8, 104, 137, 26, col, width);
      line(137, 26, 256, 70, col, width);
      dot(137, 26, width / 2, col);
    }
    for (let i = 0; i < 12; i++) dot(i * 20, Math.abs(i * 20 - 137) * 0.48 + 24, 2, white);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) r(179 + i * 8, 34 + j * 8, 8, 8, (i + j) % 2 ? dark : white);
    for (let i = 0; i < 4; i++) line(7 + i * 9, 85 + i * 6, 63 + i * 7, 63 + i * 6, gold, 3);
    sprite(
      [
        '  ooo    ooo ',
        ' xxxxxxxxxxx ',
        ' xxooooooooxx',
        ' xxooxxxooxx#',
        ' ############',
        ' xxooxxxooxx#',
        ' xxooooooooxx',
        ' xxxxxxxxxxx ',
        '  ooo    ooo ',
      ],
      62,
      43,
      5,
      '#ff573c',
    );
    return;
  }
  if (id === 'rescue') {
    r(0, 0, 240, 120, '#0c253d');
    for (let i = 0; i < 5; i++) {
      dot(54, 77, 100 - i * 20, '#26819b');
      dot(54, 77, 98 - i * 20, '#0c253d');
    }
    for (let i = 0; i < 26; i++) r((i * 43) % 240, (i * 17) % 120, 6, 2, '#2f6478');
    for (let i = 0; i < 6; i++) {
      dot(192 + i * 11, 102 - i * 3, 14, '#1f5960');
      dot(192 + i * 11, 98 - i * 3, 12, '#57a5a3');
    }
    dot(54, 76, 12, gold);
    r(41, 85, 26, 5, white);
    r(134, 67, 59, 8, white);
    r(139, 75, 48, 7, pink);
    r(149, 48, 28, 19, white);
    r(152, 52, 9, 7, dark);
    r(164, 52, 9, 7, dark);
    r(160, 23, 4, 25, white);
    r(164, 23, 19, 10, gold);
    for (let i = 0; i < 3; i++) r(124 + i * 9, 86 + i * 6, 65 - i * 15, 2, blue);
    return;
  }
  if (id === 'starling') {
    r(0, 0, 240, 120, '#e38b72');
    dot(169, 50, 40, '#ffc384');
    dot(169, 50, 32, white);
    for (let i = 0; i < 240; i += 6) {
      const y = 93 + Math.sin(i / 33) * 14;
      r(i, y, 6, 50, '#81476a');
      r(i, y + 13, 6, 50, '#432e58');
    }
    for (let i = 0; i < 7; i++) {
      const x = 106 - Math.abs(i - 3) * 23,
        y = 55 + (i - 3) * 13;
      line(x, y, x - 17, y - 9, dark, 5);
      line(x, y, x + 8, y - 8, dark, 4);
      dot(x, y, 6, dark);
      dot(x + 6, y - 3, 4, dark);
      r(x + 8, y - 3, 4, 2, gold);
      r(x - 3, y + 3, 7, 3, blue);
    }
    for (let i = 0; i < 3; i++) {
      const y = 13 + 36 * i;
      r(148, y, 38, 25, dark);
      r(151, y + 3, 32, 19, white);
      line(151, y + 3, 167, y + 14, pink, 3);
      line(183, y + 3, 167, y + 14, pink, 3);
    }
    return;
  }
  if (id === 'kiln') {
    r(0, 0, 240, 120, '#32223d');
    dot(111, 44, 84, '#81474b');
    r(0, 100, 240, 20, '#9f5c42');
    r(0, 102, 240, 4, '#ffc378');
    for (const [x, y, col] of [
      [48, 54, '#d96439'],
      [121, 18, '#3caa92'],
      [192, 39, '#586dc6'],
    ]) {
      for (let j = y; j < 100; j++) {
        const f = (j - y) / (100 - y),
          w = Math.round(19 - 7 * Math.sin(f * 6) + 6 * f);
        r(x - w, j, w * 2, 1, col);
        r(x - w, j, 5, 1, '#15132866');
        r(x - w + 10, j, 5, 1, '#ffffff55');
        if (j % 21 < 3) r(x - w, j, w * 2, 1, white);
      }
      r(x - 21, y - 2, 42, 6, white);
      r(x - 18, y - 1, 36, 3, dark);
    }
    return;
  }
  if (id === 'court') {
    r(0, 0, 240, 120, '#1a1530');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) r(i * 30 + 1, j * 30 + 1, 28, 28, '#35334e');
    for (const [x, y, col] of [
      [45, 45, gold],
      [195, 75, blue],
    ]) {
      line(x, 0, x, 120, col, 3);
      line(x, y, 120, y, col, 4);
      line(120, y, 120, y === 45 ? 0 : 120, col, 4);
      line(109, y + 11, 131, y - 11, white, 6);
      dot(x, y, 28, col + '55');
      r(x - 15, y - 20, 30, 40, dark);
      r(x - 12, y - 16, 24, 32, col);
      for (let k = -9; k < 10; k += 9) r(x - 11, y + k, 22, 2, '#21183855');
      r(x - 3, y + 20, 6, 6, col);
    }
    return;
  }
  if (id === 'lift') {
    r(0, 0, 240, 120, '#422745');
    for (let i = 0; i < 3; i++) {
      r(0, i * 40 + 36, 240, 4, '#ad7658');
      for (let j = 0; j < 6; j++) r(10 + j * 40, i * 40 + 4, 21, 31, '#2c2035');
    }
    r(78, 0, 84, 120, dark);
    r(115, 0, 7, 40, gold);
    r(80, 36, 80, 62, gold);
    r(84, 40, 72, 54, '#46314e');
    for (const [x, y, col] of [
      [99, 87, blue],
      [121, 87, pink],
      [25, 33, gold],
      [199, 72, lime],
    ]) {
      r(x - 7, y - 15, 14, 15, col);
      dot(x, y - 21, 7, white);
      r(x - 7, y - 28, 14, 5, dark);
    }
    r(133, 72, 17, 14, blue);
    r(137, 69, 8, 4, blue);
    return;
  }
  if (id === 'crater') {
    dot(185, 36, 27, '#7586cd');
    dot(179, 32, 23, '#454c8f');
    line(144, 49, 228, 22, '#d9c9f5', 4);
    for (let x = 0; x < 240; x += 3) {
      const y = 90 + Math.sin(x / 25) * 13 + Math.cos(x / 15) * 8;
      r(x, y, 3, 40, '#713f62');
      r(x, y, 3, 5, '#df9782');
    }
    for (let i = 0; i < 8; i++) r(96 + 8 * i, 91, 8, 8, i % 2 ? lime : dark);
    line(94, 48, 82, 68, white, 5);
    line(114, 48, 126, 68, white, 5);
    r(99, 52, 10, 24, gold);
    r(101, 52, 6, 17, white);
    r(83, 33, 42, 20, white);
    r(91, 14, 26, 24, gold);
    r(96, 18, 16, 12, dark);
    r(97, 19, 10, 6, blue);
    return;
  }
  if (id === 'attic') {
    r(0, 0, 240, 120, '#25203e');
    dot(174, 39, 30, '#ffd18a');
    for (let i = 0; i < 17; i++) r(i * 15, 78 + ((i * i) % 23), 16, 48, '#485376');
    for (let i = 0; i < 35; i++)
      line((i * 71) % 240, (i * 29) % 120, ((i * 71) % 240) - 4, ((i * 29) % 120) + 11, '#90d8e9', 2);
    r(43, 46, 100, 79, '#a35843');
    r(72, 51, 42, 69, dark);
    r(79, 60, 28, 36, gold);
    for (let j = 0; j < 14; j++) r(91 - j * 5, 7 + j * 3, 6 + j * 10, 4, '#548681');
    r(90, 55, 5, 43, dark);
    r(77, 75, 36, 5, dark);
    r(51, 77, 13, 32, gold);
    r(121, 77, 13, 32, gold);
    return;
  }
  if (id === 'rink') {
    r(0, 0, 240, 120, '#193751');
    r(0, 6, 240, 4, blue);
    r(0, 110, 240, 4, blue);
    r(228, 35, 6, 50, lime);
    for (let j = 0; j < 3; j++) {
      dot(107, 82, 32 - j * 11, j === 2 ? gold : '#33627c');
      if (j < 2) dot(107, 82, 30 - j * 11, '#193751');
    }
    txt('+', 107, 86, 15, dark);
    for (const [x, y] of [
      [63, 36],
      [184, 60],
    ]) {
      dot(x, y - 21, 6, lime);
      dot(x, y + 21, 6, lime);
    }
    for (let j = 0; j < 18; j++) dot(19 + j * 11, Math.abs(101 - j * 10) * 0.7 + 14, 2, white);
    dot(49, 65, 11, white);
    dot(49, 65, 6, dark);
    return;
  }
  if (id === 'velvet') {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) r(i * 40 + 1, j * 40 + 1, 38, 38, (i + j) % 2 ? '#39365b' : '#303054');
    for (let i = 0; i < 5; i++) r(41 + 40 * i, 41, 38, 38, '#923a58');
    line(40, 60, 240, 60, pink, 4);
    dot(30, 60, 16, pink);
    txt('>', 30, 66, 19, dark);
    dot(100, 92, 21, lime);
    r(77, 83, 46, 16, dark);
    r(88, 88, 7, 6, white);
    r(105, 88, 7, 6, white);
    sprite(
      [' xx   xx   xx ', ' xx   xx   xx ', ' xxxxxxxxxxxx ', ' xxxxxxxxxxxx ', ' xxxxxxxxxxxx '],
      157,
      11,
      3,
      gold,
    );
    sprite(['  xxxx  ', ' xxxxxx ', 'xxxxxxxx', ' xxxxxx ', '  xxxx  ', '   xx   '], 186, 79, 4, blue);
    return;
  }
  if (id === 'koi') {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) r(i * 40 + 1, j * 40 + 1, 38, 38, (i + j) % 2 ? '#1c4c5c' : '#144557');
    for (const [x, y] of [
      [17, 20],
      [56, 100],
      [182, 55],
      [215, 93],
    ]) {
      dot(x, y, 12, '#6fa780');
      r(x, y, 14, 6, '#144557');
    }
    line(57, 56, 125, 56, gold, 14);
    line(125, 56, 125, 94, gold, 14);
    line(125, 94, 171, 94, gold, 14);
    for (const [x, y] of [
      [91, 56],
      [125, 56],
      [125, 94],
    ]) {
      dot(x, y, 15, dark);
      dot(x, y, 12, gold);
      dot(x, y, 6, dark);
    }
    for (const i of [-1, 1]) {
      line(157, 94, 183, 94 + i * 14, blue, 13);
      dot(63, 54 + i * 17, 9, pink);
    }
    dot(49, 56, 22, white);
    dot(59, 53, 13, pink);
    for (const k of [-1, 1]) dot(38, 56 + k * 10, 4, dark);
    dot(161, 22, 14, '#df6f52');
    dot(161, 22, 9, gold);
    dot(158, 19, 3, white);
    return;
  }
  if (id === 'bids') {
    dot(165, 40, 31, gold);
    for (let i = 0; i < 9; i++) {
      const x = i * 28 - 5,
        h = [66, 32, 79, 55, 33, 45, 24, 37, 65][i];
      r(x, 120 - h, 25, h, i % 2 ? dark : '#354670');
      r(x, 118 - h, 25, 4, i % 2 ? pink : blue);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < h - 15; k += 11)
          r(x + 4 + j * 7, 127 - h + k, 4, 6, (i + j + k) % 3 ? gold : white);
    }
    for (let i = 0; i < 3; i++) {
      r(68 + i * 36, 50 - i * 7, 45, 64, dark);
      r(71 + i * 36, 53 - i * 7, 39, 58, [blue, pink, lime][i]);
      txt([1, 3, 6][i], 89 + i * 36, 90 - i * 7, 27, dark);
    }
    return;
  }
  if (id === 'griddle') {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) r(i * 20, j * 20, 20, 20, (i + j) % 2 ? '#45253d' : '#562d48');
    for (const x of [57, 177]) {
      r(x - 7, 68, 15, 45, dark);
      dot(x, 51, 45, pink);
      dot(x, 51, 41, dark);
      if (x === 57) {
        dot(x, 51, 33, '#ae6534');
        dot(x, 47, 32, gold);
        dot(x, 47, 23, '#dd8d51');
        r(x - 8, 40, 17, 14, white);
      } else {
        for (let j = 0; j < 6; j++) dot(x + 14 * Math.cos(j), 51 + 17 * Math.sin(j), 17, white);
        dot(x, 50, 16, gold);
        dot(x - 5, 44, 4, white);
      }
    }
    return;
  }
  if (id === 'moth') {
    r(27, 10, 186, 100, dark);
    r(32, 15, 176, 90, '#f8dfac');
    r(118, 15, 4, 90, '#ca9a71');
    for (let j = 0; j < 6; j++) r(39, 24 + j * 14, 161, 2, '#cc9f76');
    for (const d of [-1, 1]) {
      for (let i = 0; i < 13; i++) {
        const w = 68 - 4 * i;
        r(120 + (d < 0 ? -w : 0), 29 + 5 * i, w, 5, i % 3 ? '#42527b' : blue);
      }
      dot(120 + d * 41, 45, 12, dark);
      dot(120 + d * 41, 45, 7, gold);
      line(120, 43, 120 + d * 17, 16, dark, 3);
    }
    r(114, 28, 12, 66, dark);
    r(118, 36, 4, 52, gold);
    return;
  }
  if (id === 'regatta') {
    for (let y = 0; y < 120; y += 16) {
      r(0, y, 240, 16, y % 32 ? '#255978' : '#1e4761');
      for (let x = 0; x < 200; x += 38) r(x + (y % 22), y + 9, 20, 2, blue);
    }
    for (let i = 0; i < 13; i++) {
      r(104 - 4 * i, 10 + i * 5, 4 * i, 5, white);
      r(111, 23 + i * 4, 3 * i, 4, gold);
    }
    r(106, 8, 4, 74, dark);
    for (let i = 0; i < 5; i++) r(53 + i * 4, 79 + i * 4, 111 - i * 9, 4, i ? dark : pink);
    dot(200, 38, 16, dark);
    dot(200, 38, 13, gold);
    txt('1', 200, 44, 18, dark);
    dot(18, 4, 27, lime);
    return;
  }
  if (id === 'press') {
    r(39, 7, 164, 106, dark);
    r(44, 12, 154, 96, white);
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 14; i++) {
        let v = 0;
        for (const [x, y, b] of [
          [4, 3, 1],
          [9, 3, 2],
          [6, 5, 4],
        ])
          if ((i - x) ** 2 + (j - y) ** 2 <= 11) v += b;
        if (v)
          r(
            50 + i * 10,
            16 + j * 10,
            10,
            10,
            [white, blue, pink, '#8762c9', gold, lime, '#ef8048', dark][v],
          );
      }
    for (let i = 0; i < 3; i++) r(13, 18 + 31 * i, 18, 24, [blue, pink, gold][i]);
    return;
  }
  if (id === 'bramble') {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) r(30 * i + 1, j * 30 + 1, 28, 28, (i + j) % 2 ? '#275548' : '#204339');
    for (let [x, y] of [
      [15, 74],
      [45, 16],
      [105, 43],
      [134, 74],
      [163, 103],
      [196, 17],
      [224, 73],
    ]) {
      r(x - 3, y, 7, 14, gold);
      dot(x, y - 3, 11, lime);
      dot(x + 5, y, 4, pink);
    }
    for (const [x, y, col] of [
      [65, 72, gold],
      [174, 46, blue],
    ]) {
      dot(x, y, 23, dark);
      dot(x, y, 20, col);
      r(x - 20, y - 4, 40, 11, dark);
      r(x - 14, y, 6, 4, white);
      r(x + 8, y, 6, 4, white);
      r(x - 22, y - 19, 44, 8, col);
      r(x - 13, y - 26, 26, 10, col);
    }
    return;
  }
  if (id === 'skyhook') {
    dot(190, 32, 23, white);
    for (let i = 0; i < 16; i++) r(i * 16, 90 + Math.sin(i * 5) * 14, 16, 50, '#35305b');
    line(107, 0, 107, 19, dark, 5);
    dot(107, 22, 11, gold);
    dot(107, 22, 6, dark);
    line(107, 22, 65, 78, white, 3);
    dot(65, 78, 16, pink);
    r(57, 73, 23, 9, white);
    r(70, 74, 5, 6, dark);
    r(37, 65, 15, 25, gold);
    for (let j = 0; j < 11; j++) dot(90 + j * 10, 80 - 5 * j + j * j * 0.42, 2, lime);
    r(148, 50, 25, 17, gold);
    line(148, 50, 161, 60, dark);
    line(161, 60, 173, 50, dark);
    return;
  }
  if (id === 'beaver') {
    r(0, 0, 240, 120, '#235166');
    for (let i = 0; i < 32; i++)
      r((i * 73) % 240, (i * 39) % 120, 7 + (i % 12), 2, i % 3 ? blue : white);
    for (let x of [0, 214]) for (let i = 0; i < 5; i++) dot(x + i * 5, (i * 37) % 120, 17, '#45815e');
    const fur = '#ae5e36',
      snout = '#edb375';
    for (let x of [93, 147]) {
      dot(x, 31, 12, fur);
      dot(x, 31, 7, dark);
    }
    dot(120, 54, 38, fur);
    for (let x of [102, 138]) {
      dot(x, 45, 6, dark);
      r(x - 3, 41, 3, 4, white);
      dot((x + 120) / 2, 63, 13, snout);
    }
    dot(120, 55, 8, dark);
    r(111, 69, 8, 16, white);
    r(121, 69, 8, 16, white);
    for (let i = 0; i < 3; i++) {
      line(36, 82 + 13 * i, 200, 98 + 8 * i, '#753e30', 14);
      line(36, 78 + i * 13, 200, 94 + 8 * i, snout, 3);
      dot(36, 82 + 13 * i, 7, gold);
    }
    for (let x of [88, 149]) dot(x, 87, 9, fur);
    return;
  }
  if (id === 'pantry') {
    r(0, 0, 240, 120, '#322245');
    r(0, 97, 240, 23, '#765064');
    for (let i = 0; i < 45; i++) r((i * 29) % 240, (i * 31) % 96, 2, 2, '#a27eac');
    for (let i = 0; i < 3; i++) {
      const x = 48 + 72 * i,
        y = i === 1 ? 61 : 74,
        co = [lime, '#cd8dff', pink][i];
      r(x - 10, y - 52, 20, 19, '#d38a59');
      r(x - 13, y - 42, 26, 23, white);
      dot(x, y, 29, white);
      dot(x, y, 25, dark);
      dot(x, y + 4, 20, co);
      r(x - 20, y - 7, 40, 9, co);
      r(x - 16, y - 13, 6, 12, white);
      dot(x + 16, y - 45, 4, co);
      dot(x + 10, y - 58, 2, co);
    }
    for (let i = 0; i < 2; i++) {
      const x = 87 + 37 * i;
      r(x, 78, 32, 32, white);
      for (let j of [-1, 1]) dot(x + 16 + 8 * j, 94 + 8 * j, 3, dark);
      if (i) {
        dot(x + 16, 94, 3, dark);
        dot(x + 8, 102, 3, dark);
        dot(x + 24, 86, 3, dark);
      }
    }
    return;
  }
  if (id === 'choir') {
    r(0, 0, 240, 120, '#242245');
    for (let i = 0; i < 6; i++) r(0, 10 + i * 19, 240, 2, '#585383');
    for (let i = 0; i < 7; i++) {
      const y = 10 + [4, 3, 2, 1, 3, 2, 1][i] * 19;
      r(34 * i, y - 5, 27, 10, [blue, lime, pink, gold][i % 4]);
    }
    for (let i = 0; i < 9; i++) dot(12 + 28 * i, 124 - 10 * Math.cos(i), 23, '#b5b9ed');
    line(91, 14, 91, 111, white, 2);
    dot(91, 48, 28, dark);
    dot(91, 48, 25, gold);
    r(112, 45, 16, 8, '#f68153');
    dot(102, 40, 6, dark);
    dot(73, 55, 16, white);
    for (const x of [155, 198]) {
      const y = x === 155 ? 71 : 42;
      dot(x, y, 7, white);
      r(x + 4, y - 24, 3, 24, white);
      r(x + 6, y - 24, 8, 5, white);
    }
    return;
  }
  if (id === 'silk') {
    r(0, 0, 240, 120, '#192744');
    dot(45, 31, 20, gold);
    dot(51, 25, 18, '#192744');
    const point = (i, k) => [
      140 + Math.cos((i * Math.PI) / 4) * k,
      56 + Math.sin((i * Math.PI) / 4) * k * 0.66,
    ];
    for (let i = 0; i < 8; i++) {
      line(...point(i, 0), ...point(i, 129), '#8ed8de');
      for (const k of [24, 54, 83]) line(...point(i, k), ...point(i + 1, k), '#8ed8de');
      dot(...point(i, 54), 5, white);
    }
    for (let i = 0; i < 4; i++) {
      line(135, 46 + i * 6, 113, 34 + i * 14, dark, 4);
      line(145, 46 + i * 6, 167, 34 + i * 14, dark, 4);
    }
    dot(140, 50, 16, dark);
    dot(140, 65, 12, dark);
    for (const x of [134, 146]) dot(x, 63, 4, gold);
    for (let i = 0; i < 7; i++) dot(12 + i * 33, 92 + 10 * Math.sin(i), 3, lime);
    return;
  }
  if (id === 'vault') {
    r(0, 0, 240, 120, '#221634');
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 7; i++) r(40 * i - 20 * (j % 2), 20 * j, 38, 18, '#3c294b');
    [pink, lime, blue].forEach((col, i) => {
      const x = 45 + i * 75,
        y = i === 1 ? 49 : 70;
      r(x - 32, y - 38, 64, 78, col);
      r(x - 29, y - 35, 58, 72, dark);
      for (const d of [-1, 1]) line(x + d * 10, y, x + d * 22, y - 19, col, 7);
      dot(x, y, 19, col);
      r(x - 15, y - 4, 30, 9, dark);
      for (const d of [-1, 1]) dot(x + d * 8, y, 3, white);
      if (i === 1) {
        r(x - 15, y - 20, 30, 8, gold);
        for (const d of [-1, 0, 1]) r(x + d * 12 - 3, y - 28, 6, 11, gold);
      }
    });
    line(98, 114, 144, 68, white, 8);
    line(96, 94, 118, 116, gold, 6);
    dot(98, 114, 6, blue);
    return;
  }
  if (id === 'piste') {
    r(0, 0, 240, 120, blue);
    for (let x of [30, 104, 189])
      for (let i = 0; i < 80; i++) r(x - i, 6 + i, 2 * i + 1, 2, i < 24 ? white : '#7caad6');
    r(0, 75, 240, 45, white);
    for (let x of [55, 192]) {
      r(x, 46, 4, 46, dark);
      r(x, 46, 23, 13, pink);
    }
    for (let i of [-1, 1]) line(134 + i * 12, 99, 102 + i * 12, 114, dark, 5);
    line(117, 100, 137, 70, pink, 19);
    line(102, 63, 160, 88, pink, 7);
    dot(138, 56, 15, dark);
    r(126, 51, 25, 7, gold);
    for (let i = 0; i < 10; i++) dot(154 + i * 6, 108 - (i % 4) * 5, 3, blue);
    return;
  }
  if (id === 'rook') {
    r(0, 0, 240, 120, '#382c50');
    for (let i = 0; i < 8; i++) r(10 + i * 32, 0, 10, 88, '#593750');
    dot(120, 35, 43, gold);
    for (const x of [45, 120, 195]) {
      const y = x === 120 ? 42 : 62;
      dot(x, y + 28, 32, dark);
      dot(x + 3, y, 24, '#303054');
      for (let i = 0; i < 12; i++) r(x + 18, y + i, 28 - 2 * i, 1, gold);
      dot(x + 12, y - 6, 6, white);
      dot(x + 14, y - 5, 3, dark);
      r(x - 22, y + 21, 46, 6, x === 120 ? pink : lime);
      if (x === 120) {
        r(x - 30, y - 23, 60, 7, dark);
        r(x - 20, y - 40, 40, 20, dark);
      }
    }
    r(0, 90, 240, 30, '#703c3c');
    r(0, 90, 240, 5, gold);
    txt('COURT', 120, 114, 18, white);
    return;
  }
  if (id === 'shunt') {
    r(0, 0, 240, 120, '#324d75');
    dot(179, 29, 19, gold);
    for (let i = 0; i < 8; i++) dot(38 * i, 72, 30, '#203746');
    for (let i = 0; i < 15; i++) r(16 * i, 96, 9, 16, '#734d48');
    r(0, 100, 240, 5, white);
    for (const [x, col] of [
      [83, pink],
      [158, blue],
    ]) {
      r(x, 53, 67, 35, col);
      r(x + 6, 57, 55, 5, dark);
      for (let j = 0; j < 4; j++) r(x + 9 + 15 * j, 67, 6, 17, dark);
    }
    r(5, 64, 73, 25, lime);
    r(37, 43, 38, 37, lime);
    r(46, 50, 20, 16, dark);
    r(30, 39, 51, 7, white);
    r(14, 48, 13, 19, dark);
    dot(18, 36, 7, white);
    dot(31, 24, 10, white);
    dot(50, 13, 12, white);
    for (let i = 0; i < 3; i++)
      for (let j of [20, 60]) {
        dot(i * 75 + j, 93, 10, dark);
        dot(i * 75 + j, 93, 4, white);
      }
    return;
  }
  if (id === 'foil') {
    r(0, 0, 240, 120, dark);
    for (let i = 0; i < 8; i++) r(11 + i * 32, 8, 10, 89, '#303155');
    r(0, 97, 240, 5, white);
    for (const d of [1, -1]) {
      const x = 120 - 76 * d,
        col = d > 0 ? blue : pink;
      line(x, 43, x - 6 * d, 70, col, 15);
      dot(x, 29, 14, col);
      r(x + (d > 0 ? 0 : -14), 23, 14, 10, dark);
      line(x, 47, x + 30 * d, 58, col, 8);
      line(x + 30 * d, 58, 120 + 24 * d, d === 1 ? 37 : 45, white, 3);
      dot(x + 30 * d, 58, 5, gold);
      for (let i of [-1, 1]) line(x - 6 * d, 68, x + i * 24, 95, col, 9);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(
        119 + 10 * Math.cos(a),
        45 + 10 * Math.sin(a),
        119 + 20 * Math.cos(a),
        45 + 20 * Math.sin(a),
        gold,
        3,
      );
    }
    return;
  }
  if (id === 'hide') {
    r(0, 0, 240, 120, '#f1a479');
    dot(170, 38, 29, gold);
    for (let i = 0; i < 8; i++) dot(35 * i, 76, 26 + (i % 3) * 7, '#626080');
    r(0, 70, 240, 50, '#477994');
    for (let j = 0; j < 24; j++) r((j * 97) % 240, 75 + ((j * 11) % 42), 16, 2, blue);
    for (let x of [84, 100]) line(x, 69, x - 4, 98, dark, 3);
    dot(93, 64, 20, white);
    dot(81, 62, 16, '#aab4d1');
    line(102, 66, 113, 32, white, 11);
    dot(116, 30, 11, white);
    dot(119, 27, 3, dark);
    line(126, 29, 149, 31, gold, 5);
    for (let j = 0; j < 7; j++) {
      const x = 183 + j * 7;
      line(x, 120, x - 3, 60 + j * 6, '#294b42', 4);
      r(x - 6, 47 + j * 6, 6, 16, '#704133');
    }
    for (let x of [12, 228])
      for (let y of [12, 108]) {
        line(x, y, x + (x === 12 ? 18 : -18), y, white, 3);
        line(x, y, x, y + (y === 12 ? 16 : -16), white, 3);
      }
    return;
  }
  if (id === 'orbit') {
    r(0, 0, 240, 120, '#151935');
    for (let i = 0; i < 42; i++) r((i * 23) % 240, (i * 37) % 120, 2, 2, white);
    dot(49, 34, 25, gold);
    dot(83, 26, 11, pink);
    dot(202, 168, 105, blue);
    dot(209, 172, 103, '#28517a');
    line(29, 76, 207, 52, white, 8);
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 38,
        y = 74 - i * 5;
      dot(x, y, 17, dark);
      dot(x, y, 14, [blue, lime, pink, gold, white][i]);
      dot(x, y, 9, dark);
    }
    dot(193, 54, 19, white);
    dot(193, 54, 15, dark);
    line(193, 54, 193, 42, gold, 3);
    line(193, 54, 183, 49, gold, 3);
    return;
  }
  if (id === 'fossil') {
    for (let i = 0; i < 9; i++) line(0, i * 15, 240, i * 15 - 12, '#573d445e', 5);
    sprite(
      [
        '  x###x  ',
        ' x#   #x ',
        'x# xxx #x',
        '## x x ##',
        '## xx# ##',
        'x#    #xx',
        ' x####xx ',
        '  ###  # ',
        '        x',
      ],
      69,
      7,
      12,
      gold,
    );
    line(187, 85, 219, 23, dark, 9);
    line(181, 75, 196, 82, pink, 17);
    for (let i = 0; i < 6; i++) line(180 + i * 3, 78 + i, 164 + i * 5, 97 + i, gold, 4);
    txt('2 3 2', 34, 45, 16, white);
    txt('1 1', 34, 70, 16, white);
    return;
  }
  if (id === 'spark') {
    r(10, 6, 220, 113, dark);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 5; i++) {
        const x = 31 + 42 * i + (j % 2) * 7,
          y = 21 + j * 27,
          t = (i + j) % 3;
        dot(x, y, 9, t ? blue : gold);
        dot(x, y, 6, t ? dark : gold);
        dot(x - 2, y - 2, 2, white);
      }
    for (let [x, y, u, v] of [
      [115, 8, 164, 48],
      [164, 48, 74, 75],
      [74, 75, 142, 117],
    ]) {
      line(x, y, u, v, blue, 7);
      line(x, y, u, v, white, 3);
    }
    dot(74, 75, 11, white);
    return;
  }
  if (id === 'trick') {
    for (let i = 0; i < 3; i++) {
      const x = 26 + i * 65,
        y = i === 1 ? 10 : 24,
        col = [gold, blue, pink][i];
      r(x + 4, y + 6, 55, 84, dark);
      r(x, y, 55, 84, white);
      r(x + 3, y + 3, 49, 78, dark);
      txt([4, 7, 2][i], x + 14, y + 22, 18, col);
      if (i === 0) {
        dot(x + 28, y + 48, 11, gold);
        for (let a = 0; a < 6; a++)
          line(
            x + 28 + 14 * Math.cos(a),
            y + 48 + 14 * Math.sin(a),
            x + 28 + 19 * Math.cos(a),
            y + 48 + 19 * Math.sin(a),
            gold,
            3,
          );
      } else if (i === 1) {
        dot(x + 28, y + 54, 12, col);
        for (let j = 0; j < 24; j++) r(x + 28 - j / 2, y + 25 + j, j, 2, col);
      } else
        for (const z of [-1, 1]) for (const t of [-1, 1]) dot(x + 28 + z * 8, y + 48 + t * 8, 9, col);
    }
    return;
  }
  if (id === 'radio') {
    r(21, 16, 198, 97, dark);
    r(26, 21, 188, 86, '#29435b');
    r(33, 28, 174, 46, '#081a23');
    for (let i = 0; i < 172; i++) {
      r(34 + i, 50 + Math.sin(i / 14) * 13 + Math.sin(i / 5) * 5, 2, 3, gold);
      r(34 + i, 50 + Math.sin(i / 14) * 13, 2, 2, lime);
    }
    for (let i = 0; i < 5; i++) {
      dot(48 + i * 36, 91, 11, dark);
      dot(48 + i * 36, 91, 8, white);
      line(48 + i * 36, 91, 43 + i * 38, 84, dark, 3);
    }
    return;
  }
  if (id === 'patrol') {
    r(8, 11, 224, 99, dark);
    for (let i = 0; i < 5; i++) {
      r(17 + 43 * i, 18, 34, 31, i === 1 ? gold : blue);
      txt('FLPFR'[i], 34 + i * 43, 41, 21, dark);
    }
    for (let i = 0; i < 3; i++) {
      const x = 44 + 75 * i;
      dot(x, 80, 19, i === 2 ? gold : lime);
      dot(x, 80, 15, dark);
    }
    sprite(
      ['   x   ', 'xxxxxxx', 'xooooox', 'xo#o#ox', 'xooooox', 'xxxxxxx', ' x   x '],
      102,
      57,
      5,
      blue,
    );
    return;
  }
  if (id === 'halo') {
    dot(120, 60, 51, dark);
    dot(120, 60, 34, '#377ca9');
    for (let i = 0; i < 5; i++) dot(120 + Math.sin(i * 1.4) * 19, 60 + Math.cos(i * 1.4) * 19, 10, lime);
    for (let a = 0; a < 1.35; a += 0.03) dot(120 + 47 * Math.sin(a), 60 - 47 * Math.cos(a), 4, blue);
    dot(42, 75, 13, gold);
    for (let i = 0; i < 8; i++)
      line(
        42 + 16 * Math.cos(i * 0.785),
        75 + 16 * Math.sin(i * 0.785),
        42 + 22 * Math.cos(i * 0.785),
        75 + 22 * Math.sin(i * 0.785),
        gold,
        3,
      );
    for (let i = -13; i < 14; i++)
      r(191 + Math.abs(i), 29 + i, 26 - 2 * Math.abs(i), 1, i < 0 ? white : blue);
    return;
  }
  if (id === 'reef') {
    for (let i = 0; i < 8; i++) {
      const x = i * 31;
      dot(x, 113, 22, dark);
      for (let k = 0; k < 4; k++) {
        line(x + 6, 94, x - 5 + k * 6, 75 - (i % 4) * 10, lime, 3);
        dot(x - 5 + k * 6, 75 - (i % 4) * 10, 4, lime);
      }
    }
    dot(120, 56, 29, pink);
    for (const a of [-1, 1]) {
      line(120 + a * 25, 66, 120 + a * 46, 41, pink, 7);
      dot(120 + a * 47, 38, 14, pink);
      dot(120 + a * 11, 46, 7, white);
      dot(120 + a * 11, 45, 4, dark);
      for (let k = 0; k < 3; k++) line(120 + a * 19, 60 + k * 6, 120 + a * 39, 64 + k * 8, pink, 5);
    }
    return;
  }
  if (id === 'hundred') {
    r(0, 0, 240, 120, dark);
    for (let i = 0; i < 7; i++) {
      const x = 6 + i * 14,
        y = 2 + i * 5;
      for (let z of [x, 240 - x]) {
        r(z, y, 4, 120 - y * 2, i % 2 ? pink : blue);
        line(z, 120 - y, 120, 74, '#5b5088', 2);
      }
      r(x, y, 240 - x * 2, 2, '#564b84');
    }
    r(91, 23, 58, 84, gold);
    r(96, 28, 48, 79, dark);
    txt('100', 120, 48, 17, gold);
    sprite(
      ['   x   ', '  xxx  ', 'xxxxxxx', ' xxxxx ', ' xxxxx ', ' xx xx ', 'x     x'],
      106,
      58,
      4,
      gold,
    );
    return;
  }
  if (id === 'scope') {
    r(0, 0, 240, 120, '#103449');
    for (let x = 0; x < 240; x += 24) line(x, 0, x, 120, '#346073');
    for (let y = 0; y < 120; y += 24) line(0, y, 240, y, '#346073');
    for (let i = 0; i < 6; i++) {
      r(97 + i * 19, 68, 9, 4, gold);
      r(142, 56 + i * 13, 4, 6, blue);
    }
    sprite(
      ['     x  ', '     xx ', '  xxxxx ', 'xxxxxxxx', '  xxxxx ', '     xx ', '     x  '].map((row) =>
        [...row].reverse().join(''),
      ),
      36,
      45,
      7,
      gold,
    );
    sprite(
      ['   x   ', '   x   ', '  xxx  ', ' xxxxx ', 'xxxxxxx', '   x   ', '  xxx  '],
      126,
      7,
      5,
      blue,
    );
    r(195, 50, 34, 40, dark);
    txt('A', 212, 79, 25, gold);
    return;
  }
  if (id === 'rungs') {
    r(0, 79, 240, 41, '#29647d');
    for (let k = 0; k < 26; k++) r((k * 49) % 240, 82 + ((k * 11) % 35), 14, 2, blue);
    for (let i = 0; i < 4; i++) {
      const x = 26 + i * 50,
        y = 39 - 19 * Math.sin(i);
      r(x, y + 32, 6, 50, dark);
      r(x, y, 39, 43, dark);
      r(x + 2, y + 2, 35, 39, i === 2 ? gold : white);
      txt('BOAT'[i], x + 20, y + 31, 26, dark);
    }
    line(0, 85, 240, 85, dark, 6);
    return;
  }
  if (id === 'winch') {
    for (let i = 0; i < 240; i++) {
      const y = 55 + Math.abs(i - 50) * 0.29 + 15 * Math.sin(i / 24);
      r(i, y, 1, 120 - y, dark);
      r(i, y, 1, 7, white);
    }
    line(139, 28, 160, 88, white, 2);
    line(159, 88, 176, 88, gold, 5);
    r(110, 18, 52, 25, gold);
    dot(162, 30, 12, gold);
    r(147, 20, 17, 11, dark);
    line(110, 30, 78, 19, pink, 5);
    dot(78, 19, 8, white);
    line(138, 24, 138, 10, dark, 5);
    line(92, 9, 185, 9, white, 4);
    r(117, 23, 15, 15, white);
    r(122, 24, 5, 13, pink);
    r(118, 28, 13, 5, pink);
    return;
  }
  if (id === 'fence') {
    r(0, 0, 240, 120, '#1c503f');
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++) {
        const x = 20 + i * 50,
          y = 10 + k * 50,
          col = (i + k) % 2 ? gold : blue;
        r(x + 4, y + 4, 42, 42, '#263d40');
        txt(((i + k) % 3) + 1, x + 25, y + 33, 24, white);
        line(x, y, x + 50, y, col, 5);
        line(x, y, x, y + 50, col, 5);
      }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) dot(20 + i * 50, 10 + k * 50, 5, white);
    return;
  }
  if (id === 'mint') {
    line(120, 20, 120, 94, gold, 7);
    r(90, 92, 60, 8, gold);
    line(42, 37, 198, 17, gold, 4);
    dot(120, 27, 8, white);
    for (const [x, y, col] of [
      [42, 37, blue],
      [198, 17, pink],
    ]) {
      for (let sign of [-1, 1]) line(x, y, x + sign * 34, y + 48, col, 3);
      r(x - 35, y + 46, 70, 6, col);
      for (let i = -1; i <= 1; i++) {
        dot(x + i * 19, y + 37, 10, gold);
        dot(x + i * 19, y + 37, 6, dark);
      }
      txt('?', x, y + 41, 11, white);
    }
    return;
  }
  if (id === 'bowl') {
    r(46, 0, 148, 120, '#341b46');
    for (let i = 0; i < 10; i++) r(60 + i * 12, 0, 12, 120, i % 2 ? '#cb8850' : '#e7a15c');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= i; j++) {
        const x = 120 + (j - i / 2) * 26,
          y = 71 - i * 19;
        dot(x, y, 10, dark);
        dot(x, y, 8, white);
        dot(x, y, 5, pink);
        dot(x, y, 2, white);
      }
    dot(138, 99, 21, dark);
    dot(138, 99, 18, blue);
    dot(131, 91, 5, white);
    dot(143, 95, 3, dark);
    dot(148, 101, 3, dark);
    dot(140, 105, 3, dark);
    return;
  }
  if (id === 'pip') {
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 5; x++) {
        if (x + y === 1) continue;
        r(24 + 39 * x, 6 + y * 36, 34, 32, x === 2 ? blue : '#695d8b');
        r(27 + 39 * x, 9 + y * 36, 28, 26, dark);
      }
    r(91, 28, 60, 60, dark);
    r(94, 25, 54, 54, gold);
    dot(121, 52, 5, dark);
    for (let i of [-14, 14]) for (let j of [-14, 14]) dot(121 + i, 52 + j, 5, dark);
    txt('3', 197, 30, 24, white);
    txt('6', 41, 101, 24, white);
    return;
  }
  if (id === 'toads') {
    for (let x of [32, 122, 213]) {
      dot(x, 86, 29, '#478463');
      r(x, 85, 29, 4, dark);
    }
    for (const [x, y, hue] of [
      [122, 75, pink],
      [124, 41, lime],
    ]) {
      dot(x, y, 23, dark);
      dot(x, y, 20, hue);
      for (let d of [-1, 1]) {
        dot(x + d * 14, y - 13, 10, hue);
        dot(x + d * 14, y - 13, 7, white);
        dot(x + d * 14, y - 13, 4, dark);
      }
      r(x - 8, y + 5, 16, 4, dark);
    }
    for (let i = 0; i < 6; i++) dot(146 + i * 13, 41 + 2 * (i - 2) ** 2, 3, gold);
    return;
  }
  if (id === 'ember') {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 40 + 20,
          y = j * 33 + 30;
        r(x - 3, y, 6, 12, '#a86a49');
        if (i + j === 3) {
          dot(x, y - 4, 15, pink);
          r(x - 9, y - 24, 6, 23, gold);
          r(x + 3, y - 19, 7, 20, gold);
          dot(x, y, 8, white);
        } else if (i === 5 && j === 1) {
          r(x - 14, y - 8, 28, 19, white);
          r(x - 4, y - 1, 8, 12, dark);
          for (let n = 0; n < 6; n++) r(x - 17 + 3 * n, y - 10 - 3 * n, 34 - 6 * n, 3, gold);
        } else
          for (let n = 0; n < 5; n++)
            r(x - 14 + 3 * n, y - 5 - 5 * n, 28 - 6 * n, 6, n > 2 ? lime : '#4baf86');
      }
    return;
  }
  if (id === 'haul') {
    dot(209, 18, 36, '#564796');
    dot(198, 15, 11, '#7660a6');
    r(8, 46, 83, 12, pink);
    r(32, 39, 57, 26, gold);
    r(56, 29, 69, 46, white);
    r(89, 36, 61, 31, blue);
    r(120, 45, 42, 15, white);
    r(70, 16, 17, 72, blue);
    r(96, 40, 20, 15, dark);
    for (let j = 0; j < 3; j++) {
      r(145 + j * 30, 75, 25, 36, [gold, blue, pink][j]);
      r(148 + j * 30, 78, 19, 30, dark);
      txt(['+', '2', 'X'][j], 157 + j * 30, 98, 16, white);
    }
    return;
  }
  if (id === 'archery') {
    dot(140, 33, 27, gold);
    dot(128, 25, 23, '#24254c');
    for (let i = 0; i < 2; i++) {
      line(40, 14 + 90 * i, 63, 60, gold, 5);
      line(40, 14 + 90 * i, 19, 74, white);
    }
    line(19, 74, 91, 46, white, 4);
    for (let i = 0; i < 9; i++) dot(98 + i * 12, 44 - i * 5 + i * i * 0.76, 2, blue);
    for (let [w, col] of [
      [38, white],
      [27, pink],
      [15, white],
      [6, gold],
    ])
      r(202, 63 - w, 21, w * 2, col);
    return;
  }
  if (id === 'inn') {
    r(25, 20, 190, 100, '#49365f');
    r(17, 12, 206, 10, '#ab78ad');
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        const x = 52 + i * 45,
          y = 48 + j * 45;
        r(x - 17, y - 19, 34, 39, dark);
        const hue = [pink, blue, gold, lime][(i + j) % 4];
        dot(x, y - 3, 11, hue);
        r(x - 11, y - 2, 22, 12, hue);
        for (let d of [-1, 1]) r(x + d * 5 - 2, y - 5, 4, 6, dark);
        r(x - 17, y + 17, 34, 3, white);
      }
    return;
  }
  if (id === 'crag') {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 40 + 20 + (j % 2) * 10,
          y = j * 29 + 16;
        dot(x, y, 9, [blue, '#776797', pink][(i + j) % 3]);
        r(x - 5, y + 1, 10, 3, dark);
      }
    line(120, 0, 120, 90, gold, 2);
    line(76, 15, 117, 56, blue, 9);
    line(117, 56, 156, 42, pink, 9);
    line(119, 77, 85, 104, white, 9);
    line(119, 77, 154, 100, white, 9);
    r(104, 50, 30, 33, pink);
    dot(119, 39, 15, white);
    r(102, 25, 34, 13, gold);
    r(110, 43, 5, 5, dark);
    r(124, 43, 5, 5, dark);
    return;
  }
  if (id === 'circus') {
    for (let i = 0; i < 10; i++) dot(i * 26, 0, 18, '#b34369');
    for (let x of [0, 217]) {
      r(x, 0, 23, 120, '#702248');
      r(x + 9, 0, 7, 120, '#942852');
    }
    for (const [x, y, hue] of [
      [62, 46, blue],
      [126, 74, pink],
      [165, 27, gold],
    ]) {
      dot(x, y, 12, hue);
      dot(x - 4, y - 4, 4, white);
    }
    for (let j = 0; j < 10; j++) dot(64 + j * 12, 101 - 3.4 * j * (10 - j), 2, white);
    r(41, 102, 44, 8, blue);
    r(154, 102, 44, 8, pink);
    return;
  }
  if (id === 'reel') {
    r(0, 12, 240, 96, dark);
    for (let j = 0; j < 15; j++) for (let y of [14, 98]) r(j * 17 + 2, y, 9, 7, white);
    for (let j = 0; j < 3; j++) {
      const x = 40 + j * 80;
      r(x - 36, 26, 72, 66, '#514674');
      if (j === 0) {
        dot(x - 7, 58, 15, gold);
        dot(x - 7, 58, 8, dark);
        r(x + 4, 54, 21, 6, gold);
        r(x + 19, 57, 6, 11, gold);
      } else {
        r(x - 19, 43, 38, 30, pink);
        r(x - 19, 51, 38, 6, white);
        r(x - 3, 32, 6, 12, gold);
        if (j === 2) {
          r(x - 12, 73, 6, 13, white);
          r(x + 6, 73, 6, 13, white);
        }
      }
    }
    return;
  }
  if (id === 'sowing') {
    r(8, 17, 224, 92, '#5f3840');
    r(10, 13, 220, 92, '#b97845');
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6; i++) {
        const x = 30 + i * 36,
          y = 38 + j * 41;
        dot(x, y, 17, j ? lime : pink);
        dot(x, y, 14, dark);
        for (let v = 0; v < ((i + j) % 4) + 1; v++)
          dot(x - 5 + (v % 2) * 10, y - 5 + Math.floor(v / 2) * 10, 4, gold);
      }
    return;
  }
  if (id === 'span') {
    dot(175, 42, 26, gold);
    r(0, 90, 240, 30, '#326382');
    for (let j = 0; j < 6; j++) r(j * 41, 96 + (j % 3) * 7, 25, 3, blue);
    for (let x = 20; x < 220; x += 50) {
      line(x, 79, x + 25, 32, color, 5);
      line(x + 25, 32, x + 50, 79, color, 5);
      if (x > 20) line(x - 25, 32, x + 25, 32, color, 4);
      dot(x + 25, 32, 5, white);
    }
    r(0, 77, 240, 6, white);
    r(101, 53, 32, 18, pink);
    r(133, 60, 12, 11, gold);
    for (let x of [108, 137]) dot(x, 73, 6, dark);
    return;
  }
  if (id === 'bluff') {
    r(0, 73, 240, 47, '#144248');
    for (let x of [-14, 0, 14]) line(63, 39, 63 + x, 10, lime, 5);
    dot(63, 56, 34, lime);
    dot(74, 46, 14, white);
    dot(79, 46, 7, dark);
    for (let j = 0; j < 7; j++) r(87, 56 + j * 3, 37 - 5 * j, 3, gold);
    for (let i = 0; i < 2; i++) {
      let x = 142 + 50 * i,
        y = 39 + 21 * i;
      r(x - 19, y - 19, 40, 40, i ? gold : white);
      for (let j of [-10, 10]) {
        dot(x + j, y + j, 4, dark);
        if (i) dot(x - j, y + j, 4, dark);
      }
      dot(x, y, 4, dark);
    }
    return;
  }
  if (id === 'chime') {
    for (let i = 0; i < 3; i++) {
      const x = 49 + i * 71,
        col = [gold, blue, pink][i];
      for (const a of [-1, 1]) {
        for (let h = 0; h < 38; h++) {
          let w = 3 + Math.min(20, h * 0.8);
          r(x - w, 60 + h * a, 2 * w, 2, (a < 0 ? h < 8 + i * 10 : h >= 8 + i * 10) ? col : '#554073');
        }
        r(x - 28, 57 + 41 * a, 56, 6, white);
      }
      r(x - 1, 60, 3, 32, col);
    }
    return;
  }
  if (id === 'soar') {
    r(0, 0, 240, 120, '#605697');
    dot(151, 38, 24, gold);
    for (let i = 0; i < 240; i += 4) {
      r(i, 81 + 18 * Math.cos(i / 21), 4, 65, '#47396a');
      r(i, 102 + 12 * Math.sin(i / 13), 4, 65, dark);
    }
    for (let y of [0, 84]) r(191, y, 6, 36, gold);
    for (let y of [36, 84]) dot(194, y, 7, white);
    line(35, 42, 46, 60, gold, 9);
    line(45, 60, 134, 51, white, 10);
    line(90, 56, 55, 87, gold, 10);
    line(87, 56, 60, 31, white, 7);
    dot(110, 48, 9, blue);
    return;
  }
  if (id === 'vista') {
    r(0, 0, 240, 120, '#474775');
    dot(178, 34, 23, gold);
    [2, 4, 1, 3, 5].forEach((h, i) => {
      const x = 23 + i * 40,
        y = 109 - 17 * h;
      r(x, y, 35, 120, dark);
      r(x, y, 35, 4, i === 2 || i === 3 ? pink : color);
      for (let j = 0; j < h; j++)
        for (let a = 0; a < 3; a++)
          r(x + 5 + 9 * a, y + 9 + 17 * j, 5, 8, i === 2 || i === 3 ? '#535777' : gold);
    });
    line(5, 41, 170, 41, white, 2);
    return;
  }
  if (id === 'velo') {
    dot(171, 32, 22, gold);
    r(0, 76, 240, 44, '#434861');
    for (let i = 0; i < 3; i++) {
      const x = 46 + i * 70,
        y = 83 - i * 6,
        col = [blue, pink, gold][i];
      for (let k of [-19, 19]) {
        dot(x + k, y, 14, dark);
        dot(x + k, y, 9, white);
        dot(x + k, y, 6, dark);
      }
      line(x - 19, y, x - 5, y - 19, col, 4);
      line(x - 5, y - 19, x + 19, y, col, 4);
      line(x - 6, y - 19, x + 9, y - 33, col, 9);
      line(x + 9, y - 33, x + 16, y - 14, white, 4);
      dot(x + 13, y - 40, 7, col);
    }
    return;
  }
  if (id === 'glade') {
    dot(172, 38, 26, white);
    dot(164, 33, 25, dark);
    for (let x = 0; x < 240; x += 10) {
      line(x, 121, x + 5, 96 + 16 * Math.cos(x), color, 3);
    }
    for (let j = 0; j < 13; j++) {
      const x = 18 + ((j * 79) % 210),
        y = 20 + ((j * 19) % 75);
      dot(x, y, 10, '#afff9744');
      dot(x, y, 5, j % 3 ? lime : gold);
      dot(x, y, 2, white);
    }
    for (let x of [80, 98]) dot(x, 48, 10, pink);
    r(86, 42, 6, 18, dark);
    return;
  }
  if (id === 'orrery') {
    const pts = [
      [28, 19],
      [78, 61],
      [122, 27],
      [160, 67],
      [211, 15],
      [178, 94],
      [63, 94],
      [28, 19],
    ];
    pts.forEach(([x, y], i) => {
      if (i) line(...pts[i - 1], x, y, blue, 2);
      dot(x, y, 10, '#80dfff33');
      dot(x, y, 4, white);
      r(x - 8, y, 16, 2, gold);
      r(x, y - 8, 2, 16, gold);
    });
    return;
  }
  if (id === 'alibi') {
    for (let i = 0; i < 3; i++) {
      const x = 45 + 75 * i,
        y = i === 1 ? 46 : 59,
        col = [blue, gold, pink][i];
      r(x - 33, y - 38, 66, 87, col);
      r(x - 30, y - 35, 60, 81, dark);
      dot(x, y, 21, col);
      r(x - 21, y - 24, 42, 14, col);
      r(x - 28, y - 12, 56, 5, white);
      for (const a of [-1, 1]) dot(x + a * 8, y, 4, dark);
      r(x - 8, y + 10, 16, 3, dark);
      txt(i === 1 ? '?' : '•', x, y + 41, 21, white);
    }
    return;
  }
  if (id === 'angler') {
    r(0, 0, 240, 120, '#254970');
    for (let j = 0; j < 18; j++) dot((219 * j) % 240, (j * 37) % 120, 3, '#8bf0e148');
    for (let h = -28; h <= 28; h++) {
      let w = 55 * Math.sqrt(1 - (h * h) / 800);
      r(119 - w, 62 + h, w * 2, 2, h > 14 ? white : color);
      line(41, 62 + h, 75, 62 + h * 0.2, color, 3);
    }
    for (let i = 0; i < 3; i++) line(97 + i * 16, 40, 90 + i * 16, 66, '#206888', 6);
    dot(151, 55, 10, white);
    dot(154, 55, 6, dark);
    line(181, 70, 213, 8, white);
    dot(207, 20, 9, pink);
    return;
  }
  if (id === 'marquee') {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8; i++) {
        const x = 22 + i * 28,
          y = 28 + j * 31,
          on = ([240, 170, 90][j] >> i) & 1,
          col = [gold, pink, blue][j];
        dot(x, y, 12, on ? col : '#3d466d');
        dot(x - 2, y - 3, 5, on ? white : '#56618c');
      }
    return;
  }
  if (id === 'shoves') {
    for (let j = -1; j <= 1; j++)
      for (let x = 24 + j * 18; x < 240; x += 39) {
        dot(x, 60 + j * 34, 18, '#484363');
        if (!j && x < 184) {
          dot(x, 60, 15, x < 118 ? gold : color);
          dot(x, 60, 6, dark);
        }
      }
    line(95, 60, 183, 60, white, 4);
    for (let d of [-1, 1]) line(165, 60 + d * 12, 183, 60, white, 4);
    return;
  }
  if (id === 'pinball') {
    for (const [x, y] of [
      [57, 40],
      [119, 25],
      [175, 56],
      [107, 64],
    ]) {
      dot(x, y, 18, blue);
      dot(x, y, 13, dark);
      dot(x, y, 7, gold);
    }
    for (const d of [-1, 1]) {
      line(120 + d * 102, 25, 120 + d * 102, 70, color, 5);
      line(120 + d * 102, 70, 120 + d * 56, 94, color, 5);
      line(120 + d * 56, 94, 120 + d * 14, 107, pink, 10);
    }
    line(185, 14, 148, 47, white, 2);
    dot(146, 48, 10, white);
    return;
  }
  if (id === 'radiance') {
    for (let j = 0; j < 3; j++) {
      const y = 25 + j * 35,
        col = [pink, lime, blue][j];
      r(12, y - 9, 18, 18, col);
      line(30, y, 119, y, col, 5);
      line(119, y, 119, 60, white, 4);
      line(108, y - 11, 130, y + 11, white, 5);
    }
    line(120, 60, 205, 60, white, 6);
    dot(205, 60, 21, white);
    dot(205, 60, 15, dark);
    dot(205, 60, 10, white);
    return;
  }
  if (id === 'bazaar') {
    r(0, 0, 240, 120, '#87465c');
    dot(178, 36, 23, gold);
    for (let x = 0; x < 240; x += 3) {
      let y = 65 + 15 * Math.sin(x / 39);
      r(x, y, 3, 100, '#ca784b');
      r(x, 99 + 9 * Math.cos(x / 31), 3, 43, '#76464b');
    }
    for (let x of [36, 99, 146]) {
      r(x - 17, 50, 34, 36, dark);
      r(x - 10, 64, 12, 22, gold);
      for (let i = 0; i < 5; i++) r(x - 20 + i * 8, 45, 8, 13, i % 2 ? white : pink);
    }
    return;
  }
  if (id === 'stitch') {
    r(43, 7, 154, 106, '#b97952');
    r(48, 12, 144, 96, white);
    for (let x = 50; x < 190; x += 6) r(x, 12, 2, 96, '#c2783622');
    for (let y = 15; y < 107; y += 6) r(48, y, 144, 2, '#c2783622');
    const heart = [
      [120, 91],
      [76, 51],
      [96, 28],
      [120, 49],
      [144, 28],
      [164, 51],
      [120, 91],
    ];
    heart.forEach(([x, y], i) => {
      if (i) {
        const [a, b] = heart[i - 1];
        line(a, b, x, y, '#982336', 8);
        line(a, b, x, y, pink, 5);
      }
    });
    for (const [x, y] of heart) dot(x, y, 4, dark);
    line(164, 51, 212, 12, dark, 6);
    line(164, 51, 212, 12, white, 2);
    r(21, 67, 40, 27, '#c42851');
    for (let i = 22; i < 58; i += 5) line(i, 67, i + 4, 93, pink);
    for (const x of [16, 60]) r(x, 62, 6, 38, gold);
    return;
  }
  if (id === 'dugout') {
    dot(120, 85, 82, '#245963');
    dot(120, 85, 67, '#44876b');
    const pts = [
      [120, 22],
      [183, 65],
      [120, 106],
      [57, 65],
      [120, 22],
    ];
    for (let j = 1; j < 5; j++) {
      line(...pts[j - 1], ...pts[j], '#dc8b58', 14);
      line(...pts[j - 1], ...pts[j], white);
    }
    for (const [x, y] of pts) r(x - 5, y - 5, 10, 10, white);
    for (const x of [80, 125]) {
      r(x + 3, 48, 36, 36, dark);
      r(x, 45, 36, 36, x === 80 ? white : gold);
      for (const dx of [9, 27]) for (const dy of [9, 27]) dot(x + dx, 45 + dy, 3, dark);
    }
    dot(143, 63, 3, dark);
    dot(181, 61, 10, dark);
    dot(181, 61, 7, gold);
    return;
  }
  if (id === 'ripple') {
    dot(178, 37, 25, gold);
    for (let j = 0; j < 20; j++) r(j * 13, 70 - ((j * 17) % 35), 13, 50, '#394270');
    r(0, 80, 240, 40, '#287898');
    r(0, 80, 240, 3, blue);
    for (let j = 0; j < 34; j++) r((j * 93) % 238, 87 + ((j * 7) % 31), 12, 2, blue);
    for (let j = 0; j < 28; j++) dot(18 + 7 * j, 78 - Math.abs(Math.sin(j * 0.173)) * 47, 2, white);
    dot(83, 31, 16, gold);
    dot(83, 31, 12, '#7c6684');
    dot(169, 50, 9, dark);
    dot(169, 48, 7, white);
    for (let j = 0; j < 6; j++) line(140, 80, 115 + j * 9, 54 + (j % 3) * 7, white);
    return;
  }
  if (id === 'pigments') {
    r(41, 9, 157, 103, dark);
    r(44, 12, 151, 97, white);
    const rows = ['aaabb', 'accbb', 'ddccb'];
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        r(50 + i * 28, 18 + j * 28, 28, 28, { a: blue, b: pink, c: gold, d: lime }[v]);
        if (i && row[i - 1] !== v) r(48 + i * 28, 18 + j * 28, 4, 28, dark);
        if (j && rows[j - 1][i] !== v) r(50 + i * 28, 16 + j * 28, 28, 4, dark);
      }),
    );
    line(153, 86, 210, 21, dark, 13);
    line(153, 86, 210, 21, '#dd7b44', 8);
    line(153, 86, 169, 68, white, 9);
    dot(148, 91, 9, pink);
    return;
  }
  if (id === 'balcony') {
    dot(188, 32, 22, gold);
    for (let j = 0; j < 15; j++) {
      r(16 * j, 52 + ((j * 11) % 31), 15, 70, '#474067');
      for (let i = 0; i < 4; i++) r(16 * j + 3, 58 + ((j * 11) % 31) + i * 9, 5, 5, gold);
    }
    r(0, 103, 240, 17, dark);
    for (let j = 0; j < 3; j++) {
      const x = 60 + j * 59,
        y = [36, 20, 51][j];
      line(x, 90, x, y, lime, 5);
      for (let k = 0; k < 4; k++) {
        const a = x + (k % 2 ? 13 : -13),
          b = y + 6 + k * 6;
        line(x, b + 9, a, b, '#277561', 7);
        dot(a, b, 7, lime);
      }
      dot(x, y, 10, [pink, blue, white][j]);
      dot(x, y, 4, gold);
      r(x - 17, 79, 34, 24, '#b05647');
      r(x - 21, 75, 42, 8, '#ff9975');
    }
    return;
  }
  if (id === 'quay') {
    r(0, 65, 240, 55, '#22516d');
    dot(190, 41, 23, gold);
    for (let i = 0; i < 50; i++) r((i * 31) % 230, 70 + ((i * 17) % 46), 12, 2, '#76d8d5');
    for (let i = 0; i < 4; i++) {
      const x = 32 + i * 45,
        y = 21 + Math.abs(i - 2) * 8;
      r(x - 3, y - 3, 44, 63, dark);
      r(x, y, 38, 57, white);
      txt([2, 3, 6, 5][i], x + 19, y + 36, 28, dark);
      r(x + 6, y + 44, 26, 6, i > 1 ? pink : '#27ae99');
    }
    r(24, 96, 193, 8, dark);
    r(24, 94, 193, 5, gold);
    return;
  }
  if (id === 'escapement') {
    r(26, 9, 188, 102, '#402839');
    r(31, 14, 178, 92, dark);
    for (const j of [-1, 1]) line(76, 60 + 30 * j, 165, 60 - 22 * j, gold, 5);
    for (const [x, size] of [
      [76, 33],
      [165, 24],
    ]) {
      dot(x, 60, size + 4, dark);
      dot(x, 60, size, gold);
      dot(x, 60, size - 4, '#834e45');
      for (let j = 0; j < 8; j++)
        line(x, 60, x + Math.cos(j * 0.785) * size, 60 + Math.sin(j * 0.785) * size, gold, 3);
      dot(x, 60, 9, dark);
      dot(x, 60, 5, white);
    }
    return;
  }
  if (id === 'firewind') {
    r(0, 0, 240, 120, '#172042');
    for (let j = 0; j < 25; j++) r(54 + (j % 5) * 27, 7 + Math.floor(j / 5) * 22, 25, 20, '#304a67');
    for (const x of [36, 204]) {
      dot(x, 59, 21, x === 36 ? blue : pink);
      r(x - 15, 38, 30, 5, dark);
      r(x - 15, 75, 30, 5, dark);
    }
    for (let j = 0; j < 13; j++) {
      const x = 59 + ((j * 43) % 128),
        y = 14 + ((j * 31) % 94);
      dot(x, y, 9, '#ffdf6266');
      dot(x, y, 5, gold);
      dot(x - 1, y - 1, 2, white);
    }
    txt('←', 94, 69, 28, white);
    txt('↑', 147, 68, 25, white);
    return;
  }
  if (id === 'halfpipe') {
    dot(121, 55, 40, gold);
    for (let i = 0; i < 18; i++) r(i * 15, 66 + ((i * 13) % 26), 14, 68, '#3b365b');
    for (let i = -90; i <= 90; i++) {
      const x = 120 + 94 * Math.sin(i * 0.01745),
        y = 45 + 59 * Math.cos(i * 0.01745);
      r(x, y, 3, 90, dark);
      r(x, y, 3, 5, blue);
    }
    line(96, 64, 144, 54, dark, 10);
    line(96, 63, 144, 53, pink, 5);
    line(125, 48, 111, 57, dark, 8);
    line(125, 48, 136, 54, dark, 7);
    line(125, 49, 118, 31, blue, 11);
    line(120, 35, 95, 30, dark, 5);
    line(120, 35, 144, 29, dark, 5);
    dot(116, 24, 9, dark);
    r(105, 15, 22, 6, pink);
    return;
  }
  if (id === 'hinges') {
    r(27, 9, 186, 102, dark);
    r(31, 13, 178, 94, white);
    for (let j = 0; j < 6; j++) r(39, 23 + 14 * j, 162, 2, '#d6c2ac');
    txt('THE DAILY', 120, 34, 17, dark);
    for (let j = 0; j < 3; j++) {
      r(81 + j * 27, 42, 25, 33, j === 1 ? gold : dark);
      txt('DAY'[j], 93 + j * 27, 65, 21, j === 1 ? dark : white);
    }
    txt('TIME', 182, 63, 14, dark);
    txt('SUN', 58, 63, 14, dark);
    for (let j = 0; j < 6; j++) r(47 + j * 25, 86, 19, 6, dark);
    return;
  }
  if (id === 'bullseye') {
    dot(112, 60, 55, dark);
    dot(112, 60, 48, pink);
    dot(112, 60, 38, white);
    dot(112, 60, 29, '#36998c');
    dot(112, 60, 19, white);
    dot(112, 60, 10, dark);
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * Math.PI) / 4;
      line(112, 60, 112 + 49 * Math.cos(a), 60 + 49 * Math.sin(a), dark, 2);
    }
    line(112, 60, 192, 22, dark, 9);
    line(112, 60, 192, 22, gold, 4);
    line(174, 31, 190, 12, blue, 10);
    line(174, 31, 204, 31, blue, 9);
    return;
  }
  if (id === 'dominoes') {
    for (let i = 0; i < 3; i++) {
      const x = 57 + i * 47,
        y = [22, 12, 19][i];
      r(x - 4, y - 4, 44, 86, dark);
      r(x, y, 36, 78, i === 1 ? gold : white);
      r(x + 3, y + 38, 30, 2, dark);
      for (let j = 0; j < 2; j++) {
        const n = [5, 1, 2, 4, 3, 0][i * 2 + j];
        for (const k of [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8]][n])
          dot(x + 8 + (k % 3) * 10, y + j * 40 + 9 + Math.floor(k / 3) * 10, 3, dark);
      }
    }
    return;
  }
  if (id === 'kaiten') {
    r(0, 0, 240, 120, '#351f3c');
    for (let i = 0; i < 3; i++) {
      const x = 40 + 80 * i;
      r(x - 34, 7, 68, 48, i === 1 ? lime : '#a56663');
      r(x - 31, 10, 62, 42, dark);
      dot(x, 30, 16, ['#ffd09d', '#b77758', '#f4b388'][i]);
      dot(x - 6, 28, 2, dark);
      dot(x + 6, 28, 2, dark);
      line(x - 4, 36, x + 4, 36, dark, 2);
    }
    r(0, 62, 240, 52, '#af604f');
    r(0, 67, 240, 42, '#483952');
    for (let i = 0; i < 3; i++) {
      const x = 40 + 80 * i;
      dot(x, 88, 20, white);
      dot(x, 88, 17, '#e1c2a9');
      if (i === 2) {
        dot(x, 88, 14, dark);
        dot(x, 88, 10, white);
        dot(x + 2, 87, 6, lime);
        dot(x - 3, 91, 4, pink);
      } else {
        r(x - 11, 85, 22, 10, white);
        r(x - 14, 80, 28, 10, i ? gold : '#ff745b');
        if (i) r(x - 4, 80, 8, 16, dark);
        else for (let j = -10; j <= 6; j += 8) line(x + j, 81, x + j + 5, 89, white, 2);
      }
    }
    return;
  }
  if (id === 'portals') {
    r(0, 0, 240, 120, '#192447');
    line(120, 0, 120, 120, '#354671', 3);
    for (let i = 0; i < 2; i++) {
      const x = 78 + i * 84,
        y = 33 + 54 * i;
      dot(x, y, 22, gold);
      dot(x, y, 18, dark);
      txt('A', x, y, 18, gold);
      r(15 + i * 202, 18 + 36 * i, 9, 48, i ? pink : '#70f4ef');
      for (let j = 0; j < 5; j++) dot(28 + 9 * j + 148 * i, 43 - j * 2 + 42 * i, 2, white);
    }
    dot(205, 78, 7, white);
    return;
  }
  if (id === 'shoals') {
    r(0, 0, 240, 120, '#155985');
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 5; j++) {
        const x = 24 * i,
          y = 24 * j;
        if (['1100011110', '0101000000', '0001001101', '1100000101', '0001100001'][j][i] === '1') {
          r(x, y, 24, 24, gold);
          dot(x + 7, y + 14, 3, '#b07042');
        } else
          for (let k = 0; k < 3; k++)
            line(x + 4 + 5 * k, y + 11 + (k % 2) * 4, x + 9 + 5 * k, y + 15 - (k % 2) * 4, blue, 2);
      }
    for (const [x, y, n] of [
      [36, 32, 3],
      [156, 12, 4],
      [84, 60, 2],
      [180, 84, 3],
      [228, 84, 3],
      [36, 84, 2],
      [108, 108, 2],
    ]) {
      r(x - 9, y - 8, 18, 19, white);
      r(x - 7, y - 12, 14, 5, pink);
      txt(String(n), x, y + 2, 14, dark);
    }
    return;
  }
  if (id === 'pressroom') {
    r(0, 0, 240, 120, '#472832');
    r(39, 14, 174, 106, '#221c32');
    r(30, 6, 175, 112, '#fff1d4');
    txt('LATE EDITION', 117, 30, 21, '#a1322b');
    r(40, 37, 155, 3, dark);
    r(40, 46, 61, 43, '#345871');
    dot(71, 66, 14, white);
    dot(77, 61, 13, '#345871');
    for (let j = 0; j < 6; j++) r(109, 46 + j * 8, j % 3 === 2 ? 63 : 86, 4, dark);
    for (let j = 0; j < 3; j++) r(40, 95 + j * 6, 142 - j * 8, 2, dark);
    line(164, 99, 218, 41, gold, 9);
    line(218, 41, 224, 35, pink, 9);
    dot(163, 100, 4, dark);
    return;
  }
  if (id === 'marbles') {
    r(0, 0, 240, 120, '#1a2040');
    for (const [x, y] of [
      [59, 52],
      [103, 79],
      [144, 61],
    ]) {
      line(x, 22, x, 108, '#39456c', 6);
      dot(x, y, 8, blue);
    }
    for (const [a, b, x, y] of [
      [11, 15, 59, 52],
      [59, 52, 103, 79],
      [103, 79, 144, 61],
    ])
      line(a, b, x, y, white, 4);
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) dot(151 + i * 9, 57 - i * 4 + i * i, 2, blue);
    dot(100, 68, 14, gold);
    dot(100, 68, 10, dark);
    dot(100, 68, 7, pink);
    dot(98, 66, 2, white);
    r(198, 80, 32, 24, pink);
    r(204, 80, 20, 15, dark);
    for (let i = 0; i < 3; i++) r(202 + i * 9, 97, 5, 7, white);
    return;
  }
  if (id === 'sheepdog') {
    r(0, 0, 240, 120, '#305750');
    r(0, 10, 154, 100, '#478063');
    for (let x = 5; x < 240; x += 28)
      for (let y = 0; y < 120; y += 30) line(x, y + 8, x + 4, y + 1, '#679873', 2);
    for (const [x, y] of [
      [111, 34],
      [136, 87],
    ]) {
      for (let i = 0; i < 6; i++)
        dot(x + 12 * Math.sin(i * 1.05), y + 11 * Math.cos(i * 1.05), 11, white);
      dot(x, y + 2, 14, dark);
      dot(x - 5, y, 3, white);
      dot(x + 5, y, 3, white);
      dot(x, y + 8, 3, pink);
      r(x + 59, y - 18, 36, 36, gold);
      r(x + 63, y - 14, 28, 28, '#305750');
    }
    dot(43, 60, 26, '#bd683f');
    dot(25, 43, 10, dark);
    dot(61, 43, 10, dark);
    r(38, 36, 10, 30, white);
    dot(43, 69, 13, white);
    dot(43, 65, 5, dark);
    dot(32, 55, 4, dark);
    dot(54, 55, 4, dark);
    r(30, 81, 26, 6, pink);
    return;
  }
  if (id === 'midnight') {
    r(0, 0, 240, 120, '#1d1936');
    r(0, 96, 240, 24, '#382444');
    for (let i = 0; i < 5; i++) {
      const x = 9 + 45 * i,
        col = [lime, blue, gold, pink, '#bf9bf7'][i];
      r(x, 28, 36, 74, col);
      r(x + 3, 31, 30, 67, dark);
      r(x + 5, 36, 26, 20, '#333455');
      r(x + 5, 61, 26, 4, col);
      dot(x + 10, 60, 3, pink);
      dot(x + 25, 60, 2, white);
      r(x + 15, 78, 6, 11, col);
      txt(String(i === 2 ? '★' : i + 1), x + 18, 52, 15, col);
    }
    r(70, 2, 100, 24, '#382444');
    txt('150', 120, 22, 24, gold);
    return;
  }
  if (id === 'carom') {
    r(0, 0, 240, 120, '#773f36');
    r(6, 6, 228, 108, '#bc7750');
    r(12, 12, 216, 96, '#116151');
    for (let i = 0; i < 8; i++) for (const y of [9, 110]) dot(22 + i * 28, y, 2, white);
    for (let i = 0; i < 9; i++) {
      dot(52 + i * 7, 74 - i * 6, 2, white);
      dot(115 + i * 6, 21 + i * 5, 2, white);
    }
    for (const [x, y, c] of [
      [50, 76, white],
      [181, 75, gold],
      [110, 52, '#ff745f'],
    ]) {
      dot(x + 2, y + 3, 14, dark);
      dot(x, y, 14, c);
      dot(x - 5, y - 5, 4, '#ffffff');
    }
    return;
  }
  if (id === 'cylinder') {
    r(0, 0, 240, 120, '#28203e');
    for (let i = 0; i < 10; i++) {
      const x = 15 + i * 23;
      r(x - 8, 10, 18, 100, i === 4 ? gold : '#48385f');
      for (let j = 0; j < 5; j++) {
        if ((i + j * 3) % 5 === 0 || i === j + 1) {
          dot(x, 21 + j * 19, 7, [blue, lime, white, gold, pink][j]);
          if (j % 2 === 0) dot(x, 21 + j * 19, 4, dark);
        }
      }
    }
    return;
  }
  if (id === 'meadow') {
    r(0, 0, 240, 120, '#75b3c7');
    dot(182, 32, 22, gold);
    for (let i = 0; i < 6; i++) {
      dot(i * 49, 87, 37, '#517366');
      r(i * 49 + 12, 43, 6, 49, dark);
      for (let j = 0; j < 3; j++) dot(i * 49 + 15, 31 + 14 * j, 10 + 4 * j, '#294f4c');
    }
    r(0, 78, 240, 42, '#568363');
    for (let i = 0; i < 5; i++)
      for (let j = -1; j < 2; j++) line(i * 13 + 11, 100, i * 13 + 11 + j * 5, 84, lime, 3);
    dot(104, 89, 14, white);
    dot(116, 81, 10, white);
    dot(120, 80, 2, dark);
    r(108, 60, 5, 15, white);
    r(116, 60, 5, 15, white);
    line(187, 95, 160, 81, '#fa844d', 14);
    dot(160, 81, 7, white);
    r(183, 83, 27, 19, '#fa844d');
    dot(208, 81, 14, '#fa844d');
    dot(212, 80, 3, dark);
    dot(218, 89, 5, white);
    r(198, 62, 7, 12, '#fa844d');
    r(210, 62, 7, 12, '#fa844d');
    return;
  }
  if (id === 'inlay') {
    r(0, 0, 240, 120, '#282440');
    for (let j = 0; j < 2; j++) {
      const x = j * 122 + 12;
      r(x - 4, 8, 104, 104, j ? pink : blue);
      r(x, 12, 96, 96, dark);
      const a = j ? '0112011220111200332000000' : '2220033200300113300100111';
      for (let i = 0; i < 25; i++) {
        const px = x + 2 + 19 * (i % 5),
          py = 14 + 19 * Math.floor(i / 5);
        r(px, py, 17, 17, ['#48435f', blue, pink, gold][a[i]]);
        if (i === 4 || i === 20) txt('★', px + 8, py + 13, 13, white);
      }
    }
    return;
  }
  if (id === 'geodes') {
    r(0, 0, 240, 120, '#211e3d');
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 4; x++) {
        const i = x + 4 * y,
          a = x * 36 + 22,
          b = y * 36 + 23;
        r(a - 16, b - 16, 32, 32, dark);
        const n = Number('122311231133'[i]),
          col = [white, pink, blue, gold][n];
        if (n === 1) {
          for (let j = -12; j <= 12; j++) r(a - 12 + Math.abs(j), b + j, 25 - 2 * Math.abs(j), 1, col);
        }
        if (n === 2) dot(a, b, 12, col);
        if (n === 3) for (let j = 0; j < 18; j++) r(a - j * 0.65, b - 10 + j, 2 + j * 1.3, 1, col);
        dot(a, b, 5, dark);
        dot(a, b - 1, 3, white);
      }
    for (const [x, y, a, b] of [
      [190, 22, 190, 93],
      [164, 67, 190, 93],
      [216, 67, 190, 93],
    ])
      line(x, y, a, b, gold, 9);
    return;
  }
  if (id === 'vowels') {
    r(0, 0, 240, 120, '#30253c');
    r(11, 9, 218, 102, '#fff0ce');
    for (let i = 0; i < 10; i++) {
      line(15 + i * 21, 16, 22 + i * 21, 11, pink, 3);
      line(25 + i * 21, 16, 32 + i * 21, 11, blue, 3);
    }
    r(182, 23, 35, 30, '#285478');
    dot(205, 33, 6, gold);
    r(185, 42, 28, 8, lime);
    txt('H_LL_!', 84, 58, 27, dark);
    for (let i = 0; i < 5; i++) {
      r(20 + i * 41, 71, 34, 30, dark);
      txt('AEIOU'[i], 37 + i * 41, 94, 20, gold);
    }
    return;
  }
  if (id === 'claw') {
    r(8, 10, 224, 100, '#3f315e');
    r(12, 14, 216, 92, '#201d42');
    for (let i = 0; i < 15; i++) dot(22 + 14 * i, 21, 2, i % 2 ? gold : pink);
    r(14, 97, 212, 6, pink);
    r(14, 28, 212, 4, '#867ab6');
    r(104, 26, 32, 10, gold);
    r(118, 34, 4, 13, white);
    for (const [i, col] of [blue, lime, pink, gold, white].entries()) {
      const x = 40 + i * 40,
        y = i === 2 ? 67 : 82;
      for (const d of [-1, 1]) dot(x + d * 11, y - 11, 6, col);
      dot(x, y, 15, col);
      for (const d of [-1, 1]) dot(x + d * 6, y - 1, 2, dark);
      dot(x, y + 4, 2, dark);
    }
    for (const d of [-1, 1]) {
      line(120, 46, 120 + d * 22, 58, white, 4);
      line(120 + d * 22, 58, 120 + d * 17, 74, white, 4);
    }
    dot(120, 46, 5, pink);
    return;
  }
  if (id === 'pollen') {
    r(0, 0, 240, 120, '#152a35');
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const x = 40 + 36 * i + (j % 2) * 18,
          y = 27 + 32 * j;
        for (let t = -18; t <= 18; t += 2) {
          const w = Math.min(16, (19 - Math.abs(t)) * 1.8);
          r(x - w, y + t, 2 * w, 2, '#2a6058');
        }
        if (j !== 1) {
          for (let a = 0; a < 6; a++)
            dot(x + 6 * Math.cos(a * 1.047), y + 6 * Math.sin(a * 1.047), 4, j === 0 ? pink : white);
          dot(x, y, 4, gold);
        }
      }
    line(58, 59, 167, 59, gold, 4);
    for (let i = 0; i < 3; i++) dot(58 + 36 * i, 59, 5, white);
    dot(158, 48, 9, blue);
    dot(174, 48, 9, white);
    dot(166, 59, 13, gold);
    r(158, 49, 4, 21, dark);
    r(168, 47, 4, 24, dark);
    dot(178, 59, 7, dark);
    dot(180, 57, 2, white);
    return;
  }
  if (id === 'icing') {
    dot(120, 60, 59, '#483758');
    dot(120, 60, 54, '#6c5265');
    r(57, 30, 126, 69, '#a54e43');
    r(57, 26, 126, 65, '#ffac93');
    r(57, 26, 47, 65, '#946e84');
    for (let i = 0; i <= 9; i++) {
      dot(57 + 14 * i, 26, 4, white);
      dot(57 + 14 * i, 90, 4, white);
    }
    for (let i = 0; i <= 4; i++) {
      dot(57, 33 + 13 * i, 4, white);
      dot(183, 33 + 13 * i, 4, white);
    }
    for (const [x, y, col] of [
      [79, 47, pink],
      [132, 69, blue],
      [161, 46, pink],
      [82, 70, blue],
    ]) {
      dot(x, y, 10, dark);
      dot(x, y, 8, col);
      dot(x - 2, y - 3, 2, white);
    }
    r(102, 10, 5, 96, dark);
    for (let i = 0; i < 9; i++) r(103, 15 + i * 10, 3, 6, white);
    txt('25%', 212, 68, 15, gold);
    return;
  }
  if (id === 'fox') {
    r(0, 0, 240, 120, '#173543');
    dot(180, 36, 24, white);
    dot(172, 30, 22, '#173543');
    for (let j = 0; j < 9; j++) {
      const x = j * 29,
        y = 65 + (j % 3) * 12;
      for (let i = 0; i < 26; i++) r(x - i, y - 44 + 2 * i, i * 2, 2, dark);
    }
    line(32, 70, 113, 51, gold, 4);
    line(113, 51, 209, 84, gold, 4);
    for (const [x, y] of [
      [32, 70],
      [209, 84],
    ]) {
      dot(x, y, 15, lime);
      dot(x, y, 11, dark);
    }
    dot(113, 51, 38, dark);
    for (const d of [-1, 1])
      for (let i = 0; i < 29; i++) r(113 + 21 * d - i / 2, 24 + i, i, 2, '#fa8246');
    for (let i = 0; i < 34; i++) r(82 + i, 43 + i, 64 - 2 * i, 2, '#ff9457');
    for (const d of [-1, 1]) {
      dot(113 + d * 12, 52, 4, dark);
      dot(113 + d * 10, 63, 5, white);
    }
    dot(113, 69, 5, dark);
    return;
  }
  if (id === 'nacre') {
    r(0, 0, 240, 120, '#16455c');
    for (let i = 0; i < 17; i++) {
      dot(7 + i * 14, 9 + ((i * 43) % 102), 4, blue);
      dot(7 + i * 14, 9 + ((i * 43) % 102), 3, '#16455c');
    }
    for (let j = -1; j <= 1; j++) {
      const x = 120 + 77 * j,
        y = j ? 87 : 96;
      for (let i = -4; i <= 4; i++)
        line(
          x,
          y,
          x + 33 * Math.sin(i * 0.3),
          y - 50 * Math.cos(i * 0.3),
          i % 2 ? '#ce7eaf' : '#995e9c',
          10,
        );
      line(x - 34, y - 5, x, y + 1, white, 6);
      line(x + 34, y - 5, x, y + 1, white, 6);
      dot(x, y - 29, 23, dark);
      dot(x, y - 29, 20, [pink, gold, blue][j + 1]);
      dot(x, y - 29, 13, [gold, blue, pink][j + 1]);
      dot(x - 6, y - 37, 5, white);
    }
    return;
  }
  if (id === 'squall') {
    r(0, 0, 240, 120, '#1c3050');
    dot(189, 24, 19, white);
    dot(181, 20, 18, '#1c3050');
    for (let i = 0; i < 35; i++)
      line((i * 71) % 240, (i * 13) % 98, ((i * 71) % 240) - 3, ((i * 13) % 98) + 6, '#7089b4', 1);
    for (let j = 0; j < 5; j++) r(114 - j, 56 + j * 10, 14 + 2 * j, 10, j % 2 ? pink : white);
    r(110, 54, 22, 4, dark);
    r(114, 43, 14, 11, gold);
    r(110, 39, 22, 4, pink);
    for (const [str, x, y, col] of [
      ['BAY', 52, 27, white],
      ['ICE', 180, 71, blue],
      ['RAY', 75, 86, pink],
    ]) {
      r(x - 24, y - 16, 48, 22, col);
      r(x - 22, y - 14, 44, 18, dark);
      txt(str, x, y, 15, col);
    }
    r(0, 105, 240, 15, '#337197');
    r(0, 102, 240, 3, pink);
    return;
  }
  if (id === 'orbits') {
    for (let i = 0; i < 3; i++) {
      r(66 + i * 18, 6 + i * 18, 108 - 36 * i, 108 - 36 * i, ['#32305a', '#234a65', '#63396c'][i]);
    }
    for (let i = 0; i < 36; i++) {
      const x = 75 + 18 * (i % 6),
        y = 15 + 18 * Math.floor(i / 6),
        sun = [1, 8, 15, 22].includes(i),
        moon = [3, 7, 17, 28, 20].includes(i);
      dot(x, y, 7, sun ? gold : moon ? blue : dark);
      if (moon) dot(x + 2, y - 2, 5, dark);
    }
    line(93, 15, 147, 69, white, 2);
    txt('↻', 36, 76, 42, gold);
    txt('↺', 205, 76, 42, blue);
    return;
  }
  if (id === 'batlight') {
    r(0, 0, 240, 120, '#172241');
    for (let j = 0; j < 12; j++) {
      let n = 8 + 16 * Math.abs(Math.sin(j * 2));
      r(j * 20, 0, 19, n, '#443958');
      r(j * 20, 120 - n, 19, n, '#443958');
    }
    for (let d of [-1, 1]) {
      line(58, 60, 58 + 32 * d, 42, '#a99aff', 14);
      dot(58 + 27 * d, 51, 10, '#a99aff');
      dot(58 + d * 10, 50, 6, pink);
      dot(185 + d * 8, 64, 8, gold);
    }
    dot(58, 61, 14, '#764db4');
    dot(53, 61, 2, white);
    dot(63, 61, 2, white);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 13; j++) {
        let a = j * 0.12 - 0.72;
        dot(69 + (41 + i * 16) * Math.cos(a), 60 + (41 + i * 16) * Math.sin(a), 2, blue);
      }
    return;
  }
  if (id === 'sluice') {
    r(0, 0, 240, 120, '#254462');
    dot(199, 22, 15, gold);
    for (let i = 0; i < 3; i++) {
      const x = i * 80,
        y = 47 + i * 22;
      r(x, y, 80, 120 - y, '#207da0');
      r(x, y, 80, 4, blue);
      r(x, 37, 5, 83, dark);
      if (i === 1) continue;
      r(x + 16, y - 13, 49, 13, i ? pink : gold);
      r(x + 24, y - 24, 23, 12, white);
      r(x + 29, y - 22, 12, 6, dark);
      r(x + 35, y - 31, 6, 9, dark);
    }
    line(116, 27, 116, 51, lime, 4);
    line(106, 40, 116, 51, lime, 4);
    line(126, 40, 116, 51, lime, 4);
    return;
  }
  if (id === 'nightfair') {
    dot(181, 23, 15, gold);
    dot(187, 19, 13, '#362844');
    for (let x = 0; x < 240; x += 24) r(x, 38 + ((x * 5) % 21), 22, 66, '#473351');
    r(0, 55, 240, 65, '#6a4660');
    for (const x of [16, 68, 120, 172, 224]) {
      dot(x, 83, 23, dark);
      r(x - 23, 83, 46, 38, dark);
      r(x - 2, 61, 4, 12, '#845475');
      dot(x, 81, 11, '#7d3f43');
      dot(x, 81, 7, gold);
      r(x - 2, 76, 4, 10, white);
      r(x - 19, 102, 38, 18, '#b16e5f');
      r(x - 21, 100, 42, 5, gold);
    }
    dot(93, 32, 28, dark);
    dot(93, 32, 24, gold);
    dot(93, 32, 20, '#372540');
    line(93, 32, 93, 15, white, 4);
    line(93, 32, 104, 23, pink, 4);
    dot(93, 32, 3, gold);
    return;
  }
  if (id === 'wick') {
    for (const [x, y, col] of [
      [42, 40, gold],
      [177, 37, pink],
      [112, 50, blue],
    ]) {
      for (let i = 0; i < 16; i++) {
        const t = (i * Math.PI) / 8,
          dx = Math.cos(t),
          dy = Math.sin(t),
          k = i % 2 ? 24 : 32;
        line(x + dx * 10, y + dy * 10, x + dx * k, y + dy * k, col, 3);
        dot(x + dx * (k + 6), y + dy * (k + 6), 2, white);
      }
    }
    for (let i = 0; i < 14; i++) {
      const h = ((i * 25) % 21) + 12;
      r(i * 18, 120 - h, 19, h, dark);
      r(i * 18 + 8, 126 - h, 4, 4, gold);
    }
    line(112, 63, 112, 120, white, 3);
    dot(112, 60, 4, pink);
    return;
  }
  if (id === 'dew') {
    r(0, 0, 240, 120, '#1a4b5c');
    for (let i = 0; i < 11; i++) {
      line(i * 24, 0, i * 24, 120, '#265d71', 2);
      line(i * 24, (i * 41) % 97, i * 24 - 12, ((i * 41) % 97) + 28, '#488092', 2);
    }
    for (const [x, y, n] of [
      [108, 44, 27],
      [120, 10, 8],
      [144, 84, 11],
      [52, 21, 9],
      [191, 34, 7],
    ]) {
      dot(x, y, n, blue);
      dot(x, y, n * 0.78, '#227fad');
      dot(x - 2, y - 2, n * 0.6, '#7aeadb');
      dot(x - n * 0.32, y - n * 0.34, Math.ceil(n * 0.22), white);
    }
    for (let i = 0; i < 240; i += 14)
      if (i < 105 || i > 180) {
        r(i, 86, 14, 6, pink);
        line(i, 86, i + 7, 76, pink, 4);
        line(i + 7, 76, i + 14, 86, pink, 4);
      }
    return;
  }
  if (id === 'parcel') {
    for (let i = 0; i < 4; i++) {
      const x = 21 + 52 * i,
        y = i < 2 ? 26 : 48,
        col = ['#9be3b8', '#efa5dc', '#ffd477', '#90cfff'][i];
      r(x, y, 44, 42, dark);
      r(x + 2, y + 3, 40, 36, col);
      r(x + 17, y, 9, 40, white);
      r(x, y + 12, 44, 8, white);
      dot(x + 12, y, 7, col);
      dot(x + 29, y, 7, col);
    }
    r(20, 74, 95, 5, lime);
    r(125, 96, 96, 5, gold);
    txt('A', 69, 98, 18, white);
    txt('B', 173, 30, 18, white);
    return;
  }
  if (id === 'twins') {
    for (let i = 0; i < 2; i++) {
      const x = 3 + 120 * i;
      r(x, 5, 114, 110, '#88cce6');
      dot(x + 89, 25, 12, gold);
      r(x, 81, 114, 34, '#5c946a');
      r(x + 12, 51, 46, 43, '#fff5df');
      for (let n = 0; n < 24; n++) r(x + 35 - n, 28 + n, n * 2, 2, '#c4494d');
      r(x + 22, 70, 14, 24, dark);
      r(x + 42, 63, 10, 10, i ? gold : dark);
      r(x + 81, 67, 8, 33, '#713b45');
      dot(x + 84, 61, 19, '#2b7467');
      if (i) {
        dot(x + 78, 51, 5, pink);
        dot(x + 90, 67, 5, gold);
      }
    }
    return;
  }
  if (id === 'shuttle') {
    r(20, 9, 200, 102, '#267468');
    for (const x of [20, 58, 178, 220]) line(x, 9, x, 111, white, 2);
    for (const y of [9, 60, 111]) line(20, y, 220, y, white, 2);
    for (let y = 5; y < 120; y += 6) r(116, y, 9, 4, dark);
    line(49, 95, 70, 73, gold, 6);
    dot(76, 67, 22, lime);
    dot(76, 67, 18, dark);
    for (let i = -1; i <= 1; i++) {
      line(62, 67 + 7 * i, 90, 67 + 7 * i, white);
      line(76 + 7 * i, 52, 76 + 7 * i, 82, white);
      line(147, 46, 171 + i * 8, 21 + i * 6, white, 5);
    }
    dot(147, 46, 7, gold);
    return;
  }
  if (id === 'puppet') {
    r(0, 0, 240, 120, '#352449');
    for (const [x, col] of [
      [52, '#ff9657'],
      [122, '#8cdb79'],
      [193, '#c1a3fa'],
    ]) {
      for (let k = -1; k <= 1; k++) line(x + 24 * k, 0, x + 24 * k, 74, white, 1);
      line(x - 24, 75, x + 24, 75, col, 6);
      dot(x, 78, 15, col);
      dot(x, 52, 21, col);
      for (const d of [-1, 1]) {
        dot(x + 9 * d, 51, 8, white);
        dot(x + 9 * d, 51, 4, dark);
        r(x + 8 * d - 3, 89, 6, 18, col);
      }
    }
    for (let i = 0; i < 8; i++) dot(15 + i * 30, 0, 21, '#dc495a');
    r(0, 107, 240, 13, '#8b5043');
    r(0, 107, 240, 3, gold);
    return;
  }
  if (id === 'cloudbank') {
    r(0, 0, 240, 120, '#345b82');
    dot(196, 31, 21, gold);
    for (let j = 0; j < 5; j++) {
      const x = 27 + j * 46,
        h = 40 + ((j * 19) % 35);
      r(x - 16, 116 - h, 33, h, dark);
      r(x - 13, 119 - h, 27, h - 7, [blue, white, '#739eff', white, '#d4a3fc'][j]);
      r(x - 9, 122 - h, 6, h - 17, '#ffffff88');
    }
    for (const x of [49, 126]) {
      dot(x, 29, 15, white);
      dot(x + 19, 18, 18, white);
      dot(x + 39, 26, 15, white);
      r(x, 25, 41, 18, white);
      for (let i = 0; i < 3; i++) line(x + 18 * i, 48, x - 5 + 18 * i, 57, blue, 3);
    }
    return;
  }
  if (id === 'loopline') {
    r(0, 0, 240, 120, '#132137');
    for (let x = 20; x <= 220; x += 40)
      for (let y = 20; y <= 100; y += 40) {
        if (x < 220) line(x, y, x + 40, y, '#435a73');
        if (y < 100) line(x, y, x, y + 40, '#435a73');
        dot(x, y, 4, blue);
      }
    let path = [
      [20, 20],
      [140, 20],
      [140, 60],
      [220, 60],
      [220, 100],
      [100, 100],
      [100, 60],
      [20, 60],
      [20, 20],
    ];
    path.slice(1).forEach(([x, y], i) => line(...path[i], x, y, gold, 8));
    for (const [x, y] of [
      [20, 20],
      [140, 60],
      [220, 100],
      [100, 100],
    ]) {
      dot(x, y, 9, white);
      dot(x, y, 5, dark);
    }
    txt('3', 40, 46, 18, white);
    txt('2', 120, 46, 18, white);
    txt('3', 200, 86, 18, white);
    r(48, 9, 44, 22, lime);
    for (let i = 0; i < 3; i++) r(52 + i * 13, 12, 9, 13, dark);
    return;
  }
  if (id === 'sugar') {
    r(0, 0, 240, 120, '#332446');
    for (let i = 0; i < 12; i++) r(i * 20, 0, 20, 6, i % 2 ? pink : white);
    for (let row = 0; row < 4; row++)
      for (let j = 0; j < 10 - row; j++) {
        if (row > 1 && j > 1 && j < 6) continue;
        const x = 12 + j * 24 + row * 12,
          y = 18 + row * 20;
        dot(x, y, 11, [pink, blue, gold, lime][(row + Math.floor(j / 3)) % 4]);
        dot(x - 4, y - 4, 3, white);
      }
    for (let i = 0; i < 6; i++) dot(125 + i * 7, 91 - i * 7, 2, white);
    dot(110, 106, 13, pink);
    dot(106, 101, 3, white);
    return;
  }
  if (id === 'seam') {
    r(0, 0, 240, 120, '#4e3544');
    for (let i = 0; i < 50; i++) {
      const x = (i % 10) * 24,
        y = Math.floor(i / 10) * 24;
      r(x + 1, y + 1, 22, 22, (i * 7) % 5 < 2 ? '#71504a' : '#614654');
      if ([4, 14, 24, 25, 26, 36].includes(i)) r(x, y, 24, 24, dark);
      else if (i % 7 === 0) {
        r(x + 4, y + 10, 16, 6, gold);
        r(x + 7, y + 6, 10, 4, white);
      } else if (i % 6 === 1) {
        dot(x + 12, y + 12, 7, blue);
        dot(x + 9, y + 8, 2, white);
      }
    }
    r(140, 70, 32, 22, gold);
    r(145, 74, 22, 9, dark);
    r(147, 93, 18, 4, pink);
    r(152, 98, 8, 4, white);
    dot(150, 78, 2, lime);
    dot(162, 78, 2, lime);
    return;
  }
  if (id === 'parade') {
    r(0, 0, 240, 120, '#282044');
    for (let j = 0; j < 4; j++) {
      let x = 8 + 57 * j;
      r(x, 21, 52, 75, j % 2 ? lime : '#8268cd');
      r(x + 3, 24, 46, 69, '#473875');
      if (j % 2)
        sprite(
          [' xx xx ', ' xx xx ', '!xxxxx!', 'xxoxoxx', 'xxx!xxx', ' xxxxx ', ' xx xx '],
          x + 5,
          38,
          6,
          pink,
        );
      else {
        dot(x + 22, 56, 14, gold);
        dot(x + 29, 51, 13, '#473875');
        txt('✦', x + 34, 49, 12, white);
      }
    }
    line(15, 107, 222, 107, gold, 3);
    line(214, 101, 222, 107, gold, 3);
    line(214, 113, 222, 107, gold, 3);
    return;
  }
  if (id === 'derby') {
    r(0, 0, 240, 120, '#534a85');
    dot(184, 31, 22, gold);
    for (let i = 0; i < 10; i++) r(i * 25, 42 + ((i * 17) % 32), 24, 90, '#3f3766');
    r(0, 95, 240, 25, dark);
    r(0, 93, 240, 5, white);
    r(51, 59, 119, 25, gold);
    r(75, 39, 58, 22, gold);
    r(86, 44, 36, 16, dark);
    r(104, 44, 5, 16, gold);
    line(65, 59, 65, 35, dark, 6);
    dot(65, 29, 10, white);
    dot(65, 29, 5, dark);
    for (const x of [77, 146]) {
      dot(x, 82, 16, dark);
      dot(x, 82, 8, white);
      dot(x, 82, 4, pink);
    }
    r(161, 62, 12, 7, white);
    r(15, 72, 28, 3, blue);
    r(23, 57, 16, 3, lime);
    return;
  }
  if (id === 'bento') {
    r(0, 0, 240, 120, '#362a40');
    r(33, 8, 174, 104, '#d66e50');
    r(38, 13, 164, 94, '#663239');
    const layout = ['001112', '003322', '443552'];
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 6; x++) {
        const a = 42 + x * 26,
          b = 17 + y * 30,
          v = Number(layout[y][x]);
        r(a, b, 24, 27, [white, lime, gold, pink, blue, '#ffa666'][v]);
        if (v === 0) {
          dot(a + 12, b + 13, 8, white);
          r(a + 8, b + 16, 9, 9, dark);
        } else if (v === 1) dot(a + 12, b + 13, 6, '#468459');
        else line(a + 5, b + 18, a + 17, b + 8, white, 3);
      }
    for (let j = 0; j < 2; j++) line(10 + j * 10, 12, 17 + j * 10, 108, gold, 4);
    return;
  }
  if (id === 'railflip') {
    r(0, 0, 240, 120, '#252453');
    for (let i = 0; i < 10; i++) r(i * 24, 45 + ((i * 23) % 39), 18, 70, '#393874');
    r(0, 6, 240, 4, blue);
    r(0, 110, 240, 4, blue);
    r(152, 10, 9, 19, pink);
    r(152, 79, 9, 31, pink);
    dot(156, 54, 11, gold);
    dot(156, 54, 6, dark);
    r(39, 55, 52, 25, lime);
    r(68, 66, 25, 10, dark);
    r(78, 68, 7, 5, white);
    for (const x of [51, 78]) {
      dot(x, 54, 7, dark);
      dot(x, 54, 4, lime);
    }
    for (let i = 0; i < 4; i++) dot(106 + i * 11, 68 - i * 4, 2, white);
    line(15, 63, 39, 63, lime, 3);
    line(25, 73, 39, 73, white, 3);
    return;
  }
  if (id === 'ferries') {
    r(0, 0, 240, 120, '#12293d');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        let x = 47 + i * 33 + (j % 2) * 16,
          y = 16 + j * 29,
          v = j === 1 && i !== 2 ? blue : i === 2 && j !== 1 ? pink : '#3b6076';
        dot(x, y, 15, dark);
        dot(x, y, 13, v);
        if (v === pink) line(x, y - 6, x, y + 6, dark, 4);
        if (v === blue) line(x - 6, y, x + 6, y, dark, 4);
      }
    line(97, 46, 162, 46, gold, 3);
    txt('A', 97, 40, 13, white);
    txt('A', 162, 40, 13, white);
    for (let x of [17, 222]) r(x, 13, 5, 94, blue);
    return;
  }
  if (id === 'operator') {
    r(0, 0, 240, 120, '#24355b');
    dot(184, 26, 16, gold);
    dot(191, 21, 14, '#24355b');
    for (let j = 0; j < 17; j++) r(95, 24 + j * 2, 66, 2, '#ffcd8422');
    for (let j = 0; j < 5; j++) r(76 - 2 * j, 30 + j * 8, 24 + 4 * j, 8, j % 2 ? pink : white);
    r(77, 19, 22, 12, dark);
    r(82, 21, 12, 8, gold);
    r(72, 16, 32, 4, pink);
    r(0, 70, 240, 50, dark);
    for (let i = 0; i < 6; i++) {
      dot(20 + i * 40, 86, 11, i === 1 || i === 4 ? gold : lime);
      dot(20 + i * 40, 86, 7, dark);
    }
    line(60, 86, 80, 108, pink, 4);
    line(80, 108, 155, 108, pink, 4);
    line(155, 108, 180, 86, pink, 4);
    for (let j = 0; j < 12; j++) r(6 + j * 19, 68 - 7 * (j % 4), 9, 3, blue);
    return;
  }
  if (id === 'freekick') {
    r(0, 46, 240, 80, '#218164');
    for (let y = 48; y < 120; y += 16) r(0, y, 240, 8, '#15705a');
    for (let x = 48; x <= 192; x += 12) r(x, 14, 1, 42, '#ccdcee99');
    for (let y = 14; y < 56; y += 8) r(48, y, 144, 1, '#ccdcee99');
    r(46, 11, 148, 4, white);
    r(46, 12, 4, 46, white);
    r(190, 12, 4, 46, white);
    dot(169, 29, 11, gold);
    dot(169, 29, 7, dark);
    for (const x of [87, 106, 125]) {
      r(x, 62, 5, 18, dark);
      r(x + 8, 62, 5, 18, dark);
      r(x - 1, 45, 15, 21, pink);
      dot(x + 6, 39, 6, gold);
    }
    for (let j = 0; j < 16; j++) {
      const t = j / 15;
      dot(112 + 57 * t + 52 * Math.sin(t * Math.PI), 105 - 76 * t, 2, gold);
    }
    dot(112, 104, 11, white);
    dot(112, 104, 5, dark);
    return;
  }
  if (id === 'tethers') {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) dot(30 + 36 * i, 24 + 36 * j, 3, '#858bc4');
    for (const [band, ink] of [
      [
        [
          [30, 24],
          [138, 24],
          [66, 96],
        ],
        blue,
      ],
      [
        [
          [102, 96],
          [174, 24],
          [210, 96],
        ],
        '#e098ff',
      ],
    ]) {
      for (let i = 0; i < 3; i++) line(...band[i], ...band[(i + 1) % 3], ink, 4);
      for (const p of band) {
        dot(...p, 9, white);
        dot(...p, 6, dark);
      }
    }
    for (const [x, y] of [
      [63, 62],
      [99, 52],
      [161, 86],
    ])
      txt('★', x, y, 22, gold);
    for (let d of [-1, 1]) line(115 - 7, 59 + d * 7, 115 + 7, 59 - d * 7, pink, 5);
    return;
  }
  if (id === 'burrow') {
    r(0, 23, 240, 97, '#573449');
    r(0, 15, 240, 9, lime);
    for (let i = 0; i < 6; i++) {
      r(8 + i * 39, 26, 30, 91, '#7e4744');
      for (let j = 0; j < 4; j++) r(8 + i * 39, 28 + j * 24, 30, 2, '#4f2844');
    }
    for (let j = 0; j < 3; j++) {
      let x = 22 + 40 * j;
      r(x, 26, 26, 26, white);
      dot(x + 6, 32, 3, dark);
      dot(x + 20, 46, 3, dark);
      if (j !== 1) dot(x + 13, 39, 3, dark);
      if (j === 1) {
        dot(x + 20, 32, 3, dark);
        dot(x + 6, 46, 3, dark);
      }
    }
    dot(155, 75, 37, dark);
    dot(155, 94, 14, pink);
    for (let d of [-1, 1]) dot(155 + 14 * d, 74, 5, white);
    r(115, 52, 80, 11, gold);
    r(128, 32, 54, 23, gold);
    dot(155, 44, 10, white);
    for (let j = -14; j <= 14; j++) r(55 + Math.abs(j), 85 + j, 34 - 2 * Math.abs(j), 1, blue);
    return;
  }
  if (id === 'whaleway') {
    r(0, 0, 240, 120, '#194e6a');
    for (let j = 0; j < 55; j++) r((j * 79) % 240, (j * 29) % 120, 11, 2, '#63ddff55');
    for (let j = 0; j < 2; j++) {
      const x = 74 + j * 72,
        y = 42 + j * 45,
        k = 1 - j * 0.3,
        col = j ? pink : blue;
      line(x - 28 * k, y, x - 55 * k, y + 16 * k, col, 10);
      line(x - 28 * k, y, x - 55 * k, y - 16 * k, col, 10);
      for (let i = -35; i <= 35; i++) {
        const a = Math.sqrt(1 - (i / 36) ** 2) * (18 + i / 5);
        r(x + i * k, y - a * k, 2, 2 * a * k, col);
      }
      dot(x + 20 * k, y - 4, 3, dark);
      line(x - 8 * k, y, x + 8 * k, y, white, 3);
    }
    dot(186, 35, 24, lime);
    dot(186, 35, 20, dark);
    line(186, 20, 186, 48, white, 4);
    line(174, 36, 186, 48, white, 4);
    line(198, 36, 186, 48, white, 4);
    return;
  }
  if (id === 'afterglow') {
    r(0, 0, 240, 120, '#1b1e3b');
    for (let x = 8; x < 240; x += 14) for (let y = 8; y < 120; y += 14) dot(x, y, 1, '#696a93');
    for (const [points, col] of [
      [
        [
          [24, 92],
          [76, 23],
          [118, 77],
          [157, 36],
          [215, 90],
        ],
        '#88ffde',
      ],
      [
        [
          [24, 92],
          [70, 37],
          [110, 81],
          [162, 56],
        ],
        gold,
      ],
    ]) {
      for (let i = 1; i < points.length; i++) {
        line(...points[i - 1], ...points[i], col + '44', 12);
        line(...points[i - 1], ...points[i], col, 4);
      }
      dot(...points.at(-1), 6, white);
    }
    dot(24, 92, 9, blue);
    dot(24, 92, 5, dark);
    line(162, 56, 192, 16, white, 10);
    line(192, 16, 196, 10, pink, 10);
    return;
  }
  if (id === 'poise') {
    line(123, 0, 123, 27, white);
    line(61, 21, 179, 33, gold, 5);
    dot(123, 27, 6, white);
    for (let j = 0; j < 2; j++) {
      const x = 61 + 118 * j,
        y = 21 + 12 * j;
      line(x, y, x, y + 36, white);
      line(x - 38, y + 40, x + 38, y + 32, blue, 4);
      dot(x, y + 36, 4, white);
      for (let d of [-1, 1]) {
        line(x + 34 * d, y + 36 - d * 4, x + 34 * d, y + 62 - d * 4, white);
        dot(x + 34 * d, y + 62 - d * 4, d < 0 ? 10 : 15, [pink, blue, lime, gold][2 * j + (d + 1) / 2]);
      }
    }
    return;
  }
  if (id === 'roots') {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) r(1 + 30 * i, 1 + 30 * j, 28, 28, (i + j) % 2 ? '#3b344b' : '#3f3a55');
    for (const [x, y, dx, dy, col] of [
      [45, 105, 30, -30, '#92ffc6'],
      [195, 15, -30, 30, pink],
    ]) {
      line(x, y, x + dx, y + dy, col, 7);
      line(x + dx, y + dy, x + dx, y + 2 * dy, col, 7);
      line(x + dx, y + 2 * dy, x + 2 * dx, y + 3 * dy, col, 7);
      dot(x + 2 * dx, y + 3 * dy, 12, col);
      dot(x, y, 9, col);
    }
    for (const [x, y] of [
      [45, 45],
      [195, 75],
      [105, 75],
      [135, 45],
    ]) {
      dot(x, y, 10, gold);
      txt('3', x, y + 5, 14, dark);
    }
    return;
  }
  if (id === 'skates') {
    r(0, 0, 240, 120, '#202348');
    for (let i = 0; i < 9; i++) r(i * 30, 0, 2, 120, '#343869');
    for (let i = 0; i < 5; i++) r(0, i * 30, 240, 2, '#343869');
    for (let i = 0; i < 4; i++) {
      r(i * 30 + 2, 2, 28, 26, '#734da5');
      r(212 - i * 30, 92, 28, 26, '#734da5');
    }
    for (const [x, y, col] of [
      [36, 75, pink],
      [95, 75, pink],
      [154, 45, '#69fff3'],
    ]) {
      r(x - 31, y, 14, 3, col);
      r(x - 28, y - 7, 10, 3, col);
      dot(x, y - 3, 16, col);
      r(x - 12, y - 9, 25, 12, dark);
      r(x - 3, y - 6, 4, 6, white);
      r(x + 6, y - 6, 4, 6, white);
      r(x - 12, y + 10, 28, 5, col);
      dot(x - 8, y + 18, 4, col);
      dot(x + 12, y + 18, 4, col);
    }
    dot(211, 45, 15, gold);
    txt('1', 211, 52, 21, dark);
    return;
  }
  if (id === 'strata') {
    dot(171, 34, 21, gold);
    for (let i = 0; i < 24; i++) {
      const h = 10 + Math.floor(12 * Math.sin(i * 0.32)) + (i > 12 ? 30 : 0);
      for (const [j, col] of ['#89e8be', '#ffd47b', '#ff876b', '#b6a4e2', '#84a1bc'].entries()) {
        const y = 22 + h + j * 15;
        r(i * 10, y, 10, 16, col);
        r(i * 10 + 2, y + 5 + ((j + i) % 5), 4, 2, '#19193355');
      }
    }
    r(0, 112, 240, 8, '#84a1bc');
    for (let i = 0; i < 6; i++) r(120 + 10 * i, 77, 10, 35, '#68c8ff');
    for (let i = 0; i < 4; i++) r(125 + i * 12, 82 + i * 5, 9, 2, white);
    return;
  }
  if (id === 'boomerang') {
    r(0, 0, 240, 120, '#174767');
    for (let i = 0; i < 28; i++)
      line((i * 41) % 240, (i * 33) % 120, ((i * 41) % 240) + 10, ((i * 33) % 120) - 2, '#287592');
    for (let i = 0; i < 45; i++) {
      const t = i * 0.135;
      dot(
        120 + 93 * Math.sin(t),
        63 + 44 * Math.cos(t),
        2,
        ['#8bffd9', '#d4a0ff', '#ffac78'][Math.floor(i / 15)],
      );
    }
    for (const [x, y] of [
      [29, 57],
      [194, 90],
      [84, 22],
    ]) {
      dot(x, y, 13, gold);
      dot(x, y, 9, '#174767');
    }
    line(86, 77, 134, 42, dark, 19);
    line(134, 42, 156, 82, dark, 19);
    line(86, 77, 134, 42, gold, 13);
    line(134, 42, 156, 82, gold, 13);
    dot(134, 42, 7, gold);
    dot(86, 77, 7, white);
    dot(156, 82, 7, white);
    return;
  }
  if (id === 'saucer') {
    for (const k of [-1, 1]) {
      line(115, 50, 116 + k * 31, 14, lime, 4);
      dot(116 + k * 31, 14, 6, gold);
    }
    dot(115, 57, 41, lime);
    for (const x of [96, 115, 134]) {
      dot(x, 49, 9, white);
      dot(x + 2, 49, 6, dark);
    }
    for (let j = -12; j <= 12; j++) dot(115 + j, 71 - (j * j) / 21, 2, dark);
    r(50, 80, 130, 13, '#a686ff');
    r(65, 93, 100, 9, '#877deb');
    for (let i = 0; i < 5; i++) dot(65 + i * 25, 86, 4, gold);
    dot(36, 49, 18, '#c6a8ff');
    dot(43, 45, 15, '#302653');
    for (let i = 0; i < 8; i++)
      line(
        202,
        45,
        202 + 21 * Math.cos((i * Math.PI) / 4),
        45 + 21 * Math.sin((i * Math.PI) / 4),
        pink,
        5,
      );
    dot(202, 45, 13, gold);
    return;
  }
  if (id === 'harp') {
    line(42, 17, 204, 17, '#905440', 12);
    line(27, 93, 215, 93, '#905440', 13);
    for (let i = 0; i < 5; i++) {
      const x = 50 + 35 * i;
      dot(x, 17, 8, gold);
      for (let j = 0; j < 72; j++) {
        const v = (k) => x + Math.sin((k * Math.PI) / 72) * Math.sin((k * Math.PI) / 18 + i) * 9;
        line(v(j), j + 21, v(j + 1), j + 22, [pink, gold, '#86ffcf', blue, white][i], 3);
      }
      dot(x, 93, 11, gold);
      dot(x, 93, 8, '#493355');
      line(x, 93, x + i * 3 - 6, 87, white, 3);
    }
    return;
  }
  if (id === 'atlasair') {
    for (let i = 0; i < 5; i++)
      r(0, i * 24, 240, 24, ['#252e57', '#383f70', '#4c426b', '#775373', '#a86674'][i]);
    for (const x of [36, 154, 207]) {
      const y = (x % 61) + 24;
      line(x - 21, y, x + 15, y, white, 3);
      line(x + 9, y - 6, x + 15, y, white, 3);
      line(x + 9, y + 6, x + 15, y, white, 3);
    }
    for (const k of [-1, 1]) line(92 + k * 27, 54, 92 + k * 10, 96, white, 3);
    dot(92, 43, 35, white);
    dot(92, 43, 32, pink);
    for (let j = -31; j <= 31; j++) {
      const w = 15 * Math.sqrt(1 - (j * j) / 1024);
      r(92 - w, 43 + j, 2 * w, 1, gold);
    }
    r(80, 88, 24, 16, '#d88955');
    r(78, 88, 28, 4, white);
    r(166, 61, 38, 24, gold);
    for (const k of [-1, 1]) line(185, 76, 185 + 18 * k, 62, dark, 2);
    return;
  }
  if (id === 'vaulting') {
    dot(183, 41, 29, '#ffae70');
    r(0, 96, 240, 24, '#693b65');
    r(0, 100, 240, 3, white);
    r(138, 27, 4, 71, blue);
    r(117, 34, 47, 4, gold);
    r(172, 87, 58, 11, lime);
    for (let i = 0; i < 64; i++) dot(99 - i * 0.58, 96 - i, 2, white);
    line(83, 27, 105, 16, pink, 10);
    dot(114, 15, 7, white);
    line(85, 27, 71, 18, blue, 6);
    line(71, 18, 62, 29, blue, 6);
    line(102, 18, 116, 26, white, 5);
    line(83, 27, 70, 33, lime, 6);
    return;
  }
  if (id === 'ribbon') {
    r(8, 12, 224, 98, dark);
    r(14, 17, 212, 88, white);
    for (let i = 0; i < 9; i++) {
      dot(20, 23 + i * 9, 2, dark);
      dot(220, 23 + i * 9, 2, dark);
    }
    for (const [i, w] of ['STAR', 'ARTS'].entries())
      w.split('').forEach((ch, j) => {
        const x = 45 + 30 * (j + 2 * i),
          y = 31 + 30 * i;
        r(x - 14, y, 28, 28, (i ? j < 2 : j >= 2) ? pink : gold);
        txt(ch, x, y + 23, 24, dark);
      });
    return;
  }
  if (id === 'tidemail') {
    r(66, 5, 112, 110, white);
    r(72, 10, 100, 100, dark);
    for (let j = 0; j < 8; j++) {
      dot(66, 11 + j * 14, 3, dark);
      dot(178, 11 + j * 14, 3, dark);
    }
    sprite(
      ['  xxxx  ', ' x    x ', ' x.xx.x ', ' xoxxox ', '  xxxx  ', 'xxx  xxx', 'x xxxx x', ' x xx x '],
      82,
      20,
      10,
      pink,
    );
    for (let j = 0; j < 3; j++) {
      txt([4, 6, 2][j], 42, 40 + 26 * j, 18, white);
      line(163, 74 + j * 8, 220, 64 + j * 8, blue, 3);
    }
    return;
  }
  if (id === 'quartet') {
    r(20, 4, 200, 112, dark);
    [pink, gold, lime, blue].forEach((col, i) => {
      const x = 27 + i * 48;
      r(x, 9, 44, 101, col + '22');
      r(x, 94, 44, 15, col);
      for (const j of [0, 1]) {
        const y = 9 + ((i * 19 + j * 32) % 73);
        r(x + 5, y, 34, 8, col);
        r(x + 5, y, 34, 2, white);
      }
    });
    r(24, 86, 192, 3, white);
    return;
  }
  if (id === 'showfloor') {
    r(0, 92, 240, 28, dark);
    [blue, pink, gold, lime].forEach((col, j) => {
      const x = 15 + 54 * j;
      r(x, 34, 48, 70, dark);
      r(x + 3, 37, 42, 64, col);
      r(x + 6, 46, 36, 27, dark);
      r(x + 10, 50, 28, 18, col + '66');
      r(x + 5, 77, 38, 6, dark);
      dot(x + 12, 74, 3, pink);
      dot(x + 35, 77, 2, white);
      r(x + 18, 87, 12, 10, dark);
    });
    r(61, 2, 118, 29, dark);
    txt('★ 200 ★', 120, 25, 24, gold);
    return;
  }
  if (id === 'almanac') {
    for (let j = 0; j < 10; j++) {
      const x = 9 + j * 25,
        y = 88 + ((j * 7) % 19);
      r(x, y, 3, 34, dark);
      dot(x, y, 9, [lime, gold, pink][j % 3]);
      dot(x, y, 3, white);
    }
    for (let dir of [-1, 1]) {
      dot(120 + dir * 25, 62, 21, gold);
      dot(120 + dir * 30, 35, 28, pink);
      dot(120 + dir * 38, 31, 14, dark);
      dot(120 + dir * 38, 31, 7, blue);
      dot(120 + dir * 24, 64, 7, dark);
      line(120, 36, 120 + dir * 11, 13, white, 2);
    }
    r(116, 29, 9, 42, dark);
    dot(120, 30, 7, dark);
    return;
  }
  if (id === 'crosskeep') {
    r(7, 8, 226, 104, dark);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) r(12 + i * 44, 12 + j * 33, 40, 30, '#302f52');
    line(31, 60, 208, 60, pink, 5);
    for (let x of [31, 208]) {
      dot(x, 60, 16, pink);
      dot(x, 60, 9, dark);
      r(x < 100 ? x : x - 26, 56, 26, 8, gold);
    }
    r(106, 46, 28, 28, lime);
    r(102, 55, 36, 8, dark);
    dot(115, 59, 2, white);
    dot(125, 59, 2, white);
    for (let d of [-1, 1]) line(120, 86, 120 + 7 * d, 94, blue, 4);
    line(120, 86, 120, 106, blue, 4);
    return;
  }
  if (id === 'teeter') {
    r(0, 0, 240, 120, dark);
    for (let i = 0; i < 10; i++) dot(i * 26, 0, 22, i % 2 ? pink : gold);
    line(36, 81, 204, 102, white, 6);
    line(103, 117, 120, 92, gold, 7);
    line(120, 92, 137, 117, gold, 7);
    for (let i = 0; i < 15; i++) dot(35 + i * 6, 74 - 41 * Math.sin((i * Math.PI) / 14), 2, blue);
    txt('★', 75, 42, 24, gold);
    for (const [x, y, col] of [
      [110, 54, pink],
      [186, 81, blue],
    ]) {
      dot(x, y, 10, col);
      dot(x, y - 14, 8, white);
      r(x - 11, y - 24, 22, 5, col);
      r(x - 6, y - 30, 12, 7, col);
    }
    return;
  }
  if (id === 'quarry') {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4 - j; i++) {
        const x = 60 + 40 * i + j * 20,
          y = 19 + j * 27,
          c = j === 3 ? gold : [blue, pink, lime, color][(i + j * 2) % 4];
        for (let h = -16; h <= 16; h += 2) {
          let dx = 18 - Math.abs(h);
          r(x - dx - 2, y + h, dx * 2 + 4, 4, dark);
          r(x - dx, y + h, dx * 2, 2, c);
          r(x, y + h, dx, 2, h < 0 ? '#ffffff70' : '#12122c44');
        }
        line(x - 10, y - 2, x - 3, y - 9, white, 3);
      }
    line(211, 0, 211, 59, gold, 5);
    dot(199, 59, 14, gold);
    dot(199, 58, 9, dark);
    r(184, 41, 24, 16, '#302641');
    line(186, 60, 186, 51, gold, 4);
    return;
  }
  if (id === 'hitch') {
    r(0, 10, 240, 100, '#334254');
    for (let i = 4; i < 240; i += 19) {
      r(i, 12, 9, 4, white);
      r(i, 104, 9, 4, white);
    }
    r(9, 30, 81, 59, lime);
    r(13, 34, 81, 51, '#334254');
    dot(47, 60, 17, lime);
    dot(47, 60, 12, dark);
    r(82, 56, 81, 9, dark);
    r(66, 35, 73, 51, dark);
    r(70, 39, 65, 43, gold);
    for (let x = 92; x < 131; x += 9) r(x, 42, 4, 36, '#ba773d');
    for (let y of [33, 78]) r(74, y, 14, 10, dark);
    dot(82, 60, 9, dark);
    dot(82, 60, 5, white);
    line(151, 60, 198, 36, dark, 36);
    line(151, 60, 198, 36, blue, 28);
    line(177, 37, 186, 56, dark, 10);
    dot(150, 60, 5, white);
    return;
  }
  if (id === 'toast') {
    dot(120, 88, 72, gold);
    dot(120, 88, 68, '#693056');
    for (let j = 0; j < 4; j++) {
      const x = 39 + 54 * j,
        y = j === 0 || j === 3 ? 71 : 28,
        c = [blue, white, lime, pink][j];
      dot(x, y, 22, c);
      r(x - 22, y, 44, 19, c);
      for (let k = -1; k <= 1; k++) dot(x + k * 15, y + 18, 7, c);
      for (let k of [-1, 1]) r(x + k * 9 - 3, y - 4, 6, 10, dark);
      dot(x, y + 8, 3, dark);
    }
    for (const x of [100, 120, 140]) {
      const y = x === 120 ? 74 : 83;
      r(x - 4, y, 8, 29, white);
      dot(x, y - 7, 6, gold);
      dot(x, y - 6, 3, white);
    }
    return;
  }
  if (id === 'swell') {
    r(0, 0, 240, 120, '#f48c80');
    dot(191, 43, 32, white);
    for (let x = 0; x < 240; x += 3) {
      let y = 26 + 52 / (1 + Math.exp(-(x - 80) / 17)) + Math.sin(x / 7) * 2;
      r(x, y, 3, 102, white);
      r(x, y + 7, 3, 100, blue);
      r(x, y + 15, 3, 90, '#197a9e');
      r(x, y + 26, 3, 80, '#1b588a');
    }
    for (let i = 0; i < 8; i++)
      dot(81 + Math.cos(i * 0.45 - 1.9) * 39, 60 + Math.sin(i * 0.45 - 1.9) * 31, 9, white);
    line(103, 82, 156, 63, gold, 7);
    line(114, 77, 122, 57, dark, 6);
    line(122, 57, 137, 69, dark, 6);
    line(122, 57, 111, 44, pink, 11);
    line(96, 55, 136, 39, dark, 4);
    dot(109, 34, 9, dark);
    return;
  }
  if (id === 'understudy') {
    r(0, 0, 240, 120, dark);
    for (let i = 0; i < 13; i++) dot(i * 20, 0, 17, i % 2 ? '#913756' : '#66233d');
    for (let j = 0; j < 4; j++) {
      const x = 40 + 53 * j,
        t = [gold, pink, blue, '#bcb5ff'][j];
      if (j === 2) for (let d of [-1, 1]) line(x + 14 * d, 63, x + 20 * d, 43, t, 9);
      dot(x, 65, 22, t);
      if (!j) {
        r(x - 16, 39, 32, 12, gold);
        for (let k = -1; k <= 1; k++) dot(x + k * 14, 36, 5, white);
      }
      if (j === 1) r(x - 24, 54, 48, 14, dark);
      if (j === 3) dot(x + 10, 58, 16, dark);
      for (const d of [-1, 1]) {
        if (j === 3 && d === 1) continue;
        dot(x + 10 * d, 60, 5, white);
        dot(x + 10 * d, 60, 3, dark);
      }
    }
    for (let i = 0; i < 11; i++) dot(i * 23 + 5, 108, 3, gold);
    return;
  }
  if (id === 'roost') {
    for (let i = 0; i < 3; i++) {
      let x = 48 + i * 72,
        y = 82 - [0, 2, 1][i] * 16,
        t = i === 1 ? gold : blue,
        a = i === 2 ? -1 : 1;
      for (let j = 0; j <= [0, 2, 1][i]; j++) {
        r(x - 30, 89 - 16 * j, 60, 16, dark);
        r(x - 27, 92 - 16 * j, 54, 10, t);
      }
      dot(x, y - 11, 26, dark);
      dot(x, y - 11, 22, t);
      line(x + 20 * a, y - 13, x + 34 * a, y - 10, pink, 8);
      dot(x + 10 * a, y - 17, 7, white);
      dot(x + 11 * a, y - 17, 4, dark);
      line(x - 6 * a, y - 31, x - 19 * a, y - 40, t, 6);
    }
    return;
  }
  if (id === 'decant') {
    for (let i = 0; i < 4; i++) {
      const x = 15 + i * 55;
      r(x, 30, 43, 78, white);
      r(x - 3, 27, 49, 5, white);
      r(x + 4, 30, 35, 73, dark);
      for (let j = 0; j < 4 - (i % 2); j++) {
        r(x + 5, 85 - j * 17, 33, 16, [gold, pink, lime, blue][[0, 2, 1, 3][(j + i) % 4]]);
        dot(x + 15 + j * 4, 92 - j * 17, 2, white);
      }
      r(x + 8, 32, 4, 66, '#ffffff66');
    }
    line(47, 14, 196, 14, white, 3);
    line(185, 7, 196, 14, white, 3);
    line(185, 21, 196, 14, white, 3);
    return;
  }
  if (id === 'nestfall') {
    for (const [x, y, w, col] of [
      [17, 93, 104, pink],
      [142, 93, 72, gold],
      [58, 71, 122, blue],
      [48, 49, 75, gold],
      [160, 49, 57, pink],
    ]) {
      r(x, y, w, 21, dark);
      r(x + 3, y + 2, w - 6, 15, col);
      dot(x + 8, y + 8, 2, dark);
      dot(x + w - 9, y + 8, 2, dark);
    }
    for (const x of [88, 180]) {
      dot(x, 31, 16, white);
      dot(x, 22, 12, white);
      dot(x - 5, 30, 2, dark);
      dot(x + 5, 30, 2, dark);
      r(x - 3, 36, 6, 3, gold);
    }
    return;
  }
  if (id === 'vanishing') {
    r(22, 13, 196, 99, dark);
    r(19, 10, 196, 98, white);
    for (let j = 0; j < 4; j++) r(19, 31 + j * 22, 196, 1, '#8495ba');
    r(37, 11, 2, 97, pink);
    txt('BREADTH', 117, 52, 29, dark);
    line(157, 44, 183, 44, pink, 5);
    for (let j = 0; j < 4; j++) {
      r(55 + j * 35, 67, 30, 30, dark);
      txt('BATH'[j], 70 + j * 35, 90, 22, gold);
    }
    line(171, 48, 201, 18, pink, 21);
    line(171, 48, 181, 38, blue, 21);
    return;
  }
  if (id === 'highwire') {
    dot(174, 48, 32, gold);
    for (let i = 0; i < 10; i++) {
      const x = i * 25,
        y = 66 + ((i * 17) % 34);
      r(x, y, 23, 55, dark);
      r(x + 5, y + 6, 4, 7, white);
      r(x + 14, y + 6, 4, 7, pink);
    }
    line(119, 78, 119, 120, white, 3);
    line(108, 36, 119, 82, dark, 9);
    line(109, 34, 113, 57, blue, 12);
    dot(106, 24, 10, dark);
    line(53, 57, 174, 32, dark, 6);
    line(53, 56, 174, 31, white, 3);
    dot(52, 56, 5, gold);
    dot(175, 31, 5, gold);
    return;
  }
  if (id === 'tandem') {
    for (let i = 0; i < 6; i++) r(0, i * 22, 240, 22, '#0d2d493a');
    line(81, 34, 157, 79, lime, 4);
    for (const [x, y, d, col] of [
      [81, 34, 1, blue],
      [157, 79, -1, gold],
    ]) {
      line(x, y, x - 35 * d, y, dark, 20);
      line(x - 18 * d, y - 10, x - 37 * d, y - 10, col, 8);
      for (const j of [-1, 1]) line(x - 36 * d, y, x - 57 * d, y + j * 9, col, 8);
      dot(x, y, 21, col);
      dot(x + 3 * d, y, 16, dark);
      dot(x + 8 * d, y - 5, 5, white);
    }
    r(29, 84, 47, 27, dark);
    r(32, 87, 41, 21, gold);
    r(32, 94, 41, 5, dark);
    r(48, 93, 10, 10, white);
    return;
  }
  if (id === 'snowroll') {
    r(0, 80, 240, 40, '#648bbb');
    for (let i = 0; i < 5; i++) {
      const x = 16 + 48 * i;
      r(x - 3, 61, 6, 24, dark);
      for (let j = 0; j < 3; j++) {
        r(x - 16 + 4 * j, 50 - 12 * j, 32 - 8 * j, 13, j === 2 ? white : '#318278');
      }
    }
    r(112, 88, 80, 28, blue);
    for (let i = 0; i < 5; i++) r(120 + 14 * i, 96 + (i % 2) * 8, 9, 3, white);
    dot(78, 63, 34, dark);
    dot(78, 62, 31, white);
    dot(90, 51, 6, blue);
    txt('3', 76, 65, 24, dark);
    r(205, 23, 4, 68, gold);
    r(209, 23, 26, 18, pink);
    return;
  }
  if (id === 'wipers') {
    for (let i = 0; i < 60; i++) {
      const x = (i * 79) % 240,
        y = (i * 47) % 120;
      line(x, y, x - 5, y + 11, '#6398a9', 2);
    }
    for (const d of [-1, 1]) {
      line(120 + d * 35, 120, 120 + d * 84, 15, dark, 13);
      line(120 + d * 35, 120, 120 + d * 84, 15, pink, 4);
      dot(120 + d * 33, 86, 14, lime);
      dot(120 + d * 21, 39, 18, lime);
      dot(120 + d * 21, 39, 12, white);
      dot(120 + d * 21, 39, 6, dark);
    }
    dot(120, 66, 31, lime);
    line(107, 72, 120, 78, dark, 4);
    line(133, 72, 120, 78, dark, 4);
    return;
  }
  if (id === 'belfry') {
    r(0, 12, 240, 7, gold);
    for (let i = 0; i < 4; i++) {
      const x = i * 57 + 34,
        y = 44 + (i % 2) * 28,
        col = [pink, blue, lime, gold][i];
      r(x - 2, 17, 4, y - 15, white);
      dot(x, y + 26, 7, gold);
      dot(x, y, 18, col);
      r(x - 18, y, 36, 18, col);
      r(x - 22, y + 15, 44, 8, col);
      r(x - 11, y - 6, 5, 10, white);
    }
    return;
  }
  if (id === 'mush') {
    r(0, 87, 240, 33, '#a8daed');
    for (let i = 0; i < 2; i++) {
      const x = 65 + 110 * i,
        y = 59,
        coat = i ? '#be734e' : '#657591';
      for (const d of [-1, 1]) {
        r(x + d * 27 - 10, y - 42, 20, 41, coat);
        r(x + d * 27 - 5, y - 35, 10, 16, pink);
      }
      dot(x, y, 39, coat);
      for (const d of [-1, 1]) {
        dot(x + 15 * d, y + 8, 20, white);
        dot(x + 15 * d, y, 6, dark);
      }
      dot(x, y + 10, 9, dark);
      r(x - 28, y + 33, 56, 10, i ? lime : blue);
      dot(x, y + 42, 7, gold);
    }
    return;
  }
  if (id === 'darkroom') {
    r(31, 23, 178, 84, dark);
    r(49, 13, 39, 14, pink);
    r(35, 34, 170, 7, gold);
    dot(124, 66, 38, white);
    dot(124, 66, 33, dark);
    dot(124, 66, 24, '#3f437b');
    dot(133, 55, 9, blue);
    dot(182, 53, 5, pink);
    for (let j = 0; j < 4; j++) r(41 + j * 8, 61, 4, 35, '#504564');
    return;
  }
  if (id === 'hoopjet') {
    r(7, 6, 226, 108, dark);
    r(14, 13, 212, 94, '#195373');
    for (let i = 1; i <= 17; i++)
      dot(19 + ((i * 97) % 200), 18 + ((i * 41) % 80), 2 + (i % 4), '#4d9dbc');
    for (let x of [60, 173]) {
      r(x - 4, 65, 8, 40, white);
      dot(x, 65, 4, white);
    }
    for (let i = 0; i < 112; i++) {
      const a = (i * Math.PI) / 56;
      dot(97 + 42 * Math.cos(a), 44 + 14 * Math.sin(a), 4, gold);
      dot(174 + 30 * Math.cos(a), 92 + 10 * Math.sin(a), 3, lime);
    }
    dot(186, 36, 13, pink);
    return;
  }
  if (id === 'tribute') {
    for (let i = 0; i < 7; i++) {
      const x = 17 + i * 34,
        y = 88 + 8 * (i % 2);
      dot(x, y, 16, gold);
      txt(i + 1, x, y + 6, 17, dark);
    }
    dot(119, 51, 39, lime);
    for (let d of [-1, 1]) {
      line(119 + d * 28, 55, 119 + d * 57, 25, lime, 14);
      dot(119 + d * 17, 48, 10, white);
      dot(119 + d * 16, 48, 5, dark);
      line(119 + d * 6, 39, 119 + d * 25, 33, dark, 4);
    }
    r(88, 19, 62, 10, pink);
    dot(119, 22, 7, gold);
    r(110, 66, 18, 4, dark);
    return;
  }
  if (id === 'icingwheel') {
    dot(120, 60, 58, white);
    dot(120, 60, 53, '#743943');
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      for (let j = 0; j < 2; j++) {
        const x = 120 + (42 - 18 * j) * Math.cos(a),
          y = 60 + (42 - 18 * j) * Math.sin(a);
        dot(x, y, 7 - j * 3, [gold, pink, blue][(i + j) % 3]);
        dot(x - 1, y - 3, 2, white);
      }
    }
    dot(120, 60, 12, pink);
    dot(117, 57, 4, white);
    return;
  }
  if (id === 'daylight') {
    r(0, 80, 240, 40, '#385c45');
    dot(201, 27, 17, gold);
    line(80, 92, 23, 108, dark, 10);
    r(75, 52, 10, 41, '#804736');
    dot(80, 41, 30, '#287144');
    dot(72, 34, 23, lime);
    for (let i = 0; i < 3; i++) {
      let x = 125 + i * 36,
        y = 80 + (i % 2) * 13;
      r(x - 2, y, 4, 20, lime);
      for (let j = 0; j < 6; j++)
        dot(x + Math.cos((j * Math.PI) / 3) * 10, y + Math.sin((j * Math.PI) / 3) * 10, 6, pink);
      dot(x, y, 6, gold);
    }
    return;
  }
  if (id === 'pogo') {
    dot(190, 33, 23, gold);
    for (let j = 0; j < 5; j++) {
      const x = 48 * j,
        y = 78 + ((j * 17) % 26);
      r(x, y, 43, 50, dark);
      r(x, y, 43, 5, blue);
      r(x + 7, y + 12, 9, 7, gold);
    }
    r(103, 40, 6, 36, dark);
    r(96, 68, 20, 4, lime);
    r(88, 31, 13, 26, pink);
    line(95, 51, 84, 61, dark, 6);
    line(84, 61, 100, 69, dark, 6);
    dot(94, 25, 13, dark);
    dot(94, 24, 10, gold);
    r(93, 21, 13, 6, dark);
    txt('★', 152, 64, 23, white);
    return;
  }
  if (id === 'crossgrain') {
    for (let i = 0; i < 15; i++) {
      const x = 26 + (i % 5) * 38,
        y = 5 + Math.floor(i / 5) * 37;
      r(x, y, 35, 34, [3, 8].includes(i) ? pink : [5, 6].includes(i) ? blue : '#d99255');
      txt(1 + ((i * 5) % 6), x + 18, y + 24, 20, dark);
    }
    dot(132, 50, 6, gold);
    line(129, 50, 135, 50, dark, 2);
    return;
  }
  if (id === 'northend') {
    dot(200, 34, 19, white);
    r(0, 95, 240, 25, dark);
    for (let i = 0; i < 3; i++) {
      const x = 10 + i * 75;
      r(x, 49, 71, 45, dark);
      for (let j = 0; j < 4; j++) r(x + 5 + j * 16, 56, 12, 19, j === 1 ? pink : gold);
      r(x + 3, 81, 65, 5, blue);
    }
    r(14, 14, 105, 27, dark);
    txt('NORTH END', 66, 33, 16, white);
    return;
  }
  if (id === 'clothpull') {
    r(4, 12, 232, 94, '#804328');
    r(88, 12, 148, 94, '#377898');
    for (let x = 88; x < 236; x += 22) r(x, 12, 7, 94, '#68a0bb');
    for (let y = 12; y < 106; y += 22) r(88, y, 148, 6, '#88b1c777');
    for (let x of [66, 162]) {
      dot(x, 59, 37, dark);
      dot(x, 59, 33, white);
      dot(x, 59, 28, blue);
      dot(x, 59, 24, white);
    }
    dot(83, 59, 9, dark);
    dot(66, 59, 20, dark);
    dot(66, 59, 16, '#9e5837');
    for (let j = 0; j < 3; j++) dot(151 + 11 * j, 55 + (j % 2) * 11, 9, pink);
    return;
  }
  if (id === 'brickbond') {
    r(19, 13, 202, 94, dark);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        let a = Math.max(24, 24 + x * 64 - (y % 2) * 32),
          b = Math.min(216, 24 + x * 64 + 64 - (y % 2) * 32);
        if (a < b) {
          r(a, 18 + y * 22, b - a - 4, 18, y === 2 ? gold : pink);
          r(a, 18 + y * 22, b - a - 4, 3, white);
        }
      }
    }
    line(172, 9, 147, 53, blue, 9);
    line(153, 8, 190, 27, white, 10);
    return;
  }
  if (id === 'opera') {
    for (const [x, y, size, col] of [
      [65, 60, 39, blue],
      [120, 39, 27, gold],
      [152, 79, 24, lime],
      [200, 38, 15, pink],
      [26, 22, 11, lime],
    ]) {
      dot(x, y, size, col);
      dot(x, y, size - 4, dark);
      dot(x - size * 0.42, y - size * 0.5, 3, white);
    }
    line(65, 44, 65, 73, white, 4);
    line(65, 44, 80, 49, white, 4);
    dot(59, 73, 7, white);
    return;
  }
  if (id === 'jackal') {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) r(15 + 54 * i, 10 + j * 53, 49, 49, i % 3 ? dark : blue);
    dot(120, 60, 51, dark);
    for (let d of [-1, 1]) {
      line(120 + d * 31, 59, 120 + d * 29, 24, gold, 12);
      line(120 + d * 29, 24, 120 + d * 10, 51, gold, 12);
      line(120 + d * 31, 59, 120, 92, gold, 17);
      dot(120 + d * 15, 60, 5, lime);
    }
    dot(120, 91, 6, white);
    return;
  }
  if (id === 'fieldglass') {
    r(25, 24, 190, 77, dark);
    dot(148, 46, 18, gold);
    r(31, 66, 178, 31, lime);
    for (const x of [75, 138]) {
      dot(x, 69, 16, x === 75 ? pink : white);
      for (let d of [-1, 1]) {
        line(x + 8 * d, 62, x + 13 * d, x === 75 ? 48 : 39, x === 75 ? pink : white, 7);
        dot(x + 6 * d, 67, 3, dark);
      }
    }
    for (const x of [45, 186]) r(x, 33, 4, 58, white);
    for (const y of [33, 88]) r(45, y, 145, 4, white);
    return;
  }
  if (id === 'leadtype') {
    for (let i = 0; i < 5; i++) {
      let x = 19 + 42 * i;
      for (let j = 0; j < 3; j++) {
        r(x, 9 + 34 * j, 34, 31, j ? blue : gold);
        txt('PRINTEDITIONABC'[i + 5 * j], x + 17, 24 + j * 34, 23, dark);
      }
    }
    return;
  }
  if (id === 'islandgrid') {
    dot(177, 43, 27, gold);
    r(8, 95, 224, 16, blue);
    r(24, 82, 192, 15, lime);
    for (let x of [66, 117]) {
      line(x, 45, x, 87, white, 5);
      for (let i = 0; i < 3; i++) {
        let a = i * 2.094 + x;
        line(x, 45, x + Math.sin(a) * 28, 45 + Math.cos(a) * 28, white, 5);
      }
      dot(x, 45, 5, dark);
    }
    r(148, 63, 44, 21, dark);
    r(145, 57, 50, 7, pink);
    r(155, 69, 8, 8, gold);
    r(174, 69, 8, 8, gold);
    return;
  }
  if (id === 'topiary') {
    r(95, 80, 44, 31, pink);
    r(109, 53, 16, 32, gold);
    for (let i = 0; i < 7; i++) r(112 - 10 * i, 8 + 9 * i, 12 + 20 * i, 10, lime);
    line(57, 78, 119, 8, gold, 4);
    line(119, 8, 183, 78, gold, 4);
    line(125, 10, 191, 83, white, 5);
    for (const x of [191, 209]) {
      dot(x, 89, 11, blue);
      dot(x, 89, 6, dark);
    }
    return;
  }
  if (id === 'clockrace') {
    for (const [n, col] of [
      [55, lime],
      [39, blue],
      [23, pink],
    ]) {
      dot(120, 60, n, col);
      dot(120, 60, n - 4, dark);
    }
    for (const [x, y] of [
      [120, 5],
      [159, 60],
      [97, 60],
    ])
      dot(x, y, 7, gold);
    dot(120, 60, 9, white);
    line(35, 91, 62, 68, white, 6);
    dot(62, 68, 7, blue);
    return;
  }
  if (id === 'swatch') {
    for (let x = 0; x < 9; x++)
      for (let y = 0; y < 5; y++) {
        let a = 24 + x * 21,
          b = 10 + y * 20,
          c = (x + y * 2) % 4 < 2;
        r(a, b, 18, 18, c ? gold : blue);
        if (c) r(a + 7, b, 3, 18, white);
        else r(a, b + 7, 18, 3, white);
      }
    dot(177, 75, 27, white);
    dot(177, 75, 21, dark);
    line(195, 94, 214, 112, gold, 9);
    txt('?', 177, 83, 26, white);
    return;
  }
  if (id === 'windfall') {
    dot(170, 39, 30, gold);
    r(0, 93, 240, 25, dark);
    for (let i = 0; i < 3; i++) {
      let x = 48 + i * 74;
      r(x - 6, 47, 12, 55, gold);
      dot(x, 53, 35, lime);
      dot(x, 50, 29, dark);
      for (let j = 0; j < 4 + i; j++)
        dot(x + 20 * Math.cos(j * 1.7), 49 + 17 * Math.sin(j * 1.7), 6, i === 1 ? gold : pink);
    }
    return;
  }
  if (id === 'penplot') {
    for (let i = 0; i < 720; i++) {
      let t = (i * Math.PI) / 360;
      dot(
        120 + 30 * Math.cos(t) + 21 * Math.cos(5 * t),
        60 + 30 * Math.sin(t) - 21 * Math.sin(5 * t),
        2,
        blue,
      );
    }
    line(120, 60, 150, 60, white, 5);
    line(150, 60, 171, 60, gold, 5);
    dot(171, 60, 6, pink);
    dot(150, 60, 4, dark);
    return;
  }
  if (id === 'cleanhoops') {
    r(183, 19, 10, 84, white);
    for (let j = 0; j < 6; j++) line(124 + j * 11, 56, 135 + j * 7, 95, white, 2);
    r(121, 52, 64, 7, pink);
    dot(84, 41, 26, gold);
    line(59, 42, 108, 42, dark, 4);
    line(84, 16, 84, 66, dark, 4);
    for (let i = 0; i < 5; i++) dot(12 + i * 10, 89 - 12 * i, 3, blue);
    return;
  }
  if (id === 'icecrew') {
    r(0, 12, 240, 96, '#c4eaf9');
    r(117, 12, 6, 96, pink);
    for (let x of [34, 184])
      for (let i = 0; i < 3; i++) line(x + i * 9, 78, x + i * 9 + 16, 40, pink, 4);
    r(88, 34, 64, 50, dark);
    r(94, 40, 52, 38, gold);
    r(125, 43, 14, 32, dark);
    for (let y of [24, 84]) {
      r(92, y, 56, 10, dark);
      r(96, y + 2, 48, 6, lime);
    }
    return;
  }
  if (id === 'starlingo') {
    r(0, 0, 240, 120, '#102632');
    for (let i = 0; i < 35; i++) dot((i * 53) % 240, (i * i) % 120, 1, white);
    dot(185, 31, 20, gold);
    for (let i = 0; i < 32; i++) {
      let h = 4 + Math.round(Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.7)) * 30);
      r(i * 7 + 7, 61 - h, 5, 2 * h, lime);
    }
    txt('lu vi lo', 120, 103, 16, white);
    return;
  }
  if (id === 'twinwake') {
    r(0, 0, 240, 120, '#194764');
    for (let i = 0; i < 24; i++) r((i * 41) % 226, 11 + ((i * 47) % 99), 14, 3, '#367194');
    for (let [x, y, t] of [
      [73, 84, 1],
      [153, 84, 1],
      [113, 30, -1],
    ]) {
      const c = t === 1 ? blue : pink;
      for (let j = 0; j < 6; j++) r(x - 3 - j * 2, y - t * (20 - j * 4), 6 + j * 4, 5, c);
      r(x - 13, y + (t === 1 ? 0 : -16), 26, 16, c);
      r(x - 7, y - 4, 14, 10, dark);
    }
    line(81, 64, 106, 40, gold, 3);
    line(145, 64, 120, 40, gold, 3);
    return;
  }
  if (id === 'shortstrip') {
    r(0, 0, 240, 98, '#87cbe5');
    dot(190, 32, 19, gold);
    r(90, 91, 150, 24, '#42506b');
    r(98, 91, 36, 6, gold);
    r(183, 91, 17, 24, lime);
    for (let i = 0; i < 6; i++) dot(19 + i * 17, 16 + i * 6, 2, white);
    r(78, 39, 14, 28, pink);
    r(77, 55, 72, 14, white);
    r(119, 48, 20, 10, dark);
    r(92, 60, 28, 10, pink);
    dot(91, 74, 6, dark);
    dot(129, 74, 6, dark);
    return;
  }
  if (id === 'bootbunny') {
    r(0, 0, 240, 120, '#294c45');
    for (let i = 0; i < 15; i++)
      r(12 + (i % 5) * 44, 5 + Math.floor(i / 5) * 38, 40, 34, i % 2 ? '#528675' : '#46735b');
    for (let i of [-1, 1]) r(58 + i * 10, 26, 10, 28, white);
    dot(63, 63, 20, white);
    dot(55, 59, 3, dark);
    dot(71, 59, 3, dark);
    r(100, 41, 40, 39, dark);
    txt('K', 120, 61, 24, pink);
    line(169, 78, 191, 44, gold, 12);
    line(191, 44, 186, 29, lime, 7);
    line(191, 44, 207, 36, lime, 7);
    return;
  }
  if (id === 'allrise') {
    r(0, 0, 240, 120, '#623b39');
    r(9, 12, 222, 92, dark);
    r(15, 90, 210, 9, gold);
    for (let j of [43, 118, 193]) {
      dot(j, 68, 23, '#e9934c');
      for (let k of [-1, 0, 1]) line(j - 4 + k * 10, 56, j + 1 + k * 10, 68, white, 3);
      line(j, 35, j + 5, 19, white, 3);
    }
    return;
  }
  if (id === 'knockback') {
    r(0, 0, 240, 120, '#1a1d37');
    for (let x of [57, 181]) {
      let c = x === 57 ? gold : lime;
      dot(x, 66, 42, c);
      dot(x, 66, 35, dark);
      dot(x, 66, 28, c);
      dot(x, 66, 24, dark);
      line(x, 66, x + 28, 16, white, 5);
      dot(x, 66, 7, white);
    }
    for (let x of [109, 121, 133]) r(x, 50 + (x % 5) * 4, 5, 29, pink);
    return;
  }
  if (id === 'wirewalk') {
    r(0, 0, 240, 120, '#121e33');
    for (let i = 0; i < 6; i++) line(9 + 37 * i, i % 2 ? 35 : 76, 46 + 37 * i, i % 2 ? 76 : 35, blue, 6);
    dot(83, 76, 9, pink);
    dot(120, 35, 21, gold);
    dot(120, 35, 15, dark);
    line(120, 54, 120, 87, gold, 7);
    dot(120, 35, 5, white);
    dot(231, 76, 9, lime);
    return;
  }
  if (id === 'gemtime') {
    r(0, 0, 240, 120, '#182039');
    for (let i = 0; i < 3; i++) {
      let x = 42 + i * 78,
        c = [pink, lime, blue][i];
      r(x - 32, 16, 64, 87, '#364664');
      for (let j = 0; j < 11; j++) {
        let w = j < 3 ? 16 + j * 3 : 22 - (j - 3) * 3;
        r(x - w, 33 + j * 4, 2 * w, 4, c);
      }
      line(x - 19, 45, x + 19, 45, dark, 2);
      r(x - 22, 86, 42 - i * 8, 6, gold);
    }
    return;
  }
  if (id === 'truenorth') {
    r(0, 0, 240, 120, '#eddfb5');
    for (let i = 0; i < 12; i++) r(20 * i, 0, 1, 120, '#c5b48a');
    for (let j = 0; j < 6; j++) r(0, j * 20, 240, 1, '#c5b48a');
    for (let [x, y] of [
      [38, 88],
      [195, 37],
      [45, 30],
    ]) {
      line(x, y, 127, 68, '#508f85', 3);
      dot(x, y, 11, dark);
      dot(x, y, 5, lime);
    }
    dot(127, 68, 26, dark);
    line(115, 80, 139, 56, pink, 8);
    line(139, 56, 139, 70, white, 4);
    line(139, 56, 125, 56, white, 4);
    return;
  }
  if (id === 'quarter') {
    r(0, 0, 240, 120, dark);
    r(6, 6, 228, 108, pink);
    r(9, 9, 222, 102, '#27204b');
    for (let x = 16; x < 230; x += 14) for (let y = 15; y < 110; y += 14) r(x, y, 2, 2, '#55467e');
    for (let x of [22, 48, 146, 172, 198]) {
      let y = x < 100 ? 25 : 74;
      r(x, y, 24, 24, blue);
      r(x + 2, y + 3, 20, 18, '#514087');
      dot(x + 12, y + 11, 3, dark);
    }
    r(178, 19, 44, 40, lime);
    txt('IN', 200, 37, 16, dark);
    r(182, 42, 36, 9, dark);
    for (let i = 0; i < 6; i++) dot(35 + i * 12, 88 - i * 5, 2 + i, '#df7339');
    dot(110, 55, 36, dark);
    dot(110, 57, 33, '#db7036');
    dot(110, 53, 32, white);
    dot(110, 53, 29, gold);
    dot(110, 53, 25, '#c5612c');
    dot(110, 53, 22, gold);
    txt('25', 110, 62, 27, dark);
    r(26, 56, 29, 18, pink);
    txt('★', 40, 70, 16, white);
    txt('250', 109, 105, 16, white);
    return;
  }
  if (id === 'tinparade') {
    r(0, 0, 240, 120, dark);
    r(0, 93, 240, 20, '#32435c');
    for (let i = 0; i < 12; i++) dot(10 + i * 20, 103, 6, dark);
    for (let i = 0; i < 3; i++) {
      const x = 46 + i * 74,
        a = [pink, gold, blue][i],
        b = [gold, blue, pink][i],
        d = [blue, pink, gold][i];
      r(x - 2, 10, 4, 20, white);
      dot(x, 10, 4, a);
      r(x - 21, 20, 42, 24, a);
      r(x - 15, 25, 30, 13, dark);
      for (let k of [-1, 1]) {
        r(x + k * 8 - 3, 28, 6, 7, white);
        r(x + k * 11 - 8, 79, 16, 11, d);
        r(x + k * 24 - 4, 49, 8, 17, b);
      }
      r(x - 17, 48, 34, 28, b);
      r(x - 10, 54, 20, 14, dark);
      txt('★', x, 66, 14, white);
    }
    return;
  }
  if (id === 'hatpass') {
    r(0, 0, 240, 120, dark);
    for (let i = 0; i < 12; i++) {
      r(i * 20, 0, 19, 84, i % 2 ? '#842a52' : '#652055');
      dot(8 + i * 20, 8, 3, gold);
    }
    r(0, 81, 240, 4, gold);
    for (let i = 0; i < 3; i++) {
      const x = 44 + i * 76,
        y = i === 1 ? 57 : 76;
      r(x - 23, y - 37, 46, 34, dark);
      r(x - 30, y - 4, 60, 7, dark);
      r(x - 24, y - 14, 48, 8, [blue, pink, lime][i]);
      r(x - 17, y - 33, 6, 15, '#4a3371');
      r(x - 4, y - 14, 8, 8, gold);
    }
    dot(120, 89, 20, dark);
    txt('★', 120, 100, 32, gold);
    return;
  }
  if (id === 'deeds') {
    r(0, 0, 240, 120, '#24533c');
    for (let y = 0; y < 120; y += 30)
      for (let x = 0; x < 240; x += 30) if ((x + y) % 60) r(x, y, 30, 30, '#326749');
    for (let [x, y, w, h] of [
      [5, 5, 102, 110],
      [112, 5, 122, 54],
      [112, 64, 122, 51],
    ]) {
      r(x, y, w, 3, white);
      r(x, y + h - 3, w, 3, white);
      r(x, y, 3, h, white);
      r(x + w - 3, y, 3, h, white);
    }
    for (let [x, y, n] of [
      [55, 58, 3],
      [142, 32, 2],
      [205, 90, 1],
    ]) {
      r(x - 14, y - 6, 28, 19, '#c43b39');
      for (let j = 0; j < 5; j++) r(x - 18 + j * 3, y - 9 - j * 2, 36 - 6 * j, 3, '#ff9274');
      txt(n, x, y + 10, 18, white);
    }
    for (let [x, y] of [
      [29, 25],
      [80, 32],
      [52, 92],
      [179, 35],
      [211, 27],
      [155, 91],
    ]) {
      dot(x, y, 10, dark);
      dot(x, y, 8, '#ff805d');
      dot(x - 2, y - 3, 3, white);
      line(x, y - 8, x + 6, y - 13, lime, 4);
    }
    return;
  }
  if (id === 'council') {
    r(0, 0, 240, 120, dark);
    r(0, 92, 240, 28, '#3b2355');
    for (let [x, y, col] of [
      [47, 52, blue],
      [120, 34, pink],
      [193, 63, blue],
    ]) {
      dot(x, y - 14, 20, '#5c3053');
      dot(x, y - 14, 12, gold);
      dot(x, y - 10, 7, white);
      r(x - 2, y - 8, 4, 10, dark);
      r(x - 15, y, 30, 96 - y, col);
      r(x - 10, y + 4, 5, 87 - y, white);
      r(x - 22, 96, 44, 6, gold);
    }
    for (let x of [82, 158]) {
      dot(x, 63, 15, gold);
      txt(x === 82 ? '7' : '3', x, 69, 17, dark);
    }
    return;
  }
  if (id === 'liquid') {
    for (let i = 0; i < 3; i++) {
      let x = 30 + i * 47,
        y = 18 + i * 26;
      r(x, y, 83, 38, '#142d6a');
      r(x + 2, y + 2, 79, 11, '#8db5ff');
      txt('×', x + 73, y + 11, 11, dark);
    }
    for (let i = 0; i < w; i += 2) {
      let y = 90 + 5 * Math.sin(i * 0.13);
      r(i, y, 2, 50, '#3071de');
      r(i, y, 2, 3, '#baffff');
    }
    for (let i = 0; i < 11; i++) dot(52 + Math.floor(i / 4) * 58, i * 9, 3, blue);
  }
  if (id === 'tilt') {
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++)
        if (j === 3 || i === 0 || i === 6 || (i === 4 && j === 2)) {
          r(43 + i * 22, 17 + j * 22, 21, 21, '#273451');
          r(43 + i * 22, 17 + j * 22, 21, 3, '#6288a0');
        }
    sprite([' xxxxxx ', 'xxxxxxxx', 'xoooooox', 'xowoowox', 'xxxxxxxx', ' xx  xx '], 79, 51, 5, color);
    txt('★', 161, 50, 34, gold);
    txt('↑', 110, 36, 22, white);
  }
  if (id === 'sand') {
    for (let x = 0; x < 240; x += 3) {
      const y = 48 + Math.sin(x * 0.047) * 16 + x * 0.18;
      r(x, y, 3, 90, x < 120 ? '#a85139' : '#3466bb');
      r(x, y, 3, 6, x < 120 ? gold : blue);
      for (let j = 0; j < 18; j++) r(x, y + ((j * 31 + x) % 45), 2, 2, '#fffc');
    }
    for (let j = 0; j < 45; j++) r(87 + ((j * 7) % 15), 5 + ((j * 13) % 60), 3, 3, gold);
    for (let i = 0; i < 5; i++) dot(138 + i * 7, 60 - i * 9, 3 + i, '#ffffff66');
  }
  if (id === 'rain') {
    for (let i = 0; i < 80; i++)
      txt((i % 7) % 2, 12 + (i % 16) * 15, 17 + Math.floor(i / 16) * 23, 17, i % 6 ? lime : white);
  }
  if (id === 'echo')
    for (let i = 0; i < 4; i++)
      r(76 + (i % 2) * 46, 16 + Math.floor(i / 2) * 46, 41, 41, [pink, blue, gold, lime][i]);
  for (let y = 0; y < h; y += 3) r(0, y, w, 1, '#0a0f2312');
}
// Expose the artwork when loaded on demand by the museum.
if (typeof window !== 'undefined') window.cover = cover;
