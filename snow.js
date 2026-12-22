// Winter is the final act of the same garden. bloom.js owns its roots, the eyes,
// resize and Reset. The three takes share one drawing and differ in wind, snow and visitor.
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Other takes are only for local comparison. The published garden always lights up.
  const chosen = ['localhost', '127.0.0.1', ''].includes(location.hostname)
    && new URLSearchParams(location.search).get('winter');
  const kind = ['quiet', 'gust'].includes(chosen) ? chosen : 'lantern';
  const gust = kind === 'gust', lamps = kind === 'lantern';
  const clamp = x => Math.max(0, Math.min(1, x));
  const lerp = (a, b, u) => a + (b - a) * clamp(u);
  const BARK = [0x563b2a, 0x80553a, 0xa16f48, 0xd19e6b];
  const FROST = [0x72919d, 0xb6d3db, 0xe3f1ed, 0xfafffd];
  const VISITOR = 12, FINISH = 22;

  globalThis.winterGarden = (garden, plants, done, autumnInk) => {
    const field = garden.getContext('2d');
    const sky = document.createElement('canvas'), air = sky.getContext('2d');
    if (!air || !field || !garden.width) return null;
    sky.id = 'snowfall';
    sky.setAttribute('aria-hidden', 'true');
    document.body.append(sky);
    root.dataset.winter = kind;
    const column = document.querySelector('main');
    const heading = document.querySelector('#research > h2');
    const album = document.getElementById('album');
    const bar = document.querySelector('.ask-bar');
    const words = document.querySelector('.interests'), label = document.createRange();
    // The visitor comes up on either side: a new toss each winter.
    const east = Math.random() < .5;
    let w, h, margin, scene, twigs, foliage, caps, drift, lights, flakes;
    let frame, visitor, tick = 0, age = 0, last = 0, painted = -1;

    function replant({ wood, surface, seed }) {
      w = sky.width = garden.width;
      h = sky.height = garden.height;
      margin = column.getBoundingClientRect().left * w / sky.clientWidth;
      scene = field.createImageData(w, h);
      twigs = []; foliage = []; caps = []; drift = []; lights = [];
      let state = seed;
      const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
      // A front moves through clusters of leaves, not through unrelated random pixels.
      const chill = (x, y) => 1.6 + 2.7 * (gust ? x / w : y / h)
        + .31 * Math.sin(x * .16 + y * .11) + .17 * Math.cos(y * .25);
      const bulbs = new Set();
      for (const [i, [, x, y, ink, opacity]] of wood) {
        const bark = BARK[ink === '#1c5230' ? 0 : ink === '#27733f' ? 1 : ink === '#37984f' ? 2 : 3];
        twigs.push({ i, initial: autumnInk?.(x, y, ink, false) ?? parseInt(ink.slice(1), 16), bark, opacity, at: chill(x, y) + .65 });
        // Only a sky-facing surface holds snow. A fork or level stretch carries
        // more weight than one stem. Each cap starts on its own supporting cell.
        if (!y || wood.has(i - w) || Math.min(x, w - 1 - x) > margin + 4) continue;
        const fork = wood.has(i - 1) || wood.has(i + 1);
        const rise = 1 + Math.floor((fork ? 1.6 : .7) + rand() * (gust ? 2.8 : 1.2));
        const at = 7.6 + 2.7 * rand() + .8 * y / h + (gust ? x / w : 0);
        for (let k = 1; k <= rise && y >= k; k++) {
          const slot = i - k * w;
          if (wood.has(slot)) break;
          caps.push({ i: slot, x, y: y - k, level: k, at: at + (k - 1) * (1 + rand() * .28),
            opacity, landing: rand() < .09 });
        }
        if (lamps && opacity > .7 && x > 2 && x < w - 3 && y > 54 * h / sky.clientHeight) {
          const plot = Math.floor(y / 34) * 2 + (x > w / 2);
          if (!bulbs.has(plot) && rand() < .08) {
            bulbs.add(plot);
            lights.push({ x, y, at: 10.6 + 3 * (1 - y / h) + rand() * .4, phase: rand() * 6 });
          }
        }
      }
      for (const [i, [, x, y, ink, opacity, flower]] of surface) {
        if (!flower && wood.get(i)?.[3] === ink) continue;
        const at = chill(x, y) + rand() * .18;
        foliage.push({ i, initial: autumnInk?.(x, y, ink, flower) ?? parseInt(ink.slice(1), 16), flower, opacity, at });
        // The last fragments break away at the plant's actual coordinates.
        if (rand() < (flower ? .075 : .06)) drift.push({ x, y, at: at + .82, flower,
          speed: 24 + rand() * 28, phase: rand() * 6, sway: 2 + rand() * 7 });
      }
      const amount = Math.min(410, Math.ceil(sky.clientWidth * sky.clientHeight / (gust ? 4900 : 8100) + 34));
      flakes = Array.from({ length: amount }, (_, n) => {
        const z = rand(), side = n % 3 === 0;
        const x = side ? rand() * margin : rand() * w;
        return { x: side && n % 2 ? w - x : x, y: rand() * h - Math.max(0, h * .86 - age * 30), size: z, phase: rand() * 6.28,
          speed: (26 + z * 56) * (gust ? 1.22 : lamps ? .82 : 1) * h / sky.clientHeight };
      });
      paint(age);
    }

    function paint(time) {
      const pixels = scene.data;
      pixels.fill(0);
      function put(i, tint, a, target = tint, mix = 0) {
        const k = i * 4;
        pixels[k] = lerp(tint >> 16, target >> 16, mix);
        pixels[k + 1] = lerp(tint >> 8 & 255, target >> 8 & 255, mix);
        pixels[k + 2] = lerp(tint & 255, target & 255, mix);
        pixels[k + 3] = a * 255;
      }
      for (const p of twigs) {
        const t = time - p.at;
        if (t < .52) put(p.i, p.initial, p.opacity, 0xb39444, t * 1.9);
        else put(p.i, 0xb39444, p.opacity, p.bark, (t - .52) * 1.25);
      }
      for (const p of foliage) {
        const t = time - p.at;
        if (t < 1.08) put(p.i, p.initial, p.opacity * clamp((1.08 - t) * 4),
          p.flower ? 0xbb7956 : 0xc49642, t * 1.45);
      }
      // Successive layers shade the lower snow, leaving a bright rim along the top.
      for (const p of caps) if (time >= p.at) {
        const t = time - p.at;
        put(p.i, FROST[3], p.opacity * clamp(t * 5), FROST[2], t * 2);
        if (p.level > 1) put(p.i + w, FROST[p.level > 2 ? 0 : 1], p.opacity);
      }
      field.putImageData(scene, 0, 0);
      painted = time;
    }

    function flurry(t, dt) {
      air.clearRect(0, 0, w, h);
      const wind = gust ? 35 + 24 * Math.sin(2.3 * t) : 3 * Math.sin(.8 * t);
      for (const f of flakes) {
        f.x = (f.x + dt * (wind + 6 * Math.sin(f.phase + t * 1.8)) + w) % w;
        f.y += f.speed * dt;
        if (f.y > h + 4) f.y = -4;
        const x = Math.round(f.x), y = Math.round(f.y);
        if (y < -3) continue;
        const edge = x < margin || x >= w - margin;
        air.globalAlpha = (.42 + .55 * f.size) * (edge ? 1 : .53);
        air.fillStyle = '#effbff';
        if (f.size > (lamps ? .78 : .9)) {
          air.fillRect(x - 1, y, 3, 1);
          air.fillRect(x, y - 1, 1, 3);
          if (lamps && f.size > .94) {
            for (const a of [-2, 2]) for (const b of [-2, 2]) air.fillRect(x + a, y + b, 1, 1);
          }
        } else {
          const n = f.size > .69 ? 2 : 1;
          air.fillRect(x, y, n, n);
        }
      }
      for (const p of drift) {
        const u = t - p.at;
        if (u < 0 || u > 1.8) continue;
        const x = Math.round(p.x + u * (gust ? 32 : 3) + p.sway * u * Math.sin(p.phase + u * 4));
        const y = Math.round(p.y + p.speed * u * (.55 + u * .33));
        air.globalAlpha = clamp(1.8 - u) * .85;
        air.fillStyle = p.flower ? '#d99585' : '#c89b52';
        air.fillRect(x, y, 2, 1);
        air.fillRect(x + (Math.sin(7 * u + p.phase) > 0 ? 1 : 0), y + 1, 1, 1);
      }
      if (t > 5 && t < 17) for (const p of caps) {
        const left = p.at - t;
        if (!p.landing || left <= 0 || left > 1.2) continue;
        air.globalAlpha = .86 * clamp((1.2 - left) * 3);
        air.fillStyle = '#effbff';
        air.fillRect(Math.round(p.x - left * (gust ? 22 : 3)), Math.round(p.y - 35 * left), 1, 1);
      }
      for (const p of lights) {
        if (t < p.at) continue;
        air.globalAlpha = clamp((t - p.at) * 3) * (.88 + .12 * Math.sin(t * 3 + p.phase));
        const glow = air.createRadialGradient(p.x, p.y, 0, p.x, p.y, 11);
        glow.addColorStop(0, '#ff9b3bc9');
        glow.addColorStop(1, '#ff8d2100');
        air.fillStyle = glow;
        air.fillRect(p.x - 11, p.y - 11, 22, 22);
        air.fillStyle = '#ffae44';
        air.fillRect(p.x - 1, p.y, 3, 4);
        air.fillStyle = '#fff4b5';
        air.fillRect(p.x, p.y, 1, 3);
      }
      air.globalAlpha = 1;
    }

    // Burrow through the Research rule. If it has scrolled past, use a wide
    // margin, or borrow the place of the eyes in the strip on a small screen.
    function place() {
      const line = heading.getBoundingClientRect(), photo = album.getBoundingClientRect();
      const box = column.getBoundingClientRect(), bottom = bar?.getBoundingClientRect().top || innerHeight;
      const baseline = line.top + line.height / 2;
      // On the left it comes up under the introduction, on the right under the portrait.
      const room = baseline - (east ? photo.bottom : Math.max(photo.bottom, words?.getBoundingClientRect().bottom || 0)) - 3;
      const under = !root.hasAttribute('data-room') && line.width && baseline < bottom - 2
        && room >= 55 && baseline > 115;
      const top = !under && box.left < 57;
      const docked = top && document.getElementById('dock').getBoundingClientRect().bottom > 25;
      const unit = under ? Math.min(4, Math.floor(room / 15) / 2) : top ? 1.4 : Math.min(3, box.left / 36);
      const far = Math.max(photo.left + photo.width * .27, line.left + line.width * .68);
      const wide = document.documentElement.clientWidth;
      let x = under ? far : east ? (box.right + wide) / 2 : box.left / 2;
      if (under && !east) {
        // Mirrored along the rule, and clear of the heading's own word.
        label.selectNodeContents(heading);
        x = Math.max(line.left + line.right - far, label.getBoundingClientRect().right + 8 + 17 * unit);
      }
      // The lantern is held away from the page's middle on the rule, towards the page in a margin.
      const turned = !top && under !== east;
      visitor.firstChild.style.transform = turned ? 'scaleX(-1)' : '';
      if (top) {
        const left = document.getElementById(docked ? 'wordmark' : 'lang').getBoundingClientRect().right;
        x = (left + document.getElementById('cool-gaze').getBoundingClientRect().left) / 2;
      }
      // Let the browser scroll the burrow with the rule, even between snow frames.
      // Only the margin and dock use viewport coordinates.
      visitor.style.position = under ? 'absolute' : 'fixed';
      visitor.classList.toggle('in-dock', docked);
      const y = under ? baseline + scrollY : top ? (docked ? 47 : 42) : bottom - 1;
      visitor.style.left = Math.round(x + (under ? scrollX : 0) - (turned ? 21 : 19) * unit) + 'px';
      visitor.style.top = Math.round(y - 30 * unit) + 'px';
      visitor.style.width = 40 * unit + 'px';
      visitor.style.height = 30 * unit + 'px';
    }

    function emerge(t) {
      // Hat first, a cautious peek, then paws on the snow. The mound settles last.
      const u = t - VISITOR;
      const depth = u < .4 ? 31 : u < 1 ? lerp(31, 8, (u - .4) / .6)
        : u < 1.85 ? 8 : u < 2.4 ? lerp(8, 0, (u - 1.85) / .55)
        : lerp(0, 31, (t - FINISH + 1.15) / .75);
      const bank = Math.min(clamp(u * 2.5), clamp((FINISH - t) * 3));
      visitor.querySelector('.snow-beast').setAttribute('transform', 'translate(0 ' + Math.round(depth) + ')');
      visitor.querySelector('.snow-bank').setAttribute('transform', 'translate(0 ' + Math.round((1 - bank) * 6) + ')');
      visitor.classList.toggle('above', depth < 3);
    }

    function step(now) {
      const dt = Math.min(.3, (now - (last || now)) / 1000);
      last = now;
      if (reduced.matches) return done();
      frame = requestAnimationFrame(step);
      if (document.hidden || document.body.classList.contains('open')
        || document.querySelector('dialog[open], #ask-void')) return;
      age += dt;
      if (age >= FINISH) { cancelAnimationFrame(frame); done(); return; }
      if (now - tick < 1000 / 30) return;
      const elapsed = Math.min(.3, (now - (tick || now)) / 1000);
      tick = now;
      if (age < 17 && age - painted > .09) paint(age);
      flurry(age, elapsed);
      // The first snow and the gust over the bare branches make the eyes shiver.
      // Open them when the groundhog has climbed out with its lantern.
      const chill = age < 1.2 || (age >= 7.6 && age < 8.8) ? 'gust' : 'cold';
      if (age < VISITOR + 2.4) {
        if (root.dataset.chill !== chill) root.dataset.chill = chill;
      } else if (root.dataset.chill) delete root.dataset.chill;
      if (age >= VISITOR) {
        if (!visitor && globalThis.winterDig) {
          visitor = globalThis.winterDig(kind);
          document.body.append(visitor);
          addEventListener('scroll', place, { passive: true });
        }
        if (visitor) {
          place();
          emerge(age);
        }
      }
    }
    replant(plants);
    frame = requestAnimationFrame(step);
    return {
      replant,
      stop() {
        cancelAnimationFrame(frame);
        delete root.dataset.chill;
        delete root.dataset.winter;
        removeEventListener('scroll', place);
        visitor?.remove();
        sky.remove();
      }
    };
  };
})();
