'use strict';
// A project is entered, not unfolded. home.js still decides what is open: a project's panel is open
// when it is not [hidden], and Back, Forward, reload and #…-details addresses work through that as
// before. This file only changes what an open panel looks like. While one is open, <html data-room>
// names it, its article has .room, and enter.css shows that article alone, with the name folded into
// the strip at the top and the heading of the section as the way back. Shut, the page returns to
// where the project was entered from.
//
// home.js tells this file about every change through roomSync(), called from showDetails(). A press
// on the page is taken here first and replayed inside a view transition, so that the picture and the
// title travel to their new place. Without this file, or without enter.css, a project opens in place.
(() => {
  if (typeof detailButtons === 'undefined' || typeof showDetails !== 'function') return;
  const root = document.documentElement;
  const section = document.getElementById('research');
  const head = section && section.querySelector(':scope > h2');
  const buttons = detailButtons.filter(button => section && section.contains(button) && detailsOf(button));
  if (!head || !buttons.length) return;
  const buttonOf = panel => buttons.find(button => detailsOf(button) === panel);
  const still = () => reduced.matches;
  const fold = () => { if (typeof foldName === 'function') foldName(); };
  const put = top => scrollTo({top, behavior:'instant'});

  // The heading leads back. It is a real button for the keyboard; a press anywhere on the heading does the same.
  const way = document.createElement('button');
  way.type = 'button';
  way.className = 'room-back';
  way.textContent = '←';
  way.setAttribute('aria-label','Back to all projects');
  head.prepend(way);
  // The parts of a panel arrive one after another (enter.css).
  for (const button of buttons) [...detailsOf(button).children].forEach((part,i) => part.style.setProperty('--n',i));

  // Where the page was when the project was entered. It is kept for the tab, so that a reload inside
  // a project still leads back to the same place.
  const KEY = 'room-from';
  let from = null;
  const keep = () => { try { from ? sessionStorage.setItem(KEY,JSON.stringify(from)) : sessionStorage.removeItem(KEY); } catch {} };
  const kept = id => {
    try {
      const value = JSON.parse(sessionStorage.getItem(KEY));
      return value && value.id === id && Number.isFinite(value.y) ? value : null;
    } catch { return null; }
  };

  let byHand = false, moving = null, arriving = 0;

  // Where the page was last seen outside a project. A link to a panel (#…-details) makes the
  // browser jump to that panel the moment it is shown, which is before enter() can look.
  let seen = scrollY;
  const look = () => { if (!root.dataset.room) seen = scrollY; };
  addEventListener('scroll',look,{passive:true});
  addEventListener('popstate',look,true);

  // `found` is for a project that was already open when this file ran: the page is left where it is.
  function enter(panel, found) {
    const article = panel.closest('article');
    // One project at a time. An older history entry may still ask for two.
    for (const button of buttons) {
      const other = detailsOf(button);
      if (other !== panel && !other.hidden) showDetails(button,false);
    }
    const held = article.contains(document.activeElement);
    from = found ? kept(panel.id) : {id:panel.id, y:Math.round(location.hash === '#'+panel.id ? seen : scrollY)};
    keep();
    root.dataset.room = panel.id;
    article.classList.add('room');
    // lang.js translates what is read on the page, not labels.
    way.setAttribute('aria-label',/^zh/i.test(root.lang) ? '返回全部项目' : 'Back to all projects');
    if (!found) put(0);
    fold();
    if (byHand && !still()) {
      root.classList.add('room-arriving');
      clearTimeout(arriving);
      arriving = setTimeout(() => root.classList.remove('room-arriving'),1500);
    }
    // The button that was pressed is not shown inside, so the way back takes the focus.
    if (held && !found) way.focus({preventScroll:true});
  }

  function leave(panel) {
    if (root.dataset.room !== panel.id) return;
    const article = panel.closest('article');
    const held = article.contains(document.activeElement) || head.contains(document.activeElement);
    const to = from && from.id === panel.id ? from.y : null;
    from = null;
    keep();
    delete root.dataset.room;
    article.classList.remove('room');
    root.classList.remove('room-arriving');
    const land = () => {
      if (root.dataset.room) return;
      if (to === null) article.scrollIntoView({block:'start',behavior:'instant'});
      else put(to);
      fold();
    };
    land();
    // On the reader's own Back the browser next puts the page where that entry was last scrolled,
    // and by then that was already inside the project. Land again after it.
    if (typeof restoring !== 'undefined' && restoring) {
      requestAnimationFrame(land);
      setTimeout(land,0);
    }
    if (held) buttonOf(panel).focus({preventScroll:true});
  }

  // home.js calls this from showDetails(), once the panel is open or shut and before the theme looks at the page.
  globalThis.roomSync = (panel, open) => {
    if (!buttonOf(panel)) return;
    if (open) enter(panel,false);
    else leave(panel);
  };

  // Other files reach a project by scrolling to it: /papers in the prompt at the bottom does. From
  // inside another project that one is not on the page, so the reader is taken out first.
  for (const article of section.querySelectorAll(':scope > article')) {
    article.scrollIntoView = function (...how) {
      const panel = root.dataset.room && document.getElementById(root.dataset.room);
      if (!panel || panel.hidden || panel.closest('article') === article) return Element.prototype.scrollIntoView.apply(article,how);
      showDetails(buttonOf(panel),false);
      // At once, and before the step is recorded: record() keeps the page where it is at that moment.
      const wish = how[0] && typeof how[0] === 'object' ? how[0] : {block:how[0] === false ? 'end' : 'start'};
      Element.prototype.scrollIntoView.call(article,{...wish, behavior:'instant'});
      record();
    };
  }

  // home.js brings a panel that opens low on the screen up to the middle with a smooth scroll. A
  // project that has just been entered starts at its top, with the way back and the title in view,
  // and moves at once and only as far as it takes for the first lines of the panel to show above
  // the strip at the bottom.
  function reveal() {
    const panel = root.dataset.room && document.getElementById(root.dataset.room);
    if (!panel) return;
    put(0);
    const strip = document.getElementById('ask');
    const floor = strip && strip.getClientRects().length ? strip.getBoundingClientRect().top : innerHeight;
    const lines = Math.min(96,innerHeight*.14);
    put(Math.max(0,panel.getBoundingClientRect().top+lines-floor));
  }

  // Where the strip at the top ends and the one at the bottom begins, and where each part is that
  // travels in a view transition (enter.css names them).
  function reach(article) {
    const dock = document.getElementById('dock'), line = document.getElementById('news'), strip = document.getElementById('ask');
    let top = dock ? Math.max(0,dock.getBoundingClientRect().bottom) : 0;
    // On a narrow screen the news has a line of its own under the strip.
    if (line && line.classList.contains('under') && line.getClientRects().length) top = Math.max(top,line.getBoundingClientRect().bottom);
    const bottom = strip && strip.getClientRects().length ? strip.getBoundingClientRect().top : innerHeight;
    const parts = {};
    for (const part of [head, ...article.querySelectorAll(':scope > figure, :scope > .paper, .venue, h3')]) {
      const name = getComputedStyle(part).viewTransitionName;
      if (!name || name === 'none' || !part.getClientRects().length) continue;
      parts[name] = part.getBoundingClientRect().top;
    }
    return {top, bottom, parts};
  }
  // What travels is drawn above the page, and the two strips are part of the page. So each part is
  // seen through a window that stays between the strips (.room-cut in enter.css): the window is
  // shifted against the part that carries it, and the two pictures in the window are shifted with
  // the part again. All three are plain shifts on one clock, so they stay together frame for frame,
  // which a clip-path that is animated does not: it is drawn a frame late.
  function cut(before, after) {
    const shift = y => 'translateY('+y+'px)';
    let cutting = false;
    for (const name of Object.keys(after.parts)) {
      if (!(name in before.parts)) continue;
      const group = document.getAnimations().find(a => a.effect && a.effect.pseudoElement === '::view-transition-group('+name+')');
      if (!group) continue;
      // A stylesheet's easing is kept on the first keyframe, not on the animation.
      const first = group.effect.getKeyframes()[0];
      const timing = {...group.effect.getTiming(), easing:first && first.easing || 'linear', fill:'both'};
      const from = before.parts[name]-before.top, to = after.parts[name]-after.top;
      for (const [layer, way] of [['image-pair',-1],['old',1],['new',1]]) {
        const twin = root.animate({transform:[shift(way*from),shift(way*to)]},{...timing, pseudoElement:'::view-transition-'+layer+'('+name+')'});
        const sync = () => { if (group.startTime !== null) twin.startTime = group.startTime; };
        sync();
        group.ready.then(sync,() => {});
      }
      cutting = true;
    }
    if (!cutting) return;
    root.style.setProperty('--room-window',Math.max(1,before.bottom-before.top,after.bottom-after.top)+'px');
    root.classList.add('room-cut');
  }

  // Carries out a press: in a view transition where there is one, otherwise with a short fade.
  function carry(act, article) {
    let before = null, after = null;
    const run = () => {
      byHand = true;
      try {
        act();
        reveal();
        if (before) after = reach(article);
      } finally { byHand = false; }
    };
    if (still()) return run();
    if (typeof document.startViewTransition !== 'function') {
      root.classList.add('room-plain');
      setTimeout(() => root.classList.remove('room-plain'),420);
      return run();
    }
    const over = () => {
      moving = null;
      article.classList.remove('room-vt');
      root.classList.remove('room-moving','room-cut');
      root.style.removeProperty('--room-window');
    };
    article.classList.add('room-vt');
    root.classList.add('room-moving');
    try {
      before = reach(article);
      moving = document.startViewTransition(run);
      moving.ready.then(() => { if (after) cut(before,after); },() => {});
      moving.finished.then(over,over);
    } catch {
      over();
      run();
    }
  }

  document.addEventListener('click', event => {
    // Only the reader's own presses. A script that clicks (the black hole's reset, a test) goes straight to home.js.
    if (!event.isTrusted || event.button || !(event.target instanceof Element)) return;
    const target = event.target;
    const panel = root.dataset.room && document.getElementById(root.dataset.room);
    let act, article;
    if (panel) {
      article = panel.closest('article');
      const back = panel.querySelector(':scope > .back');
      if (article.contains(target) && target.closest('h3.opens')) {
        // Inside, the title is only a title: it does not shut the project it names.
        event.stopPropagation();
        return;
      }
      if (!(head.contains(target) || (back && back.contains(target)))) return;
      // Not the control's own handler in home.js: that one then looks for the project on the page,
      // and leave() has already put the page exactly where it was.
      act = () => {
        if (panel.hidden) return;
        showDetails(buttonOf(panel),false);
        record();
      };
    } else {
      const pressed = target.closest('.more[aria-controls]'), title = target.closest('h3.opens');
      const button = buttons.includes(pressed) ? pressed
        : title ? buttons.find(candidate => candidate.closest('article') === title.closest('article')) : null;
      if (!button) return;
      // Selecting the words of a title is not a press on it, as in home.js.
      if (!pressed && String(getSelection()).trim()) return;
      article = button.closest('article');
      const opening = detailsOf(button);
      act = () => { if (opening.hidden) button.click(); };
    }
    event.preventDefault();
    event.stopPropagation();
    // A second press while the first is still on its way changes nothing.
    if (!moving) carry(act,article);
  }, true);

  // A project that home.js opened before this file ran: after a reload, or from the address.
  const open = buttons.map(detailsOf).filter(panel => !panel.hidden);
  if (open.length) {
    enter(open[0],true);
    if (open.length > 1 && history.state && history.state.ui) {
      history.replaceState({ui:{...history.state.ui, details:[open[0].id]}, trail:history.state.trail || []},'');
    }
  }
})();
