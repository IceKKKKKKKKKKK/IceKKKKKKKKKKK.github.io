// Education: a school's photographs, one at a time. The photo is on the left, its caption, time and
// coordinates on the right, and a pixel map under them puts a crosshair where it was taken.
// Turned like the portraits at the top of the page: tap the right half of the photo or swipe left
// for the next one, the left half or a swipe right to go back; ← → while the album has focus.
// Everything shown is static HTML in index.html (written by work/edu-gallery-build.py); this only
// turns the pages. Self-contained: home.js opens and shuts the albums as before.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = k => String(k).padStart(2, '0');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function setUp(roll) {
    const stage = roll.querySelector('.roll-stage');
    const photos = [...stage.querySelectorAll('img')];
    const notes = [...roll.querySelectorAll('.roll-note')];
    const pins = [...roll.querySelectorAll('.pin')];
    const mark = roll.querySelector('.mark');
    const total = photos.length;
    if (!total) return;

    // The bar under the photo: which one it is, a tick for each, and the arrows.
    const bar = document.createElement('div');
    bar.className = 'roll-bar';
    const count = document.createElement('span');
    count.className = 'roll-count';
    count.setAttribute('aria-live', 'polite');
    const ticks = document.createElement('div');
    ticks.className = 'roll-ticks';
    const arrows = document.createElement('div');
    arrows.className = 'roll-arrows';
    const marks = photos.map((photo, k) => {
      const tick = document.createElement('button');
      tick.type = 'button';
      tick.setAttribute('aria-label', `Photo ${k + 1} of ${total}`);
      tick.title = photo.alt;
      tick.addEventListener('click', () => show(k, Math.sign(k - index)));
      ticks.append(tick);
      return tick;
    });
    for (const [dir, label, text] of [[-1, 'Previous photo', '←'], [1, 'Next photo', '→']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.textContent = text;
      b.addEventListener('click', () => turn(dir));
      arrows.append(b);
    }
    bar.append(count, ticks, arrows);
    stage.after(bar);
    roll.classList.add('turning');

    let index = 0;
    // Fetches a photo ahead of being shown: the hidden ones are not laid out, so lazy loading
    // would otherwise wait until they are.
    const fetchAhead = k => {
      const photo = photos[(k + total) % total];
      if (photo.dataset.fetched) return;
      photo.dataset.fetched = '1';
      const copy = new Image();
      copy.decoding = 'async';
      copy.src = photo.currentSrc || photo.src;
    };
    function show(k, dir = 0) {
      index = (k + total) % total;
      photos.forEach((photo, i) => photo.classList.toggle('on', i === index));
      notes.forEach((note, i) => note.classList.toggle('on', i === index));
      pins.forEach(pin => pin.classList.toggle('on', +pin.dataset.n === index));
      marks.forEach((tick, i) => tick.setAttribute('aria-pressed', String(i === index)));
      count.innerHTML = `<b>${pad(index + 1)}</b> / ${pad(total)}`;
      const pin = pins.find(p => +p.dataset.n === index);
      if (mark && pin) mark.style.transform = `translate(${pin.getAttribute('x')}px,${pin.getAttribute('y')}px)`;
      fetchAhead(index + 1);
      fetchAhead(index - 1);
      if (!dir || reduced.matches) return;
      photos[index].animate([{ opacity: .55, transform: `translateX(${dir * 8}%)` }, { opacity: 1, transform: 'none' }], { duration: 195, easing: 'ease-out' });
      notes[index].animate([{ opacity: 0, transform: `translateX(${dir * 10}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      // The time and the coordinates are typed, one step a character.
      notes[index].querySelectorAll('dd').forEach((line, i) => line.animate(
        [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }],
        { duration: 300, delay: 90 + i * 140, easing: `steps(${Math.max(1, line.textContent.length)})`, fill: 'backwards' }));
    }
    const turn = dir => show(index + dir, dir);
    show(0);

    roll.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -1 : 1);
    });

    // The photo: a tap on either half turns that way, a swipe turns once. Ported from the portraits.
    let drag = null;
    const sideAt = x => {
      const r = stage.getBoundingClientRect();
      return x < r.left + r.width / 2 ? 'left' : 'right';
    };
    const point = e => {
      if (e.pointerType !== 'mouse' || drag) return;
      const side = sideAt(e.clientX);
      if (stage.dataset.side !== side) stage.dataset.side = side;
    };
    stage.addEventListener('pointerenter', point);
    stage.addEventListener('pointerdown', e => {
      if (drag || e.button !== 0 || !e.isPrimary) return;
      photos[index].getAnimations().forEach(a => a.cancel());
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), side: sideAt(e.clientX), moved: false };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', e => {
      point(e);
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 10) drag.moved = true;
      if (Math.abs(dx) > Math.abs(dy) && !reduced.matches) photos[index].style.transform = `translateX(${clamp(dx * .33, -95, 95)}px)`;
    });
    const finish = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, elapsed = performance.now() - drag.t;
      const { side, moved } = drag;
      drag = null;
      photos[index].style.transform = '';
      if (e.type !== 'pointerup') return;
      point(e);
      // One gesture, one turn. A leftward swipe brings the next photo in from the right.
      if (!moved && Math.hypot(dx, dy) <= 10 && elapsed < 650) return turn(side === 'right' ? 1 : -1);
      if (Math.abs(dx) > Math.min(stage.clientWidth * .12, elapsed < 330 ? 28 : 52) && Math.abs(dx) > Math.abs(dy) * 1.18) turn(dx < 0 ? 1 : -1);
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, finish);
  }

  document.querySelectorAll('.roll').forEach(setUp);

  // A caption can name a project ("Discussion on GENESIS with lab mates"). Its link is the address of
  // the project's details (#genesis-details), which works without this. Here it presses the
  // project's own "How it works" button instead, so that home.js opens the project with a proper
  // history entry and Back returns to the album at the same photo.
  document.addEventListener('click', e => {
    const link = e.target instanceof Element && e.target.closest('.roll-note a[href^="#"]');
    if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const button = document.querySelector('.more[aria-controls="' + CSS.escape(link.getAttribute('href').slice(1)) + '"]');
    if (!button) return;
    e.preventDefault();
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
  });
})();
