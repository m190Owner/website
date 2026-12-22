// One column per five logical pixels. The grain texture stays fixed as the surface erodes.
function landscape(canvas) {
  const G = ByteDunes,
    ctx = canvas.getContext('2d'),
    W = 1000,
    H = 560;
  const layer = () => {
    const surface = document.createElement('canvas');
    surface.width = W;
    surface.height = H;
    return surface.getContext('2d');
  };
  const sky = layer(),
    sand = layer();
  const regions = [
    ['Copper Basin', '#352856', '#b84f60', '#ffae62', '#fff0b3', '#f89948', '#963d36'],
    ['Blue Hour', '#14133c', '#39519c', '#c48ec9', '#e3fbff', '#85dbef', '#263d87'],
    ['Rose Flats', '#481f49', '#b44166', '#ffb68c', '#fff7cf', '#ff9d99', '#842b55'],
    ['Jade Hollow', '#113144', '#226961', '#dbce77', '#fffbd0', '#a5d986', '#235353'],
    ['Amethyst Pass', '#231441', '#774db2', '#ffa9ce', '#ffe7f8', '#ca9afd', '#503a96'],
    ['Salt Mirror', '#242e5c', '#6475a0', '#ffdac8', '#fffbef', '#f6e1cf', '#656385'],
    ['Cinder Ridge', '#26152c', '#772c38', '#ff784e', '#ffdc7d', '#ff7440', '#6b2438'],
    ['Aurora Sea', '#101638', '#15527c', '#65ead2', '#d8fbce', '#80f5c7', '#234982'],
    ['Starfall', '#090f20', '#383072', '#b867bb', '#dfd5ff', '#928ef4', '#272963'],
    ['Golden Reach', '#361b3f', '#ad5538', '#ffd46e', '#fffac8', '#ffdf65', '#ae6020'],
  ];
  canvas.width = W;
  canvas.height = H;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0,
    region,
    flights = [],
    frame = 0,
    lastState,
    aim = 100;
  const area = (n) => regions[Math.floor((n - 1) / 10)];
  // Keep the sun round as the field changes shape on phones and in desktop windows.
  let sunScale = 1;
  new ResizeObserver(([{ contentRect }]) => {
    if (!contentRect.width || !contentRect.height) return;
    const scale = (W * contentRect.height) / (H * contentRect.width);
    if (Math.abs(scale - sunScale) < 0.01) return;
    sunScale = scale;
    current = 0;
    if (lastState) draw();
  }).observe(canvas);
  function build(n) {
    current = n;
    region = area(n);
    let seed = 190 + n * 231;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const [, night, mid, horizon, sun, grain, shade] = region;
    const gradient = (c, a, b, colors) => {
      const grad = c.createLinearGradient(0, a, 0, b);
      colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v));
      return grad;
    };
    sky.fillStyle = gradient(sky, 0, 360, [night, mid, horizon, horizon]);
    sky.fillRect(0, 0, W, H);
    for (let i = 0; i < 140; i++) {
      const x = Math.floor(random() * W),
        y = Math.floor(random() * 180);
      sky.fillStyle = sun + (i % 4 ? '80' : 'dd');
      sky.fillRect(x, y, 2, 2);
      if (i % 16 === 0) {
        sky.fillRect(x - 3, y, 8, 2);
        sky.fillRect(x, y - 3, 2, 8);
      }
    }
    const sx = 565 + Math.round(random() * 254),
      sy = 188;
    sky.save();
    sky.translate(sx, sy);
    sky.scale(sunScale, 1);
    const halo = sky.createRadialGradient(0, 0, 25, 0, 0, 210);
    halo.addColorStop(0, sun + 'b0');
    halo.addColorStop(1, sun + '00');
    sky.fillStyle = halo;
    sky.fillRect(-210, -210, 420, 420);
    sky.fillStyle = sun;
    for (let y = -69; y < 69; y += 3) {
      const x = Math.round(Math.sqrt(69 ** 2 - y * y));
      sky.fillRect(-x, y, 2 * x, y > 16 ? 2 : 3);
    }
    sky.restore();
    for (let i = 0; i < 40; i++) {
      sky.fillStyle = horizon + '52';
      sky.fillRect(random() * W, 92 + random() * 135, 10 + random() * 135, 1 + random() * 3);
    }
    for (let j = 0; j < 4; j++) {
      const phase = random() * 6;
      sky.fillStyle = [shade + '80', shade, night + 'a8', night][j];
      let noise = 0;
      for (let x = 0; x < W; x += 3) {
        noise = noise * 0.91 + random() * 5 - 2.5;
        const y = Math.round(
          234 + j * 43 + Math.sin(x * 0.012 + phase) * 33 + Math.cos(x * 0.026 + phase) * 17 + noise,
        );
        sky.fillRect(x, y, 3, H - y);
      }
      if (j === 1) {
        // Wind-worn sandstone spires.
        for (let k = 0; k < 10; k++) {
          const x = 20 + random() * 390,
            y = 157 + random() * 103,
            w = 9 + random() * 34;
          for (let m = 0; m < 210; m += 5) {
            const size = Math.floor(w * 0.3 + m * m * 0.0012 + random() * 4);
            sky.fillStyle = shade;
            sky.fillRect(x - size, y + m, size * 2, 5);
            sky.fillStyle = night + '78';
            sky.fillRect(x - size, y + m, size * 1.5, 5);
          }
        }
      }
    }
    // Tiny caravan on the ridge.
    for (let i = 0; i < 3; i++) {
      const x = 500 + i * 30,
        y = 262 + i * 3;
      sky.fillStyle = night;
      sky.fillRect(x, y, 13, 8);
      sky.fillRect(x + 10, y - 6, 4, 9);
      sky.fillRect(x + 12, y - 7, 5, 4);
      sky.fillRect(x + 3, y - 3, 6, 4);
      sky.fillRect(x + 1, y + 8, 2, 9);
      sky.fillRect(x + 10, y + 8, 2, 9);
      sky.fillRect(x - 2, y + 1, 2, 6);
    }
    sky.fillStyle = night;
    sky.beginPath();
    sky.moveTo(0, 380);
    sky.lineTo(475, 276);
    sky.lineTo(585, 285);
    sky.lineTo(1000, 390);
    sky.lineTo(1000, H);
    sky.lineTo(0, H);
    sky.fill();
    sky.fillStyle = gradient(sky, 340, H, [night, night + '00']);
    sky.fillRect(0, 340, W, 220);
    sand.fillStyle = gradient(sand, H - 67 * 3.6, H, [grain, shade, night]);
    sand.fillRect(0, 0, W, H);
    for (let i = 0; i < G.WIDTH; i++) {
      for (let j = 1; j <= 67; j++) {
        const x = i * 5,
          y = H - Math.round(j * 3.6);
        const stripe = Math.sin(j * 0.48 + Math.sin(i * 0.047 + n) * 2 + i * 0.012);
        sand.fillStyle = (stripe > 0.33 ? grain : shade) + (random() > 0.55 ? '64' : '38');
        sand.fillRect(x, y, 5, 4);
        sand.fillStyle = random() > 0.25 ? sun + '80' : night + '8f';
        sand.fillRect(x + Math.floor(random() * 3), y + 1, 2, 1.5);
      }
    }
  }
  function draw(s = lastState, x = aim) {
    lastState = s;
    aim = x;
    if (current !== G.dune(s)) build(G.dune(s));
    ctx.drawImage(sky.canvas, 0, 0);
    for (let i = 0; i < G.WIDTH; i++) {
      const height = Math.round(s.columns[i] * 3.6);
      if (!height) continue;
      const top = H - height;
      ctx.drawImage(sand.canvas, i * 5, top, 5, height, i * 5, top, 5, height);
      ctx.fillStyle = s.boost ? '#9fffe7' : region[4];
      ctx.fillRect(i * 5, top, 5, 3);
      ctx.fillStyle = region[5];
      ctx.fillRect(i * 5, top + 3, 5, Math.min(9, height));
    }
    if (s.total === G.GOAL) return;
    const pos = aim * 5 + 2.5,
      y = H - s.columns[aim] * 3.6;
    // Reticle marks where the next scoop will land.
    ctx.save();
    ctx.translate(pos, y - 8);
    ctx.fillStyle = '#2a183d99';
    ctx.fillRect(-18, -34, 36, 25);
    ctx.fillStyle = '#ffefbd';
    ctx.beginPath();
    ctx.moveTo(-9, -25);
    ctx.lineTo(9, -25);
    ctx.lineTo(0, -14);
    ctx.fill();
    ctx.restore();
    const now = performance.now();
    flights = flights.filter((f) => now - f.time < 620);
    for (const f of flights) {
      const t = (now - f.time) / 620;
      ctx.globalAlpha = 1 - t * t;
      if (f.text) {
        ctx.font = 'bold 26px Consolas,monospace';
        ctx.fillStyle = '#fff5be';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#341628';
        ctx.shadowBlur = 5;
        ctx.fillText(f.text, Math.max(43, Math.min(W - 43, f.x)), f.y - 45 - t * 80);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = f.color;
        ctx.fillRect(
          f.x + (W * 0.88 - f.x) * t * t,
          f.y - (f.y - 105) * t - 105 * Math.sin(t * Math.PI),
          6,
          5,
        );
      }
    }
    ctx.globalAlpha = 1;
    if (flights.length && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
  }
  function fly(i, h, text) {
    if (reduced.matches || flights.length > 350) return;
    flights.push({
      x: i * 5 + Math.random() * 5,
      y: H - h * 3.6,
      time: performance.now(),
      text,
      color: region[4],
    });
  }
  return { draw, fly, area };
}
