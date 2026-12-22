const canvas = byId('preview'),
  ctx = canvas.getContext('2d'),
  key = 'm190.bench.v1';
const metrics = ['cpu', 'gpu', 'fps'];
let historyRows = [],
  controller = null;
const display = (n) => (Number.isFinite(n) ? n.toFixed(1) : 'Unavailable');
function trace(t) {
  ctx.fillStyle = '#070d1b';
  ctx.fillRect(0, 0, 800, 220);
  for (let i = 0; i < 2000; i++) {
    const x = (i * 71 + t * 0.07) % 800;
    const wave = Math.sin(i * 0.62 + t * 0.002) * 16 + Math.sin(x * 0.012 + t * 0.002) * 36;
    ctx.fillStyle = ['#85f2ca', '#70baff', '#b291ff', '#4b6fa7'][i % 4];
    ctx.fillRect(x, 110 + wave + Math.sin(x * 0.021 + (i % 4)) * 48, 2, 2);
  }
}
trace(0);
byId('hardware').textContent =
  (navigator.hardwareConcurrency || 'Unknown') +
  ' logical processors reported · ' +
  screen.width +
  ' × ' +
  screen.height +
  ' CSS pixels · ' +
  devicePixelRatio +
  '× pixel ratio';
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(data))
    historyRows = data
      .filter(
        (row) =>
          Number.isFinite(row?.time) && metrics.every((k) => row[k] === null || Number.isFinite(row[k])),
      )
      .slice(0, 6);
} catch {}
function historyTable() {
  const body = byId('history');
  body.replaceChildren();
  historyRows.forEach((row) => {
    const tr = body.insertRow();
    tr.insertCell().textContent = new Date(row.time).toLocaleString();
    for (const k of metrics) tr.insertCell().textContent = display(row[k]);
  });
  byId('saved').textContent = historyRows.length
    ? 'Showing the last six runs in this browser.'
    : 'Complete a run to compare results.';
  byId('export').disabled = !historyRows.length;
}
historyTable();
function cpu(signal) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('cpu.js');
    const done = (result) => {
      worker.terminate();
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      resolve(result);
    };
    const abort = () => done(null),
      timer = setTimeout(abort, 6500);
    signal.addEventListener('abort', abort);
    worker.onmessage = (e) => done(e.data.speed);
    worker.onerror = abort;
  });
}
function frames(signal, duration, draw) {
  return new Promise((resolve, reject) => {
    let start,
      count = 0,
      id;
    function finish(result) {
      cancelAnimationFrame(id);
      signal.removeEventListener('abort', abort);
      resolve(result);
    }
    const abort = () => finish(null);
    signal.addEventListener('abort', abort);
    function tick(t) {
      if (start === undefined) start = t;
      if (t - start >= duration) return finish((count * 1000) / (t - start));
      try {
        draw(t);
      } catch (e) {
        finish(null);
        return;
      }
      count++;
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
  });
}
async function gpu(signal) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 512;
  const gl = surface.getContext('webgl', { antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    gl.deleteShader(s);
  }
  try {
    shader(gl.VERTEX_SHADER, 'attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}');
    shader(
      gl.FRAGMENT_SHADER,
      `precision mediump float;
      uniform float phase;
      void main(){
        vec2 uv=gl_FragCoord.xy/512.;
        for(int i=0;i<12;i++) uv=sin(uv.yx*2.8+phase)+uv*.4;
        gl_FragColor=vec4(.5+.5*uv,.9,1.);
      }`,
    );
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'point'),
      phase = gl.getUniformLocation(prog, 'phase');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const pixel = new Uint8Array(4);
    let elapsed = 0,
      count = 0;
    function batch() {
      const start = performance.now();
      for (let i = 0; i < 4; i++) {
        gl.uniform1f(phase, ++count * 0.003);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(256, 256, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      }
      elapsed += performance.now() - start;
    }
    batch();
    elapsed = 0;
    count = 0;
    await frames(signal, 1450, batch);
    if (!elapsed || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return null;
    return (512 * 512 * count) / elapsed / 1000;
  } finally {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
byId('run').onclick = async () => {
  if (controller) return;
  controller = new AbortController();
  const { signal } = controller,
    record = { time: Date.now() };
  byId('run').disabled = true;
  byId('cancel').disabled = false;
  byId('progress').value = 0;
  metrics.forEach((k) => (byId(k).textContent = '—'));
  try {
    for (const [k, label, run] of [
      ['cpu', 'CPU', cpu],
      ['gpu', 'WebGL', gpu],
      ['fps', 'Canvas', (s) => frames(s, 2000, trace)],
    ]) {
      byId('status').textContent = 'Testing ' + label + '…';
      try {
        record[k] = await run(signal);
      } catch {
        record[k] = null;
      }
      if (signal.aborted) {
        byId('status').textContent = 'Stopped. Partial results discarded.';
        return;
      }
      byId(k).textContent = display(record[k]);
      byId('progress').value++;
    }
    historyRows = [record, ...historyRows].slice(0, 6);
    historyTable();
    byId('status').textContent = metrics.some((k) => record[k] === null)
      ? 'Finished with unavailable tests.'
      : 'Complete';
    try {
      localStorage.setItem(key, JSON.stringify(historyRows));
    } catch {
      byId('saved').textContent = 'Storage unavailable. Results last for this visit.';
    }
  } finally {
    controller = null;
    byId('run').disabled = false;
    byId('cancel').disabled = true;
  }
};
byId('cancel').onclick = () => controller?.abort();
onHide(() => controller?.abort());
byId('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            version: 1,
            units: { cpu: 'M loops/s', gpu: 'M pixels/s', fps: 'frames/s' },
            runs: historyRows,
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  );
  link.download = 'm190-benchmark.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
