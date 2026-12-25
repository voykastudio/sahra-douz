/* The door of the browser game: shows the way while the game loads. Replaces only Godot's own page; its files are untouched.
   After a new export, copy the new sizes of index.pck and index.wasm from its index.html into SIZES (they only feed the bar). */
(() => {
  const SIZES = { 'index.pck': 7342684, 'index.wasm': 32012415 };
  const CONFIG = { args: [], canvasResizePolicy: 2, emscriptenPoolSize: 8, ensureCrossOriginIsolationHeaders: true, executable: 'index', experimentalVK: false, fileSizes: SIZES, focusCanvas: true, gdextensionLibs: [], godotPoolSize: 4 };
  const $ = id => document.getElementById(id), gate = $('gate'), say = $('say'), bar = $('bar'), start = $('start');
  const fail = e => { console.warn(e); say.textContent = gate.dataset.fail; bar.hidden = true; start.hidden = true; $('get').hidden = false; };

  // the caravan walks towards the star as the game comes in
  const c = document.createElement('canvas'); c.width = 900; c.height = 220; document.querySelector('.walkers').append(c);
  const x = c.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let busy = false, gone = false;
  const beast = (px, ph, cloth) => {
    x.save(); x.translate(px, 214 + Math.sin(ph * 2)); x.scale(1.15, 1.15); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#0c0a0c';
    x.lineWidth = 7; for (const [lx, o] of [[-38, 0], [-30, 3.1], [22, 1.6], [30, 4.7]]) { const s = Math.sin(ph + o) * 11, u = Math.max(0, Math.cos(ph + o)) * 7; x.beginPath(); x.moveTo(lx, -58); x.quadraticCurveTo(lx + s * .3 + 5, -34 - u, lx + s, -u); x.stroke(); }
    x.beginPath(); x.moveTo(-50, -62); x.bezierCurveTo(-46, -90, -24, -84, -10, -104); x.bezierCurveTo(4, -122, 16, -92, 30, -86); x.bezierCurveTo(52, -78, 56, -100, 63, -122); x.bezierCurveTo(68, -134, 84, -128, 91, -116); x.bezierCurveTo(88, -106, 78, -110, 74, -108); x.bezierCurveTo(66, -76, 52, -58, 30, -56); x.bezierCurveTo(0, -46, -46, -46, -50, -62); x.fill();
    x.fillStyle = cloth; x.beginPath(); x.ellipse(-4, -82, 25, 23, 0, 0, 7); x.fill(); x.restore();
  };
  const walk = t => {
    x.clearRect(0, 0, 900, 220); const ph = busy && !calm ? t / 260 : 1;
    ['#a23f25', '#3d6596', '#8a6a3c', '#a23f25'].forEach((k, i) => beast(130 + i * 165, ph + i * 1.7, k));
    x.fillStyle = '#0c0a0c'; x.beginPath(); x.moveTo(792, 214); x.lineTo(800, 150); x.lineTo(822, 150); x.lineTo(830, 214); x.fill(); x.beginPath(); x.arc(811, 140, 9, 0, 7); x.fill();
    x.fillStyle = '#e8d9b6'; x.beginPath(); x.ellipse(811, 133, 12, 7, 0, 0, 7); x.fill();
    x.strokeStyle = '#0c0a0c'; x.lineWidth = 3; x.beginPath(); x.moveTo(838, 112); x.lineTo(836 + Math.sin(ph) * 3, 214); x.stroke();
    if (busy && !calm && !gone) requestAnimationFrame(walk);
  };
  walk(0); gate.style.setProperty('--p', .25);

  const go = () => {
    if (busy) return; busy = true;
    start.hidden = true; bar.hidden = false; say.textContent = gate.dataset.load; requestAnimationFrame(walk);
    const s = document.createElement('script'); s.src = 'index.js';
    s.onerror = () => fail(new Error('index.js'));
    s.onload = () => {
      try {
        const missing = Engine.getMissingFeatures({ threads: false });
        if (missing.length) return fail(missing.join(', '));
        const total = SIZES['index.pck'] + SIZES['index.wasm'];
        new Engine(CONFIG).startGame({ onProgress: n => {
          const p = Math.min(1, n / total); bar.value = p * 100; gate.style.setProperty('--p', .25 + p * .75);
          if (p >= .995) { bar.removeAttribute('value'); say.textContent = gate.dataset.almost; }
        } }).then(() => { gone = true; gate.classList.add('gone'); gate.inert = true; $('canvas').focus(); }, fail);
      } catch (e) { fail(e); }
    };
    document.body.append(s);
  };
  start.addEventListener('click', go);
  if (location.hash === '#go') go();          // he already said yes at the door
})();
