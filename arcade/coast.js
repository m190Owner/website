(function (root) {
  'use strict';
  function connect(u, onChange) {
    const { id, button, say } = u;
    let world = null,
      until = 0,
      busy = false,
      failed = false,
      lastWait = -1;
    const refresh = button('Refresh world', () => request());
    const wait = () => Math.max(0, Math.ceil((until - Date.now()) / 1000));
    const available = () => !!world && !busy && !failed && !wait();
    function update() {
      refresh.disabled = busy;
      const seconds = wait();
      lastWait = seconds;
      refresh.textContent = busy ? 'Connecting…' : failed ? 'Retry connection' : 'Refresh world';
      onChange({ world, seconds, busy, failed });
    }
    async function request(body, floor = 0) {
      if (busy || (body && !available())) return false;
      busy = true;
      update();
      const controller = new AbortController(),
        timeout = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await root.fetch('coast.php?game=' + id + (floor ? '&floor=' + floor : ''), {
          cache: 'no-store',
          credentials: 'same-origin',
          signal: controller.signal,
          ...(body
            ? {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Arcade': 'coast' },
                body: JSON.stringify(body),
              }
            : {}),
        });
        const data = await response.json();
        if (!response.ok || data.game !== id || !data.world) {
          failed = true;
          say(data.error || 'World unavailable. Try refreshing.');
          return false;
        }
        world = data.world;
        until = Date.now() + data.wait * 1000;
        failed = false;
        return true;
      } catch {
        failed = true;
        say('Connection interrupted. Refresh to check the world before trying again.');
        return false;
      } finally {
        clearTimeout(timeout);
        busy = false;
        update();
      }
    }
    function tick() {
      if (wait() !== lastWait) update();
    }
    function start() {
      if (typeof window !== 'undefined' && window.fetch) request();
      else update();
    }
    return { start, request, available, tick, wait };
  }
  if (typeof module !== 'undefined') module.exports = connect;
  else root.Cabinets.coast = connect;
})(globalThis);
