const nodes = [
  [80, 173, 'Browser', 'M-22 -16H22V14H-22Z M-22 -7H22 M-10 20H10'],
  [265, 54, 'DNS', 'M-20 -20H20V20H-20Z M-12 -10H12 M-12 0H12 M-12 10H2'],
  [308, 173, 'Web server', 'M-23 -19H23V-3H-23Z M-23 3H23V19H-23Z M-15 -11H-9 M-15 11H-9'],
  [
    520,
    173,
    'Database',
    'M-21 -14C-21 -26 21 -26 21 -14V14C21 26 -21 26 -21 14Z M-21 -14C-21 -2 21 -2 21 -14 M-21 0C-21 12 21 12 21 0',
  ],
];
byId('nodes').innerHTML = nodes
  .map(
    ([x, y, name, path], i) => `<g transform="translate(${x} ${y})">
<rect x="-36" y="-36" width="72" height="72" rx="16" fill="#172845" stroke="#617497" stroke-width="2" id="node${i}"/>
<path d="${path}" fill="none" stroke="#b7ebff" stroke-width="3" stroke-linejoin="round"/>
<text text-anchor="middle" y="64" font-size="21" fill="white">${name}</text></g>`,
  )
  .join('');
function plan(mode) {
  const steps = [
    [0, 1, 16, 'DNS query', 'The browser asks a resolver for the address of the website.'],
    [
      1,
      0,
      20,
      'DNS answer',
      'The resolver returns an IP address. The browser can cache it for the lifetime of the DNS record.',
    ],
    [
      0,
      2,
      32,
      'TCP connection',
      'The browser and server establish a reliable connection. The animation groups the handshake into one step.',
    ],
    [
      2,
      0,
      36,
      'TLS handshake',
      'The browser verifies the server certificate and both sides agree on keys for the encrypted connection.',
    ],
    [0, 2, 17, 'HTTP request', 'The browser asks for the projects page over the encrypted connection.'],
    [2, 3, 5, 'Database query', 'The web application requests the public project records.'],
    [
      3,
      2,
      9,
      'Project records',
      'The database returns matching records. The application uses them to build a page.',
    ],
    [
      2,
      0,
      42,
      'HTTP response',
      'The server returns a 200 OK response containing the page. The browser can now render it.',
    ],
  ];
  if (mode === 'warm')
    steps.splice(0, 2, [
      0,
      0,
      1,
      'Local DNS cache',
      'A valid cached address lets the browser skip the resolver.',
    ]);
  if (mode === 'fail')
    return [
      steps[0],
      [
        1,
        0,
        22,
        'Name not found',
        'The resolver reports NXDOMAIN. The browser cannot reach the server, so no HTTP request is sent.',
      ],
    ];
  if (mode === 'slow') for (const step of steps) if (step.includes(0)) step[2] *= 5;
  return steps;
}
let steps, index, elapsed, last, playing, frame, started;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const duration = () => 900 + Math.min(1600, steps[index][2] * 12);
function place() {
  const [from, to] = steps[index],
    [x, y] = nodes[from],
    [u, v] = nodes[to];
  const p = reduced.matches ? Number(elapsed >= duration()) : Math.min(1, elapsed / duration());
  byId('packet').setAttribute('cx', x + (u - x) * p);
  byId('packet').setAttribute('cy', y + (v - y) * p);
  byId('packet').style.visibility = started && from !== to ? 'visible' : 'hidden';
}
function show() {
  const [from, to, , title, explain] = steps[index],
    [x, y] = nodes[from],
    [u, v] = nodes[to];
  byId('trail').setAttribute('d', started ? 'M' + x + ' ' + y + 'L' + u + ' ' + v : '');
  nodes.forEach((_, i) =>
    byId('node' + i).setAttribute('stroke', started && [from, to].includes(i) ? '#7ae2ff' : '#617497'),
  );
  const total = steps.slice(0, started ? index + 1 : 0).reduce((n, s) => n + s[2], 0);
  byId('timing').textContent = total + ' ms';
  byId('phase').textContent = started ? 'Step ' + (index + 1) + ' / ' + steps.length : 'Ready';
  byId('title').textContent = started ? title : 'Where does a request go?';
  byId('explain').textContent = started
    ? explain
    : 'Send a request to watch the full trip, or step through it at your own pace.';
  Array.from(byId('timeline').children).forEach((b, i) =>
    b.setAttribute('aria-current', started && i === index),
  );
  byId('step').disabled = started && index === steps.length - 1 && elapsed >= duration();
  place();
}
function pause() {
  playing = false;
  cancelAnimationFrame(frame);
  byId('play').textContent = !started
    ? 'Send request'
    : elapsed >= duration() && index === steps.length - 1
      ? 'Replay'
      : 'Resume';
}
function jump(i) {
  index = i;
  started = true;
  elapsed = duration();
  pause();
  show();
}
function reset() {
  steps = plan(byId('scenario').value);
  index = 0;
  elapsed = 0;
  started = false;
  pause();
  const max = Math.max(...steps.map((s) => s[2]));
  byId('timeline').replaceChildren(
    ...steps.map((step, i) => {
      const button = document.createElement('button');
      button.innerHTML =
        step[3] +
        '<i style="width:' +
        Math.max(1, (step[2] / max) * 100) +
        '%"></i><span>' +
        step[2] +
        ' ms</span>';
      button.onclick = () => jump(i);
      return button;
    }),
  );
  show();
}
function tick(t) {
  elapsed += t - last;
  last = t;
  place();
  if (elapsed >= duration()) {
    if (index === steps.length - 1) {
      pause();
      show();
      return;
    }
    index++;
    elapsed = 0;
    show();
  }
  frame = requestAnimationFrame(tick);
}
byId('play').onclick = () => {
  if (playing) return pause();
  if (elapsed >= duration()) {
    index = (index + 1) % steps.length;
    elapsed = 0;
  }
  started = playing = true;
  last = performance.now();
  show();
  byId('play').textContent = 'Pause';
  frame = requestAnimationFrame(tick);
};
byId('step').onclick = () =>
  jump(started && elapsed >= duration() ? Math.min(index + 1, steps.length - 1) : index);
byId('reset').onclick = byId('scenario').onchange = reset;
onHide(pause);
reset();
