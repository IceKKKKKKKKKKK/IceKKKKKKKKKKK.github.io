// Email, without leaving the page. A click on the Email link does not open a mail program: the two
// addresses, personal and school, are typed in the prompt of the strip at the bottom, as text that
// can be selected and copied. A click on an address copies it. The × at the end, Escape, or a
// press on anything else in the prompt brings the prompt back as it was.
// Where there is no prompt (ask.js did not load, or the strip shows links only) the link stays an
// ordinary mailto link. The school address is the one the link itself carries.
// Self-contained: it adds its line to the form that ask.js built and changes nothing else of it.
(() => {
  'use strict';
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const PERSONAL = 'cuiyangzhi78@gmail.com';
  const WORDS = {
    en: { personal: 'personal', school: 'school', copied: 'copied', copy: 'Click to copy', shut: 'Back to the prompt' },
    zh: { personal: '个人', school: '学校', copied: '已复制', copy: '点击复制', shut: '回到输入框' },
  };
  const words = () => WORDS[(root.lang || '').startsWith('zh') ? 'zh' : 'en'];
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };

  let form = null, line = null, shut = null, school = '', run = 0;
  const showing = () => !!form && form.classList.contains('mailing');

  // The line is written a letter at a time: the name of an address, then the address, then the next.
  async function write() {
    const mine = ++run, w = words();
    const list = [[w.personal, PERSONAL], [w.school, school]];
    line.replaceChildren();
    line.setAttribute('aria-label', list.map(pair => pair.join(' ')).join(', '));
    const caret = el('i');
    line.classList.add('writing');
    for (const [who, address] of list) {
      const item = el('span', 'mail-item'), name = el('span', 'mail-who'), at = el('span', 'mail-at');
      at.title = w.copy;
      item.append(name, ' ', at, caret);
      line.append(item);
      for (const [node, text] of [[name, who], [at, address]]) {
        for (let n = still.matches ? text.length : 1; n <= text.length; n++) {
          node.textContent = text.slice(0, n);
          if (n < text.length || !still.matches) await wait(still.matches ? 0 : 22);
          if (mine !== run) return;
        }
      }
    }
    line.classList.remove('writing');
    caret.remove();
  }
  function show(target, link) {
    school = decodeURIComponent(link.getAttribute('href').slice(7).split('?')[0]);
    if (form !== target) {
      form = target;
      line = el('p', 'mail-line'); line.tabIndex = -1; line.setAttribute('role', 'group');
      shut = el('button', 'mail-shut', '×'); shut.type = 'button';
      shut.addEventListener('click', () => hide(true));
      line.addEventListener('click', copy);
    }
    shut.setAttribute('aria-label', words().shut); shut.title = words().shut;
    const input = form.querySelector('input');
    // A command half typed would leave its list open over the addresses.
    if (input && input.value.startsWith('/')) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); }
    if (!showing()) { (input || form.firstChild).after(line, shut); form.classList.add('mailing'); }
    line.focus({ preventScroll: true });
    write();
  }
  // The prompt again. Wiped from the end, as the page wipes what it wrote, unless something else is waiting.
  async function hide(slowly) {
    if (!showing()) return;
    const mine = ++run, back = form.contains(document.activeElement);
    line.classList.remove('writing');
    if (slowly && !still.matches) {
      const nodes = [...line.querySelectorAll('.mail-who,.mail-at')].reverse();
      for (const node of nodes) {
        while (node.textContent) { node.textContent = node.textContent.slice(0, -3); await wait(12); if (mine !== run) return; }
      }
    }
    form.classList.remove('mailing');
    line.remove(); shut.remove();
    const input = form.querySelector('input');
    if (back && slowly && input) input.focus({ preventScroll: true });
  }
  // A click on an address copies it, unless the click ended a selection made by hand.
  async function copy(event) {
    const at = event.target.closest('.mail-at');
    if (!at || !getSelection().isCollapsed || line.classList.contains('writing')) return;
    try { await navigator.clipboard.writeText(at.textContent); } catch { return; }
    const item = at.closest('.mail-item'), name = item.querySelector('.mail-who'), was = name.textContent, mine = run;
    if (item.classList.contains('copied')) return;
    item.classList.add('copied'); name.textContent = words().copied;
    await wait(1300);
    if (mine === run && name.isConnected) { name.textContent = was; item.classList.remove('copied'); }
  }

  document.addEventListener('click', event => {
    const link = event.target instanceof Element && event.target.closest('a[href^="mailto:"]');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const prompt = document.querySelector('#ask form');
    if (!prompt || !prompt.getClientRects().length) return;
    event.preventDefault();
    show(prompt, link);
  });
  // Anything else pressed in the prompt (its sign, the model, Send) gets the prompt back at once.
  document.addEventListener('pointerdown', event => {
    if (showing() && form.contains(event.target) && !line.contains(event.target) && !shut.contains(event.target)) hide(false);
  }, true);
  // Escape puts the addresses away, and only that: not the page above the prompt, not the theme.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !showing()) return;
    event.stopPropagation(); event.preventDefault();
    hide(true);
  }, true);
  document.addEventListener('pagelanguage', event => {
    if (event.detail.phase === 'after' && showing()) { shut.setAttribute('aria-label', words().shut); shut.title = words().shut; write(); }
  });
})();
