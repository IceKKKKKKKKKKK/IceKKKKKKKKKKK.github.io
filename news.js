// The news line in the strip at the top of the page.
//
// TO UPDATE THE NEWS: edit this list. The newest item goes first. Each item is the sentence in
// English and in Chinese. With more than one item they take turns, a few seconds each.
const NEWS = [
  { en: 'Our work has been accepted to ICLR 2027.', zh: '我们的工作已被 ICLR 2027 接收。' },
];
// What Ice is looking for. It follows the news on the plain page, and is the line of every season.
const LOOKING = [
  { en: 'summer internship and full-time opportunities.', zh: '暑期实习和全职工作机会。' },
];
// On a holiday the greeting takes the place of LOOKING, in the season the holiday belongs to and
// in no other. The holidays are in days.js.

// The line is typed where the pair of eyes appears when the theme changes. When the theme starts to
// change the line is deleted first, then the eyes open (see news.css), then the theme turns. In a
// season of the garden the eyes blink twice and close (bloom.css), and the line is typed again.
(() => {
  const root = document.documentElement;
  const dock = document.getElementById('dock'), wordmark = document.getElementById('wordmark');
  if (!dock || !wordmark) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The green words before a line, and how they are read aloud.
  const LABEL = { en: 'news ', zh: '动态 ' }, SAID = { en: 'News: ', zh: '动态：' };
  const SEEKING = { en: 'Looking for ', zh: '正在寻找' };
  const TYPE = 26;    // milliseconds a letter
  const HOLD = 7000;  // how long an item stays before the next one, when there are several
  const WIPE = 280;   // the whole line is deleted within this, however long it is
  const GAZE = 4050;  // the eyes of a season open and blink twice
  const SHUT = 320;   // and close

  const line = document.createElement('p');
  line.id = 'news';
  line.hidden = true;
  // Read aloud once as a whole sentence; the letters being typed are for the eye only.
  line.innerHTML = '<span class="sr"></span><span class="news-line" aria-hidden="true"><span></span><b></b><span></span><i></i><span class="news-rest"></span></span>';
  const [spoken, shown] = line.children;
  const [before, label, typed, , rest] = shown.children;

  // What the page looks like now: a season, or '' while there is nothing to say (the ember theme,
  // the way into it, and the end of a season). The plain page is the summer.
  const mood = () => !root.dataset.gaze ? 'summer'
    : root.dataset.gaze !== 'bloom' || root.classList.contains('bloom-closing') ? ''
    : root.dataset.winter ? 'winter' : root.dataset.autumn ? 'autumn' : 'spring';
  let season = mood(), looked = season === 'summer', looking = 0;

  // The lines that take turns, each in three pieces: before the green words, those, and after them.
  let item = 0, count = 0, timer = 0, busy = false, lines = [], pieces = ['', '', ''];
  const chinese = () => root.lang.startsWith('zh');
  function gather() {
    const labelled = (list, tag, said = tag) => list.map(line => ({ said, en: ['', tag.en, line.en], zh: ['', tag.zh, line.zh || line.en] }));
    const today = globalThis.holidays?.(season) ?? [];
    lines = [...today, ...(season === 'summer' ? labelled(NEWS, LABEL, SAID) : []), ...(today.length ? [] : labelled(LOOKING, SEEKING))];
    if (item >= lines.length) item = 0;
    pieces = lines[item]?.[chinese() ? 'zh' : 'en'] ?? ['', '', ''];
  }
  const full = () => pieces.join('');
  function write(n) {
    count = n;
    const text = full(), a = pieces[0].length, b = a + pieces[1].length;
    before.textContent = text.slice(0, Math.min(n, a));
    label.textContent = text.slice(a, Math.max(a, Math.min(n, b)));
    typed.textContent = text.slice(b, Math.max(n, b));
    // What is not typed yet keeps its place, so the line does not move as it grows.
    rest.textContent = text.slice(n);
  }

  // The strip is down once the name has folded into it.
  const stripDown = () => +root.style.getPropertyValue('--fold') > .98;
  const ready = () => season && stripDown() && !document.body.classList.contains('open');

  // In the strip, centred where the eyes will be, clear of the name. Where the strip has no room
  // for the sentence (a phone), on a line of its own under the strip.
  function lay() {
    line.hidden = false;
    line.classList.remove('under');
    line.style.left = '0px';
    const strip = dock.getBoundingClientRect(), name = wordmark.getBoundingClientRect();
    const reset = document.getElementById('cool-gaze')?.getBoundingClientRect();
    const from = name.right + 18, to = (reset?.width ? reset.left : strip.right) - 14, width = line.offsetWidth;
    // On a narrow screen the groundhog of the winter comes up in the strip (snow.js).
    const taken = season === 'winter' && document.querySelector('main').getBoundingClientRect().left < 57;
    if (taken || width > to - from) {
      line.classList.add('under');
      line.style.left = '';
    } else line.style.left = Math.round(Math.max(from, Math.min(to - width, strip.left + strip.width / 2 - width / 2))) + 'px';
  }

  function stop() { clearTimeout(timer); busy = false; }
  function type() {
    stop();
    gather();
    if (!full()) return;
    const said = lines[item].said?.[chinese() ? 'zh' : 'en'];
    spoken.textContent = said ? said + pieces[2] : full();
    write(reduced.matches ? full().length : 0);
    lay();
    if (reduced.matches) return rotate();
    busy = true;
    timer = setTimeout(function next() {
      // The name has finished sliding into the strip by now, so the line is placed against where it ended.
      if (!count) lay();
      write(count + 1);
      if (count < full().length) timer = setTimeout(next, TYPE);
      else { busy = false; rotate(); }
    }, 350);
  }
  function rotate() {
    if (lines.length < 2) return;
    timer = setTimeout(() => wipe(() => { item = (item + 1) % lines.length; check(); }), HOLD);
  }
  // Deletes from the end, quickly, then hides the line.
  function wipe(then) {
    stop();
    const done = () => { write(0); line.hidden = true; then?.(); };
    if (reduced.matches || !count) return done();
    busy = true;
    const step = Math.ceil(count / (WIPE / 28));
    timer = setTimeout(function back() {
      write(Math.max(0, count - step));
      if (count) timer = setTimeout(back, 28);
      else { busy = false; done(); }
    }, 0);
  }

  // The eyes of a season, once: open, blink twice, close. Then the strip belongs to the line.
  function look() {
    if (looking) return;
    root.classList.add('eyes-show');
    looking = setTimeout(() => {
      root.classList.replace('eyes-show', 'eyes-shut');
      looking = setTimeout(() => {
        looking = 0;
        looked = true;
        root.classList.replace('eyes-shut', 'eyes-away');
        check();
      }, reduced.matches ? 0 : SHUT);
    }, GAZE);
  }

  let gaze = root.dataset.gaze;
  function themeChanged() {
    const now = root.dataset.gaze, next = mood();
    if (now === gaze && next === season) return;
    gaze = now;
    season = next;
    item = 0;
    clearTimeout(looking);
    looking = 0;
    looked = season === 'summer';
    if (now !== 'watch') root.classList.remove('news-swap');
    root.classList.remove('eyes-show', 'eyes-shut');
    // At the end of a season the eyes that have closed stay closed.
    if (now !== 'bloom' || season) root.classList.remove('eyes-away');
    // The line goes first, and the eyes wait for it.
    const onScreen = !!now && !line.hidden && count > 0 && stripDown();
    root.classList.toggle('news-swap', onScreen && now === 'watch');
    root.classList.toggle('news-out', onScreen);
    wipe(() => {
      root.classList.remove('news-out');
      // Back to the first state: once the eyes are gone the line is typed again.
      if (now) check();
      else timer = setTimeout(check, reduced.matches ? 0 : 520);
    });
  }
  // Types the line when it should be there and is not, and takes it away when the strip is gone.
  function check() {
    // Away from the top strip there is nothing to do: the line slides off with it.
    if (busy || !ready()) return;
    if (!looked) look();
    else if (line.hidden || count < full().length) type();
    else lay();
  }

  let frame = 0;
  const soon = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; check(); }); };

  const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('news.css', document.currentScript.src).href });
  sheet.onload = () => {
    dock.after(line);
    new MutationObserver(themeChanged).observe(root, { attributes: true, attributeFilter: ['data-gaze', 'data-autumn', 'data-winter', 'class'] });
    new MutationObserver(soon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    // lang.js: the line is typed again in the language just chosen.
    document.addEventListener('pagelanguage', event => {
      if (event.detail?.phase !== 'after' || !looked) return;
      stop();
      write(0);
      line.hidden = true;
      check();
    });
    document.fonts?.ready.then(soon);
    check();
  };
  document.head.append(sheet);
})();
