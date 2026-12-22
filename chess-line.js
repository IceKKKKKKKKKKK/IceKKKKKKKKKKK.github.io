// A quiet reply from the host after the reader delivers checkmate, and then a question: whether the
// better player would leave an email address. It goes to Ice's mailbox through the Ask Worker
// (ask-worker/src/address.js). Once an address was left, here or in the prompt (connect.js), later
// wins in the same visit do not ask again.
(() => {
  'use strict';
  const board=document.getElementById('board'), moves=document.getElementById('chess-moves');
  const status=document.getElementById('chess-status');
  if (!board || !moves || !status) return;
  const endpoint=new URL('/address',window.ASK_ENDPOINT || 'https://homepage-ask.cuiyangzhi78.workers.dev').href;
  const WORDS={
    en:{
      win:'This AI plays at my level. You’ve got me beat!',
      ask:'Would you like to forward your email address to Ice as a better player?',
      send:'Send', sending:'Sending…', sent:'Sent. Ice will see it in his inbox.',
      address:'That doesn’t look like an email address.', rate:'Too many tries. Please wait a minute.',
      failed:'That didn’t go through. Please try again later.',
    },
    zh:{
      win:'这个 AI 跟我棋力相当。看来还是你更胜一筹！',
      ask:'作为更强的棋手，愿意把你的邮箱留给 Ice 吗？',
      send:'发送', sending:'发送中…', sent:'已发送，Ice 会在邮箱里看到。',
      address:'这不像一个邮箱地址。', rate:'尝试太频繁了，请等一分钟。',
      failed:'没有发送成功，请稍后再试。',
    },
  };
  const words=()=>WORDS[document.documentElement.lang.startsWith('zh')?'zh':'en'];
  const el=(tag,className)=>{ const node=document.createElement(tag); if(className)node.className=className; return node; };

  const line=el('p'), spoken=el('span','sr');
  line.id='chess-line';
  line.hidden=true;
  line.setAttribute('aria-hidden','true');
  // Announce the full text once; the moving caret is purely visual.
  spoken.setAttribute('role','status');

  // The question, the field under it, and what became of the address.
  const form=el('form'), label=el('label'), row=el('div','chess-mail-row');
  const field=el('input'), button=el('button'), note=el('p','chess-mail-note');
  form.id='chess-mail';
  form.hidden=true;
  form.noValidate=true;
  field.id=label.htmlFor='chess-address';
  Object.assign(field,{type:'email',name:'email',autocomplete:'email',maxLength:254,placeholder:'you@example.com',spellcheck:false});
  field.setAttribute('enterkeyhint','send');
  button.type='submit';
  note.id='chess-mail-note';
  note.setAttribute('role','status');
  field.setAttribute('aria-describedby',note.id);
  row.append(field,button);
  form.append(label,row,note);
  status.after(spoken,line,form);

  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let active='', won=false, frame=0;
  // How far the question has come for this win: 'wait' until the first line is typed, then 'typing', then 'open'.
  let stage='';
  // What the note says: '', 'sending', 'sent', 'address', 'rate' or 'failed'.
  let outcome='', left=false;

  // Reuse the introduction's pixel caret, timing, and invisible tail.
  // Laying out the entire line up front keeps the controls stationary.
  function type(target,text,done) {
    cancelAnimationFrame(frame);
    if (still.matches) { target.textContent=text; done?.(); return; }
    const run=el('span','interests'), typed=el('span','typed'), caret=el('span','caret'), rest=el('span','untyped');
    rest.textContent=text;
    run.append(typed,caret,rest);
    target.replaceChildren(run);
    const start=performance.now();
    let next=250, count=0;
    function advance(now) {
      const before=count;
      while (count<text.length && (now-start>=next || still.matches)) {
        const c=text[count++];
        next+='.。!?！？'.includes(c)?480:c>'\u2e7f'?120:40;
      }
      if (count!==before) {
        typed.textContent=text.slice(0,count);
        rest.textContent=text.slice(count);
      }
      if (count<text.length) frame=requestAnimationFrame(advance);
      else { rest.remove(); caret.classList.add('idle'); done?.(); }
    }
    frame=requestAnimationFrame(advance);
  }

  function show() {
    const w=words();
    form.className=stage;
    form.classList.toggle('done',outcome==='sent');
    button.textContent=w.send;
    button.disabled=field.readOnly=outcome==='sending';
    field.setAttribute('aria-invalid',String(outcome==='address'));
    note.textContent=outcome ? w[outcome] : '';
  }
  function question() {
    if (form.hidden) return;
    stage='typing';
    show();
    spoken.textContent=words().ask;
    type(label,words().ask,()=>{ stage='open'; show(); });
  }

  function update() {
    // SAN marks a mate with #. The checked king belongs to the opposite side
    // of the board, regardless of which language the status label is in.
    const enemyKing=board.classList.contains('flipped')?'K':'k';
    const before=won;
    won=moves.textContent.endsWith('#') &&
        board.querySelector('.checked')?.dataset.man===enemyKing;
    const text=won?words().win:'';
    if (text===active) return;
    cancelAnimationFrame(frame);
    active=text;
    spoken.textContent=text;
    line.hidden=!text;
    line.replaceChildren();
    if (!won) { form.hidden=true; stage=''; if(outcome!=='sending'&&outcome!=='sent')outcome=''; return; }
    if (before && stage==='open') {
      // Only the language changed. The address being typed stays, and nothing is typed out again.
      line.textContent=text;
      label.textContent=words().ask;
      show();
      return;
    }
    // Asked and answered already in this visit.
    form.hidden=left;
    stage='wait';
    label.textContent=words().ask;
    show();
    type(line,text,form.hidden?null:question);
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (stage!=='open' || outcome==='sending' || outcome==='sent') return;
    const email=field.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email)) {
      outcome='address';
      show();
      field.focus();
      return;
    }
    outcome='sending';
    show();
    let result='failed';
    try {
      const response=await fetch(endpoint,{
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({from:'chess',email}), signal:AbortSignal.timeout(15000),
      });
      const answer=await response.json();
      result=response.ok&&answer.ok ? 'sent' : ['address','rate'].includes(answer.error) ? answer.error : 'failed';
    } catch { /* Offline, blocked or too slow: the note says that it did not go through. */ }
    outcome=result;
    show();
    if (result==='sent') document.dispatchEvent(new CustomEvent('addressleft'));
  });
  document.addEventListener('addressleft',()=>{ left=true; if(outcome!=='sent')form.hidden=true; });
  field.addEventListener('input',()=>{ if(outcome&&outcome!=='sending'&&outcome!=='sent'){outcome='';show()} });

  new MutationObserver(update).observe(moves,{childList:true});
  document.addEventListener('pagelanguage',e=>{if(e.detail.phase==='after')update()});
  update();
})();
