// After a minute on the page the prompt at the bottom types a question of its own: would the visitor
// leave an email address, to connect with Ice? The question is a line inside the prompt, over the row
// that is typed in. That row stays the visitor's all along: an address sent from it goes to Ice's
// mailbox (ask-worker/src/address.js), anything else is an ordinary question for the assistant, and the
// line gives way to it.
// It comes once, and waits while the visitor is typing anywhere, reading an answer, or has something
// open over the page. The × at its end or Escape puts it away, and so does half a minute of no interest.
// Self-contained: it adds its line to the form that ask.js built and changes nothing else of it.
(() => {
  'use strict';
  const form = document.querySelector('#ask form'), input = form?.querySelector('input');
  if (!input) return;
  const AFTER = Number(window.CONNECT_AFTER) || 60000; // visible time before the question
  const QUIET = 8000;    // no typing for this long before it may begin
  const LINGER = 30000;  // how long it stays when nobody takes it up
  const THANKS = 5000;   // how long the last word stays
  const endpoint = new URL('/address', window.ASK_ENDPOINT || 'https://homepage-ask.cuiyangzhi78.workers.dev').href;
  const EXAMPLE = 'you@example.com';
  const WORDS = {
    en: {
      ask: 'Seems like you like this website. Would you like to share your email address with Ice as a connection?',
      sending: 'Sending…', sent: 'Sent. Ice will see it in his inbox.',
      address: 'That doesn’t look like an email address.', rate: 'Too many tries. Please wait a minute.',
      failed: 'That didn’t go through. Please try again later.', shut: 'No, thanks',
    },
    zh: {
      ask: '看来你挺喜欢这个网站，愿意把邮箱留给 Ice，认识一下吗？',
      sending: '发送中…', sent: '已发送，Ice 会在邮箱里看到。',
      address: '这不像一个邮箱地址。', rate: '尝试太频繁了，请等一分钟。',
      failed: '没有发送成功，请稍后再试。', shut: '不用了',
    },
  };
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const words = () => WORDS[root.lang.startsWith('zh') ? 'zh' : 'en'];
  const el = (tag, className) => { const node = document.createElement(tag); node.className = className; return node; };

  const line = el('p', 'connect-line'), typed = el('span', 'connect-typed'), caret = el('i', 'connect-caret'), rest = el('span', 'connect-rest');
  const shut = el('button', 'connect-shut'), heard = el('span', 'ask-heard');
  // The letters are for the eye. A screen reader hears each line once, in full.
  line.setAttribute('aria-hidden', 'true');
  line.append(typed, caret, rest);
  shut.type = 'button';
  shut.textContent = '×';
  heard.id = 'connect-heard';
  heard.setAttribute('role', 'status');
  form.after(heard);

  // state: '' before and after, 'typing', then what the line says: 'ask', 'sending', 'sent', 'address', 'rate', 'failed'.
  let state = '', over = false, run = 0, visible = 0, ignored = 0, lastKey = -Infinity, hint = '';

  function put(text, count = text.length) {
    typed.textContent = text.slice(0, count);
    rest.textContent = text.slice(count);
    line.classList.toggle('writing', count < text.length);
  }
  function say(next) {
    state = next;
    put(words()[next]);
    heard.textContent = words()[next];
  }
  const frame = () => new Promise(done => { const late = setTimeout(done, 120); requestAnimationFrame(() => { clearTimeout(late); done(); }); });

  async function begin() {
    const mine = ++run;
    over = true;
    state = 'typing';
    const text = words().ask;
    shut.setAttribute('aria-label', words().shut);
    shut.title = words().shut;
    hint = input.placeholder;
    input.placeholder = EXAMPLE;
    input.setAttribute('aria-describedby', heard.id);
    heard.textContent = text;
    put(text, 0);
    form.prepend(line, shut);
    form.classList.add('connecting');
    // The pace of the introduction, with a breath after each sentence.
    let next = performance.now() + 250, count = 0;
    while (count < text.length && !still.matches) {
      await frame();
      if (mine !== run) return;
      const before = count;
      while (count < text.length && performance.now() >= next) {
        const c = text[count++];
        next += '.。!?！？'.includes(c) ? 480 : c > '\u2e7f' ? 120 : 40;
      }
      if (count !== before) put(text, count);
    }
    say('ask');
  }
  // Off the prompt: wiped from its end, or at once when the visitor has moved on to something else.
  async function away(slowly) {
    if (!state) return;
    const mine = ++run, text = typed.textContent;
    state = '';
    heard.textContent = '';
    input.removeAttribute('aria-describedby');
    if (input.placeholder === EXAMPLE) input.placeholder = hint;
    if (slowly && !still.matches) {
      const start = performance.now();
      for (;;) {
        await frame();
        if (mine !== run) return;
        const keep = Math.ceil(text.length * (1 - (performance.now() - start) / 380));
        if (keep <= 0) break;
        put(text, keep);
      }
    }
    form.classList.remove('connecting');
    line.remove();
    shut.remove();
  }

  const isTyping = node => !!node && (node.isContentEditable || node.tagName === 'TEXTAREA'
    || node.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(node.type));
  const shown = node => !!node && !node.hidden && node.getClientRects().length > 0;
  // Nothing else has the visitor's attention, or the prompt.
  const free = () => performance.now() - lastKey > QUIET && !isTyping(document.activeElement)
    && !input.value && !input.readOnly && !form.classList.contains('mailing') && shown(form)
    && !shown(document.getElementById('ask-menu')) && !shown(document.querySelector('.ask-page'))
    && !shown(document.getElementById('chess-mail'))
    && !document.body.classList.contains('open') && !document.querySelector('dialog[open], #ask-void');

  let previous = performance.now();
  setInterval(() => {
    const now = performance.now(), gap = now - previous, dt = gap < 3000 ? gap : 500;
    previous = now;
    if (document.hidden) return;
    visible += dt;
    if (!over && visible >= AFTER && free()) begin();
    else if (state === 'ask' && !input.value && !form.contains(document.activeElement)) {
      ignored += dt;
      if (ignored >= LINGER) away(true);
    } else ignored = 0;
  }, 500);

  for (const kind of ['keydown', 'input', 'compositionstart']) {
    document.addEventListener(kind, event => { if (isTyping(event.target)) lastKey = performance.now(); }, true);
  }
  input.addEventListener('input', () => {
    // The visitor writes: the question stands still, finished, and a complaint about the last try goes.
    if (state === 'typing') { run++; say('ask'); }
    else if (['address', 'rate', 'failed'].includes(state)) say('ask');
  });

  // Before ask.js sees it: an address is for Ice, and everything else is not for this file.
  document.addEventListener('submit', event => {
    if (event.target !== form || !state) return;
    const text = input.value.trim();
    if (state === 'sending' || state === 'sent' && !text) { event.preventDefault(); event.stopPropagation(); return; }
    if (!text || /\s/.test(text) || !text.includes('@') || text.startsWith('/')) {
      if (text) away(false);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    run++;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text)) return say('address');
    forward(text);
  }, true);

  async function forward(email) {
    const mine = run;
    say('sending');
    input.readOnly = true;
    let result = 'failed';
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ from: 'visit', email }), signal: AbortSignal.timeout(15000),
      });
      const answer = await response.json();
      result = response.ok && answer.ok ? 'sent' : ['address', 'rate'].includes(answer.error) ? answer.error : 'failed';
    } catch { /* Offline, blocked or too slow: the line says that it did not go through. */ }
    input.readOnly = false;
    if (result === 'sent') {
      input.value = '';
      document.dispatchEvent(new CustomEvent('addressleft'));
    }
    if (mine !== run) return;
    say(result);
    if (result !== 'sent') return;
    if (input.placeholder === EXAMPLE) input.placeholder = hint;
    setTimeout(() => { if (state === 'sent') away(true); }, THANKS);
  }

  // From the keyboard the focus goes on to the prompt. After a tap it does not: that would raise a phone's keyboard.
  shut.addEventListener('click', event => { away(true); if (!event.detail) input.focus({ preventScroll: true }); });
  // Escape puts the question away, and only that. Not while the command list is open: that closes first.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !state || state === 'sending' || shown(document.getElementById('ask-menu'))
      || !form.contains(document.activeElement)) return;
    event.stopPropagation();
    event.preventDefault();
    away(true);
  }, true);
  // An address left after a win at chess is enough. The Email link takes the prompt for itself.
  document.addEventListener('addressleft', () => { over = true; if (state && state !== 'sending') away(true); });
  new MutationObserver(() => { if (state && form.classList.contains('mailing')) away(false); }).observe(form, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('pagelanguage', event => {
    if (event.detail?.phase !== 'after' || !state) return;
    if (state === 'typing') run++;
    shut.setAttribute('aria-label', words().shut);
    shut.title = words().shut;
    say(state === 'typing' ? 'ask' : state);
  });
})();
