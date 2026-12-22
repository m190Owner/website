// Draw a low-resolution landscape once per resize or colour change.
function paintSky(mode) {
  const canvas = document.getElementById('wallpaper'),
    ctx = canvas.getContext('2d');
  const w = (canvas.width = Math.round(innerWidth / 2)),
    h = (canvas.height = Math.round(innerHeight / 2));
  const colors = {
    sunset: [
      '#202056',
      '#804991',
      '#ff827f',
      '#ffd194',
      '#fff1b3',
      '#935184',
      '#633e7e',
      '#392862',
      '#161836',
    ],
    night: [
      '#070d27',
      '#15265d',
      '#4c55a3',
      '#80c6ed',
      '#d6faff',
      '#343f86',
      '#222f6f',
      '#111945',
      '#060f24',
    ],
    dawn: [
      '#1d4270',
      '#439eb4',
      '#ffbaa1',
      '#ffe591',
      '#fff7d0',
      '#bc849a',
      '#765e91',
      '#334574',
      '#102445',
    ],
  }[mode];
  let seed = 4463;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (x, y, width, height, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(width), Math.ceil(height));
  };
  function gradient(y, end, palette) {
    const grad = ctx.createLinearGradient(0, y, 0, end);
    palette.forEach((c, i) => grad.addColorStop(i / (palette.length - 1), c));
    rect(0, y, w, end - y, grad);
  }
  const horizon = Math.round(h * 0.63),
    sunX = w * 0.65,
    sunY = h * 0.4,
    radius = Math.min(w * 0.15, h * 0.135);
  gradient(0, horizon, colors.slice(0, 4));
  for (let i = 0; i < (w * h) / 1200; i++) {
    const x = rand() * w,
      y = rand() * h * 0.32;
    rect(x, y, 1, 1, '#ffffffaa');
    if (rand() < 0.04) {
      rect(x - 2, y, 5, 1, '#ffffff77');
      rect(x, y - 2, 1, 5, '#ffffff77');
    }
  }
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, radius * 2);
  glow.addColorStop(0, colors[4] + '99');
  glow.addColorStop(1, colors[4] + '00');
  rect(0, 0, w, horizon, glow);
  for (let i = -Math.floor(radius); i <= radius; i++) {
    if (i > 0 && i % 7 < (i / radius) * 3) continue;
    const r = Math.sqrt(radius ** 2 - i ** 2);
    rect(sunX - r, sunY + i, 2 * r, 1, colors[4]);
  }
  for (let i = 0; i < 25; i++) {
    const x = rand() * w,
      y = h * (0.18 + rand() * 0.31),
      s = w * (0.02 + rand() * 0.06);
    for (let j = 0; j < 8; j++) rect(x + rand() * s, y + rand() * 4, s * rand(), 1, colors[4] + '44');
  }
  gradient(horizon, h, [colors[6], colors[7], colors[8]]);
  for (let i = 0; i < 850; i++) {
    const t = rand(),
      y = horizon + t * (h - horizon);
    const x = i % 3 ? rand() * w : sunX + (rand() - 0.5) * radius * (1 + t * 2);
    rect(
      x,
      y,
      rand() * (2 + 12 * t),
      1,
      Math.abs(x - sunX) < radius * (0.55 + t) ? colors[3] + '85' : colors[2] + '38',
    );
  }
  function pine(x, y, size, c) {
    rect(x, y - size, 1, size, c);
    for (let j = 2; j < size; j++) {
      const r = j * (0.09 + 0.1 * (((j * 5) / size) % 1)) * (0.65 + rand() * 0.55);
      rect(x - r, y - size + j, 2 * r, 1, c);
    }
  }
  for (let layer = 0; layer < 4; layer++) {
    const base = layer === 3 ? h : horizon + layer * h * 0.026;
    let noise = 0;
    for (let x = 0; x < w; x++) {
      noise = noise * 0.96 + rand() * 2 - 1;
      const t = x / w,
        edge = Math.abs(t - 0.63),
        y =
          layer === 3
            ? h * (1.07 - edge * 0.56 + 0.035 * Math.sin(t * 13)) + noise
            : base -
              h *
                (0.012 +
                  (3 - layer) * 0.02 +
                  edge * 0.32 +
                  0.034 * Math.sin(t * 21 + layer * 5) +
                  0.013 * Math.sin(t * 50)) +
              noise;
      rect(x, y, 1, base - y, colors[layer + 5]);
      if (layer >= 2 && rand() < 0.28)
        pine(
          x,
          y + 2,
          Math.round(h * (0.01 + rand() * (layer === 3 ? 0.25 : 0.04)) * edge * 2),
          colors[layer + 5],
        );
    }
  }
}
