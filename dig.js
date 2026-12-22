// A groundhog shows the way into the full portrait viewer, which could only be opened from the
// small link in the corner of the portrait. The first time a visitor turns to another view of the
// portrait, something tunnels along the dashed rule of Research, comes up under that link, holds
// the link's arrow up on a shovel and types what it has to say. The animal and its sentence are
// one button that opens the viewer, as the link does. It stays for a quarter of a minute, stepping
// after the arrow when the label beside it changes, then goes back under. It comes once a visit.
// Self-contained: it reads the portrait's frame (same origin) and changes nothing in it. Where the
// frame cannot be read, as from a file:// address, there is simply no groundhog.
(() => {
  'use strict';
  const root = document.documentElement;
  const album = document.querySelector('#album'), media = document.querySelector('#media');
  const pair = document.querySelector('#pair'), rule = document.querySelector('#research > h2');
  if (!album || !media) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const SAY = { en: 'dig this to discover more in detail', zh: '挖开这里，发现更多细节' };
  const NAME = { en: 'Open the full portrait viewer', zh: '打开完整的照片查看器' };
  const tongue = () => (root.lang || '').startsWith('zh') ? 'zh' : 'en';
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // The drawings, one character a cell. g fur, s its shade, p muzzle and belly, k eyes and nose,
  // w t the glint and the teeth, b h the shovel, d e the earth.
  const MOLE = [
    '....sssssss....',
    '..sssssssssss..',
    'sgggggggggggggs',
    'sgggggggggggggs',
    'ggwkgggggggwkgg',
    'ggkkgggggggkkgg',
    'gggpppkkkpppggg',
    'ggpppppkpppppgg',
    'ggpppkkkkkpppgg',
    '.gpppttkttpppg.',
    '.ggppttkttppgg.',
    '..ggpppppppgg..',
    '.ggggggggggggg.',
    'ggggpppppppgggg',
    'ggggpppppppgggg',
    'ggggpppppppgggg',
    'ggggpppppppgggg',
  ];
  const BLADE = ['bbbbb', 'bbbbb', 'bbbbb', 'bbbbb', '.bbb.', '..h..'];
  const MOUND = [
    '........ddddddddd........',
    '.....ddddedddddddddd.....',
    '..dddddddddddddedddddd...',
    'dddeddddddddddddddddddddd',
  ];
  const COLS = MOUND[0].length, MOLE_COL = 2, TOOL_COL = 18, SHAFT = TOOL_COL + 2;

  const NS = 'http://www.w3.org/2000/svg';
  function paint(group, rows, x0, y0) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const c = row[x]; let n = 1;
        while (row[x + n] === c) n++;
        if (c !== '.') {
          const cell = document.createElementNS(NS, 'rect');
          cell.setAttribute('x', x0 + x); cell.setAttribute('y', y0 + y);
          cell.setAttribute('width', n); cell.setAttribute('height', 1);
          cell.setAttribute('class', 'dig-' + c);
          group.append(cell);
        }
        x += n;
      }
    });
  }

  const mole = document.createElement('button');
  mole.type = 'button'; mole.id = 'dig'; mole.hidden = true;
  mole.innerHTML = '<span class="dig-pit"><svg class="dig-beast" aria-hidden="true"><g class="dig-body"></g><g class="dig-tool"></g></svg></span>'
    + '<svg class="dig-mound" aria-hidden="true"></svg><span class="dig-say" aria-hidden="true"><span></span><i></i></span>';
  const beast = mole.querySelector('.dig-beast'), body = mole.querySelector('.dig-body'), tool = mole.querySelector('.dig-tool');
  const mound = mole.querySelector('.dig-mound'), said = mole.querySelector('.dig-say span');
  media.append(mole);

  // The frame: the label of its corner link tells when the view changes, the arrow beside it is
  // what the shovel holds up.
  let label = null, icon = null, seen = '';
  function hook() {
    let doc;
    try { doc = album.contentDocument; } catch { return; }
    const found = doc && doc.querySelector('#smallLabel');
    if (!found || found === label) return;
    label = found; icon = doc.querySelector('#openAll svg'); seen = label.textContent;
    new MutationObserver(turned).observe(label, { childList: true, characterData: true, subtree: true });
  }
  album.addEventListener('load', hook);
  hook();

  // px is the size of a cell, crown the row of the top of its head, reach how far the shovel
  // stands above the bottom of the frame.
  let px = 3, crown = 6, rows = 23, reach = 12, drawn = '';
  function build() {
    const a = album.getBoundingClientRect(), i = icon.getBoundingClientRect();
    px = media.clientWidth < 420 ? 2 : 3;
    reach = clamp(Math.round(a.height - i.bottom - 2), 6, 20);
    crown = Math.ceil((reach + (px === 3 ? 6 : 4)) / px);
    rows = crown + MOLE.length;
    const key = px + ':' + crown;
    if (key !== drawn) {
      drawn = key;
      body.replaceChildren(); tool.replaceChildren(); mound.replaceChildren();
      paint(body, MOLE, MOLE_COL, crown);
      const shovel = BLADE.concat(Array(rows - BLADE.length).fill('..h..'));
      paint(tool, shovel, TOOL_COL, 0);
      // The arm and the paw go up with the shovel.
      paint(tool, ['gggggg', '..gggg'], MOLE_COL + MOLE[0].length - 1, crown + 12);
      paint(mound, MOUND, 0, rows - MOUND.length);
      for (const svg of [beast, mound]) svg.setAttribute('viewBox', '0 0 ' + COLS + ' ' + rows);
    }
    const size = parseFloat(getComputedStyle(mole).fontSize) || 14;
    const set = (name, value) => mole.style.setProperty(name, value + 'px');
    set('--dig-w', COLS * px); set('--dig-rows', rows * px); set('--dig-top', -reach);
    set('--dig-h', rows * px - reach); set('--dig-in', COLS * px + 9);
    set('--dig-pad', Math.max(0, Math.round((crown + 5) * px - reach - .72 * size)));
  }
  // Where it has to stand for its shovel to be under the arrow, as the arrow is now.
  const spot = () => {
    const a = album.getBoundingClientRect(), m = media.getBoundingClientRect(), i = icon.getBoundingClientRect();
    return Math.round(a.left - m.left + i.left + i.width / 2 - (SHAFT + .5) * px);
  };
  let stood = 0;
  function place() {
    const a = album.getBoundingClientRect(), m = media.getBoundingClientRect(), x = stood = spot();
    mole.style.setProperty('--dig-x', x + 'px');
    mole.style.setProperty('--dig-y', Math.round(a.bottom - m.top) + 'px');
    mole.style.setProperty('--dig-max', Math.max(120, Math.floor(m.width - x)) + 'px');
  }

  // The sentence, typed like the rest of the page.
  let text = '';
  const write = count => { said.textContent = text.slice(0, count); };
  function name() { mole.setAttribute('aria-label', NAME[tongue()]); mole.title = NAME[tongue()]; }
  async function type(mine) {
    text = SAY[tongue()];
    mole.classList.remove('idle'); mole.classList.add('say');
    for (let n = still.matches ? text.length : 1; n <= text.length; n++) {
      write(n);
      if (n < text.length) await wait(text[n - 1] === ' ' ? 62 : 36);
      if (mine !== run) return;
    }
    // The language may have changed while it was typing.
    if (text !== SAY[tongue()]) { text = SAY[tongue()]; write(text.length); }
    mole.classList.add('idle');
  }
  document.addEventListener('pagelanguage', event => {
    if (event.detail.phase !== 'after') return;
    name();
    if (state === 'out' && mole.classList.contains('idle')) { text = SAY[tongue()]; write(text.length); }
  });

  // The rule of Research, as it is drawn now: h2::after cannot be measured, so for one moment a
  // real box takes its place. Null when the rule is not there to be seen.
  function ruleBox() {
    if (!rule || (rule.classList.contains('rise') && !rule.classList.contains('in'))) return null;
    const height = parseFloat(getComputedStyle(rule, '::after').height) || 2;
    const probe = document.createElement('i');
    probe.style.cssText = 'flex:1;align-self:center;height:' + height + 'px';
    rule.classList.add('dig-probe'); rule.append(probe);
    const box = probe.getBoundingClientRect();
    probe.remove(); rule.classList.remove('dig-probe');
    const strip = document.querySelector('#ask'), floor = strip ? strip.getBoundingClientRect().top : innerHeight;
    if (box.width < 60 || box.top < 0 || box.bottom > Math.min(innerHeight, floor)) return null;
    return { left: box.left, right: box.right, top: box.top, height };
  }

  // The tunnel. A hump runs along the rule towards the portrait with ripples behind it, then a
  // trail of earth climbs from the rule to where the animal comes up. Resolves on arrival; the
  // earth settles by itself afterwards.
  let soil = null;
  function settle() {
    if (soil) soil.remove();
    soil = null;
    if (rule) rule.classList.remove('dig-live');
  }
  function tunnel(mine) {
    return new Promise(done => {
      const line = ruleBox(), m = mole.getBoundingClientRect();
      const end = { x: m.left + COLS * px / 2, y: m.top - reach + (rows - 2) * px };
      if (!line || line.top - end.y < 12) return done();
      const style = getComputedStyle(rule);
      const ink = { rule: style.getPropertyValue('--rule').trim() || '#384b3e', lit: style.getPropertyValue('--green').trim() || '#85faa1', soil: style.getPropertyValue('--muted').trim() || '#cdd8d0' };
      // It runs to the point of the rule nearest the animal, from whichever end is further away:
      // left to right on a wide page, where the portrait is on the right.
      const to = clamp(end.x, line.left + 9, line.right - 9);
      const from = to - line.left >= line.right - to ? line.left : line.right;
      const dir = Math.sign(to - from) || 1, lineY = line.top + line.height / 2;
      const climb = Math.hypot(end.x - to, end.y - lineY);
      const T1 = clamp(Math.abs(to - from) / .42, 700, 1600), T2 = clamp(climb / .26, 260, 520), TAIL = 520, LAST = 1000;
      const high = px === 3 ? 12 : 8;

      const pad = 26, x0 = Math.floor(Math.min(line.left, end.x) - pad), y0 = Math.floor(end.y - 36);
      const width = Math.ceil(Math.max(line.right, end.x) + pad) - x0, height = Math.ceil(line.top + 24) - y0;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      settle();
      const canvas = soil = document.createElement('canvas');
      canvas.id = 'dig-soil'; canvas.setAttribute('aria-hidden', 'true');
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      canvas.style.cssText = 'left:' + Math.round(x0 + scrollX) + 'px;top:' + Math.round(y0 + scrollY) + 'px;width:' + width + 'px;height:' + height + 'px';
      document.body.append(canvas);
      const g = canvas.getContext('2d');
      const L = line.left - x0, R = line.right - x0, Y = line.top - y0;
      const start = { x: to - x0, y: lineY - y0 }, goal = { x: end.x - x0, y: end.y - y0 };

      const crumbs = [];
      const crumb = (x, y, push, lit) => crumbs.push({ x, y, vx: (Math.random() - .5) * 70 - dir * push, vy: -(50 + Math.random() * 110), born: 0, lit });
      // The earth left along the climb, every few pixels, a little to one side and the other.
      const steps = Math.max(2, Math.round(climb / 7));
      const trail = Array.from({ length: steps }, (_, n) => {
        const u = (n + .5) / steps, side = ((n * 7) % 5 - 2) * 1.5;
        return { u, x: start.x + (goal.x - start.x) * u + side, y: start.y + (goal.y - start.y) * u };
      });

      let t0 = 0, last = 0, arrived = false, back = false;
      function frame(now) {
        if (mine !== run || canvas !== soil) return done();
        if (!t0) t0 = last = now;
        const t = now - t0, dt = Math.min(50, now - last) / 1000; last = now;
        g.setTransform(ratio, 0, 0, ratio, 0, 0);
        g.clearRect(0, 0, width, height);

        const u = clamp(t / T1, 0, 1), eased = u < 1 ? u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * .35 : 1;
        const head = (from - x0) + (to - from) * eased;
        const hump = t < T1 ? Math.min(1, t / 140) : Math.max(0, 1 - (t - T1) / 200);
        const ripple = t < T1 ? 1 : Math.max(0, 1 - (t - T1) / TAIL);
        if (t < T1 + TAIL) {
          for (let x = L; x < R; x += 12) {
            const mid = x + 3, behind = (head - mid) * dir;
            let lift = high * hump * Math.exp(-(((mid - head) / 18) ** 2));
            if (behind > 0) lift += 4.6 * ripple * Math.exp(-behind / 110) * Math.sin(behind / 11 - t / 52);
            lift = Math.round(lift);
            g.fillStyle = Math.abs(lift) >= 2 ? ink.lit : ink.rule;
            g.fillRect(x, Y - lift, Math.min(6, R - x), line.height);
          }
          // Its back shows over the hump, and earth flies behind it.
          if (hump > 0) { g.fillStyle = ink.lit; g.fillRect(Math.round(head) - 4, Math.round(Y - high * hump) - 5, 8, 3); }
          if (t < T1 && hump === 1 && Math.random() < dt * 46) crumb(head + (Math.random() - .5) * 12, Y - high, 46, Math.random() < .3);
        } else if (!back) { back = true; rule.classList.remove('dig-live'); }

        if (t >= T1) {
          const v = clamp((t - T1) / T2, 0, 1);
          for (const dot of trail) {
            if (dot.u > v) break;
            const age = t - T1 - dot.u * T2;
            g.globalAlpha = clamp(1 - (age - 420) / 480, 0, 1);
            g.fillStyle = ink.soil;
            g.fillRect(Math.round(dot.x), Math.round(dot.y), 2, 2);
          }
          g.globalAlpha = 1;
          if (v < 1) {
            g.fillStyle = ink.lit;
            g.fillRect(Math.round(start.x + (goal.x - start.x) * v) - 3, Math.round(start.y + (goal.y - start.y) * v) - 2, 6, 4);
          } else if (!arrived) {
            arrived = true;
            for (let n = 0; n < 12; n++) crumb(goal.x + (Math.random() - .5) * COLS * px * .6, goal.y, 0, n % 3 === 0);
            done();
          }
        }

        for (let n = crumbs.length - 1; n >= 0; n--) {
          const c = crumbs[n];
          c.born += dt; c.vy += 540 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
          if (c.born > .46) { crumbs.splice(n, 1); continue; }
          g.fillStyle = c.lit ? ink.lit : ink.soil;
          g.fillRect(Math.round(c.x), Math.round(c.y), 2, 2);
        }
        if (t < T1 + T2 + LAST) requestAnimationFrame(frame);
        else if (canvas === soil) settle();
      }
      rule.classList.add('dig-live');
      frame(performance.now());
    });
  }

  // Up, and down again. The steps keep the movement on the pixel grid of the drawing.
  const UP = [{ transform: 'translateY(100%)' }, { transform: 'translateY(-7%)', offset: .72 }, { transform: 'translateY(0)' }];
  function rise() {
    mole.classList.add('out');
    if (still.matches) return Promise.resolve();
    return beast.animate(UP, { duration: 440, easing: 'steps(9,end)' }).finished.catch(() => {});
  }
  // The shovel goes up by one cell, and the arrow in the frame with it: but only while the arrow is
  // still over the shovel. A turn of the portrait changes the word beside the arrow and so moves
  // the arrow; the animal does not go after it.
  const lift = by => [{ transform: 'translateY(0)', easing: 'step-end' }, { transform: 'translateY(' + -by + 'px)', offset: .22, easing: 'step-end' }, { transform: 'translateY(0)', offset: .68 }, { transform: 'translateY(0)' }];
  function nudge() {
    if (state !== 'out' || document.hidden || still.matches || !icon) return;
    const under = Math.abs(spot() - stood) <= 2;
    for (const delay of [0, 380]) {
      tool.animate(lift(1), { duration: 380, delay });
      if (under) icon.animate(lift(px), { duration: 380, delay });
    }
  }
  setInterval(nudge, 2600);

  // 'under' until the first turn of the portrait, then 'coming', 'out' for STAY and 'going'. run
  // numbers whatever is in flight, so that anything overtaken stops. Once it has been out it is
  // over: it does not come a second time in the same visit.
  const STAY = 15000;
  let state = 'under', run = 0, wanted = false, fresh = true, over = false, leaving = 0;
  async function surface() {
    const mine = ++run, dig = fresh;
    fresh = false; state = 'coming';
    build(); place(); name();
    text = ''; write(0);
    mole.classList.remove('heap', 'out', 'say', 'idle');
    mole.hidden = false;
    if (dig && !still.matches) { await tunnel(mine); if (mine !== run) return; }
    // If the portrait was turned again during the dig, the arrow has moved: it comes up under where
    // the arrow is now, and from then on stays where it came up.
    place();
    mole.classList.add('heap');
    if (!still.matches) { await wait(210); if (mine !== run) return; }
    await rise();
    if (mine !== run) return;
    state = 'out';
    nudge();
    type(mine);
    leaving = setTimeout(leave, STAY);
  }
  // Back under: the sentence is wiped, the animal sinks, the earth closes.
  async function leave() {
    if (state !== 'out') return;
    const mine = ++run;
    state = 'going'; over = true; wanted = false;
    mole.classList.remove('idle');
    if (!still.matches) {
      for (let n = said.textContent.length; n > 0; n -= 2) { write(n); await wait(18); if (mine !== run) return; }
    }
    write(0); mole.classList.remove('say');
    if (!still.matches) {
      await beast.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'steps(8,end)', fill: 'forwards' }).finished.catch(() => {});
      if (mine !== run) return;
    }
    mole.classList.remove('out');
    beast.getAnimations().forEach(animation => animation.cancel());
    mole.classList.remove('heap');
    if (!still.matches) { await wait(230); if (mine !== run) return; }
    mole.hidden = true; state = 'under';
  }
  function bury() {
    // Sent under after it had come out (the viewer was opened, say), it has had its turn too.
    if (state === 'out' || state === 'going') { over = true; wanted = false; }
    clearTimeout(leaving);
    run++; state = 'under';
    beast.getAnimations().forEach(animation => animation.cancel());
    mole.hidden = true;
    mole.classList.remove('heap', 'out', 'say', 'idle');
    settle();
  }
  // A second visit in winter, independent of the once-only portrait hint. Use the same
  // fur, face, shovel and mound, with a knitted cap pulled down to the eyebrows.
  globalThis.winterDig = kind => {
    if (state !== 'under') bury();
    const pit = document.createElement('div');
    pit.id = 'winter-dig';
    pit.setAttribute('aria-hidden', 'true');
    const group = (parent, name, tag = 'g') => {
      const el = document.createElementNS(NS, tag);
      el.setAttribute('class', name);
      parent.append(el);
      return el;
    };
    const scene = group(pit, 'snow-pit', 'svg');
    scene.setAttribute('viewBox', '0 0 40 30');
    const animal = group(scene, 'snow-beast');
    paint(animal, MOLE, 11, 11);
    const cap = group(animal, 'snow-cap');
    paint(cap, [
      '......rrrrrrr........',
      '....rrRRRRRRRrr......',
      '...rRRRLLLRRRRRr.....',
      '..rRRrrLLRRRRRRRr....',
      '.rRRr.rRRRRRRRRRRr...',
      '.rrr.rRLRRRRRRRRRRr..',
      '.rr..rRRRRRRRRRRRrr..',
      '....rRRRRRRRRRRRrrrr.',
      '....rrrrrrrrrrrrrrrr.',
      '...wwwwwwwwwwwwwwwwww',
      '...wwwPwwwPwwwPwwwPww',
      '...PwwPwwwPwwwPwwwPwP',
      '....PPPPPPPPPPPPPPPP.',
    ], 7, 1);
    paint(group(cap, 'snow-bobble'), ['.www.', 'wwwww', 'wwwww', 'PwwwP', '.PPP.'], 6, 6);
    paint(group(animal, 'snow-blink'), ['ggggggggggggggg','ggkkgggggggkkgg'], 11, 15);
    if (kind !== 'quiet') {
      paint(animal, ['rRRRRRRRRRRRRRr', '.RLLRRRRRRRLLR.', '..RRRrrrrrrrrr.', '..RLR..........', '..RRR..........', '..w.w..........'], 11, 23);
    }
    if (kind === 'gust') {
      const blade = group(animal, 'snow-spade');
      paint(blade, ['.www.', 'wwwww', ...BLADE, ...Array(8).fill('..h..')], 28, 12);
      paint(blade, ['ggggggg', '.gggggg'], 25, 22);
      paint(group(animal, 'snow-spray'), ['....w.', '.w....', '...ww.', 'w.....'], 29, 10);
    } else if (kind === 'lantern') {
      paint(animal, ['gggggg', '.ggggg'], 25, 21);
      paint(group(animal, 'snow-lamp'), ['...h...', '..h.h..', '.hhhhh.', 'hhhhhhh', '.hYYYh.', '.hYwYh.', '.hYwYh.', '.hYYYh.', 'hhhhhhh'], 28, 18);
    }
    paint(animal, ['.ggg......ggg.', 'ggggg....ggggg', 'pspsp....pspsp'], 12, 24);
    paint(group(animal, 'snow-breath'), ['...P..', '.P..PP', '.....P', '..P...'], 4, 18);
    const bank = group(scene, 'snow-bank');
    paint(bank, MOUND, 6, 26);
    paint(bank, [
      '.........wwwwwww.........',
      '.....wwwwwPPPPwwwwww.....',
      '..wwwwPPPPdddddddPPwwww..',
      'wwwPPPdddddddddddddPPPwww',
    ], 6, 25);
    return pit;
  };

  // The states in which the corner link is not there to point at.
  const blocked = () => document.body.classList.contains('open') || (pair && !pair.hidden) || 'room' in root.dataset
    || album.inert || !!document.querySelector('#ask-void, #winter-dig') || !icon || !icon.isConnected || !icon.getBoundingClientRect().width;
  function turned() {
    const now = label.textContent;
    if (now === seen) return;
    seen = now;
    if (state === 'out') return;   // it stays where it is
    if (!wanted && !over && now !== 'Original') { wanted = true; watch(); }
  }
  let watching = 0;
  function watch() {
    if (watching) return;
    const check = () => {
      const no = blocked();
      if (no && state !== 'under') bury();
      if (!wanted) return;
      if (!no && state === 'under') surface();
    };
    watching = setInterval(check, 250);
    check();
    // A new width moves everything: what is on its way starts again without the tunnel.
    let wide = media.clientWidth;
    new ResizeObserver(() => {
      if (media.clientWidth === wide) return;
      wide = media.clientWidth;
      if (state === 'coming') bury();
      else if (state === 'out' && !blocked()) { build(); place(); }
    }).observe(media);
  }
  mole.addEventListener('click', () => {
    try { album.contentWindow.postMessage('portrait:expand', '*'); } catch {}
  });
  // The viewer opening sends it under at once, however it was opened and however soon it closes again.
  addEventListener('message', event => {
    if (event.source === album.contentWindow && event.data === 'portrait:expand' && state !== 'under') bury();
  });
})();
