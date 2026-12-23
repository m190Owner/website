(function () {
  const { rng, clamp } = AtlasModel;
  const ink = '#0b142a',
    night = '#16284a',
    sea = '#224663',
    mint = '#89e7d0',
    peach = '#ff926b',
    gold = '#ffca78',
    cream = '#fff3cf',
    rose = '#dc6180',
    lilac = '#beb3ff';
  const tau = Math.PI * 2;
  function tools(c) {
    function rect(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    function ellipse(x, y, w, h, col, rot = 0, stroke = 0) {
      c.beginPath();
      c.ellipse(x, y, w, h, rot, 0, tau);
      if (stroke) {
        c.lineWidth = stroke;
        c.strokeStyle = col;
        c.stroke();
      } else {
        c.fillStyle = col;
        c.fill();
      }
    }
    const dot = (x, y, r, col) => ellipse(x, y, r, r, col);
    function path(p, col, width = 0, close = false) {
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      if (close || !width) c.closePath();
      if (width) {
        c.lineWidth = width;
        c.strokeStyle = col;
        c.stroke();
      } else {
        c.fillStyle = col;
        c.fill();
      }
    }
    const line = (x, y, u, v, col, w = 2) => path([x, y, u, v], col, w);
    function txt(t, x, y, k = 22, col = cream, align = 'center', font = 'monospace') {
      c.fillStyle = col;
      c.font = 'bold ' + k + 'px ' + font;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillText(String(t), x, y);
    }
    function grad(y, h, ...colors) {
      const g = c.createLinearGradient(0, y, 0, y + h);
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    }
    function glow(x, y, r, col) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.slice(0, 7) + '00');
      dot(x, y, r, g);
    }
    function spark(x, y, r, col = cream) {
      path(
        [
          x,
          y - r * 1.6,
          x + r * 0.18,
          y - r * 0.19,
          x + r,
          y,
          x + r * 0.18,
          y + r * 0.19,
          x,
          y + r * 1.6,
          x - r * 0.18,
          y + r * 0.19,
          x - r,
          y,
          x - r * 0.18,
          y - r * 0.19,
        ],
        col,
      );
    }
    function place(x, y, k, fn, rot = 0) {
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      c.rotate(rot);
      fn();
      c.restore();
    }
    function stars(seed = 197, n = 155, bottom = 490) {
      const r = rng(seed);
      for (let i = 0; i < n; i++) {
        let x = 900 * r(),
          y = r() * bottom;
        if (i % 19 === 0) spark(x, y, 2 + 5 * r());
        else dot(x, y, 0.4 + r() * 1.5, ['#fff1c184', '#98e4fb99', '#ffffff6c'][i % 3]);
      }
    }
    function planet(x, y, r, col = peach, ring = true) {
      glow(x, y, r * 1.75, col + '55');
      dot(x, y, r, col);
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.clip();
      for (let j = -10; j < 18; j++) {
        const a = y + (j * r) / 10;
        line(
          x - r,
          a,
          x + r,
          a - r * 0.5,
          j % 3 ? '#fff1bc44' : '#381c592e',
          r * (0.02 + ((j + 11) % 4) * 0.016),
        );
      }
      dot(x + r * 0.62, y + r * 0.28, r * 0.98, '#18184464');
      c.restore();
      if (ring) {
        ellipse(x, y, r * 1.68, r * 0.31, cream, -0.32, Math.max(1.6, r * 0.032));
        ellipse(x, y, r * 1.84, r * 0.36, '#ffe8c56b', -0.32, 1.4);
      }
    }
    function courier(x, y, k, p, t = 0) {
      const r = rng(p.seed),
        h = Math.floor(r() * 360),
        shell = 'hsl(' + h + ' 86% 73%)',
        shadow = 'hsl(' + h + ' 49% 39%)',
        feather = 'hsl(' + ((h + 55) % 360) + ' 87% 77%)';
      place(x, y, k, () => {
        const flap = Math.sin(t * 4) * 0.14;
        for (let side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          place(
            21,
            5,
            1,
            () => {
              const length = 44 + Math.min(20, p.level) + r() * 9;
              path(
                [0, 1, length, -26, length - 10, 7, length - 22, 9, length - 17, 17, 14, 31, 1, 22],
                shadow,
              );
              path([0, 0, length, -26, length - 15, -1, 14, 14], shell);
              path([5, 13, length - 12, 2, 20, 21], feather);
              line(7, 13, length - 10, -16, cream, 1.4);
              if (p.rare) spark(37, -7, 5);
            },
            flap,
          );
          line(13, -23, 22, -41, ink, 6);
          line(13, -23, 22, -41, cream, 2);
          dot(23, -42, 5, feather);
          c.restore();
        }
        ellipse(0, 17, 25, 30, ink);
        ellipse(0, 18, 21, 25, shadow);
        for (let j = 0; j < 3; j++) ellipse(0, 20 + j * 8, 18 - j * 4, 5, j === 1 ? feather : shell);
        ellipse(0, -3, 37, 31, ink);
        ellipse(0, -4, 34, 28, shell);
        ellipse(0, 0, 30, 21, ink);
        const blink = t > 0 && t % 4.9 < 0.13;
        for (let d of [-1, 1]) {
          ellipse(13 * d, -2, 5, blink ? 1 : 9, cream);
          dot(19 * d, 9, 3, rose);
          if (p.form === 'Scholar') ellipse(13 * d, -1, 11, 13, gold, 0, 2);
          if (p.form === 'Racer') path([4 * d, -12, 32 * d, -20, 20 * d, -9], peach);
        }
        path([-5, 5, 0, 10, 5, 5], gold);
        if (p.level >= 3) spark(0, -24, 7, gold);
        if (p.rare) ellipse(0, -49, 19, 5, gold, 0, 2);
      });
    }
    function tower(x, y, w, h, col, seed = 1) {
      const rand = rng(seed + 755);
      rect(x - w / 2, y - h, w, h, col);
      rect(x - w / 2, y - h, w * 0.2, h, '#ffffff0d');
      path([x - w * 0.58, y - h, x, y - h - w * (seed % 3 ? 1.5 : 0.48), x + w * 0.58, y - h], col);
      line(x - w * 0.56, y - h, x + w * 0.56, y - h, '#ffd78b8c', 1.2);
      for (let j = 8; j < h - 2; j += 11)
        for (let a = -w * 0.32; a < w * 0.36; a += 8)
          if (rand() > 0.44) rect(x + a, y - h + j, 2.3, 4, rand() < 0.65 ? gold : mint);
      if (seed % 3) {
        line(x, y - h, x, y - h - w * 1.7, col, 2);
        dot(x, y - h - w * 1.7, 2.7, peach);
      }
    }
    function observatory(x, y, k) {
      place(x, y, k, () => {
        path([-109, 5, -65, 45, -37, 49, -19, 93, 3, 59, 37, 62, 86, 18, 99, 1], ink);
        for (let i = -4; i <= 4; i++) line(i * 17, 1, i * 17 - 9, 35 + Math.cos(i * 13.8) * 17, sea, 7);
        ellipse(0, 0, 112, 15, sea);
        ellipse(0, -6, 106, 12, night);
        rect(-48, -80, 96, 77, ink);
        dot(0, -81, 49, ink);
        dot(0, -81, 45, '#396985');
        ellipse(0, -82, 29, 45, night);
        rect(-8, -128, 16, 55, ink);
        for (let i = 0; i < 4; i++) rect(-53, -85 + i * 25, 106, 4, i === 0 ? gold : sea);
        for (let i = -3; i < 4; i++) rect(i * 12 - 3, -73, 5, 13, i % 3 ? gold : peach);
        place(
          0,
          -96,
          1,
          () => {
            rect(-24, -14, 97, 28, ink);
            rect(0, -10, 78, 18, sea);
            rect(40, -13, 10, 25, gold);
            rect(72, -19, 13, 38, gold);
            ellipse(85, 0, 8, 19, ink);
            ellipse(86, 0, 5, 16, mint);
          },
          -0.58,
        );
        for (let i of [-1, 1]) tower(i * 72, 0, 19, i === 1 ? 48 : 29, ink, 8);
      });
    }
    function coast(t, p) {
      rect(0, 0, 900, 506, grad(0, 394, '#101937', '#234366', '#608093', '#e68980', '#ffca85'));
      stars(708, 200, 270);
      const rand = rng(604);
      glow(627, 199, 217, '#ff8f6666');
      dot(627, 199, 120, grad(82, 234, '#ffe6a9', '#ffae72', '#f25e6f'));
      for (let i = 0; i < 11; i++) {
        let v = 14 + i * 10,
          w = Math.sqrt(14400 - v * v);
        rect(627 - w, 199 + v, w * 2, 1 + i * 0.49, '#883f6977');
      }
      for (let j = 0; j < 3; j++) ellipse(609, 190, 195 + j * 65, 81 + j * 32, '#ffe8ac77', -0.32, 1);
      for (let i = 0; i < 12; i++) {
        let a = i * 2.4 + t * 0.013;
        dot(
          609 + 184 * Math.cos(a) + 26 * Math.sin(a),
          190 - 61 * Math.cos(a) + 77 * Math.sin(a),
          i % 4 ? 2.6 : 5,
          cream,
        );
      }
      for (let j = 0; j < 36; j++) {
        const x = ((rand() * 980 + t * (1 + (j % 4))) % 980) - 40,
          y = 175 + rand() * 145;
        ellipse(x, y, 14 + rand() * 86, 1 + rand() * 3, '#ffd5a74d');
      }
      for (let j = 0; j < 3; j++) {
        let m = [0, 420];
        for (let x = 0; x <= 940; x += 26)
          m.push(x, 227 + j * 44 + 60 * rand() + 40 * Math.sin(x * 0.017));
        path([...m, 940, 420], ['#8e6180', '#4a4367', '#253451'][j]);
      }
      rect(0, 372, 900, 134, grad(372, 134, '#527887', '#284b65', night));
      for (let i = 0; i < 330; i++) {
        let x = rand() * 900,
          y = 374 + rand() * 130;
        line(
          x,
          y,
          x + rand() * 38,
          y,
          Math.abs(x - 600) < rand() * 110 ? '#ffc583aa' : '#9de3d333',
          1 + rand() * 2,
        );
      }
      for (let j = 0; j < 88; j++) {
        let x = rand() * 920;
        if (x > 536 && x < 663) continue;
        tower(
          x,
          384 + rand() * 14,
          9 + rand() * 21,
          18 + rand() * 54,
          rand() < 0.5 ? night : '#1b2843',
          j,
        );
      }
      for (const [x, h, w] of [
        [465, 106, 42],
        [412, 165, 34],
        [515, 72, 29],
        [742, 171, 42],
        [802, 120, 33],
        [868, 215, 56],
        [706, 89, 32],
      ])
        tower(x, 395, w, h, ink, x + 1);
      for (let j = 0; j < 2; j++) {
        let m = [];
        for (let i = 0; i <= 48; i++) {
          let x = 410 + i * 9.5,
            y = 254 + Math.sin(i * 0.065) * 111 - j * 24;
          m.push(x, y);
          if (i % 2 === 0) {
            line(x, y, x, y + 7, ink);
            dot(x, y + 8, 2.5, gold);
          }
        }
        path(m, ink, 2);
      }
      observatory(625, 253 + Math.sin(t) * 3, 0.64);
      planet(805, 87, 33, mint);
      for (let j = 0; j < 7; j++) {
        let x = 447 + rand() * 117,
          y = 86 + rand() * 77;
        path([x - 9, y - 4, x, y, x + 8, y - 7], ink, 1.8);
      }
      path([0, 417, 262, 384, 398, 456, 469, 506, 0, 506], ink);
      path([900, 370, 810, 412, 772, 400, 682, 460, 651, 506, 900, 506], ink);
      for (let i = 0; i < 45; i++) {
        let x = 670 + rand() * 244,
          y = 465 - (x - 670) * 0.34 + rand() * 60;
        line(x, y, x + 8, y + 32, ink, 3);
        ellipse(x, y, 3, 8, i % 3 ? night : peach, -0.4);
      }
      courier(735 + Math.sin(t * 0.6) * 9, 327 + Math.sin(t * 1.6) * 7, 0.84, p, t);
      for (let i = 0; i < 2350; i++) {
        rect(rand() * 900, rand() * 506, 1, 1, i % 2 ? '#fff5cd1c' : '#01122c23');
      }
    }
    function panel(x, y, w, h, col = night) {
      rect(x - 5, y - 5, w + 10, h + 10, ink);
      rect(x, y, w, h, col);
      rect(x, y, w, 23, cream);
      for (let i = 0; i < 3; i++) dot(x + 13 + i * 15, y + 11, 5, [rose, gold, sea][i]);
    }
    function dial(x, y, r, angle = 0) {
      for (const [k, col] of [
        [1, ink],
        [0.95, gold],
        [0.9, '#ab5754'],
        [0.85, ink],
        [0.82, night],
      ])
        dot(x, y, k * r, col);
      for (let i = 0; i < 60; i++)
        place(
          x,
          y,
          r / 100,
          () => line(0, -79, 0, i % 5 ? -74 : -65, cream, i % 5 ? 1 : 3),
          (i * tau) / 60,
        );
      place(x, y, r / 100, () => path([-5, 20, 0, -73, 5, 20], peach), angle);
      dot(x, y, r * 0.09, cream);
    }
    function worker(x, y, k, t) {
      place(x, y, k, () => {
        for (let d of [-1, 1]) {
          line(d * 4, -6, d * 6 + d * 5 * Math.sin(t * 6), 5, ink, 5);
          line(d * 6, -17, d * 13, -6 + d * 6 * Math.sin(t * 6), gold, 4);
        }
        rect(-8, -21, 16, 18, peach);
        dot(0, -28, 12, ink);
        dot(5, -28, 3, mint);
        ellipse(0, -36, 16, 4, gold);
        ellipse(-1, -39, 11, 8, gold);
      });
    }
    function wire(i, t, col) {
      let a = [];
      for (let j = 0; j <= 60; j++)
        a.push(15 * j, 260 + Math.sin(j * 0.11 + i + t) * 98 + Math.sin(i) * 68);
      path(a, ink, 15);
      path(a, col, 7);
    }
    function dream(t, p) {
      rect(0, 0, 900, 506, grad(0, 506, '#161436', '#533975', '#df7595'));
      stars();
      const mx = 674 + Math.sin(t * 0.3) * 60,
        my = 119 + Math.sin(t) * 15;
      glow(mx, my, 145, '#ffe39d77');
      dot(mx, my, 69, cream);
      dot(mx + 28, my - 19, 62, '#30214f');
      path([mx - 56, my + 4, mx - 48, my + 9, mx - 39, my + 5], ink, 3);
      const rand = rng(900);
      for (let i = 0; i < 24; i++) {
        let h = 45 + rand() * 125 + 60 * Math.sin(t * 0.35 + i);
        tower(i * 44, 555, 42, h, night, i);
      }
      for (let i = 0; i < 6; i++) {
        const x = 35 + i * 144,
          y = 257 + Math.sin(i * 2 + t * 0.6) * 70;
        place(
          x,
          y,
          0.72,
          () => {
            panel(-40, 0, 140, 110, i % 2 ? sea : rose);
            txt(['play', 'about', 'exit', 'home', 'reset', 'sleep'][i], 30, 63, 24);
            courier(29, -8 - 52 * Math.sin(i + t * 0.5), 0.51, p, t + i);
          },
          Math.sin(i + t * 0.4) * 0.22,
        );
      }
      for (let i = 0; i < 36; i++) {
        let x = ((i * 53 + 28 * t) % 960) - 30,
          y = 168 + Math.sin(t * 0.7 + i * 0.19) * 55 + Math.cos(i) * 35;
        if (x < 290) txt('dreams'[i % 6], x, y, 21);
        else
          path([x - 9, y - 7 * Math.cos(i + t * 4), x, y, x + 9, y - 7 * Math.cos(i + t * 4)], cream, 2);
      }
      return [mx, my];
    }
    function card(i, p) {
      const a = [mint, peach, lilac, gold, rose],
        color = a[i % 5],
        rand = rng(i + 61);
      rect(
        0,
        0,
        900,
        506,
        grad(0, 506, night, [sea, '#cc6565', '#426881', '#695583', '#ad566e'][i % 5]),
      );
      stars();
      switch (i) {
        case 0:
          planet(423, 258, 147, peach);
          planet(164, 118, 35, mint);
          planet(747, 335, 49, lilac, false);
          break;
        case 1:
          dot(515, 204, 137, gold);
          for (let j = 0; j < 34; j++) tower(j * 31, 519, 41, 72 + rand() * 174, j % 3 ? night : sea, j);
          for (let j = 0; j < 13; j++) tower(j * 81, 537, 65, 100 + rand() * 229, ink, j);
          break;
        case 2:
          for (let j = 0; j < 6; j++) wire(j, 0, a[j % 5]);
          rect(0, 354, 900, 42, ink);
          rect(0, 354, 900, 7, gold);
          worker(450, 340, 4.4, 1.2);
          break;
        case 3:
          for (let j = 0; j < 5; j++) {
            let b = [0, 506];
            for (let k = 0; k < 20; k++) b.push(k * 50, 80 + j * 90 + rand() * 48);
            path([...b, 920, 506], [rose, '#a8465f', '#713a58', night, ink][j]);
          }
          place(
            450,
            233,
            1,
            () => {
              panel(-135, -88, 270, 187);
              txt('</home>', 0, 17, 51, mint);
            },
            -0.18,
          );
          worker(693, 399, 2, 1);
          break;
        case 4:
          for (let j = 0; j < 3; j++) dial(160 + 290 * j, 250, j === 1 ? 181 : 113, [4, 1, 6][j]);
          break;
        case 5:
          for (let j = 1; j < 19; j++)
            ellipse(450, 250, 17 * 1.22 ** j, 11 * 1.22 ** j, a[j % 5], j * 0.16, 4);
          spark(450, 250, 36);
          break;
        case 6:
          glow(450, 230, 226, '#ffd68788');
          courier(450, 268, 3.7, p, 1);
          break;
        case 7:
          for (let d of [-1, 1])
            place(
              450 + d * 194,
              250,
              1,
              () => {
                panel(-139, -118, 278, 244, d === 1 ? sea : night);
                starsInBox();
              },
              d * 0.14,
            );
          function starsInBox() {
            for (let j = 0; j < 11; j++) spark(rand() * 218 - 109, rand() * 160 - 74, 4);
          }
          wire(1, 1, mint);
          planet(465, 240, 69, gold, false);
          break;
        case 8:
          for (let j = 0; j < 6; j++) {
            let x = 174 + j * 111,
              y = 106 + rand() * 231;
            rect(x - 12, 89, 24, 324, ink);
            rect(x - 5, y, 10, 404 - y, a[j % 5]);
            dot(x, y, 36, night);
            dot(x, y, 25, a[j % 5]);
          }
          break;
        case 9:
          for (let j = 0; j < 11; j++) {
            let b = [];
            for (let k = 0; k < 88; k++)
              b.push(10 * k, 250 + Math.sin(k * 0.08 + j * 0.46) * 143 + Math.sin(k * 0.18) * 56);
            path(b, a[j % 5], 2 + (j % 4));
          }
          for (let x of [230, 450, 670]) {
            dot(x, 240, 58, ink);
            spark(x, 240, 36);
          }
          break;
        case 10:
          line(315, 122, 191, 40, cream, 7);
          line(315, 122, 447, 25, cream, 7);
          rect(176, 108, 548, 306, ink);
          rect(190, 122, 520, 278, peach);
          dial(549, 259, 125, 1.2);
          for (let j = 0; j < 8; j++) rect(235, 167 + j * 26, 156, 13, ink);
          break;
        case 11:
          dream(1.4, p);
          break;
        case 12:
          for (let j = 0; j < 3; j++) {
            panel(160 + 120 * j, 78 + j * 64, 332, 230, a[j]);
            planet(326 + 120 * j, 210 + j * 64, 58, a[(j + 1) % 5]);
          }
      }
    }
    return {
      c,
      rect,
      ellipse,
      dot,
      path,
      line,
      txt,
      grad,
      glow,
      spark,
      place,
      stars,
      planet,
      courier,
      tower,
      observatory,
      coast,
      card,
      panel,
      worker,
      wire,
      dial,
      dream,
      ink,
      night,
      sea,
      mint,
      peach,
      gold,
      cream,
      rose,
      lilac,
      tau,
    };
  }
  window.AtlasPaint = { tools };
})();
