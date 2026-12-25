/* The small things that need a hand: the driver of the scroll story where the browser has none, films that start when seen, the camera, the notebook's buttons, the doors. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motion = window.motion, root = document.documentElement;
  const base = $('link[rel=stylesheet]').href.replace(/site\.css.*$/, '');
  const seen = (els, fn, o) => { const io = new IntersectionObserver(l => l.forEach(e => fn(e.isIntersecting, e.target, io)), o); els.forEach(e => e && io.observe(e)); };

  // the wake-up button: the page changes height, so he is kept at the scene he was looking at
  $$('.wake').forEach(b => b.addEventListener('click', () => {
    const at = $$('main > section[id]').filter(x => x.getBoundingClientRect().top < innerHeight * .5).pop();
    motion.set(b.dataset.to === 'on');
    const y = at && at.id !== 'top' ? at.getBoundingClientRect().top + scrollY : 0;
    scrollTo(0, y);
    const next = $$('.wake').find(x => x.offsetParent && (at && at.contains(x) || x.closest('.bar'))) || $$('.wake').find(x => x.offsetParent);
    if (next) next.focus({ preventScroll: true });
  }));

  // who asks for less motion got one moment of each strip (the first <source>); once it is switched on, the whole strip
  const strips = () => { if (motion.on) $$('source[data-still]').forEach(x => { x.srcset = ''; x.media = 'not all'; }); };
  addEventListener('motion', strips); strips();

  // the scroll story by hand, for browsers without scroll timelines: story.css holds the scenes, here each is wound to where the page stands.
  // The ranges are those at the end of story.css: change both.
  if (!motion.native && Element.prototype.getAnimations) {
    motion.driver = true; motion.apply();
    let plays = [], due = false;
    const wind = () => {
      due = false; const y = scrollY;
      for (const p of plays) { const q = Math.min(1, Math.max(0, (y - p.a) / (p.b - p.a))); if (q !== p.q) { p.q = q; p.an.currentTime = q * p.len; } }
    };
    const ask = () => { if (!due) { due = true; requestAnimationFrame(wind); } };
    const gather = () => {
      plays = [];
      if (!motion.story || !$('.scene').getAnimations().length) return;      // switched off, or the sheet is still on its way
      const V = innerHeight, W = innerWidth, y = scrollY, box = s => { const r = $(s).getBoundingClientRect(); return [r.top + y, r.height]; };
      const add = (els, a, b) => { for (const e of typeof els === 'string' ? $$(els) : els) for (const an of e.getAnimations()) if (an.animationName) { an.pause(); plays.push({ an, a, b, len: an.effect.getComputedTiming().activeDuration }); } };
      let [top, h] = box('.souk'); const part = (e, a, b) => add(e, top + (h - V) * a, top + (h - V) * b);
      part('.souk .far, .souk .near', 0, .6); part('.passage', 0, .66); part('.note', .56, .72);
      part('.says li:nth-child(1)', .62, .7); part('.says li:nth-child(2)', .7, .78); part('.says li:nth-child(3)', .78, .86);
      [top, h] = box('.road');
      const H = $('.scene').offsetHeight, k = .62, all = k * (10.268 * H - W);
      add('.scene, .gauges i, .road .kerb', top, top + h - V);
      $$('.ways li').forEach((li, i) => {
        const c = getComputedStyle(li), from = i ? k * ((c.getPropertyValue('--x') - .15) * H - W / 2) : 0, to = i < 3 ? k * ((+c.getPropertyValue('--next') + .33) * H - W / 2) : all;
        add($$('.who, .who img', li), top + from, top + to); add($$('.cap', li), top + from, top + to - k * .3 * H);
      });
      [top, h] = box('.hop'); add('.run, .run img', top - V + h * .4, top + h);
      [top, h] = box('.saying'); add('.saying blockquote', top - V, top + h);
      wind();
    };
    addEventListener('scroll', ask, { passive: true }); addEventListener('motion', gather); $('#story').addEventListener('load', gather); addEventListener('load', gather);
    let t; const later = () => { clearTimeout(t); t = setTimeout(gather, 60); };
    if (window.ResizeObserver) new ResizeObserver(later).observe(document.body); addEventListener('resize', later);
    gather();
  }

  // films: nothing is fetched before they come near; whoever saves data or wants no motion starts them by hand
  const thrifty = navigator.connection && navigator.connection.saveData;
  const film = f => {
    let v = $('video', f);
    if (v) return v;
    const n = f.dataset.film + (f.dataset.tall && matchMedia(f.dataset.tall).matches ? '-t' : '-w');
    v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    for (const [src, type] of [[n + '.av1.mp4', 'video/mp4; codecs="av01.0.05M.10"'], [n + '.mp4', 'video/mp4; codecs="avc1.64001f"']]) {
      const s = document.createElement('source'); s.src = base + src; s.type = type; v.append(s);
    }
    $('picture', f).after(v);
    const b = $('.stop', f);
    v.addEventListener('playing', () => { f.classList.remove('waits', 'loads'); f.classList.add('runs', 'shown'); b.setAttribute('aria-label', b.dataset.stop); });
    v.addEventListener('pause', () => { f.classList.remove('runs'); b.setAttribute('aria-label', b.dataset.play); });
    return v;
  };
  const wait = f => { f.classList.remove('loads'); f.classList.add('waits'); };
  const roll = f => { const v = film(f); if (f.dataset.own === 'started' && v.readyState < 3) f.classList.add('loads'); v.play().catch(e => { if (e.name !== 'AbortError') wait(f); }); };
  $$('.film').forEach(f => $('.stop', f).addEventListener('click', () => {
    const v = $('video', f);
    if (v && !v.paused) { f.dataset.own = 'stopped'; v.pause(); } else { f.dataset.own = 'started'; roll(f); }
  }));
  const start = f => { if (f.dataset.own === 'started' || motion.on && !thrifty && f.dataset.own !== 'stopped') roll(f); else if (f.dataset.own !== 'stopped') wait(f); };
  seen($$('.film'), (yes, f) => {
    f.near = yes;
    if (yes) start(f); else { const v = $('video', f); if (v) v.pause(); }
  }, { rootMargin: '10% 0px' });
  addEventListener('motion', () => $$('.film').forEach(f => { f.dataset.own = ''; if (motion.on) { if (f.near) start(f); else if (!thrifty) f.classList.remove('waits'); } else { const v = $('video', f); if (v) v.pause(); wait(f); } }));
  if (!motion.on || thrifty) $$('.film').forEach(wait);

  // the camera keeps the very moment of the film that was seen
  const finder = $('.finder'), shoot = $('.shoot'), prints = $('.prints');
  if (finder) {
    let n = 0;
    shoot.addEventListener('click', () => {
      const v = $('video', finder), film = $('.film', finder), live = film.classList.contains('shown') && v.readyState > 1, pic = live ? v : $('img', finder);
      const take = () => {
        const w = pic.videoWidth || pic.naturalWidth, h = pic.videoHeight || pic.naturalHeight, cut = Math.min(w, h * 4 / 3);
        const p = document.createElement('div'), c = document.createElement('canvas');
        p.className = 'print'; p.style.setProperty('--r', [-5, 4, -1.5, 7][n++ % 4]);
        c.width = 640; c.height = 480; if (w) c.getContext('2d').drawImage(pic, (w - cut) / 2, 0, cut, cut * 3 / 4, 0, 0, 640, 480);
        c.setAttribute('role', 'img'); c.setAttribute('aria-label', shoot.dataset.alt);
        p.append(c); prints.append(p);
        while (prints.children.length > 3) prints.firstChild.remove();
        $('.gaz-done').textContent = shoot.dataset.done;
      };
      finder.classList.remove('flash'); void finder.offsetWidth; finder.classList.add('flash');
      // the film opens on a 0.4 s dissolve (the far herd melts into the standing one): the camera lets it pass, so no print shows two herds at once
      const melt = live ? .45 - v.currentTime : 0;
      if (melt <= 0) take(); else if (v.paused) { v.addEventListener('seeked', take, { once: true }); v.currentTime = .45; } else setTimeout(take, melt * 1000 + 40);
    });
  }

  // the notebook
  const leaves = $('.leaves');
  if (leaves) {
    const s = document.documentElement.dir === 'rtl' ? -1 : 1;
    const turn = k => leaves.scrollBy({ left: k * s * ($('.leaf').offsetWidth + 18), behavior: !motion.on ? 'auto' : 'smooth' });
    // each leaf turns with its way across the window (view timelines run mirrored in right-to-left scrollers, so by hand)
    const all = $$('.leaf'); let due = false;
    const lay = () => { due = false; const w = leaves.clientWidth; for (const l of all) { const r = l.getBoundingClientRect(), v = (w - r.left) / (w + r.width); l.style.setProperty('--v', Math.min(1, Math.max(0, s < 0 ? 1 - v : v)).toFixed(3)); } };
    const ask = () => { if (!due) { due = true; requestAnimationFrame(lay); } };
    leaves.addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); lay(); leaves.classList.add('turns');
    $('.next').addEventListener('click', () => turn(1)); $('.prev').addEventListener('click', () => turn(-1));
  }

  // two doors open for whoever stands before them; the third is still closed
  seen($$('.d1,.d2'), (yes, d, io) => { if (yes) { d.classList.add('open'); io.unobserve(d); } }, { threshold: .45 });

  // the short way in: beside the middle of the story, where no other button stands
  const quick = $('.quick');
  if (quick) {
    const near = {}, set = () => quick.classList.toggle('up', !!(near.life || near.dune || near.book) && !near.road && !near.doors);
    for (const k of ['road', 'life', 'dune', 'book', 'doors']) seen([$('#' + k)], yes => { near[k] = yes; set(); }, { rootMargin: '-20% 0px' });
  }

  // another language opens at the same place of the page
  $$('.langs a').forEach(a => a.addEventListener('click', () => {
    const s = $$('main > section[id]').filter(x => x.getBoundingClientRect().top < innerHeight * .4).pop();
    if (s && s.id !== 'top') a.hash = s.id;
  }));
})();
