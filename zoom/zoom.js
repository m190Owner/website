// Each portal is exactly 1/6 of its enclosing world. Rebase on each
// crossing so canvas coordinates stay small, even after thousands of levels.
const themes = [
  ['The ember gate', '#181544', '#8a427e', '#ff9864', '#ffe1a4', '#552b5c', '#180f33'],
  ['Glacial orbit', '#040e33', '#146b98', '#75efe0', '#dbfff2', '#176183', '#0a1a46'],
  ['Violet dunes', '#140733', '#643cbd', '#ee88bc', '#ffcdec', '#44206b', '#170f3f'],
  ['Jade eclipse', '#04182b', '#166963', '#cadc75', '#fff4bb', '#216161', '#062531'],
  ['Solar tide', '#21103a', '#aa3948', '#fcba5c', '#fff4bd', '#763643', '#260f2c'],
];
let depth = 0,
  auto = false,
  last = 0,
  frame;
const circle = (c, x, y, r, fill) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};
function world(c, level) {
  const theme = ((level % themes.length) + themes.length) % themes.length;
  const [, night, mid, light, sun, ridge, front] = themes[theme];
  let seed = Math.abs(level % 100000) * 287 + 613;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = c.createLinearGradient(0, -750, 0, 460);
  [night, mid, light, mid, night].forEach((v, i) => sky.addColorStop([0, 0.42, 0.66, 0.82, 1][i], v));
  c.fillStyle = sky;
  c.fillRect(-1000, -1000, 2000, 2000);
  for (let i = 0; i < 530; i++) {
    const x = random() * 2000 - 1000,
      y = random() * 950 - 1000;
    const r = random() ** 4 * 2.6 + 0.4;
    circle(c, x, y, r, sun);
    if (r > 2.8) {
      c.fillRect(x - 0.5, y - 9, 1, 18);
      c.fillRect(x - 7, y - 0.5, 14, 1);
    }
  }
  const side = level % 2 ? -1 : 1;
  c.save();
  c.translate(340 * side, -245);
  c.rotate(-0.32 * side);
  c.strokeStyle = sun;
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.ellipse(0, 0, 166 + i * 7, 30 + i * 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  const planet = c.createLinearGradient(-65, -90, 40, 80);
  planet.addColorStop(0, sun);
  planet.addColorStop(0.6, light);
  planet.addColorStop(1, ridge);
  circle(c, 0, 0, 108, planet);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.ellipse(0, 0, 166 + i * 7, 30 + i * 3, 0, 0, Math.PI);
    c.stroke();
  }
  c.restore();
  circle(c, -430 * side, -137, 32, sun);
  for (let i = 0; i < 42; i++) {
    const y = -140 + random() * 220,
      x = random() * 1800 - 900;
    c.fillStyle = sun + '48';
    c.fillRect(x, y, random() * 190, random() * 4);
  }
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    c.moveTo(-1000, 400);
    let y = 0;
    for (let x = -1000; x <= 1000; x += 16) {
      y = y * 0.86 + random() * 44 - 22;
      c.lineTo(x, 64 + j * 25 - Math.abs(x) * 0.29 + y + Math.sin(x / 85 + level + j) * 44);
    }
    c.lineTo(1000, 400);
    c.closePath();
    c.fillStyle = [mid, ridge, front][j];
    c.fill();
  }
  const sea = c.createLinearGradient(0, 136, 0, 700);
  sea.addColorStop(0, mid);
  sea.addColorStop(1, front);
  c.fillStyle = sea;
  c.fillRect(-1000, 136, 2000, 900);
  for (let i = 0; i < 850; i++) {
    const t = random(),
      x = (random() - 0.5) * (i % 3 ? 2000 : 300 + t * 430);
    c.fillStyle = Math.abs(x) < 140 + t * 180 ? sun + '85' : light + '44';
    c.fillRect(x, 136 + t * 820, random() * 70 + 1, t * 2 + 1);
  }
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    c.fillStyle = front;
    c.beginPath();
    c.moveTo(130, 1000);
    c.lineTo(235, 315);
    c.lineTo(1010, 48);
    c.lineTo(1010, 1000);
    c.fill();
    for (let i = 0; i < 36; i++) {
      const x = 240 + i * 22,
        y = 402 - x * 0.35 + random() * 20,
        h = 100 + random() * 180;
      if (theme === 1) {
        c.beginPath();
        c.moveTo(x - 16, y);
        c.lineTo(x + 18, y - h);
        c.lineTo(x + 24, y);
        c.fill();
        c.fillStyle = ridge;
        c.beginPath();
        c.moveTo(x - 16, y);
        c.lineTo(x + 18, y - h);
        c.lineTo(x, y - 24);
        c.fill();
        c.fillStyle = front;
        continue;
      }
      if (theme === 2) {
        c.fillRect(x, y - h, 24, h);
        c.fillStyle = light;
        for (let k = 10; k < h - 12; k += 15) if (random() > 0.4) c.fillRect(x + 3, y - h + k, 8, 3);
        c.fillStyle = front;
        continue;
      }
      if (theme === 4) {
        circle(c, x, y, random() * 58 + 24, front);
        continue;
      }
      if (i % 2 && theme === 3) {
        c.fillRect(x, y - h, 5, h);
        circle(c, x, y - h, 33 + random() * 55, front);
      } else if (i % 2) {
        c.fillRect(x, y - h, 3, h);
        for (let j = 0; j < 8; j++) {
          c.beginPath();
          c.moveTo(x, y - h + j * h * 0.09);
          c.lineTo(x - 10 - 4 * j, y - h * 0.77 + j * h * 0.1);
          c.lineTo(x + 10 + 4 * j, y - h * 0.77 + j * h * 0.1);
          c.fill();
        }
      }
    }
    c.restore();
  }
  circle(c, 0, 0, 204, front);
  c.strokeStyle = sun;
  for (const r of [169, 192, 206, 217]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.lineWidth = r === 169 ? 6 : 1.5;
    c.stroke();
  }
  for (let i = 0; i < 96; i++) {
    c.rotate(Math.PI / 48);
    c.fillStyle = sun;
    c.fillRect(-1, 177, 2, i % 4 === 0 ? 13 : 5);
    if (i % 12 === 0) {
      circle(c, 0, 210, 9, front);
      circle(c, 0, 210, 5, sun);
    }
  }
}
// Reuse small nested illustrations. Only the foreground needs full detail.
const thumbnails = new Map();
function thumbnail(level) {
  if (!thumbnails.has(level)) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 640;
    const ctx = tile.getContext('2d');
    ctx.translate(320, 320);
    ctx.scale(0.32, 0.32);
    world(ctx, level);
    if (thumbnails.size >= 6) thumbnails.delete(thumbnails.keys().next().value);
    thumbnails.set(level, tile);
  }
  return thumbnails.get(level);
}
function draw(c, w, h) {
  const current = Math.floor(depth),
    frac = depth - current;
  c.save();
  c.translate(w / 2, h / 2);
  const scale = (Math.hypot(w, h) * 0.5 * 6 ** frac) / 1000;
  c.scale(scale, scale);
  for (let i = 0; i < 6; i++) {
    if ((scale * 1000) / 6 ** i < 255) c.drawImage(thumbnail(current + i), -1000, -1000, 2000, 2000);
    else world(c, current + i);
    c.beginPath();
    c.arc(0, 0, 1000 / 6, 0, Math.PI * 2);
    c.clip();
    c.scale(1 / 6, 1 / 6);
    if ((scale * 1000) / 6 ** (i + 1) < 0.7) break;
  }
  c.restore();
  const focus = Math.floor(depth + 0.45);
  byId('place').textContent = themes[((focus % themes.length) + themes.length) % themes.length][0];
  byId('layer').textContent = 'Infinite Zoom  /  World ' + (focus + 1);
  byId('scale').textContent = '10^' + (depth * Math.log10(6)).toFixed(2) + '×';
}
const canvas = byId('world'),
  paint = canvasView(canvas, draw);
function stop() {
  cancelAnimationFrame(frame);
  auto = false;
  byId('travel').textContent = 'Auto dive';
}
function change(d) {
  stop();
  depth += d;
  paint();
}
function dive(t) {
  if (!auto) return;
  depth += Math.min(60, t - last) / 8500;
  last = t;
  paint();
  frame = requestAnimationFrame(dive);
}
byId('travel').onclick = () => {
  if (auto) return stop();
  auto = true;
  last = performance.now();
  byId('travel').textContent = 'Pause';
  frame = requestAnimationFrame(dive);
};
byId('reset').onclick = () => change(-depth);
byId('in').onclick = () => change(0.16);
byId('out').onclick = () => change(-0.16);
gestures(
  canvas,
  (_, dy) => change(-dy / 340),
  (scale) => change(scale / Math.log(6)),
);
canvas.onkeydown = (e) => {
  if (['ArrowUp', 'ArrowDown', '+', '-', '='].includes(e.key)) {
    e.preventDefault();
    change(['ArrowDown', '-'].includes(e.key) ? -0.08 : 0.08);
  }
};
onHide(stop);
