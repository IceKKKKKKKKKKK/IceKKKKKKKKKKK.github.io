// The project intro and the plain page both lead into the same garden.
(() => {
  const root = document.documentElement;
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const WAIT = 10000;  // the ember theme turns by itself after this long
  const CRY = 2100;    // how long the eyes cry before they change
  const SOB = 900;     // the same when the reader asked to leave the ember theme
  const STAY = 20000;  // how long the garden lasts
  const VISIT = 15000; // a visit this long brings the garden to the plain page
  const GROW = 2600;   // how long the garden takes to grow
  const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
  const rand = Math.random;

  const rift = document.getElementById('rift');
  const watchers = document.querySelector('.watchers');
  const wordmark = document.getElementById('wordmark');
  if (!rift || !watchers || !wordmark) return;

  const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('bloom.css', document.currentScript.src).href });
  sheet.onload = start;
  document.head.append(sheet);

  // ---- the eyes -------------------------------------------------------------------------------
  // One eye on a 14 by 14 grid: a heavy upper lid (T) over a round iris. G is the theme colour,
  // D the pupil, M and m the iris getting lighter towards its foot, L the light there, W and w the
  // two sparkles. Both eyes use it as it is, so the sparkles sit on the same side; the lashes and
  // the blush are mirrored.
  const EYE = [
    '..TTTTTTTTTT..',
    '.TTTTTTTTTTTT.',
    'TTGGDDDDDDGGTT',
    '.GGDDDDDDDDGG.',
    'GGDWWWDDDDDDGG',
    'GGDWWWDDDDDDGG',
    'GGDWWWDDDDDDGG',
    'GGMDDDDDDDDMGG',
    'GGMMDDDDDwwMGG',
    'GGMMMMDDMwwMGG',
    '.GGmMMMMMMmGG.',
    '.GGGmLLLLmGGG.',
    '..GGGGGGGGGG..',
    '....GGGGGG....',
  ];
  const LASHES = [[-1, 1], [-2, 0], [0, 0], [0, -1]];
  const BLUSH = [[0, 16], [1, 15], [2, 16], [3, 15], [4, 16], [5, 15]];
  const square = (x, y) => `M${x} ${y}h1v1h-1z`;
  function eyeArt(right) {
    const paths = {};
    EYE.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') paths[c] = (paths[c] || '') + square(x, y); }));
    const side = cells => cells.map(([x, y]) => square(right ? 13 - x : x, y)).join('');
    paths.T += side(LASHES);
    const body = Object.entries(paths).map(([c, d]) => `<path class="moe-${c}" d="${d}"/>`).join('');
    return `<g class="moe-lid">${body}</g><path class="moe-blush" d="${side(BLUSH)}"/>`;
  }
  // With a cold gust each eye squeezes in toward the nose. Keep the same cell size
  // and centre as the garden eyes, in both the signature and its small dock.
  function shiveringEye(right) {
    const stripe = (x, y, w) => `M${x} ${y}h${w}v1h-${w}z`;
    const steps = Array.from({ length: 6 }, (_, i) => i);
    const lid = slope => steps.map(i => stripe(2 + i, 6 + (5 - i) * slope, 3)).join('');
    const wind = [-2, -5].map(x => steps.map(i => square(x + (i % 2), 3 + i)).join('')).join('');
    return `<g class="frost-eye" transform="${right ? 'translate(14 0) scale(-1 1)' : ''}">
      <g class="frost-lid">
        <path fill="#e9fbff" d="${lid(-1)}"/>
        <path fill="#b4e5ff" d="${lid(1)}"/>
        <path fill="#f1f8f1" d="M8 6h3v1H8zM7 5h2v1H7z"/>
        <path fill="#79bce6" d="M2 6h4v1H2z"/>
      </g>
      <path class="frost-wind" fill="#a5dfef" d="${wind}"/>
      <path fill="#ff8987" d="M0 13h1v2H0zM2 13h1v2H2zM4 13h1v2H4z"/>
      <path fill="#ffb7a1" d="M1 13h1v1H1zM3 13h1v1H3zM5 13h1v1H5z"/>
      <path class="frost-flake" fill="#f6ffff" d="M12 -2h1v5h-1zM11 0h3v1h-3z"/>
    </g>`;
  }
  // In autumn the eyes smile: two golden arcs with warm cheeks, and a maple leaf that has landed
  // over the right one. The right eye is the mirror of the left.
  const MAPLE = { F: '#ffdb74', T: '#fff2c8', H: '#ffd78a', G: '#ffb43c', O: '#e87926', L: '#f75b2c', P: '#ff8064', p: '#ffc298' };
  const SMILE = [
    '....FFFFF.....',
    '..FFTTTTTFF...',
    '.FTTTTTTTTTF..',
    '.TTHH...HHTTF.',
    'TTH.......HTTF',
    'HH.........HHG',
    'G...........G.',
  ];
  const FLUSH = ['..p..p..p.', '.pP.pP.pP.', '.P..P..P..'];
  const LANDED = ['...F...', '.F.G.F.', '.FGGGO.', 'GGGGOOO', '.GOOOL.', '..LLL..', '...O...'];
  function mapleEye(right) {
    const draw = (rows, left, top) => {
      const paths = {};
      rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (c !== '.') paths[c] = (paths[c] || '') + square(right ? 13 - left - x : left + x, top + y);
      }));
      return Object.entries(paths).map(([c, d]) => `<path fill="${MAPLE[c]}" d="${d}"/>`).join('');
    };
    return `<g class="maple-eye"><g class="maple-lid">${draw(SMILE, 0, 4)}</g><g class="maple-flush">${draw(FLUSH, 0, 12)}</g>
      ${right ? `<g class="maple-leaf">${draw(LANDED, -2, -3)}</g>` : ''}</g>`;
  }
  function eyeNode(right, transform) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', transform);
    if (right) g.classList.add('moe-right');
    g.innerHTML = eyeArt(right) + shiveringEye(right) + mapleEye(right);
    return g;
  }
  function drawEyes() {
    // In the strip the pair is centred on 16 and 56 of a 72 by 18 drawing that is 82 px wide.
    // The scale makes each square of an eye two pixels there, so the eyes are larger than the green pair.
    const pair = document.createElementNS(NS, 'g');
    pair.classList.add('moe');
    pair.setAttribute('shape-rendering', 'crispEdges');
    pair.append(eyeNode(false, 'translate(3.71 -3.29) scale(1.756)'), eyeNode(true, 'translate(43.71 -3.29) scale(1.756)'));
    watchers.append(pair);
    // In the name each eye is drawn 8 by 6 around (4, 3).
    wordmark.querySelectorAll('.eye').forEach((eye, i) => {
      const g = eyeNode(i === 1, 'translate(-.2 -1.2) scale(.6)');
      g.classList.add('moe');
      g.setAttribute('shape-rendering', 'crispEdges');
      eye.append(g);
    });
  }

  // Where the eyes are on screen right now: the pair in the strip when it is down, else the two in the name.
  function eyesOnScreen() {
    const r = watchers.getBoundingClientRect();
    if (r.width && r.bottom > 8) {
      return [16, 56].map(x => ({ x: r.left + r.width * x / 72, y: r.top + r.height * 14 / 18, half: r.width * 7 / 72, unit: 2 }));
    }
    return [...wordmark.querySelectorAll('.eye')].map(eye => eye.getBoundingClientRect()).filter(b => b.width && b.bottom > 0)
      .map(b => ({ x: b.left + b.width / 2, y: b.bottom - b.height * .15, half: b.width * .4, unit: b.width >= 26 ? 2 : 1 }));
  }

  // Tears are small pixel drops that leave an eye's lower lid and fall past the strip.
  let tears, crying = 0;
  function cry() {
    tears = Object.assign(document.createElement('div'), { id: 'bloom-tears' });
    tears.setAttribute('aria-hidden', 'true');
    document.body.append(tears);
    let n = 0;
    const drop = () => {
      const eyes = eyesOnScreen();
      const eye = eyes[n % 2] || eyes[0];
      if (eye) {
        const tear = document.createElement('i');
        const fall = (34 + rand() * 26) * eye.unit / 2 + 14, frames = 9;
        tear.style.cssText = `left:${Math.round(eye.x + (n % 4 < 2 ? -1 : 1) * eye.half * (.45 + rand() * .4))}px;top:${Math.round(eye.y)}px;--u:${eye.unit}px`;
        tears.append(tear);
        // Falling faster as it goes, a pixel step at a time.
        const steps = Array.from({ length: frames + 1 }, (_, i) => ({
          transform: `translateY(${Math.round(fall * (i / frames) ** 1.8 / eye.unit) * eye.unit}px)`, opacity: i > frames - 2 ? 0 : 1, easing: 'step-end',
        }));
        tear.animate(steps, { duration: 640 + rand() * 200, fill: 'forwards' }).onfinish = () => tear.remove();
      }
      n++;
    };
    drop();
    crying = setInterval(drop, 150);
  }
  function dry() {
    clearInterval(crying);
    tears?.remove();
    tears = null;
  }

  // ---- the plants -----------------------------------------------------------------------------
  // The garden is a second canvas over the cracks, at the same pixel-art resolution. The cracks
  // home.js painted stay in sight as cooled rock, and the plants are rooted in them: at each root,
  // mostly a place where seams meet, creeper covers a short stretch of seam, and a flower stalk, a
  // seedling or a tuft of grass grows up from it over the bare rock.
  const garden = Object.assign(document.createElement('canvas'), { id: 'bloom-garden' });
  garden.setAttribute('aria-hidden', 'true');
  const VINE = ['#1c5230', '#27733f', '#37984f', '#5cc873'];
  const LEAF = ['#7be695', '#a8ffbd', '#4fbf6a'];
  const FLOWERS = [
    { petal: '#ffb7cf', ring: '#ff8fb1', heart: '#ffe068', big: true, share: .4 },
    { petal: '#fff0f5', ring: '#ffc4d6', heart: '#ffd24a', big: true, share: .2 },
    { petal: '#ffc4d6', ring: '#ffc4d6', heart: '#fff3b0', big: false, share: .16 },
    { petal: '#ffe068', ring: '#ffe068', heart: '#ff9d3c', big: false, share: .12 },
    { petal: '#cdb4ff', ring: '#cdb4ff', heart: '#fff3b0', big: false, share: .12 },
  ];
  const BIG = ['.PPP.', 'PPRPP', 'PRHRP', 'PPRPP', '.PPP.'], SMALL = ['.P.', 'PHP', '.P.'];
  // Sixteen points on a ring around a pixel. Seams that cross it three times or more meet there.
  const RING = [[5, 0], [5, 2], [4, 4], [2, 5], [0, 5], [-2, 5], [-4, 4], [-5, 2], [-5, 0], [-5, -2], [-4, -4], [-2, -5], [0, -5], [2, -5], [4, -4], [5, -2]];
  const PLOT = 15;  // one root to a square this wide, in canvas pixels
  let growing = 0, clearing = 0, seed = 1;  // one seed to a garden: sown again after a resize, it is the same garden
  let plants, season;

  function sow(instant) {
    cancelAnimationFrame(growing);
    clearTimeout(clearing);
    const w = garden.width = rift.width, h = garden.height = rift.height;
    const ctx = garden.getContext('2d');
    let data;
    try { data = rift.getContext('2d').getImageData(0, 0, w, h).data; } catch { return; }
    if (!w || !h) return;

    // Hot seams, and the rock a stem may stand on: it ends short of the text, where the cracks fade out.
    const heat = new Uint8Array(w * h), rock = new Uint8Array(w * h);
    for (let i = 0, k = 0; i < w * h; i++, k += 4) {
      if (data[k + 3] > 60) rock[i] = 1;
      if (data[k] > 150 && data[k] > data[k + 2] * 2.4 && data[k + 3] > 34) heat[i] = data[k];
    }
    const alpha = i => clamp(data[4 * i + 3] / 150, .25, 1);
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    let state = seed;
    const rand = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);
    const hot = (x, y) => inside(x, y) && heat[y * w + x] > 0;

    // Everything to draw: [time, x, y, colour, alpha, petal]. A petal is never painted over.
    const cells = [], petalAt = new Float32Array(w * h).fill(Infinity);
    const put = (t, x, y, colour, a) => { if (inside(x, y)) cells.push([t, x, y, colour, a, 0]); };

    // One pixel of creeper on a seam, with now and then a leaf beside it.
    function vine(i, t) {
      const x = i % w, y = (i - x) / w, a = alpha(i);
      // Where the lava ran wide the growth is a thicket: dark inside, with a few lit leaves.
      const deep = x > 1 && y > 1 && x < w - 2 && y < h - 2 && heat[i - 2] && heat[i + 2] && heat[i - 2 * w] && heat[i + 2 * w]
        && heat[i - w - 1] && heat[i - w + 1] && heat[i + w - 1] && heat[i + w + 1];
      const shade = deep ? (rand() < .14 ? 3 : rand() < .5 ? 0 : 1) : clamp(Math.floor((heat[i] - 150) / 27 + rand() * .9), 0, 3);
      put(t, x, y, VINE[shade], a);
      // A leaf: two pixels stepping away from the vine, where there is bare rock.
      if (rand() < .06) {
        const dx = rand() < .5 ? -1 : 1, dy = rand() < .6 ? -1 : 1;
        if (inside(x + 2 * dx, y + dy) && !hot(x + dx, y + dy) && !hot(x + 2 * dx, y + dy)) {
          const colour = LEAF[Math.floor(rand() * 3)];
          put(t + 220 + rand() * 300, x + dx, y + dy, colour, a);
          put(t + 300 + rand() * 300, x + 2 * dx, y + dy, colour, a);
        }
      }
    }
    // Creeper spreads out from a root along the seam and stops after a few dozen pixels.
    const crept = new Int16Array(w * h).fill(-1);
    function creep(root, t) {
      if (crept[root] >= 0) return;
      const reach = 10 + Math.floor(rand() * 40), patch = [root];
      crept[root] = 0;
      for (let head = 0; head < patch.length && patch.length < reach; head++) {
        const i = patch[head], x = i % w, y = (i - x) / w;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const j = (y + dy) * w + x + dx;
          if (!hot(x + dx, y + dy) || !rock[j] || crept[j] >= 0) continue;
          crept[j] = crept[i] + 1;
          patch.push(j);
        }
      }
      for (const i of patch) vine(i, t + crept[i] * 24 + rand() * 60);
    }

    // A stem climbs the rock from (x, y), leaning as it goes, with leaves on alternate sides.
    // It stops where the rock ends. Returns its tip and the time it got there.
    const pace = GROW * .011;
    function climb(x, y, length, t, lean, leafy) {
      let at = x, side = rand() < .5 ? -1 : 1, leaf = 2 + Math.floor(rand() * 3);
      const bend = (rand() - .5) * .06;
      for (let s = 0; s < length; s++) {
        lean = clamp(lean + bend + (rand() - .5) * .1, -.7, .7);
        at += lean;
        let nx = x + clamp(Math.round(at) - x, -1, 1);
        if (!inside(nx, y - 1) || !rock[(y - 1) * w + nx]) {
          if (!inside(x, y - 1) || !rock[(y - 1) * w + x]) break;
          nx = at = x;
          lean *= -.6;
        }
        x = nx; y--; t += pace;
        const a = alpha(y * w + x);
        put(t, x, y, VINE[s < 2 ? 1 : rand() < .2 ? 3 : 2], a);
        if (leafy && s === leaf && s < length - 2) {
          const colour = LEAF[Math.floor(rand() * 3)];
          put(t + 110, x + side, y, colour, a);
          put(t + 190, x + 2 * side, y - 1, colour, a);
          if (length > 16 && rand() < .6) put(t + 260, x + 3 * side, y - 1, colour, a);
          side = -side;
          leaf += 3 + Math.floor(rand() * 3);
        }
      }
      return [x, y, t];
    }
    // Two leaves opening at the top of a stem.
    function crown(x, y, t) {
      const a = alpha(y * w + x), colour = LEAF[Math.floor(rand() * 2)];
      for (const d of [-1, 1]) { put(t + 90, x + d, y - 1, colour, a); put(t + 180, x + 2 * d, y - 2, colour, a); }
    }
    // A flower: a bud, then a small bloom, then its full shape. One that would crowd another stays a bud.
    const wide = Math.ceil(w / 7), taken = new Uint8Array(wide * Math.ceil(h / 7));
    function flower(x, y, t, big) {
      const spot = Math.floor(y / 7) * wide + Math.floor(x / 7), a = Math.max(alpha(y * w + x), .8);
      let pick = rand(), kind = FLOWERS[0];
      for (const f of FLOWERS) { if (pick < f.share) { kind = f; break; } pick -= f.share; }
      const petal = (at, px, py, colour) => {
        if (!inside(px, py)) return;
        cells.push([at, px, py, colour, a, 1]);
        if (at < petalAt[py * w + px]) petalAt[py * w + px] = at;
      };
      const stamp = (at, rows) => rows.forEach((row, r) => [...row].forEach((c, q) => {
        if (c !== '.') petal(at, x + q - (rows.length >> 1), y + r - (rows.length >> 1), c === 'H' ? kind.heart : c === 'R' ? kind.ring : kind.petal);
      }));
      petal(t, x, y, kind.ring);
      if (taken[spot] || x < 3 || y < 3 || x > w - 4 || y > h - 4) return;
      taken[spot] = 1;
      stamp(t + 170, SMALL);
      if (big && kind.big) stamp(t + 360, BIG);
    }
    // A tall stalk, sometimes forked, that ends in a flower, or in leaves when it does not bloom.
    function stalk(x, y, t, blooms) {
      const length = 8 + Math.floor(rand() * 22), foot = y;
      const fork = blooms && length > 13 && rand() < .45 ? Math.floor(length * (.4 + rand() * .25)) : 0;
      let tip = climb(x, y, fork || length, t, (rand() - .5) * .5, true);
      if (fork) {
        const out = rand() < .5 ? -.6 : .6;
        const twig = climb(tip[0], tip[1], 4 + Math.floor(rand() * 6), tip[2], out, false);
        flower(twig[0], twig[1], twig[2] + 120, false);
        tip = climb(tip[0], tip[1], length - fork, tip[2], -out * .4, true);
      }
      if (blooms) flower(tip[0], tip[1], tip[2] + 120, foot - tip[1] > 7);
      else crown(tip[0], tip[1], tip[2]);
    }
    // A seedling: a short stem and its first two leaves.
    function seedling(x, y, t) {
      crown(...climb(x, y, 2 + Math.floor(rand() * 4), t, (rand() - .5) * .3, false));
    }
    // A tuft of grass: a few blades of different heights, the taller ones bent at the tip.
    function tuft(x, y, t) {
      const blades = 3 + Math.floor(rand() * 3);
      for (let b = 0; b < blades; b++) {
        const bx = x + b - (blades >> 1), tall = 2 + Math.floor(rand() * 5), tip = rand() < .5 ? -1 : 1;
        const colour = rand() < .5 ? VINE[3] : rand() < .5 ? VINE[2] : LEAF[2], a = alpha(y * w + clamp(bx, 0, w - 1));
        for (let k = 1; k <= tall; k++) put(t + k * 70 + b * 40, bx + (k === tall && tall > 2 ? tip : 0), y - k, colour, a);
      }
    }

    // The roots: one to a plot, where seams meet if they do there, else anywhere on a seam.
    const across = Math.ceil(w / PLOT), plots = new Int32Array(across * Math.ceil(h / PLOT)).fill(-1), rank = new Float32Array(plots.length);
    for (let i = 0; i < w * h; i++) {
      if (!heat[i] || !rock[i]) continue;
      const x = i % w, y = (i - x) / w;
      let seam = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) seam += hot(x + dx, y + dy);
      if (seam < 4) continue;  // one of the single embers home.js scatters towards the text
      let arms = 0, last = hot(x + RING[15][0], y + RING[15][1]);
      for (const [dx, dy] of RING) { const now = hot(x + dx, y + dy); if (now && !last) arms++; last = now; }
      const score = (arms > 2 ? 2 : 1) + rand(), plot = Math.floor(y / PLOT) * across + Math.floor(x / PLOT);
      if (score > rank[plot]) { rank[plot] = score; plots[plot] = i; }
    }
    // Each root sprouts in its own time, the foot of the window a little ahead of the top.
    plots.forEach((i, plot) => {
      if (i < 0 || rand() > (rank[plot] > 2 ? .92 : .55)) return;
      const x = i % w, y = (i - x) / w, t = (.3 * (1 - y / h) + .7 * rand()) * GROW * .42, kind = rand();
      creep(i, t);
      if (kind < .5) stalk(x, y, t + 160, true);
      else if (kind < .6) stalk(x, y, t + 160, false);
      else if (kind < .8) seedling(x, y, t + 160);
      else tuft(x, y, t + 160);
    });
    const plan = cells.filter(c => c[5] || c[0] <= petalAt[c[2] * w + c[1]]).sort((a, b) => a[0] - b[0]);
    // Keep the wood even where a flower later covers its tip. The last coat of paint
    // on each cell tells winter exactly which petals and leaves to shed.
    {
      const wood = new Map(), surface = new Map();
      for (const c of cells) if (VINE.includes(c[3])) wood.set(c[2] * w + c[1], c);
      for (const c of plan) surface.set(c[2] * w + c[1], c);
      plants = { wood, surface, seed };
    }

    let next = 0;
    const draw = until => {
      for (; next < plan.length && plan[next][0] <= until; next++) {
        const [, x, y, colour, a] = plan[next];
        ctx.clearRect(x, y, 1, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, 1, 1);
      }
    };
    if (instant) {
      draw(Infinity);
      season?.replant(plants);
      return;
    }
    const began = performance.now();
    growing = requestAnimationFrame(function frame(now) {
      draw(now - began);
      if (next < plan.length) growing = requestAnimationFrame(frame);
    });
  }

  // ---- the petals -----------------------------------------------------------------------------
  const sky = Object.assign(document.createElement('canvas'), { id: 'bloom-petals' });
  sky.setAttribute('aria-hidden', 'true');
  const PETAL = [
    ['.PP.', 'PPPp', 'PPp.', '.p..'],
    ['.P..', 'PPP.', 'PPPp', '.pp.'],
    ['..P', '.Pp', 'Pp.'],
    ['PP.', 'PPp', '.pp'],
  ];
  const PINK = [['#ffc4d6', '#ff9dbd'], ['#ffd9e5', '#ffb0c8'], ['#fff0f5', '#ffc4d6']];
  let petals = [], drifting = 0, leaving = 0, fine = 3;
  function measureSky() {
    fine = innerWidth < 700 ? 2 : 3;
    sky.width = Math.ceil(innerWidth / fine);
    sky.height = Math.ceil(innerHeight / fine);
  }
  function petal(first) {
    return {
      x: rand() * (sky.width + 60) - 60, y: -6, wait: first ? rand() * 7 : rand() * 1.5,
      fall: 11 + rand() * 13, drift: 3 + rand() * 6, sway: 4 + rand() * 9, pace: .8 + rand() * 1.3, phase: rand() * 6.3,
      turn: .18 + rand() * .22, shape: Math.floor(rand() * 4), mirror: rand() < .5, ink: PINK[Math.floor(rand() * 3)],
    };
  }
  function paintPetals(time) {
    const ctx = sky.getContext('2d');
    ctx.clearRect(0, 0, sky.width, sky.height);
    for (const p of petals) {
      if (p.wait > 0) continue;
      const rows = PETAL[(p.shape + Math.floor(time / p.turn)) % 4];
      const x = Math.round(p.x + Math.sin(time * p.pace + p.phase) * p.sway), y = Math.round(p.y);
      rows.forEach((row, r) => [...row].forEach((c, q) => {
        if (c === '.') return;
        ctx.fillStyle = p.ink[c === 'P' ? 0 : 1];
        ctx.fillRect(x + (p.mirror ? row.length - 1 - q : q), y + r, 1, 1);
      }));
    }
  }
  function scatter() {
    clearTimeout(leaving);
    cancelAnimationFrame(drifting);
    measureSky();
    const count = clamp(Math.round(innerWidth * innerHeight / 46000), 9, 30);
    petals = Array.from({ length: count }, () => petal(true));
    sky.classList.remove('leaving');
    if (!sky.isConnected) document.body.append(sky);
    if (reduced.matches) {
      // A still frame: a few petals caught in the air.
      petals.forEach(p => { p.wait = 0; p.y = rand() * sky.height; });
      return paintPetals(0);
    }
    let last = 0;
    drifting = requestAnimationFrame(function frame(now) {
      drifting = requestAnimationFrame(frame);
      const step = Math.min(50, now - (last || now)) / 1000;
      last = now;
      petals.forEach((p, i) => {
        if (p.wait > 0) { p.wait -= step; return; }
        p.y += p.fall * step;
        p.x += p.drift * step;
        if (p.y > sky.height + 6 || p.x > sky.width + 16) petals[i] = petal(false);
      });
      paintPetals(now / 1000);
    });
  }
  function still() {
    sky.classList.add('leaving');
    clearTimeout(leaving);
    leaving = setTimeout(() => { cancelAnimationFrame(drifting); petals = []; sky.remove(); }, 700);
  }

  // ---- the sequence ---------------------------------------------------------------------------
  let phase = null, turning = 0, closing = 0, seen, button, paused = false, elapsed = 0;

  function begin(asked) {
    if (phase || root.dataset.gaze !== 'ember' || document.getElementById('ask-void')) return;
    elapsed = 0;
    phase = 'cry';
    if (reduced.matches) return bloom();
    root.classList.add('weeping');
    cry();
    turning = setTimeout(bloom, asked ? SOB : CRY);
  }
  function bloom() {
    root.classList.remove('weeping');
    dry();
    // Not behind the black hole, which keeps the ember theme until it resets the page.
    if (root.dataset.gaze !== 'ember' || document.getElementById('ask-void')) { phase = null; return; }
    grow();
  }
  // The garden on the plain page, after a long visit: no ember theme and no tears, the cracks
  // appear already cooled and the anime eyes open in place of the green ones.
  function wake() {
    if (phase || root.dataset.gaze || typeof globalThis.showRift !== 'function') return;
    root.classList.add('bloom-cold');
    globalThis.showRift();
    void getComputedStyle(rift).opacity;  // the cracks were hidden: let them fade in, not jump
    grow();
    setTimeout(() => root.classList.remove('bloom-cold'), 1400);
  }
  function grow() {
    phase = 'bloom';
    elapsed = 0;
    seen = root.dataset.gaze = 'bloom';
    try { globalThis.syncPortrait?.(); } catch {}
    seed = Math.floor(Math.random() * 4294967296);
    sow(reduced.matches);
    scatter();
    place();
  }
  function turnGold() {
    if (reduced.matches || !plants) return close();
    still();
    season = globalThis.autumnGarden?.(garden, plants, firstSnow);
    if (!season) firstSnow();
  }
  function firstSnow(ink) {
    season?.stop();
    season = null;
    if (phase !== 'bloom' || reduced.matches || !plants) return close();
    season = globalThis.winterGarden?.(garden, plants, close, ink);
    if (!season) close();
  }
  // The garden is over: the eyes close, then home.js puts the page back as it first loads.
  function close() {
    if (phase !== 'bloom') return;
    const leave = () => {
      if (phase !== 'bloom') return;
      if (typeof globalThis.endGaze === 'function') globalThis.endGaze();
      else delete root.dataset.gaze;
    };
    if (reduced.matches) return leave();
    root.classList.add('bloom-closing');
    closing = setTimeout(leave, 340);
  }
  // Anything that takes the page out of bloom, or out of the ember theme while the eyes cry.
  function end() {
    clearTimeout(turning);
    elapsed = 0;
    clearTimeout(closing);
    root.classList.remove('weeping', 'wink', 'bloom-closing');
    dry();
    if (phase === 'bloom') {
      if (season) season.stop();
      else still();
      season = plants = null;
      cancelAnimationFrame(growing);
      clearTimeout(clearing);
      clearing = setTimeout(() => garden.getContext('2d').clearRect(0, 0, garden.width, garden.height), 760);
    }
    phase = null;
  }
  function gazeChanged() {
    const gaze = root.dataset.gaze;
    if (gaze === seen) return;
    const was = seen;
    seen = gaze;
    elapsed = 0;
    if (phase) end();
    // Reset from bloom: the cracks fade out as cooled rock, not as lava.
    root.classList.toggle('bloom-out', was === 'bloom' && !gaze);
    if (was === 'bloom' && !gaze) setTimeout(() => root.classList.remove('bloom-out'), 800);
    if (gaze === 'watch') paused = false;
    place();
  }

  // The pair in the strip cannot be clicked (the strip lets every click through), so a button sits over it.
  let placing = 0, winking = 0;
  function place() {
    const r = watchers.getBoundingClientRect();
    const show = (root.dataset.gaze === 'ember' || root.dataset.gaze === 'bloom') && r.width > 0 && r.bottom > 12;
    button.hidden = !show;
    if (!show) return;
    const w = Math.max(r.width + 10, 44), h = Math.max(r.height + 10, 36);
    button.style.cssText = `left:${(r.left + r.width / 2 - w / 2).toFixed(1)}px;top:${(r.top + r.height / 2 - h / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
  }
  function schedulePlace() {
    if (placing || !root.dataset.gaze) return;
    placing = requestAnimationFrame(() => { placing = 0; place(); });
  }

  function start() {
    drawEyes();
    rift.after(garden);
    button = Object.assign(document.createElement('button'), { type: 'button', id: 'bloom-eyes', hidden: true });
    button.setAttribute('aria-label', 'The eyes');
    button.onclick = () => {
      if (phase === 'bloom') {
        root.classList.remove('wink');
        void button.offsetWidth;
        root.classList.add('wink');
        clearTimeout(winking);
        winking = setTimeout(() => root.classList.remove('wink'), 520);
      } else begin();
    };
    (document.getElementById('cool-gaze') || rift).after(button);

    globalThis.pauseGarden = () => { paused = true; };
    globalThis.bloomOut = () => {
      if (document.getElementById('ask-void')) return false;
      if (root.dataset.gaze === 'watch') grow();
      else if (phase === 'cry') { clearTimeout(turning); bloom(); }
      else if (!phase) begin(true);
      return !!phase;
    };
    seen = root.dataset.gaze;
    new MutationObserver(gazeChanged).observe(root, { attributes: true, attributeFilter: ['data-gaze'] });
    addEventListener('scroll', schedulePlace, { passive: true });
    let settle = 0;
    addEventListener('resize', () => {
      schedulePlace();
      if (phase !== 'bloom') return;
      measureSky();
      if (reduced.matches && !season) scatter();
      // home.js repaints the cracks 140 ms after the last resize; the garden follows them.
      clearTimeout(settle);
      settle = setTimeout(() => { if (phase === 'bloom') sow(true); place(); }, 260);
    });
    // The name's dock slides and moves the pair for a moment after the theme changes.
    setInterval(() => { if (root.dataset.gaze) place(); }, 400);
    if (seen === 'ember') { seen = undefined; gazeChanged(); }

    // Count only visible time. Winter and autumn keep their own scene clocks. A busy page can hold
    // a tick back for a second or so, and that time counts; a longer gap is a computer that slept.
    let previous = performance.now();
    setInterval(() => {
      const now = performance.now(), gap = now - previous, dt = gap < 3000 ? gap : 200;
      previous = now;
      if (document.hidden || document.body.classList.contains('open')
        || document.querySelector('#ask-void,dialog[open]') || season || phase === 'cry'
        || root.classList.contains('bloom-closing')) return;
      elapsed += dt;
      if (root.dataset.gaze === 'ember' && elapsed >= WAIT) begin();
      else if (phase === 'bloom' && elapsed >= STAY) turnGold();
      else if (!root.dataset.gaze && !paused && !reduced.matches && elapsed >= VISIT) wake();
    }, 200);
  }
})();
