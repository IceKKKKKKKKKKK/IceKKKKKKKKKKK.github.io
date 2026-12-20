'use strict';
// Personal life as three logos: Formula 1, League of Legends and chess. A logo opens the panel behind
// it and shuts the others, as a school's emblem does in Education. Opened by hand, a panel arrives in
// order: every part that carries data-step waits for the steps before it, and a part with the class
// `keyed` is typed (hobby.css). The words are static HTML, so lang.js translates them as it does the
// rest; this file only uncovers them. What is inside a panel belongs to life.js, which this file
// leaves alone: the car laps because its circuit has come on screen, and the board is already built.
(() => {
  const crests = [...document.querySelectorAll('.crest')];
  if (!crests.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hobbyOf = crest => crest.closest('.hobby');
  const panelOf = crest => document.getElementById(crest.getAttribute('aria-controls'));
  const KEY = 20, REST = 110, HOLD = 150;

  // The chess logo shows only once life.js has put a board behind it.
  const chess = document.getElementById('chess');
  for (const crest of crests) if (hobbyOf(crest).dataset.hobby === 'chess') hobbyOf(crest).hidden = !chess || chess.hidden;

  // The width of one character of a line, which its typing is counted in.
  function cell(line) {
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    probe.textContent = '0000000000';
    line.append(probe);
    const width = probe.getBoundingClientRect().width / 10;
    probe.remove();
    return width || 10;
  }
  // Times the arrival of an open panel: the parts of one step start together, and the next step
  // waits for the longest of them.
  function time(panel) {
    const steps = new Map();
    for (const part of panel.querySelectorAll('[data-step]')) {
      const n = +part.dataset.step;
      steps.set(n, [...(steps.get(n) || []), part]);
    }
    let at = 0;
    for (const n of [...steps.keys()].sort((a, b) => a - b)) {
      let longest = 0;
      for (const part of steps.get(n)) {
        let lasts = +(part.dataset.hold ?? HOLD);
        if (part.classList.contains('keyed')) {
          const chars = Math.max(1, Math.round(part.getBoundingClientRect().width / cell(part)));
          part.style.setProperty('--chars', chars);
          part.style.setProperty('--d', chars * KEY + 'ms');
          lasts = chars * KEY + REST;
        }
        part.style.setProperty('--t', at + 'ms');
        longest = Math.max(longest, lasts);
      }
      at += longest;
    }
  }

  // Opens the panel with this key and shuts the others; '' shuts them all.
  function show(key, arrive) {
    arrive = arrive && !still.matches;
    for (const crest of crests) {
      const hobby = hobbyOf(crest), panel = panelOf(crest), open = hobby.dataset.hobby === key;
      crest.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      panel.classList.toggle('open', open);
      panel.classList.remove('arriving');
      if (!open || !arrive) continue;
      time(panel);
      panel.classList.add('arriving');
    }
  }
  const opened = () => {
    const crest = crests.find(c => c.getAttribute('aria-expanded') === 'true');
    return crest ? hobbyOf(crest).dataset.hobby : '';
  };
  crests.forEach(crest => crest.addEventListener('click', () => {
    const key = hobbyOf(crest).dataset.hobby, open = opened() !== key;
    show(open ? key : '', true);
    if (!open) return;
    // As with a school's albums: a panel that opens at the very bottom is brought up.
    const top = panelOf(crest).getBoundingClientRect().top;
    if (top > innerHeight * .72) scrollBy({ top: top - innerHeight * .45, behavior: still.matches ? 'instant' : 'smooth' });
  }));
  show('', false);
})();
