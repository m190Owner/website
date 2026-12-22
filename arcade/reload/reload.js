(() => {
  'use strict';
  const E = CacheEconomy, $ = id => document.getElementById(id), KEY = 'm190.cache-money.v1';
  let state = E.initial(), persistent = true, invalidSave = false, refreshing = false, nextReload = 0;
  const format = n => Math.floor(n).toLocaleString('en-US');
  const short = n => n >= 1e9 ? (n/1e9).toFixed(1)+'b' : n >= 1e6 ? (n/1e6).toFixed(1)+'m' : n >= 1e4 ? (n/1e3).toFixed(1)+'k' : format(n);
  function read() {
    if (!persistent) return state;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null) return E.initial();
      const value = JSON.parse(raw);
      if (E.valid(value)) return value;
      invalidSave = true;
    } catch (e) {
      if (e instanceof SyntaxError) invalidSave = true; else persistent = false;
    }
    return state;
  }
  function write() {
    if (persistent) try { localStorage.setItem(KEY,JSON.stringify(state)); } catch { persistent = false; }
    $('save-status').textContent = !persistent ? 'Storage unavailable. Reloads are simulated; progress lasts for this visit only.' : invalidSave ? 'An unreadable save was replaced. Your new progress saves automatically.' : 'Saved in this browser automatically. Offline earnings capped at 8 hours.';
    $('save-status').classList.toggle('error', !persistent || invalidSave);
    if (!persistent) document.querySelector('.reload-hint').textContent = 'Storage is blocked. This visit uses simulated reloads.';
  }
  const previous = read(), away = E.settle(previous).bytes - previous.bytes;
  state = E.boot(previous);
  const report = Arcade.track('reload');
  report(Math.floor(state.earned), 1);
  // Only continue automatic reloads through an actual refresh, never a new visit.
  if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') state.autoOn = false;
  nextReload = Date.now() + E.interval(state);
  write();
  $('boot-message').textContent = '> Boot complete. +' + format(E.payout(state)) + ' bytes.' + (away >= 1 ? ' Welcome back: +' + format(away) + ' background bytes.' : ' Let’s build something.');
  const upgradeButtons = {};
  E.upgrades.forEach(u => {
    const row = document.createElement('div'); row.className = 'upgrade';
    const icon = document.createElement('div'); icon.className = 'upgrade-icon'; icon.textContent = u.icon; icon.setAttribute('aria-hidden','true');
    const copy = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'), level = document.createElement('span');
    h.textContent = u.name; p.textContent = u.description; level.className = 'level'; copy.append(h,p,level);
    const button = document.createElement('button'); button.className = 'button'; button.type = 'button';
    button.addEventListener('click', () => {
      const fresh = read(), before = fresh.levels[u.id]; state = E.buy(fresh,u.id);
      if (state.levels[u.id] > before) { $('boot-message').textContent = '> Installed: ' + u.name + ' / level ' + state.levels[u.id] + '.'; if (u.id === 'auto') nextReload = Date.now()+E.interval(state); }
      else $('boot-message').textContent = '> Not enough bytes yet. Keep building.';
      write(); render();
    });
    row.append(icon,copy,button); $('upgrades').append(row); upgradeButtons[u.id] = { button,level };
  });
  const badges = [
    { label:'First boot', test:s=>s.reloads>=1 }, { label:'Serial refresher · 25 boots', test:s=>s.reloads>=25 },
    { label:'On autopilot', test:s=>s.levels.auto>0 }, { label:'1 kilobyte club', test:s=>s.earned>=1024 },
    { label:'Megabyte empire', test:s=>s.earned>=1048576 }
  ].map(b => { const el = document.createElement('span'); el.className = 'achievement'; $('achievements').append(el); return { ...b,el }; });
  function render() {
    report(Math.floor(state.earned));
    $('balance').textContent = short(state.bytes); $('balance').title = format(state.bytes)+' bytes';
    $('per-reload').textContent = '+'+short(E.payout(state)); $('per-second').textContent = format(E.rate(state)); $('reload-count').textContent = short(state.reloads);
    for (const u of E.upgrades) {
      const { button,level } = upgradeButtons[u.id], maxed = state.levels[u.id] >= u.max, cost = E.cost(state,u.id);
      button.disabled = maxed || state.bytes < cost; button.textContent = maxed ? 'MAX' : short(cost)+' B';
      button.setAttribute('aria-label', 'Buy '+u.name+' for '+format(cost)+' bytes');
      level.textContent = 'LVL '+String(state.levels[u.id]).padStart(2,'0') + (u.id==='auto' && state.levels.auto ? ' / '+E.interval(state)/1000+' SEC' : '');
    }
    const target = E.milestones.find(n => n > state.earned) || E.milestones.at(-1), complete = state.earned >= E.milestones.at(-1);
    const rankNames = ['BOOT SECTOR','TINY CACHE','BYTE COLLECTOR','LOCAL LEGEND','CACHE BUILDER','DATA HOARDER','MEMORY BANK','MEGABYTE EMPIRE'];
    const rank = Math.min(E.milestones.filter(n=>state.earned>=n).length,rankNames.length-1);
    $('rank').textContent = rankNames[rank]; $('milestone-label').textContent = complete ? 'Megabyte empire complete!' : format(target)+' lifetime bytes';
    $('milestone-progress').textContent = short(state.earned)+' / '+short(target);
    $('progress-fill').style.width = Math.min(100,state.earned/target*100)+'%';
    $('progress').setAttribute('aria-valuemax',target); $('progress').setAttribute('aria-valuenow',Math.min(target,Math.floor(state.earned)));
    $('milestone-text').textContent = complete ? 'You made a megabyte out of page reloads. Ridiculous. Excellent. Keep going if you like.' : 'Lifetime earned: '+format(state.earned)+' bytes. Spending never takes away your milestones.';
    let earned = 0;
    badges.forEach(b => { const yes = b.test(state); earned += Number(yes); b.el.classList.toggle('earned',yes); b.el.textContent = (yes ? '✓ ' : '○ ')+b.label; });
    $('badge-count').textContent = earned+' / '+badges.length;
    const auto = $('auto-toggle'); auto.disabled = !state.levels.auto; auto.textContent = state.autoOn ? 'Pause auto' : 'Enable auto'; auto.setAttribute('aria-pressed',String(state.autoOn));
    $('auto-status').textContent = !state.levels.auto ? 'Auto refresh is locked.' : !state.autoOn ? 'Auto refresh paused.' : document.hidden || $('reset-dialog').open ? 'Auto refresh paused while away.' : 'Next reload in '+Math.max(0,Math.ceil((nextReload-Date.now())/1000))+'s';
  }
  function reload() {
    if (refreshing) return;
    state = E.settle(read()); write();
    if (persistent) { refreshing = true; $('reload').disabled = true; window.location.reload(); }
    else { state = E.boot(state); report(Math.floor(state.earned), 1); nextReload = Date.now()+E.interval(state); $('boot-message').textContent = '> Simulated reload. +'+format(E.payout(state))+' bytes.'; render(); }
  }
  $('reload').addEventListener('click',reload);
  $('auto-toggle').addEventListener('click', () => { state = E.settle(read()); if (!state.levels.auto) return; state.autoOn = !state.autoOn; nextReload = Date.now()+E.interval(state); write(); render(); });
  $('reset').addEventListener('click', () => { $('reset-dialog').showModal(); render(); });
  $('cancel-reset').addEventListener('click', () => $('reset-dialog').close());
  $('confirm-reset').addEventListener('click', () => { state = E.initial(); nextReload = 0; invalidSave = false; write(); render(); $('reset-dialog').close(); $('boot-message').textContent = '> Fresh start. Your next reload earns the first byte.'; });
  $('reset-dialog').addEventListener('close', () => { nextReload = Date.now()+E.interval(state); render(); });
  document.addEventListener('visibilitychange', () => { nextReload = Date.now()+E.interval(state); state = E.settle(read()); write(); render(); });
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    const previousAuto = state.autoOn, previousInterval = E.interval(state);
    state = E.settle(read());
    if (previousAuto !== state.autoOn || previousInterval !== E.interval(state)) nextReload = Date.now()+E.interval(state);
    render();
  });
  setInterval(() => {
    if (document.hidden || refreshing) return;
    state = E.settle(read()); write(); render();
    if (state.autoOn && state.levels.auto && Date.now() >= nextReload && !$('reset-dialog').open) reload();
  },1000);
  render();
})();
