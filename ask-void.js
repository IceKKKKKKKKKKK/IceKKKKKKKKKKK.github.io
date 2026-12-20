// The black hole that answers a question beyond scope. ask.js loads this only when one is asked.
// The page turns to its ember theme and a small black hole opens in the middle. The dark spreads
// from it while everything on screen breaks into pixels that spiral in. Only when the window is
// black is the sentence typed under the hole. Then the sentence is eaten, the hole closes, and the
// page comes back reset.
// It uses the page's ember theme through the data-gaze attribute and nothing else from home.js,
// apart from asking it (when present) to paint the lava edges and to clear the theme at the end.

const MESSAGE = 'This question is beyond scope.';
const EMBER = ['#9d130f', '#ff3420', '#ff8a26', '#ffe068'];

// Moments in milliseconds from the start.
const REST = 750;    // the hole has opened to its resting size
const HOLE = 850;    // the dark starts to spread from the hole and the page starts to come apart
const DARK = 2350;   // the dark covers the window
// The sentence waits for the dark. These count from the frame that finishes it.
const TYPE = 150;    // the sentence starts
const EAT = 2450;    // the sentence, typed and read, is eaten from the end and the hole closes
const RESET = 2950;  // the page is reset behind the black
const LIFT = 550;    // how long the black takes to lift
const STILL = 2200;  // reduced motion: how long the still frame stays

const clamp = t => Math.max(0, Math.min(1, t));
const sheet = new Promise(done => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('ask-void.css', import.meta.url).href });
  link.onload = link.onerror = done;
  setTimeout(done, 1500);
  document.head.append(link);
});

let running = null;

// Plays once, then calls reset() behind the black. Resolves when the page is usable again.
export function swallow({ reset }) {
  return running ??= sheet.then(() => new Promise(resolve => play(reset, () => { running = null; resolve(); })));
}

