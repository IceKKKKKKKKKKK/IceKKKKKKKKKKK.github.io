// The strip along the bottom of the page. Its lower row holds the contact links. Its upper row is a
// prompt, answered by the Cloudflare Worker in ask-worker/, that behaves like the diary in Chamber of
// Secrets: a question is wiped away once it is sent, the answer is written letter by letter on the page
// above the prompt, and it is wiped in turn when the visitor writes again. A line that starts with "/"
// is a command, as in a terminal.
// Self-contained: it loads ask.css and builds its own markup, so the page needs only this script tag.
(() => {
  // The Worker's URL, printed by `wrangler deploy`. While it is empty the strip shows the links alone.
  const DEPLOYED = 'https://homepage-ask.cuiyangzhi78.workers.dev';
  const endpoint = window.ASK_ENDPOINT || DEPLOYED;

  const MAX_QUESTION = 400; // the Worker rejects longer questions
  const KEPT = 8;           // messages of context sent with each question
  const WRITE = 70;         // letters a second while an answer is written; faster when it falls behind
  const QUICK = 260;        // letters a second for the page's own lines
  const WIPE = 380;         // milliseconds to wipe the page, whatever is on it
  // The models a visitor can pick. The keys are the ones the Worker accepts (ask-worker/src/models.js).
  const MODELS = [
    { key: 'gemma', name: 'Gemma 4 26B', short: 'Gemma', about: 'Balanced. The default.' },
    { key: 'llama', name: 'Llama 3.3 70B', short: 'Llama', about: 'The largest. Fewer questions a minute.' },
    { key: 'granite', name: 'Granite 4.0 Micro', short: 'Granite', about: 'The smallest and fastest. Wrong more often.' },
  ];
  // What the answers are about. Each mode has its own prompt in the Worker (ask-worker/src/profile.js),
  // and here its own greeting and questions to start from.
  const MODES = [
    {
      key: 'professional', name: 'Professional', about: 'Research, papers and technical questions.',
      hint: 'Ask about his work',
      greeting: 'Hi. Ask me about Yangzhi’s research, his three papers or his studies.',
      ideas: ['What connects his three projects?', 'Explain stereo generation without math', 'Why does the camera baseline matter?', 'How can I reach him?'],
    },
    {
      key: 'personal', name: 'Personal', about: 'Games, edits, pixels and this page’s tricks.',
      hint: 'Ask what he’s into',
      greeting: 'Hi. Ask me what Yangzhi is into outside research, or what to try on this page.',
      ideas: ['What does he do outside research?', 'What should I try on this page?', 'How does he cut a game highlight?', 'Is there an easter egg here?'],
    },
  ];
  const PROBLEMS = {
    quota: 'The free answers for today are used up. They return at 00:00 UTC. Until then, the email link reaches Yangzhi directly.',
    rate: 'Too many questions in a row. Try again in a minute.',
    long: 'That question is too long. Try a shorter one.',
    empty: 'No answer came back. Please ask again.',
  };
  const UNREACHABLE = 'The assistant can’t be reached right now. Please try again later.';
  const BEYOND = 'This question is beyond scope.';
  const MORE = 'What else would you like to ask?';

  const base = document.currentScript?.src || location.href;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const label = (node, text) => { node.setAttribute('aria-label', text); return node; };

  // The links are copies of the ones under the name, so the two never drift apart.
  const links = label(el('nav', { className: 'ask-links' }, ...[...document.querySelectorAll('.intro nav a')].map(a => a.cloneNode(true))), 'Quick links');
  if (!endpoint && !links.children.length) return;

  document.head.append(el('link', { rel: 'stylesheet', href: new URL('ask.css', base).href }));
  const foot = el('div', { className: 'ask-foot' }, links);
  const inner = el('div', { className: 'ask-inner' }, foot);
  const bar = el('div', { className: 'ask-bar' }, inner);
  const root = el('div', { id: 'ask' }, bar);
  document.body.append(root);
  document.documentElement.classList.add('ask-on');

  // The strip lines up with the page's column, and the page keeps room at the bottom for its two rows.
  // What rises above them (the written page, the command list) lies over the page instead.
  const column = document.querySelector('main');
  const rising = [];
  function fit() {
    if (column) {
      const { left, width } = column.getBoundingClientRect();
      inner.style.width = width + 'px';
      inner.style.marginLeft = left + 'px';
    }
    let rows = bar.offsetHeight;
    for (const node of rising) rows -= node.offsetHeight;
    document.documentElement.style.setProperty('--ask-bar', rows + 'px');
  }
  new ResizeObserver(fit).observe(bar);
  if (column) new ResizeObserver(fit).observe(column);
  addEventListener('resize', fit);
  fit();
  if (!endpoint) return;

  // Writing and wiping, one letter at a time. A letter is what a reader would call one: an emoji or
  // an accented character is never cut in half.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
  const letters = text => segmenter ? Array.from(segmenter.segment(text), part => part.segment) : Array.from(text);
  // The next frame, or soon after when the tab is in the background and frames are not drawn.
  const nextFrame = () => new Promise(done => {
    const late = setTimeout(done, 120);
    requestAnimationFrame(() => { clearTimeout(late); done(); });
  });

  // A line of the page. All of its text is laid out from the start and only the written part can be
  // seen, so the words do not jump to the next line as they grow. The caret takes no room either.
  function inkLine(className) {
    const shown = el('span'), caret = el('i', { className: 'ask-caret' }), unseen = el('span', { className: 'ask-unseen' });
    const node = el('p', { className, hidden: true }, shown, caret, unseen);
    let text = '', parts = [], count = 0, waiting = false;
    function draw() {
      shown.textContent = parts.slice(0, count).join('');
      unseen.textContent = parts.slice(count).join('');
      node.classList.toggle('writing', count < parts.length);
      node.classList.toggle('waiting', waiting);
      node.hidden = !parts.length && !waiting;
    }
    return {
      node, caret,
      get text() { return text; },
      get length() { return parts.length; },
      get count() { return count; },
      // New text keeps what is already written, as when an answer grows.
      set(next) {
        if (next === text) return;
        text = next;
        parts = letters(next);
        count = Math.min(count, parts.length);
        draw();
      },
      show(n) { count = Math.max(0, Math.min(parts.length, Math.round(n))); draw(); },
      // Drops what was never written, so that wiping starts at the last written letter.
      cut() { parts.length = count; text = parts.join(''); draw(); },
      // A blinking caret while nothing has arrived yet.
      wait(on) { waiting = on; draw(); },
    };
  }

  const by = el('p', { className: 'ask-by' });
  const ink = inkLine('ask-ink'), more = inkLine('ask-more');
  const page = label(el('div', { className: 'ask-page', hidden: true, tabIndex: 0 }, by, ink.node, more.node), 'Answer');
  page.setAttribute('role', 'group');
  // A screen reader hears a finished answer once, not every letter of it.
  const heard = el('p', { className: 'ask-heard' });
  heard.setAttribute('role', 'status');

  const sign = label(el('button', { type: 'button', className: 'ask-sign', textContent: '>' }), 'Commands');
  const input = label(el('input', { type: 'text', name: 'question', maxLength: MAX_QUESTION, autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'send' }), 'Your question, or / for commands');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'ask-menu');
  input.setAttribute('aria-autocomplete', 'list');
  const pick = el('button', { type: 'button', className: 'ask-pick' }, el('span', { className: 'ask-long' }), el('span', { className: 'ask-short' }));
  pick.setAttribute('aria-controls', 'ask-menu');
  const send = label(el('button', { type: 'submit', className: 'ask-send', textContent: 'Send' }), 'Send');
  const menu = label(el('div', { className: 'ask-menu', id: 'ask-menu', hidden: true }), 'Commands');
  menu.setAttribute('role', 'listbox');
  const form = el('form', {}, sign, input, pick, send);
  foot.append(el('p', { className: 'ask-hint', textContent: '/ for commands · Esc wipes the page' }));
  inner.prepend(page, heard, menu, form);
  rising.push(page, menu);
  root.classList.add('ask-chat');

  // Every piece of writing or wiping belongs to a turn. Starting a new turn stops the one before it.
  let turn = 0;
  const history = [];
  let busy = false, stopper = null, folded = false, wiping = 0;

  // The page is on screen while something is written on it, unless the visitor has put it away.
  const inked = () => ink.length + more.length > 0;
  function lay() {
    page.hidden = folded || (ink.node.hidden && more.node.hidden);
  }
  // Keeps the letter being written in view, unless the reader has scrolled back up.
  function follow(line) {
    const caret = line.caret.getBoundingClientRect(), view = page.getBoundingClientRect();
    if (caret.height && caret.bottom > view.bottom - 6 && caret.bottom < view.bottom + 90) page.scrollTop += caret.bottom - view.bottom + 10;
  }
  // Writes a line up to the text source() returns, which may still be growing, until finished()
  // says that no more is coming. False when another turn took over.
  async function write(line, mine, source, finished, speed) {
    let last = performance.now(), owed = 0;
    for (;;) {
      line.set(source());
      const now = performance.now(), behind = line.length - line.count;
      if (behind > 0) {
        if (still.matches) { line.show(line.length); lay(); }
        else {
          // A letter at a time at an even pace. When more has arrived than that, catch up within about a second.
          owed += Math.max(speed, behind / 1.2) * Math.min(now - last, 100) / 1000;
          const step = Math.min(behind, Math.floor(owed));
          owed -= step;
          if (step) { line.show(line.count + step); lay(); follow(line); }
        }
      } else owed = 0;
      last = now;
      if (line.count === line.length && finished()) {
        lay();
        if (page.scrollHeight - page.scrollTop - page.clientHeight < 90) page.scrollTop = page.scrollHeight;
        return true;
      }
      await nextFrame();
      if (mine !== turn) return false;
    }
  }
  // Wipes the page from its last letter back to its first. The time does not depend on the length.
  async function wipe(mine) {
    const lines = [ink, more];
    for (const line of lines) { line.wait(false); line.cut(); }
    const total = ink.length + more.length;
    if (total && !still.matches && !page.hidden) {
      const start = performance.now();
      for (;;) {
        await nextFrame();
        if (mine !== turn) return false;
        let keep = Math.max(0, Math.ceil(total * (1 - (performance.now() - start) / WIPE)));
        const done = !keep;
        for (const line of lines) {
          const n = Math.min(line.length, keep);
          keep -= n;
          line.show(n);
          line.cut();
        }
        if (done) break;
      }
    }
    for (const line of lines) line.set('');
    by.textContent = '';
    ink.node.classList.remove('problem');
    lay();
    return true;
  }
  // The question is wiped from the prompt itself, faster than an answer is.
  async function wipeQuestion(mine) {
    const parts = letters(input.value), time = Math.min(450, 90 + 12 * parts.length), start = performance.now();
    while (!still.matches) {
      await nextFrame();
      if (mine !== turn) return;
      const left = Math.ceil(parts.length * (1 - (performance.now() - start) / time));
      if (left <= 0) break;
      input.value = parts.slice(0, left).join('');
      input.scrollLeft = input.scrollWidth;
    }
    input.value = '';
  }
  // One of the page's own lines: the result of a command, or a refusal.
  async function say(text, problem) {
    const mine = ++turn;
    if (!await wipe(mine)) return;
    folded = false;
    ink.node.classList.toggle('problem', !!problem);
    heard.textContent = text;
    await write(ink, mine, () => text, () => true, QUICK);
  }

  // The request starts as soon as the question is sent, while the question is still being wiped.
  // The object it returns fills in as the answer arrives.
  function receive() {
    const coming = { text: '', done: false, problem: '', beyond: false };
    stopper = new AbortController();
    (async () => {
      let answer = '';
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ messages: history.slice(-KEPT), model: model.key, mode: mode.key }),
          signal: stopper.signal,
        });
        if (!response.ok) {
          const { error } = await response.json().catch(() => ({}));
          if (error === 'scope') { coming.beyond = true; return; }
          throw new Error(PROBLEMS[error] || UNREACHABLE);
        }
        // One fetch. Keep a progressive copy for the typewriter while the browser
        // finishes the original response, including the final UTF-8 character.
        const preview = response.clone();
        const [complete] = await Promise.all([
          response.text(),
          preview.body.pipeThrough(new TextDecoderStream()).pipeTo(new WritableStream({
            write(piece) {
              answer += piece;
              coming.text = answer.trimStart();
            },
          })),
        ]);
        answer = complete.trim();
        if (!answer) throw new Error(PROBLEMS.empty);
        coming.text = answer;
      } catch (error) {
        // Whatever arrived before the failure stays, with the reason under it.
        coming.problem = Object.values(PROBLEMS).includes(error.message) ? error.message : UNREACHABLE;
        coming.text = answer.trim() ? answer.trim() + '\n\n' + coming.problem : coming.problem;
        coming.partial = !!answer.trim();
      } finally {
        coming.done = true;
      }
    })();
    return coming;
  }

  // A question beyond scope is answered by the black hole in ask-void.js, which ends by calling reset().
  // False when that file could not be loaded.
  async function swallowed() {
    try {
      const { swallow } = await import(new URL('ask-void.js', base).href);
      await swallow({ reset });
      return true;
    } catch {
      return false;
    }
  }

  function free() {
    busy = false;
    send.disabled = false;
    input.readOnly = false;
    input.placeholder = mode.hint;
  }
  async function ask(question) {
    question = question.trim();
    if (!question || busy) return;
    const mine = ++turn;
    busy = true;
    send.disabled = true;
    input.readOnly = true;
    input.placeholder = '';
    shut();
    folded = false;
    const asked = model;
    history.push({ role: 'user', content: question });
    const coming = receive();
    input.value = question;
    await Promise.all([wipeQuestion(mine), wipe(mine)]);
    if (mine !== turn) return;
    by.textContent = asked.name + ' · an AI answer, it can be wrong';
    ink.wait(true);
    lay();
    const source = () => {
      if (coming.text) ink.wait(false);
      if (coming.problem && !coming.partial) ink.node.classList.add('problem');
      return coming.text;
    };
    if (!await write(ink, mine, source, () => coming.done, WRITE)) return;
    ink.wait(false);
    if (coming.beyond) {
      history.pop();
      if (await swallowed()) return;
      if (mine !== turn) return;
      coming.problem = coming.text = BEYOND;
      if (!await write(ink, mine, source, () => true, QUICK)) return;
    } else if (coming.problem) {
      // The exchange is not sent as context again.
      history.pop();
    } else {
      history.push({ role: 'assistant', content: coming.text });
    }
    if (coming.problem) by.textContent = '';
    lay();
    heard.textContent = coming.text;
    free();
    if (!coming.problem) await write(more, mine, () => MORE, () => true, QUICK);
  }
  // Escape while an answer is being written: the answer is dropped and the page wiped.
  function stop() {
    stopper?.abort();
    history.pop();
    input.value = '';
    free();
    wipe(++turn);
  }
  // Back to an empty page and no memory of the conversation. The black hole ends with this.
  function reset() {
    stopper?.abort();
    ++turn;
    history.length = 0;
    for (const line of [ink, more]) { line.wait(false); line.set(''); }
    by.textContent = heard.textContent = '';
    ink.node.classList.remove('problem');
    input.value = '';
    folded = false;
    free();
    shut();
    lay();
  }

  // The model and what the answers are about. Both are remembered.
  const stored = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const keep = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  let model = MODELS.find(m => m.key === stored('ask-model')) || MODELS[0];
  let mode = MODES.find(m => m.key === stored('ask-mode')) || MODES[0];
  // The button at the end of the prompt names both where there is room, and the model alone where there is not.
  function named() {
    pick.firstChild.textContent = mode.name + ' · ' + model.short;
    pick.lastChild.textContent = model.short;
    label(pick, `Answers: ${mode.name}. Model: ${model.name}. Change`);
    if (!busy) input.placeholder = mode.hint;
  }
  function choose(m, announce) {
    model = m;
    named();
    keep('ask-model', m.key);
    if (announce) say(`${m.name}. ${m.about}`);
  }
  // A new mode starts a new conversation: answers given in one would mislead the other.
  function speakAs(m, announce) {
    const changed = m !== mode;
    mode = m;
    named();
    keep('ask-mode', m.key);
    if (changed) reset();
    if (changed || announce) say(`${m.name}. ${m.greeting.replace(/^Hi\. /, '')}`);
  }
  named();

  // The commands. One with options lists them once its name is typed, and runs when one is chosen.
  const modelOptions = announce => MODELS.map(m => ({ name: '/model ' + m.key, about: `${m.name}. ${m.about}`, on: m === model, run: () => choose(m, announce) }));
  const modeOptions = announce => MODES.map(m => ({ name: '/mode ' + m.key, about: m.about, on: m === mode, run: () => speakAs(m, announce) }));
  const COMMANDS = [
    { name: '/help', about: 'What this is, and what you can type', run: () => say(HELP) },
    { name: '/ideas', about: 'Questions to start from', options: () => mode.ideas.map(text => ({ name: text, run: () => ask(text) })) },
    { name: '/model', about: 'Choose the model that answers', options: modelOptions },
    { name: '/mode', about: 'Professional or personal answers', options: modeOptions },
    {
      name: '/papers', about: 'Jump to a project',
      options: () => [...document.querySelectorAll('#research article[id]')].map(article => ({
        name: '/papers ' + article.id, about: article.querySelector('h3')?.textContent.trim() || '', run: () => article.scrollIntoView({ block: 'start' }),
      })),
    },
    { name: '/clear', about: 'Wipe the page and forget the conversation', run: () => { history.length = 0; heard.textContent = ''; wipe(++turn); } },
  ].filter(command => !command.options || command.options().length);
  const HELP = [
    'Write a question and press Enter. The answer is written here, and wiped when you write again.',
    ...COMMANDS.map(command => command.name.padEnd(9) + command.about),
    'Esc wipes the page too. The answers come from an AI model that has read this site, and can be wrong.',
  ].join('\n');

  // The list that rises above the prompt: commands that match what is typed, or the options of one.
  // The same list, opened from the button at the end of the prompt, shows the models and the modes.
  let options = [], at = -1, pinned = false;
  function shut() {
    menu.hidden = true;
    menu.replaceChildren();
    options = [];
    at = -1;
    pinned = false;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    pick.setAttribute('aria-expanded', 'false');
  }
  shut();
  function mark(index, focus) {
    at = index;
    options.forEach((option, i) => option.node.setAttribute('aria-selected', String(i === at)));
    const node = options[at]?.node;
    if (!node) return input.removeAttribute('aria-activedescendant');
    if (focus) node.focus();
    else input.setAttribute('aria-activedescendant', node.id);
    node.scrollIntoView({ block: 'nearest' });
  }
  function open(list, fromButton) {
    if (!list.some(item => !item.head)) return shut();
    options = [];
    menu.replaceChildren(...list.map(item => {
      if (item.head) return el('p', { textContent: item.head });
      const node = el('button', { type: 'button', id: 'ask-option-' + options.length, tabIndex: -1, className: item.on ? 'on' : '' },
        el('b', { textContent: item.name }), el('span', { textContent: item.about || '' }));
      node.setAttribute('role', 'option');
      if (item.on) node.setAttribute('aria-current', 'true');
      options.push({ ...item, node });
      return node;
    }));
    menu.hidden = false;
    pinned = !!fromButton;
    input.setAttribute('aria-expanded', String(!pinned));
    pick.setAttribute('aria-expanded', String(pinned));
    mark(Math.max(0, options.findIndex(option => option.on)), pinned);
  }
  function suggest() {
    const text = input.value;
    if (busy || !text.startsWith('/')) return shut();
    const space = text.indexOf(' ');
    if (space < 0) {
      const typed = text.toLowerCase();
      return open(COMMANDS.filter(command => command.name.startsWith(typed)).map(command => command.options
        ? { name: command.name, about: command.about, fill: command.name + ' ' }
        : command));
    }
    const command = COMMANDS.find(c => c.name === text.slice(0, space).toLowerCase());
    const wanted = text.slice(space + 1).trim().toLowerCase();
    open(command?.options ? command.options(true).filter(option => option.name.toLowerCase().includes(wanted)) : []);
  }
  function run(index) {
    const option = options[index];
    if (!option) return;
    if (option.fill) {
      input.value = option.fill;
      input.focus();
      return suggest();
    }
    const back = pinned ? pick : input;
    if (!pinned) input.value = '';
    shut();
    back.focus({ preventScroll: true });
    option.run();
  }
  // Writing again wipes what is on the page. The letter just typed stays in the prompt.
  function typed() {
    if (input.value && !busy && inked() && wiping !== turn) {
      wiping = ++turn;
      wipe(wiping);
    }
    suggest();
  }

  input.addEventListener('input', typed);
  input.addEventListener('focus', () => { folded = false; lay(); });
  input.addEventListener('keydown', event => {
    if (menu.hidden || pinned) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      mark((at + step + options.length) % options.length);
    } else if (event.key === 'Tab' && !event.shiftKey && options[at]) {
      event.preventDefault();
      input.value = options[at].fill || options[at].name;
      suggest();
    }
  });
  menu.addEventListener('keydown', event => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    mark((at + step + options.length) % options.length, true);
  });
  // A click in the list must not take the caret out of the prompt.
  menu.addEventListener('mousedown', event => { if (!pinned) event.preventDefault(); });
  menu.addEventListener('click', event => {
    const node = event.target.closest('button');
    if (node) run(options.findIndex(option => option.node === node));
  });
  sign.onclick = () => {
    if (busy) return;
    input.value = '/';
    input.focus();
    typed();
  };
  pick.onclick = () => {
    if (pinned) return shut();
    open([{ head: 'Model' }, ...modelOptions(false), { head: 'Answers about' }, ...modeOptions(false)], true);
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (busy) return;
    const text = input.value.trim();
    if (!menu.hidden && !pinned && options[at]) return run(at);
    if (!text.startsWith('/')) return ask(text);
    input.value = '';
    shut();
    say(`Nothing matches “${text}”. Type /help to see what there is.`, true);
  };
  // A click elsewhere puts the page away without wiping it. It is back when the prompt is.
  addEventListener('pointerdown', event => {
    if (root.contains(event.target)) return;
    folded = true;
    lay();
    shut();
  });
  // The page's own Escape handler resets the theme. Here Escape first closes the list, then stops
  // an answer, then wipes the page, and reaches the page only when there was none of those.
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!menu.hidden) {
      const back = pinned ? pick : input;
      if (!pinned) input.value = '';
      shut();
      back.focus({ preventScroll: true });
    } else if (busy) stop();
    else if (inked() && !page.hidden) wipe(++turn);
    else return;
    event.stopPropagation();
  });
})();
