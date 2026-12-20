'use strict';
// Genesis: one picture that both generators work on. The two lines of controls under it share one
// state: the level the frame shows (z16 or z17) and how much of the map has been generated.
//
// Every picture is a run of the released models (JiT-B/16) around one real tile, kept as the run
// left it. The frame is 1024×576 at either level. Going from z16 to z17 it closes in on the seed
// tile by ×2, so the z17 frame is the 512×288 of the z16 frame around the middle of that tile.
//
// The map is in one of four states, named after where its outpainting was done:
//   seed  nothing but the seed: the real tile at z16, its super-resolution at z17
//   wide  outpainted at z16; z17 is that picture super-resolved
//   near  the seed super-resolved, then outpainted at z17; z16 is that picture halved, so only
//         the middle of the z16 frame exists
//   both  near, and the rest of the z16 frame outpainted around that middle
// An outpainting run comes with the round in which it filled each 128px quadrant (0: the quadrant
// was given to it), and is replayed in that order.
(() => {
  const view = document.querySelector('#genesis .picture');
  if (!view) return;
  const source = view.querySelector('img');
  const canvas = view.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha:false});
  const seedBox = view.querySelector('.seed-box');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const levelButtons = [...document.querySelectorAll('#zoom-steps button')];
  const levelPlay = document.querySelector('#zoom-play');
  const fillButtons = [...document.querySelectorAll('#fill-steps button')];
  const fillPlay = document.querySelector('#fill-play');

  const W = 1024, H = 576, CELL = 128;
  // The seed tile in the z16 frame, the z17 frame in the z16 frame, and the point of the z16
  // frame that stays where it is while the picture closes in.
  const SEED = [384, 96, 256], INNER = [256, 80], FIXED = [512, 160];

  // Fetched once everything else on the page has been, so that the first press has them.
  const later = name => { const image = new Image(); image.dataset.from = 'assets/research/genesis-' + name + '.webp'; return image; };
  const run = (img, top, rounds) => {
    // The last round that puts anything inside the frame: rows above and below it are not shown.
    const last = Math.max(...rounds.flatMap((row, j) => top + (j + 1) * CELL > 0 && top + j * CELL < H ? row : [0]));
    return {img, top, rounds, last};
  };
  const WIDE16 = run(source, -32, [[5,4,3,2,2,3,4,5],[3,2,1,0,0,1,2,3],[3,2,1,0,0,1,2,3],[5,4,3,2,2,3,4,5],[7,6,5,4,4,5,6,7]]);
  const NEAR17 = run(later('z17-op'), -224, [[7,6,5,4,4,5,6,7],[6,3,2,1,1,2,3,6],[5,2,0,0,0,0,2,5],[4,1,0,0,0,0,1,4],
    [4,1,0,0,0,0,1,4],[5,2,0,0,0,0,2,5],[6,3,2,1,1,2,3,6],[7,6,5,4,4,5,6,7]]);
  const REST16 = run(later('z16-op'), -32, [[6,2,0,0,0,0,2,6],[5,1,0,0,0,0,1,5],[4,1,0,0,0,0,1,4],[4,2,0,0,0,0,2,4],[5,3,2,1,1,2,3,5]]);
  // One super-resolution pass over the outpainted z16 picture. It has no rounds.
  const SHARP17 = {img: later('z17-sr'), top: 0, rounds: null, last: 0};
  const lazy = [NEAR17.img, REST16.img, SHARP17.img];

  // What each level shows in each state: a run, and whether all of it is in or only what it was given.
  const SHOWS = {
    seed: [[WIDE16, false], [NEAR17, false]],
    wide: [[WIDE16, true], [SHARP17, true]],
    near: [[REST16, false], [NEAR17, true]],
    both: [[REST16, true], [NEAR17, true]],
  };
  // The state that outpainting leads to, by the level it is done at. A level that is already
  // whole is not listed.
  const AFTER = [{seed: 'wide', near: 'both'}, {seed: 'near'}];

  // `at` runs from 0 (z16) to 1 (z17). The picture closes in first and gains its detail last.
  // `growing` is an outpainting under way: the level, the rounds that are in, the state it ends in.
  // `tourEnd` is the level Play heads for: the other one, each time the picture arrives.
  let map = 'wide', at = 0, goal = 0, growing = null;
  let frame = 0, fillFrame = 0, touring = false, filling = false, level = -1, tourEnd = 1;

  const ease = t => t * t * (3 - 2 * t);
  const within = t => Math.max(0, Math.min(1, t));
  const scaleAt = t => 2 ** ease(within(t / .6));
  const detailAt = t => ease(within((t - .45) / .55));
  const loaded = image => image.complete && image.naturalWidth > 0;
  const whole = l => !AFTER[l][map];

  function resize() {
    const {width, height} = view.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    paint();
  }
  // One level's picture. A point (x, y) of its frame lands on the canvas at (x*k + dx, y*k + dy),
  // in frame units. A quadrant fades in over the round that filled it; one that is not in yet is
  // a faint outline.
  function drawLevel(l, alpha, lines, k, dx, dy) {
    const [shown, all] = SHOWS[map][l];
    const rounds = growing && growing.level === l ? growing.rounds : all ? shown.last : 0;
    const image = shown.img, ready = loaded(image);
    const px = canvas.width / W, py = canvas.height / H;
    if (!shown.rounds || rounds >= shown.last) {
      if (!ready) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(image, dx * px, dy * py, W * k * px, H * k * py);
      return;
    }
    const side = ready ? image.naturalWidth / W : 0;
    const X = x => Math.round((x * k + dx) * px), Y = y => Math.round((y * k + dy) * py);
    shown.rounds.forEach((row, j) => {
      const top = Math.max(0, shown.top + j * CELL), bottom = Math.min(H, shown.top + (j + 1) * CELL);
      if (bottom <= top) return;
      row.forEach((round, i) => {
        const left = X(i * CELL), right = X((i + 1) * CELL), up = Y(top), down = Y(bottom);
        const part = within(rounds - round + 1);
        if (part < 1 && lines > 0) {
          ctx.globalAlpha = .55 * lines;
          ctx.strokeStyle = '#30322f';
          ctx.lineWidth = 1;
          ctx.strokeRect(left + .5, up + .5, right - left - 1, down - up - 1);
        }
        if (!ready || !part) return;
        ctx.globalAlpha = alpha * part;
        ctx.drawImage(image, i * CELL * side, top * side, CELL * side, (bottom - top) * side, left, up, right - left, down - up);
      });
    });
  }
  function paint() {
    const shows = Math.round(at);
    if (shows !== level) {
      level = shows;
      mark();
    }
    if (!canvas.width || !canvas.height || !loaded(source)) return;
    const s = scaleAt(at), detail = detailAt(at);
    const dx = FIXED[0] * (1 - s), dy = FIXED[1] * (1 - s);
    ctx.globalAlpha = 1;
    // Empty quadrants are a neutral dark, which sits in the green theme and in the ember one.
    ctx.fillStyle = '#0c0d0c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Until the z17 picture has arrived, the z16 one stands in for it, enlarged.
    const finer = loaded(SHOWS[map][1][0].img);
    if (detail < 1 || !finer) drawLevel(0, 1, finer ? 1 - detail : 1, s, dx, dy);
    if (detail > 0 && finer) drawLevel(1, detail, detail, s / 2, dx + INNER[0] * s, dy + INNER[1] * s);
    ctx.globalAlpha = 1;
    canvas.hidden = false;
    // The outline follows the seed tile: the real tile at z16, what was generated from it at z17.
    seedBox.style.left = (SEED[0] * s + dx) / W * 100 + '%';
    seedBox.style.top = (SEED[1] * s + dy) / H * 100 + '%';
    seedBox.style.width = SEED[2] * s / W * 100 + '%';
    seedBox.style.height = SEED[2] * s / H * 100 + '%';
    seedBox.classList.toggle('grown', detail >= .5);
    seedBox.hidden = false;
  }

  const ABOUT = {
    seed: ['One real satellite tile, outlined, in an otherwise empty frame.',
           'The seed tile super-resolved to z17, inside the dashed outline, in an otherwise empty frame.'],
    wide: ['Fields, woods and a village outpainted at z16 around one real satellite tile, which is outlined.',
           'That z16 picture super-resolved to z17. The dashed outline is where the seed tile was.'],
    near: ['The z17 picture halved to z16 in the middle of the frame, around the real tile, which is outlined. The rest of the frame is empty.',
           'The seed tile super-resolved to z17, inside the dashed outline, with fields and a village outpainted around it at z17.'],
    both: ['The z17 picture halved to z16 in the middle, around the real tile, which is outlined, and the rest of the frame outpainted around it at z16.',
           'The seed tile super-resolved to z17, inside the dashed outline, with fields and a village outpainted around it at z17.'],
  };
  const TITLE = ['Genesis · JiT-B/16 · z16 · the outlined tile is real (Esri World Imagery), the rest is generated',
                 'Genesis · JiT-B/16 · z17 · dashed outline: the seed tile, super-resolved ×2 · all of it is generated'];
  // The buttons say where the picture is: its level, and whether only the seed or the whole frame is in.
  function mark() {
    const l = Math.max(0, level);
    levelButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === l)));
    fillButtons[0].setAttribute('aria-pressed', String(map === 'seed'));
    fillButtons[1].setAttribute('aria-pressed', String(whole(l) && !growing));
    fillButtons[0].title = l ? 'Only the seed tile, super-resolved to z17' : 'Only the seed: one real tile · Esri World Imagery · z16';
    fillButtons[1].title = l ? 'The rest of the z17 frame, generated around it' : 'The rest of the z16 frame, generated around it';
    view.title = TITLE[l];
    view.setAttribute('aria-label', 'Genesis, z' + (16 + l) + '. ' + ABOUT[map][l]);
    setTour(touring);
    setFilling(filling);
  }
  const PLAY = 'M2 0v12l10-6z', PAUSE = 'M1 0h3v12H1zM8 0h3v12H8z';
  function setTour(active) {
    touring = active;
    levelPlay.querySelector('path').setAttribute('d', active ? PAUSE : PLAY);
    levelPlay.title = active ? 'Pause' : tourEnd ? 'Super-resolve to z17' : 'Back out to z16';
    levelPlay.setAttribute('aria-label', levelPlay.title);
  }
  function setFilling(active) {
    filling = active;
    fillPlay.querySelector('path').setAttribute('d', active ? PAUSE : PLAY);
    fillPlay.title = active ? 'Pause outpainting'
      : whole(goal) && !growing ? 'Outpaint again, from the seed alone' : 'Outpaint the rest of this frame';
    fillPlay.setAttribute('aria-label', fillPlay.title);
  }

  // An outpainting that was started is finished before the level changes, and the picture is at
  // its level before an outpainting starts: one thing moves at a time.
  function settle() {
    cancelAnimationFrame(fillFrame);
    if (growing) map = growing.to;
    growing = null;
    filling = false;
  }
  function arrive() {
    cancelAnimationFrame(frame);
    at = goal;
    touring = false;
  }
  function zoomTo(to, played = false) {
    settle();
    cancelAnimationFrame(frame);
    goal = to;
    if (!played) tourEnd = to ? 0 : 1;
    const from = at, start = performance.now();
    const duration = reduced.matches ? 0 : Math.abs(to - from) * (played ? 2600 : 900);
    touring = played && duration > 0;
    mark();
    function tick(now) {
      const t = duration ? within((now - start) / duration) : 1;
      at = from + (to - from) * t;
      if (t === 1) {
        touring = false;
        tourEnd = to ? 0 : 1;
      }
      paint();
      if (t < 1) frame = requestAnimationFrame(tick);
      else mark();
    }
    if (duration) frame = requestAnimationFrame(tick);
    else tick(start);
  }
  function pause() {
    cancelAnimationFrame(frame);
    goal = level;
    touring = false;
    mark();
  }
  // Outpaints what the frame is missing at the level it shows. Played, the rounds follow one
  // another slowly enough to be told apart, and a frame that is already whole is grown again
  // from the seed alone. A button gets there quickly.
  function outpaint(played) {
    arrive();
    cancelAnimationFrame(fillFrame);
    fetchLater();
    if (!growing) {
      if (whole(goal)) {
        if (!played) { mark(); return paint(); }
        map = 'seed';
      }
      growing = {level: goal, rounds: 0, to: AFTER[goal][map]};
    }
    const step = growing, last = SHOWS[map][step.level][0].last;
    const from = step.rounds, start = performance.now();
    const duration = reduced.matches && !played ? 0 : (last - from) * (played ? 640 : 90);
    filling = played && duration > 0;
    mark();
    function tick(now) {
      const t = duration ? within((now - start) / duration) : 1;
      const rounds = from + (last - from) * t;
      step.rounds = t === 1 ? last : reduced.matches ? Math.floor(rounds) : rounds;
      if (t === 1) {
        map = step.to;
        growing = null;
        filling = false;
      }
      paint();
      if (t < 1) fillFrame = requestAnimationFrame(tick);
      else mark();
    }
    if (duration) fillFrame = requestAnimationFrame(tick);
    else tick(start);
  }
  function pauseFill() {
    cancelAnimationFrame(fillFrame);
    filling = false;
    mark();
  }
  function onlySeed() {
    arrive();
    settle();
    map = 'seed';
    mark();
    paint();
  }

  levelPlay.onclick = () => touring ? pause() : zoomTo(tourEnd, true);
  const step = delta => zoomTo(within((touring ? level : goal) + delta));
  levelButtons.forEach((button, i) => {
    button.onclick = () => zoomTo(i);
    button.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
      levelButtons[goal].focus();
    };
  });
  fillPlay.onclick = () => filling ? pauseFill() : outpaint(true);
  const fill = [onlySeed, () => outpaint(false)];
  fillButtons.forEach((button, i) => {
    button.onclick = fill[i];
    button.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const to = e.key === 'ArrowRight' ? 1 : 0;
      fill[to]();
      fillButtons[to].focus();
    };
  });
  // A swipe across the picture changes its level.
  let origin;
  view.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || origin) return;
    origin = [e.clientX, e.clientY, e.pointerId];
    view.setPointerCapture(e.pointerId);
  };
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = e => {
    if (!origin || e.pointerId !== origin[2]) return;
    const dx = e.clientX - origin[0], dy = e.clientY - origin[1];
    origin = null;
    if (e.type === 'pointerup' && Math.abs(dx) > 26 && Math.abs(dx) > 1.3 * Math.abs(dy)) step(dx > 0 ? 1 : -1);
  };

  function fetchLater() {
    for (const image of lazy) if (!image.src) image.src = image.dataset.from;
  }
  lazy.forEach(image => image.addEventListener('load', paint));
  if (document.readyState === 'complete') fetchLater(); else window.addEventListener('load', fetchLater);
  source.addEventListener('load', resize);
  new ResizeObserver(resize).observe(view);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (touring) pause();
    if (filling) pauseFill();
  });
  resize();
})();