function play(reset, finished) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = [];
  const at = (ms, run) => timers.push(setTimeout(run, ms));

  const overlay = document.createElement('div');
  overlay.id = 'ask-void';
  overlay.tabIndex = -1;
  overlay.innerHTML = `<canvas></canvas><div class="void-face"><div class="void-hole"></div><p class="void-text" aria-hidden="true"><span></span><i></i><span></span></p></div><p class="void-sr" role="alert"></p>`;
  const canvas = overlay.querySelector('canvas');
  // The sentence keeps its full width while it is typed, so it does not slide sideways: the part
  // not yet typed is there but invisible, after the caret.
  const [shown, , unseen] = overlay.querySelector('.void-text').children;
  const write = count => { shown.textContent = MESSAGE.slice(0, count); unseen.textContent = MESSAGE.slice(count); };
  write(0);
  if (reduced) overlay.classList.add('still');

  // Nothing behind the overlay can be reached or scrolled until the page is back.
  const behind = [...document.body.children].filter(el => !['SCRIPT', 'STYLE', 'LINK'].includes(el.tagName));
  const wasInert = behind.map(el => el.inert);
  behind.forEach(el => { el.inert = true; });
  const overflow = root.style.overflow;
  root.style.overflow = 'hidden';
  document.body.append(overlay);
  overlay.focus();
  overlay.querySelector('.void-sr').textContent = MESSAGE;

  // Hell mode first, with the lava edges if the page can paint them.
  if (root.dataset.gaze !== 'ember') {
    const rift = document.getElementById('rift');
    try { if (rift && typeof globalThis.paintRift === 'function') { globalThis.paintRift(); rift.hidden = false; } } catch {}
    root.dataset.gaze = 'ember';
  }

  const hidden = [];
  function hide(el) {
    hidden.push([el, el.style.getPropertyValue('visibility'), el.style.getPropertyPriority('visibility')]);
    el.style.setProperty('visibility', 'hidden', 'important');
  }

  let frame = 0, lifted = false, panelFlight;
  function restore() {
    if (lifted) return;
    lifted = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    removeEventListener('keydown', skip, true);
    for (const [el, value, priority] of hidden.reverse()) {
      if (value) el.style.setProperty('visibility', value, priority);
      else el.style.removeProperty('visibility');
    }
    panelFlight?.cancel();
    behind.forEach((el, i) => { el.inert = wasInert[i]; });
    root.style.overflow = overflow;
    reset();
    // Back to the page as it first loads: projects folded, the stereo pair closed, the green theme, the top.
    document.querySelectorAll('.more[aria-expanded="true"]').forEach(button => button.click());
    document.querySelector('#pair:not([hidden]) #back')?.click();
    scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (typeof globalThis.clearGaze === 'function') globalThis.clearGaze();
    else delete root.dataset.gaze;
  }
  function leave(wait) {
    restore();
    overlay.classList.add('gone');
    setTimeout(() => { overlay.remove(); finished(); }, wait);
  }
  // Escape skips straight to the reset, and must not reach the page's own Escape handler.
  function skip(event) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    leave(0);
  }
  addEventListener('keydown', skip, true);

  if (reduced) {
    write(MESSAGE.length);
    at(STILL, () => leave(0));
    return;
  }

  // The sentence and its caret stay out of sight until the window is black, so they never sit on
  // top of the page. draw() calls say() on the frame that finishes the dark; the timer is for a
  // window that gets no frames. Then the sentence is typed, left to be read, and eaten from the end.
  const text = overlay.querySelector('.void-text');
  text.style.visibility = 'hidden';
  let typed = 0, said = false, closing = Infinity;
  const type = () => { write(++typed); if (typed < MESSAGE.length) at(30, type); };
  const eat = () => { write(--typed); if (typed > 0) at(11, eat); };
  function say() {
    if (said) return;
    said = true;
    overlay.style.background = '#000';
    at(TYPE, () => { text.style.visibility = ''; type(); });
    at(EAT, () => { typed = MESSAGE.length; closing = performance.now(); eat(); });
    at(RESET, () => leave(LIFT));
  }
  at(DARK + 400, say);

  // The hole is drawn at pixel-art resolution, centred on the space kept for it above the sentence.
  const face = overlay.querySelector('.void-hole').getBoundingClientRect();
  const pixel = innerWidth < 700 ? 3 : 4;
  const w = canvas.width = Math.ceil(innerWidth / pixel), h = canvas.height = Math.ceil(innerHeight / pixel);
  const cx = (face.left + face.width / 2) / pixel, cy = (face.top + face.height / 2) / pixel;
  const rest = face.width * .35 / pixel;
  const reach = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy)) + 3;
  const ctx = canvas.getContext('2d');
  const dust = [];

  // An element breaks into pixels of its own colour, which start to orbit; the element itself is hidden.
  function shatter(el) {
    const box = el.getBoundingClientRect();
    let colours = null;
    if (el.matches('img,video,canvas')) {
      try {
        const sample = Object.assign(document.createElement('canvas'), { width: 6, height: 4 }).getContext('2d', { willReadFrequently: true });
        sample.drawImage(el, 0, 0, 6, 4);
        colours = sample.getImageData(0, 0, 6, 4).data;
      } catch {}
    }
    const ink = el.matches('iframe,img,video,canvas') ? null : getComputedStyle(el).color;
    const count = Math.min(26, Math.max(2, Math.round(box.width * box.height / 2600)));
    for (let n = 0; n < count && dust.length < 1500; n++) {
      const u = Math.random(), v = Math.random();
      const x = (box.left + u * box.width) / pixel - cx, y = (box.top + v * box.height) / pixel - cy;
      let colour = ink || EMBER[n % 4];
      if (colours) {
        const k = 4 * (Math.floor(v * 4) * 6 + Math.floor(u * 6));
        colour = `rgb(${colours[k]},${colours[k + 1]},${colours[k + 2]})`;
      }
      dust.push({ r: Math.hypot(x, y), a: Math.atan2(y, x), colour, big: n % 5 === 0 });
    }
    hide(el);
  }

  at(HOLE, () => {
    const pieces = [...document.querySelectorAll('main :is(h1,h2,h3,h4,p,li,dt,dd,a,button,label,output,img,video,canvas,iframe,input), #dock, #cool-gaze')]
      .map(el => [el, el.getBoundingClientRect()])
      .filter(([el, r]) => r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && (el.checkVisibility?.() ?? true));
    // Nearest the hole goes first, each a little before the edge of the hole would reach it.
    for (const [el, r] of pieces) {
      const far = Math.hypot((r.left + r.width / 2) / pixel - cx, (r.top + r.height / 2) / pixel - cy) / reach;
      at(clamp(far) * (DARK - HOLE) * .6, () => shatter(el));
    }
    at((DARK - HOLE) * .64, () => document.querySelectorAll('main, #rift').forEach(hide));

    // The strip at the bottom, with the conversation above it, is pulled in whole.
    const chat = document.getElementById('ask');
    if (chat) {
      const box = chat.getBoundingClientRect();
      const x = cx * pixel - (box.left + box.width / 2), y = cy * pixel - (box.top + box.height / 2);
      panelFlight = chat.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) rotate(220deg) scale(.03)` }],
        { delay: 150, duration: 850, easing: 'steps(10,end)', fill: 'forwards' });
    }
  });

  // A glow outside an edge, and a turning rim of ember around it.
  function glow(radius) {
    for (let i = 5; i > 0; i--) {
      ctx.strokeStyle = `rgb(255 52 32/${.36 - i * .06})`;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + i + 1, 0, 7);
      ctx.stroke();
    }
  }
  function rim(radius, now) {
    const spin = now / 300, dashes = 14;
    for (let i = 0; i < dashes; i++) {
      const start = spin * (i % 2 ? 1 : 1.35) + i * 6.283 / dashes;
      ctx.strokeStyle = EMBER[1 + i % 3];
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 1.5 + (i % 3) * 1.5, start, start + .12 + .2 * ((i * 7) % 5) / 5);
      ctx.stroke();
    }
  }

  // The accretion disc is tilted: its far half is drawn behind the hole and its near half in front.
  function disc(radius, fade, now, from, to) {
    if (!radius || !fade) return;
    ctx.setLineDash([3, 2]);
    for (let k = 0; k < 4; k++) {
      ctx.globalAlpha = fade * (1 - k * .2);
      ctx.strokeStyle = EMBER[3 - k];
      ctx.lineDashOffset = -now / (40 + 25 * k);
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * (1.45 + .2 * k), radius * (.16 + .06 * k), -.12, from, to);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  const began = performance.now();
  let last = 0;
  function draw(time) {
    frame = requestAnimationFrame(draw);
    const now = time - began, step = Math.min(50, now - last) / 1000;
    last = now;
    const open = clamp((now - HOLE) / (DARK - HOLE));
    // The hole opens to its resting size and stays there until it closes at the very end.
    const shut = clamp((time - closing) / 420);
    const fade = 1 - shut;
    const radius = Math.round(rest * (1 - (1 - clamp(now / REST)) ** 3) * (1 - shut ** 2));
    // The dark spreads from the hole's edge until it covers the window.
    const dark = open && Math.round(radius + (reach - radius) * open ** 2.4);
    ctx.lineWidth = 1;
    ctx.clearRect(0, 0, w, h);
    // The page sinks into the dark around the hole.
    ctx.fillStyle = `rgb(5 1 2/${.5 * clamp(now / 900) + .3 * clamp((now - HOLE) / 700)})`;
    ctx.fillRect(0, 0, w, h);
    if (open >= 1) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      say();
    } else if (dark) {
      glow(dark);
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx, cy, dark, 0, 7);
      ctx.fill();
      rim(dark, now);
    }

    // What is left of the page keeps falling in, over the dark.
    for (let i = dust.length - 1; i >= 0; i--) {
      const speck = dust[i];
      const pull = (.7 + 2.6 * open) * step;
      speck.r -= speck.r * pull + 14 * pull;
      speck.a += step * (1.8 + 150 / (speck.r + 16));
      if (speck.r <= radius || speck.r < 1.5) { dust.splice(i, 1); continue; }
      ctx.fillStyle = speck.colour;
      const size = speck.big ? 2 : 1;
      ctx.fillRect(Math.round(cx + Math.cos(speck.a) * speck.r), Math.round(cy + Math.sin(speck.a) * speck.r), size, size);
    }
    disc(radius, fade, now, Math.PI, 2 * Math.PI);

    if (radius > 0) {
      ctx.globalAlpha = fade;
      glow(radius);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 7);
      ctx.fill();
      // The light bent around it shows as a bright ring on the edge.
      ctx.globalAlpha = fade;
      for (const [colour, out] of [[EMBER[3], .5], [EMBER[2], 1.5]]) {
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + out, 0, 7);
        ctx.stroke();
      }
      rim(radius, now);
      ctx.globalAlpha = 1;
      disc(radius, fade, now, 0, Math.PI);
    }
  }
  frame = requestAnimationFrame(draw);
}
