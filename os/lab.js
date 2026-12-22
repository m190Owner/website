if (window.self !== window.top) document.body.classList.add('embedded');
const byId = (id) => document.getElementById(id);
// Hidden iframes do not receive a document visibility change on minimize.
function onHide(stop) {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  if (window.frameElement) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    }).observe(window.frameElement);
  }
}
function canvasView(canvas, draw) {
  const ctx = canvas.getContext('2d');
  let width, height;
  const paint = () => draw(ctx, width, height);
  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }).observe(canvas);
  return () => {
    if (width && height) paint();
  };
}
function gestures(canvas, drag, zoom) {
  const fingers = new Map();
  function distance() {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  canvas.onlostpointercapture = (e) => fingers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const before = fingers.size === 2 ? distance() : 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) drag(e.clientX - old.x, e.clientY - old.y);
    if (before && distance()) zoom(Math.log(distance() / before));
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(-Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode ? 24 : 1))) * 0.003);
    },
    { passive: false },
  );
}
