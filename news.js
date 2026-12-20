// The news line in the strip at the top of the page.
//
// TO UPDATE THE NEWS: edit this list. The newest item goes first. Each item is the sentence in
// English and in Chinese. With more than one item they take turns, a few seconds each.
const NEWS = [
  { en: 'Our work has been accepted to ICLR 2027.', zh: '我们的工作已被 ICLR 2027 接收。' },
];

// The line is typed where the pair of eyes appears when the theme changes, so it is only there
// while the page is in its first, green state. When the theme starts to change the line is deleted
// first, then the eyes open (see news.css), then the theme turns.
(() => {
  if (!NEWS.length) return;
  const root = document.documentElement;
  const dock = document.getElementById('dock'), wordmark = document.getElementById('wordmark');
  if (!dock || !wordmark) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const LABEL = { en: 'news', zh: '动态' };
  const TYPE = 26;    // milliseconds a letter
  const HOLD = 7000;  // how long an item stays before the next one, when there are several
  const WIPE = 280;   // the whole line is deleted within this, however long it is

  const line = document.createElement('p');
  line.id = 'news';
  line.hidden = true;
  // Read aloud once as a whole sentence; the letters being typed are for the eye only.
  line.innerHTML = '<span class="sr"></span><span class="news-line" aria-hidden="true"><b></b><span></span><i></i><span class="news-rest"></span></span>';
  const [spoken, shown] = line.children;
  const [label, typed, , rest] = shown.children;

  let item = 0, count = 0, timer = 0, busy = false, laid = false;
  const chinese = () => root.lang.startsWith('zh');
  const tag = () => LABEL[chinese() ? 'zh' : 'en'] + ' ';
  const sentence = () => NEWS[item][chinese() ? 'zh' : 'en'] || NEWS[item].en;
  const full = () => tag() + sentence();
  function write(n) {
    count = n;
    const text = full(), head = tag().length;
    label.textContent = text.slice(0, Math.min(n, head));
    typed.textContent = text.slice(head, Math.max(n, head));
    // What is not typed yet keeps its place, so the line does not move as it grows.
    rest.textContent = text.slice(Math.max(n, 0));
  }

  // The strip is down once the name has folded into it.
  const stripDown = () => +root.style.getPropertyValue('--fold') > .98;
  const wanted = () => !root.dataset.gaze && stripDown() && !document.body.classList.contains('open');

  // In the strip, centred where the eyes will be, clear of the name. Where the strip has no room
  // for the sentence (a phone), on a line of its own under the strip.
  function lay() {
    line.hidden = false;
    line.classList.remove('under');
    line.style.left = '0px';
    const strip = dock.getBoundingClientRect(), name = wordmark.getBoundingClientRect();
    const from = name.right + 18, to = strip.right - 14, width = line.offsetWidth;
    if (width > to - from) {
      line.classList.add('under');
      line.style.left = '';
    } else line.style.left = Math.round(Math.max(from, Math.min(to - width, strip.left + strip.width / 2 - width / 2))) + 'px';
    laid = true;
  }

  function stop() { clearTimeout(timer); busy = false; }
  function type() {
    stop();
    spoken.textContent = (chinese() ? '动态：' : 'News: ') + sentence();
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
    if (NEWS.length < 2) return;
    timer = setTimeout(() => wipe(() => { item = (item + 1) % NEWS.length; if (wanted()) type(); }), HOLD);
  }
  // Deletes from the end, quickly, then hides the line.
  function wipe(then) {
    stop();
    const done = () => { write(0); line.hidden = true; laid = false; then?.(); };
    if (reduced.matches || !count) return done();
    busy = true;
    const step = Math.ceil(count / (WIPE / 28));
    timer = setTimeout(function back() {
      write(Math.max(0, count - step));
      if (count) timer = setTimeout(back, 28);
      else { busy = false; done(); }
    }, 0);
  }

  let gaze = root.dataset.gaze;
  function themeChanged() {
    const now = root.dataset.gaze;
    if (now === gaze) return;
    const was = gaze;
    gaze = now;
    if (now !== 'watch') root.classList.remove('news-swap');
    if (now && !was) {
      // The theme starts to change: the line goes first, and the eyes wait for it.
      const onScreen = !line.hidden && count > 0 && stripDown();
      root.classList.toggle('news-swap', onScreen && now === 'watch');
      root.classList.toggle('news-out', onScreen);
      wipe(() => root.classList.remove('news-out'));
    } else if (!now) {
      // Back to the first state: once the eyes are gone the line is typed again.
      stop();
      root.classList.remove('news-out');
      timer = setTimeout(check, reduced.matches ? 0 : 520);
    }
  }
  // Types the line when it should be there and is not, and takes it away when the strip is gone.
  function check() {
    // Away from the top strip there is nothing to do: the line slides off with it.
    if (busy || !wanted()) return;
    if (line.hidden || count < full().length) type();
    else lay();
  }

  let frame = 0;
  const soon = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; check(); }); };

  const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('news.css', document.currentScript.src).href });
  sheet.onload = () => {
    dock.after(line);
    new MutationObserver(themeChanged).observe(root, { attributes: true, attributeFilter: ['data-gaze'] });
    new MutationObserver(soon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    // lang.js: the line is typed again in the language just chosen.
    document.addEventListener('pagelanguage', event => {
      if (event.detail?.phase !== 'after' || root.dataset.gaze) return;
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
