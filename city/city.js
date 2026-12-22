const canvas = byId('city');
let repos = [],
  selected = 0,
  angle = 0.56,
  tilt = 0.58,
  scale = 1,
  animation,
  last,
  hitAreas = [];
const colors = {
  JavaScript: '#ffd869',
  Python: '#78d1ff',
  PHP: '#ad9aff',
  HTML: '#ff9472',
  CSS: '#63f0d6',
  TypeScript: '#67a9ff',
  Rust: '#ef906b',
};
const color = (r) => colors[r.language] || '#79ead4';
function draw(c, w, h) {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#060d20');
  sky.addColorStop(0.6, '#203661');
  sky.addColorStop(1, '#080e23');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 210; i++) {
    c.fillStyle = i % 7 ? '#bfe3ff55' : '#ffffffb0';
    c.fillRect((((i * 617) % 1009) / 1009) * w, (((i * i * 17) % 953) / 953) * h, i % 7 ? 1 : 2, 1);
  }
  if (!repos.length) return;
  const columns = Math.ceil(Math.sqrt(repos.length)),
    rows = Math.ceil(repos.length / columns);
  const dx = Math.cos(angle),
    dz = Math.sin(angle),
    sin = Math.sin(tilt),
    cos = Math.cos(tilt);
  const span = Math.hypot(columns, rows);
  const room = Math.max(180, h - (w < 620 ? 250 : 235));
  const unit = scale * Math.min(w / (span + 0.36), room / (span * sin + 1.65 * cos + 0.45));
  function project(x, y, z) {
    return [
      w / 2 + unit * (x * dx - z * dz),
      100 + room / 2 + unit * ((x * dz + z * dx) * sin + (0.63 - y) * cos),
    ];
  }
  function polygon(points, fill, stroke) {
    const path = new Path2D();
    points.forEach(([x, y, z]) => path.lineTo(...project(x, y, z)));
    path.closePath();
    c.fillStyle = fill;
    c.fill(path);
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1;
      c.stroke(path);
    }
    return path;
  }
  function slab(x, z, y, a, b, fill, stroke) {
    return polygon(
      [
        [x - a, y, z - b],
        [x + a, y, z - b],
        [x + a, y, z + b],
        [x - a, y, z + b],
      ],
      fill,
      stroke,
    );
  }
  const frontZ = Math.sign(dx) || 1,
    frontX = Math.sign(dz) || 1;
  function block(x, z, base, top, a, b, tone, id) {
    const edges = [
      [
        [x - a, z + b * frontZ],
        [x + a, z + b * frontZ],
      ],
      [
        [x + a * frontX, z - b],
        [x + a * frontX, z + b],
      ],
    ];
    const highlight = id === selected ? '#fff9bf' : tone + '70';
    for (const [face, [[x0, z0], [x1, z1]]] of edges.entries()) {
      const path = polygon(
        [
          [x0, base, z0],
          [x1, base, z1],
          [x1, top, z1],
          [x0, top, z0],
        ],
        face ? '#18223e' : '#283858',
        highlight,
      );
      if (id === undefined) continue;
      hitAreas.push({ path, id });
      const point = (u, y) => [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * u];
      for (let row = 0; row < Math.floor((top - base) * 11); row++) {
        const y = base + 0.05 + row * 0.09;
        for (let j = 0; j < 5; j++) {
          const u = 0.06 + j * 0.18;
          polygon(
            [point(u, y), point(u + 0.13, y), point(u + 0.13, y + 0.045), point(u, y + 0.045)],
            tone + ((j * 13 + row * 17 + id * 7 + face) % 5 < 2 ? '35' : face ? 'bf' : 'ee'),
          );
        }
      }
    }
    const roof = slab(x, z, top, a, b, tone, highlight);
    if (id !== undefined) hitAreas.push({ path: roof, id });
  }
  hitAreas = [];
  c.save();
  c.shadowBlur = 40;
  c.shadowColor = '#4b76ff77';
  slab(0, 0, -0.22, columns / 2 + 0.06, rows / 2 + 0.06, '#09142a');
  c.restore();
  block(0, 0, -0.19, 0, columns / 2 + 0.05, rows / 2 + 0.05, '#293955');
  const buildings = repos.map((r, id) => ({
    id,
    r,
    x: (id % columns) - (columns - 1) / 2,
    z: Math.floor(id / columns) - (rows - 1) / 2,
  }));
  for (const { id, x, z, r } of buildings) {
    slab(
      x,
      z,
      0.002,
      0.43,
      0.43,
      id === selected ? '#45627a' : '#33445f',
      id === selected ? '#ffe695' : '#496283',
    );
    for (let j = -0.4; j <= 0.4; j += 0.2) {
      slab(x + j, z - 0.49, 0.006, 0.042, 0.007, '#96b6de');
      slab(x - 0.49, z + j, 0.006, 0.007, 0.042, '#96b6de');
    }
    for (const s of [-1, 1]) slab(x + 0.35 * s, z + 0.34, 0.012, 0.04, 0.04, color(r));
  }
  buildings.sort((a, b) => (a.x - b.x) * dz + (a.z - b.z) * dx);
  for (const { id, r, x, z } of buildings) {
    const height = 0.32 + Math.min(1.8, Math.log10(1 + r.size_kb) * 0.34),
      tone = color(r);
    block(x, z, 0.01, height, 0.265, 0.265, tone, id);
    block(x, z, height, height + 0.085, 0.18, 0.16, '#3a5072');
    slab(x, z, height + 0.09, 0.13, 0.11, tone + '88');
    if (r.stars) {
      const [a, b] = project(x, height + 0.09, z),
        [u, v] = project(x, height + 0.32, z);
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(u, v);
      c.strokeStyle = '#ffe1a5';
      c.lineWidth = 1.7;
      c.stroke();
      c.save();
      c.shadowColor = '#ffc65a';
      c.shadowBlur = 12;
      c.fillStyle = '#ffed90';
      c.beginPath();
      c.arc(u, v, 4, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
  const tower = buildings.find((b) => b.id === selected);
  const [x, y] = project(tower.x, 0.72 + Math.min(1.8, Math.log10(1 + tower.r.size_kb) * 0.34), tower.z);
  c.font = 'bold 12px Consolas, monospace';
  c.textAlign = 'center';
  const label = tower.r.name.length > 30 ? tower.r.name.slice(0, 28) + '…' : tower.r.name;
  const size = c.measureText(label).width + 20;
  const cx = Math.max(size / 2 + 5, Math.min(w - size / 2 - 5, x));
  c.fillStyle = '#081226ee';
  c.fillRect(cx - size / 2, y - 20, size, 26);
  c.fillStyle = '#ffefba';
  c.fillText(label, cx, y - 3);
}
const paint = canvasView(canvas, draw);
function select(id) {
  selected = id;
  byId('repos').value = String(id);
  const r = repos[id];
  byId('facts').textContent = [r.language, r.size_kb.toLocaleString() + ' KB', r.stars + ' ★'].join(
    '  ·  ',
  );
  byId('visit').href = 'https://github.com/m190Owner/' + encodeURIComponent(r.name);
  paint();
}
async function load() {
  byId('error').hidden = true;
  try {
    const res = await fetch('/github_latest.php', { signal: AbortSignal.timeout(9000) });
    const data = await res.json();
    if (!res.ok || !data.ok || !data.repos?.length) throw Error();
    repos = data.repos.map((r) => ({
      ...r,
      language: r.language || 'Other',
      size_kb: Number(r.size_kb) || 0,
    }));
    byId('repos').replaceChildren(...repos.map((r, i) => new Option(r.name, i)));
    byId('feed').textContent = 'm190Owner  /  ' + repos.length + ' projects';
    byId('feed').title = 'Last fetched ' + new Date(data.fetched_at * 1000).toLocaleString();
    const languages = new Map(repos.map((r) => [r.language, color(r)]));
    for (const [name, tone] of languages) {
      const label = document.createElement('span');
      label.textContent = '■ ' + name;
      label.style.color = tone;
      byId('languages').append(label);
    }
    select(0);
  } catch {
    byId('error').hidden = false;
    byId('feed').textContent = 'GitHub unavailable';
  }
}
byId('retry').onclick = load;
byId('repos').onchange = (e) => select(Number(e.target.value));
function pause() {
  cancelAnimationFrame(animation);
  animation = null;
  byId('orbit').textContent = 'Orbit';
}
function spin(t) {
  angle += Math.min(60, t - last) * 0.00028;
  last = t;
  paint();
  animation = requestAnimationFrame(spin);
}
byId('orbit').onclick = () => {
  if (animation) return pause();
  last = performance.now();
  animation = requestAnimationFrame(spin);
  byId('orbit').textContent = 'Pause';
};
function rotate(x, y) {
  pause();
  angle += x * 0.011;
  tilt = Math.max(0.27, Math.min(1.1, tilt + y * 0.008));
  paint();
}
function zoom(d) {
  pause();
  scale = Math.min(4, Math.max(0.5, scale * Math.exp(d)));
  paint();
}
byId('left').onclick = () => rotate(-30, 0);
byId('right').onclick = () => rotate(30, 0);
byId('more').onclick = () => zoom(0.2);
byId('less').onclick = () => zoom(-0.2);
byId('home').onclick = () => {
  pause();
  scale = 1;
  angle = 0.56;
  tilt = 0.58;
  paint();
};
gestures(canvas, rotate, zoom);
let start;
canvas.addEventListener('pointerdown', (e) => {
  start = e;
  pause();
});
canvas.onpointerup = (e) => {
  if (!start || Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 5) return;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.resetTransform();
  const hit = hitAreas.findLast(({ path }) => ctx.isPointInPath(path, e.offsetX, e.offsetY));
  ctx.restore();
  if (hit) select(hit.id);
};
canvas.onkeydown = (e) => {
  const keys = { ArrowLeft: 'left', ArrowRight: 'right', '+': 'more', '-': 'less', Home: 'home' };
  if (Object.hasOwn(keys, e.key)) {
    e.preventDefault();
    byId(keys[e.key]).click();
  }
};
onHide(pause);
load();
