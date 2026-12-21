// A cave fairy: the small winged light that, deep in a mine, leads the way to something worth
// finding. Every ten to thirty seconds one flies out of the left eye of the name, wanders to the
// Email link by a path that is never the same twice, rests on it for a few seconds, glows the words
// "contact me" for a second, and bursts into sparks: a hint that a note about work together, or an
// opening, is welcome.
// One at a time, and none while the tab is hidden, the full portrait viewer or a photo is open,
// the black hole has the page, or the visitor asked for less motion.
// Self-contained. A test may shorten the wait with window.FAIRY_WAIT = [min, max] in ms, and reads
// where the fairy is from the data attributes of its canvas.
(() => {
  'use strict';
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const between = (a, b) => a + Math.random() * (b - a);
  const SAY = { en: 'contact me', zh: '联系我' };
  const canvas = document.createElement('canvas');
  canvas.id = 'fairy'; canvas.hidden = true; canvas.setAttribute('aria-hidden', 'true');
  const words = document.createElement('p');
  words.id = 'fairy-say'; words.hidden = true; words.setAttribute('aria-hidden', 'true');
  document.body.append(canvas, words);
  const g = canvas.getContext('2d');

  // The drawing, two cells of wing-beat. b the body, w the wings.
  const BEAT = [[
    '.w.....w.',
    'ww.....ww',
    '.ww.b.ww.',
    '..wbbbw..',
    '...bbb...',
    '....b....',
  ], [
    '.........',
    '....b....',
    '.wwbbbww.',
    'www.b.www',
    'w.......w',
    '.........',
  ]];
  const CELL = 2;
  // Ice blue: the wings, the light around it (an r,g,b), and what it bursts into.
  const INK = { b: '#ffffff', w: 'rgba(168,218,255,.9)' }, LIGHT = '140,200,255';
  const SPARK = ['#ffffff', '#d6eeff', '#9bd0ff', '#5fa6ff'];
  const rgba = alpha => 'rgba(' + LIGHT + ',' + alpha + ')';

  // The Email link that can be seen now: the one in the strip at the bottom, or the one under the
  // name where there is no strip.
  const mail = () => [...document.querySelectorAll('a[href^="mailto:"]')].find(a => {
    const r = a.getBoundingClientRect();
    return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && getComputedStyle(a).visibility !== 'hidden';
  });
  const busy = () => document.hidden || still.matches || document.body.classList.contains('open')
    || !!document.getElementById('ask-void') || !!document.querySelector('dialog[open]');
  const later = () => {
    const [min, max] = Array.isArray(window.FAIRY_WAIT) ? window.FAIRY_WAIT : [10000, 30000];
    setTimeout(spawn, between(min, max));
  };
  // The left eye of the name, where it comes from: the dot on the i of Yangzhi, wherever the name
  // is now (large in the introduction, or small in the strip at the top).
  function eye() {
    const name = document.querySelector('#wordmark');
    if (!name) return null;
    const dot = name.querySelector('.eye'), d = dot && dot.getBoundingClientRect(), n = name.getBoundingClientRect();
    // Where the eye is not drawn as usual, its place in the drawing: x 100 to 108 of 160, y -2 to 4 of -2 to 28.
    const at = d && d.width ? { x: d.left + d.width / 2, y: d.top + d.height / 2 } : { x: n.left + n.width * 104 / 160, y: n.top + n.height * 3 / 30 };
    return n.width && at.x > 0 && at.x < innerWidth && at.y > 0 && at.y < innerHeight ? at : null;
  }

  let ratio = 1;
  function size() {
    ratio = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(innerWidth * ratio), h = Math.round(innerHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  // Out of the eye, the flight, the rest on the link, the words, the burst.
  const SPEED = 92, OUT = 800, REST = 2800, GLOW = 1000, BURST = 950, LIMIT = 30000;
  function spawn() {
    const link = mail(), from = eye();
    if (busy() || !link || !from) return later();
    const said = SAY[(root.lang || '').startsWith('zh') ? 'zh' : 'en'];
    let r = link.getBoundingClientRect();
    let { x, y } = from;
    // What makes this flight its own: how wide and how fast it swings, and which way it leaves the eye.
    const a1 = between(0, 6.3), a2 = between(0, 6.3), a3 = between(0, 6.3);
    const w1 = between(1.1, 2.1), w2 = between(2.6, 3.9), w3 = between(.35, .7), s1 = between(.8, 1.2), s2 = between(.4, .75), s3 = between(.3, .7);
    // Upwards, unless the name is docked in the strip at the top of the window: then there is no room
    // above the eye, and it leaves downwards.
    const away = between(.5, 2.6) * (y < 44 ? 1 : -1);
    const dust = [], sparks = [], streaks = [];
    let phase = 'out', since = 0, t0 = 0, last = 0, shed = 0;

    function over() {
      canvas.hidden = words.hidden = true;
      words.classList.remove('on');
      link.classList.remove('fairy-lit');
      delete canvas.dataset.phase;
      later();
    }
    // Sparks every way, and a few streaks that fly furthest.
    function burst() {
      for (let n = 0; n < 30; n++) {
        const a = between(0, 6.3), v = between(50, 270);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: between(.45, .95), arm: 1 + (Math.random() * 3 | 0), ink: SPARK[Math.random() * SPARK.length | 0], blink: between(0, 6.3) });
      }
      for (let n = 0; n < 10; n++) {
        const a = n / 10 * 6.3 + between(-.25, .25), v = between(360, 640);
        streaks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: between(.4, .7), long: between(14, 30) });
      }
    }
    function frame(now) {
      if (!t0) t0 = last = since = now;
      const dt = Math.min(50, now - last) / 1000, t = (now - t0) / 1000; last = now;
      if (busy() || !link.isConnected) return over();
      size();
      r = link.getBoundingClientRect();
      const to = { x: r.left + r.width / 2, y: r.top - 4 }, dx = to.x - x, dy = to.y - y, far = Math.hypot(dx, dy);
      if (phase === 'out') {
        // Out of the eye, slowly, and to one side.
        x += Math.cos(away) * 34 * dt; y += Math.sin(away) * 34 * dt;
        if (now - since >= OUT) { phase = 'fly'; since = now; }
      } else if (phase === 'fly') {
        // Towards the link, but never straight: the heading swings three ways at once, less and
        // less as it nears. It is kept off the edges of the window.
        // On a long way (a tall phone, from the strip at the top) the swing dies down after ten
        // seconds, so that it arrives by flying and not by the limit.
        const sway = Math.min(1, far / 170) * Math.max(0, 1 - Math.max(0, t - 10) / 5);
        const heading = Math.atan2(dy, dx) + sway * (s1 * Math.sin(t * w1 + a1) + s2 * Math.sin(t * w2 + a2) + s3 * Math.sin(t * w3 + a3));
        const pace = SPEED * (.45 + .55 * Math.min(1, far / 90)) * (1 + .22 * Math.sin(t * 2.3 + a2));
        x += Math.cos(heading) * pace * dt; y += Math.sin(heading) * pace * dt + Math.sin(t * 7 + a1) * 7 * dt;
        x = Math.min(innerWidth - 8, Math.max(8, x)); y = Math.min(innerHeight - 4, Math.max(8, y));
        if (far < 10 || now - t0 > LIMIT) { phase = 'rest'; since = now; }
      } else if (phase === 'rest' || phase === 'glow') {
        // On the link, rising and falling a little as it breathes.
        const gy = to.y + Math.sin(t * 3.1) * 2.2;
        x += (to.x - x) * Math.min(1, dt * 7); y += (gy - y) * Math.min(1, dt * 7);
        if (phase === 'rest' && now - since >= REST) {
          phase = 'glow'; since = now;
          words.textContent = said;
          words.hidden = false;
          const half = words.offsetWidth / 2;
          words.style.left = Math.round(Math.min(innerWidth - half - 6, Math.max(half + 6, to.x))) + 'px';
          words.style.top = Math.round(to.y - 16) + 'px';
          words.classList.remove('on'); void words.offsetWidth; words.classList.add('on');
          link.classList.add('fairy-lit');
        } else if (phase === 'glow' && now - since >= GLOW) {
          phase = 'burst'; since = now;
          words.hidden = true; words.classList.remove('on');
          link.classList.remove('fairy-lit');
          burst();
        }
      } else if (now - since >= BURST) return over();
      canvas.dataset.phase = phase; canvas.dataset.x = Math.round(x); canvas.dataset.y = Math.round(y);

      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, innerWidth, innerHeight);
      if (phase !== 'burst') {
        const seen = Math.min(1, (now - t0) / 500), bright = phase === 'glow' ? 1.5 : 1 + .25 * Math.sin(t * 5);
        // Its light, then the fairy itself, then the dust it sheds.
        const halo = g.createRadialGradient(x, y, 0, x, y, 20);
        halo.addColorStop(0, rgba(.42 * seen * bright)); halo.addColorStop(.45, rgba(.16 * seen * bright)); halo.addColorStop(1, rgba(0));
        g.fillStyle = halo; g.fillRect(x - 20, y - 20, 40, 40);
        g.globalAlpha = seen;
        const rows = BEAT[Math.floor(now / 85) % 2], left = Math.round(x) - 9, top = Math.round(y) - 7;
        rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') { g.fillStyle = INK[row[i]]; g.fillRect(left + i * CELL, top + j * CELL, CELL, CELL); } });
        g.globalAlpha = 1;
        shed += dt;
        if (shed > .075) { shed = 0; dust.push({ x: x + between(-4, 4), y: y + between(0, 5), vx: between(-9, 9), vy: between(4, 20), age: 0, life: between(.4, .8), ink: SPARK[1 + (Math.random() * 3 | 0)] }); }
      }
      for (let n = dust.length - 1; n >= 0; n--) {
        const d = dust[n];
        d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.age > d.life) { dust.splice(n, 1); continue; }
        g.globalAlpha = .8 * (1 - d.age / d.life); g.fillStyle = d.ink;
        g.fillRect(Math.round(d.x), Math.round(d.y), 2, 2);
      }
      if (phase === 'burst') {
        const age = (now - since) / 1000;
        if (age < .16) {
          const flash = g.createRadialGradient(x, y, 0, x, y, 26);
          flash.addColorStop(0, 'rgba(255,255,255,' + (1 - age / .16) + ')'); flash.addColorStop(1, rgba(0));
          g.globalAlpha = 1; g.fillStyle = flash; g.fillRect(x - 26, y - 26, 52, 52);
        }
        // The streaks fly furthest, white at the head and blue behind.
        g.lineWidth = 2; g.lineCap = 'butt';
        for (const s of streaks) {
          s.age += dt; if (s.age > s.life) continue;
          const slow = Math.exp(-2.6 * s.age);
          s.x += s.vx * slow * dt; s.y += s.vy * slow * dt;
          const v = Math.hypot(s.vx, s.vy), tx = s.x - s.vx / v * s.long * slow, ty = s.y - s.vy / v * s.long * slow;
          const line = g.createLinearGradient(s.x, s.y, tx, ty);
          line.addColorStop(0, 'rgba(255,255,255,1)'); line.addColorStop(.35, rgba(.9)); line.addColorStop(1, rgba(0));
          g.globalAlpha = 1 - s.age / s.life; g.strokeStyle = line;
          g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(tx, ty); g.stroke();
        }
        // The sparks are small crosses that slow, sink a little and twinkle out.
        for (const s of sparks) {
          s.age += dt; if (s.age > s.life) continue;
          const slow = Math.exp(-3.4 * s.age);
          s.x += s.vx * slow * dt; s.y += (s.vy * slow + 26 * s.age) * dt;
          g.globalAlpha = (1 - s.age / s.life) * (.6 + .4 * Math.sin(now / 38 + s.blink)); g.fillStyle = s.ink;
          const px = Math.round(s.x), py = Math.round(s.y), arm = s.arm * 2;
          g.fillRect(px - 1, py - 1, 2, 2);
          if (s.arm > 1) { g.fillRect(px - arm, py - 1, arm * 2, 2); g.fillRect(px - 1, py - arm, 2, arm * 2); }
        }
      }
      g.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    size();
    canvas.hidden = false;
    requestAnimationFrame(frame);
  }
  later();
})();
