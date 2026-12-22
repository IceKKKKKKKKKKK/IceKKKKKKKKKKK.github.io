'use strict';
const $ = selector => document.querySelector(selector);
const album = $('#album');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const path = (name, n) => 'assets/research/' + name + '-' + n + '.webp';

// The viewer is local and shares no pixels or message contents with other frames.
window.addEventListener('message', event => {
  if (event.source !== album.contentWindow || !['portrait:expand','portrait:close'].includes(event.data)) return;
  const open = event.data === 'portrait:expand';
  document.body.classList.toggle('open', open);
  for (const el of document.querySelectorAll('.bio,#research,footer,#education')) el.inert = open;
  record();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || photoDialog.open) return;
  if (document.body.classList.contains('open')) album.contentWindow.postMessage('portrait:close', '*');
  else if (!pair.hidden) closeStereo();
  else dismissGaze();
});

// The dots on the two i's select the original selfie and its right view.
const pair = $('#pair');
const eyeButtons = [[$('.eyeSpot.left'),$('#lc')],[$('.eyeSpot.right'),$('#rc')]];
const eyeImages = [...pair.querySelectorAll('img')];
let eyeView=0;
function stereo(n) {
  eyeView=n;
  eyeImages.forEach((img,i)=>img.hidden=i!==n);
  $('#eye-label').textContent=n===0?'L · original photo':'R · generated view';
  pair.hidden = false;
  album.inert = true;
  eyeButtons.forEach((row,i)=>row.forEach(b=>b.setAttribute('aria-pressed',String(i===n))));
  record();
}
function closeStereo() {
  if (pair.hidden) return;
  const refocus=pair.contains(document.activeElement);
  pair.hidden = true;
  album.inert = false;
  eyeButtons.flat().forEach(b=>b.setAttribute('aria-pressed','false'));
  if(refocus) eyeButtons[eyeView][0].focus({preventScroll:true});
  record();
}
eyeButtons.forEach((row,i)=>row.forEach(b=>{
  b.onclick=()=>stereo(i);
  b.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    stereo(e.key==='ArrowLeft'?0:1);
    eyeButtons[eyeView][row.indexOf(b)].focus({preventScroll:true});
  };
}));
$('#back').onclick = closeStereo;
// The pupils follow the pointer, in the green theme and in the ember one.
// Events only move the aim. One loop eases every pupil towards it, so a theme
// change, leaving the window or crossing the portrait never makes them jump.
const wordmark = $('#wordmark');
const svgNode = name => document.createElementNS('http://www.w3.org/2000/svg',name);
const pupils = [];
wordmark.querySelectorAll('.eye').forEach((eye,i)=>{
  const fire = svgNode('g'), iris = svgNode('use'), slit = svgNode('use');
  fire.setAttribute('transform', i ? 'translate(10.4 -.6) scale(-.4 .4)' : 'translate(-2.4 -.6) scale(.4)');
  fire.classList.add('fire');
  iris.setAttribute('href','#ember-iris');
  slit.setAttribute('href','#ember-slit');
  fire.append(iris,slit);
  eye.append(fire);
  // Reach is in the units of each drawing. The right iris is mirrored.
  pupils.push({eye, node:eye.querySelector('.pupil'), rx:1.6, ry:1, x:0, y:0},
              {eye, node:slit, rx:i?-2.2:2.2, ry:.9, x:0, y:0});
});
let aim = null, lookFrame = 0, lookTime = 0, lookAway;
function look(now) {
  const k = 1-Math.exp(-Math.max(0,Math.min(64,now-lookTime))/85);
  lookTime = now;
  lookFrame = 0;
  let settled = true;
  for (const p of pupils) {
    let x = 0, y = 0;
    const r = aim && p.eye.getBoundingClientRect();
    // An eye that is not displayed has no position to look from.
    if (r && r.width) {
      const dx = aim[0]-r.left-r.width/2, dy = aim[1]-r.top-r.height/2, d = Math.hypot(dx,dy);
      // Full deflection from about three eye widths away, less when closer.
      const reach = d ? Math.min(1,d/(3*r.width+1))/d : 0;
      x = dx*reach*p.rx;
      y = dy*reach*p.ry;
    }
    p.x += (x-p.x)*k;
    p.y += (y-p.y)*k;
    if (Math.abs(x-p.x)+Math.abs(y-p.y) > .02) settled = false;
    else { p.x = x; p.y = y; }
    p.node.setAttribute('transform','translate('+p.x.toFixed(2)+' '+p.y.toFixed(2)+')');
  }
  if (!settled) lookFrame = requestAnimationFrame(look);
}
// A point in viewport pixels, or null to look straight ahead.
function lookAt(point) {
  aim = point;
  if (lookFrame || reduced.matches) return;
  lookTime = performance.now()-16;
  lookFrame = requestAnimationFrame(look);
}
window.addEventListener('pointermove', e=>{
  if (e.pointerType==='mouse') lookAt([e.clientX,e.clientY]);
},{passive:true});
// A touch draws a glance, then the eyes return.
window.addEventListener('pointerdown', e=>{
  if (e.pointerType==='mouse') return;
  lookAt([e.clientX,e.clientY]);
  clearTimeout(lookAway);
  lookAway = setTimeout(()=>lookAt(null),1600);
},{passive:true});
// The portrait is its own document, so this page sees no pointer inside it.
// Served over http the two share an origin and the positions can be read
// there. Opened from a file they cannot, so the eyes look at the portrait.
let albumLinked = false;
function fromAlbum(e) {
  if (e.pointerType!=='mouse') return;
  const r = album.getBoundingClientRect();
  lookAt([r.left+e.clientX,r.top+e.clientY]);
}
function linkAlbum() {
  try {
    album.contentWindow.addEventListener('pointermove',fromAlbum,{passive:true});
    albumLinked = true;
  } catch { albumLinked = false; }
}
album.addEventListener('load',linkAlbum);
linkAlbum();
album.addEventListener('pointerenter', e=>{
  if (albumLinked || e.pointerType!=='mouse') return;
  const r = album.getBoundingClientRect();
  lookAt([r.left+r.width/2,r.top+r.height/2]);
});
document.documentElement.addEventListener('pointerleave', e=>{
  if (e.pointerType!=='mouse') return;
  wordmark.classList.add('rest');
  lookAt(null);
});
document.documentElement.addEventListener('pointerenter', ()=>wordmark.classList.remove('rest'));

// UniGenStereo Fig. 3, third row. Camera zero is the input.
const baselines = [0,35.0,78.3,165.2,177.8,284.7];
const slider = $('#baseline');
const sceneButtons = [...document.querySelectorAll('#uni [data-scene]')];
const viewButtons = [...document.querySelectorAll('#views button')];
const uniPhoto = $('#uni-photo');
const movie = $('#city-clip'), clipPlay = $('#clip-play');
// StereoGenBench Downtown_West 000000, cameras 2 → 4. Left, prediction
// and reference share one video clock. The physical baseline is 102.78115 cm.
const cityViews = ['Camera 2, left input','UniGenStereo generated right view','Camera 4, ground truth'];
const cityBaseline = $('#scene-label').textContent;
const cityDescription = $('#scene-label').title;
// Fig. 2, second row, columns 1, 6 and 2. A single captured stereo pair.
const lakeViews = ['Captured left input','UniGenStereo generated right view','Captured right view (ground truth)'];
let scene='city', viewIndex=1;
function setBaseline() {
  const i = Number(slider.value);
  const value = baselines[i].toFixed(1) + ' cm';
  uniPhoto.src = path('uni',i);
  uniPhoto.alt = 'Runner in a hall with red columns, ' + (i ? 'generated right view at a baseline of ' + value : 'left camera input');
  slider.style.setProperty('--position', (i/(baselines.length-1)*100)+'%');
  slider.setAttribute('aria-valuetext', i ? value : 'Left input, zero centimetres');
  $('#uni output').value = i ? value : '0.0 cm';
}
function showView(i) {
  viewIndex=i;
  uniPhoto.src=path(scene,i);
  uniPhoto.alt=scene==='city'
    ? cityViews[i]+' in the Downtown West street scene, StereoGenBench, '+cityBaseline+' baseline'
    : lakeViews[i]+' of people by a lake, with mountains in the distance';
  $('#uni .picture').title=scene==='city'?'Hold to compare, or swipe to switch views':'';
  movie.style.transform='translateX('+(-i*100/3)+'%)';
  viewButtons.forEach((button,k)=>button.setAttribute('aria-pressed',String(i===k)));
}
function clipState(playing) {
  clipPlay.querySelector('path').setAttribute('d',playing?'M1 0h3v12H1zM8 0h3v12H8z':'M2 0v12l10-6z');
  clipPlay.title=(playing?'Pause':'Play')+' Downtown West clip';
  clipPlay.setAttribute('aria-label',clipPlay.title);
}
movie.onplaying=()=>{if(scene==='city'){movie.hidden=false;clipState(true)}};
movie.onpause=()=>clipState(false);
clipPlay.onclick=async()=>{
  if (!movie.paused) return movie.pause();
  if (!movie.hasAttribute('src')) {
    movie.src='assets/research/city.webm';
    movie.addEventListener('loadedmetadata',()=>{movie.currentTime=40/15},{once:true});
  }
  try { await movie.play(); }
  catch (e) {
    if (e.name==='AbortError') return;
    movie.hidden=true;
    clipPlay.hidden=true;
  }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)movie.pause()});
sceneButtons.forEach(button=>button.onclick=()=>{
  if(scene===button.dataset.scene)return;
  movie.pause();
  scene=button.dataset.scene;
  sceneButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  $('#scene-label').textContent=scene==='city'?cityBaseline:'Scene';
  $('#scene-label').title=scene==='city'?cityDescription:'';
  $('#hall-controls').hidden=scene!=='uni';
  $('#view-controls').hidden=scene==='uni';
  clipPlay.hidden=scene!=='city'||!!movie.error;
  movie.hidden=scene!=='city'||movie.readyState<2;
  if(scene==='uni')setBaseline();else showView(1);
});
viewButtons.forEach((button,i)=>button.onclick=()=>showView(i));
slider.addEventListener('input',setBaseline);
showView(1);
function cameras() {
  const holder = $('#bench .switches'), img = $('#bench img');
  let current = 0;
  const buttons = Array.from({length:6}, (_,i) => {
    const b = document.createElement('button');
    b.textContent = i;
    b.setAttribute('aria-label','Camera '+i);
    b.onclick = () => choose(i);
    b.onkeydown = e => {
      if (!['ArrowRight','ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      choose((current+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length);
      buttons[current].focus();
    };
    holder.append(b);
    return b;
  });
  function choose(i) {
    current = i;
    img.src = path('bench',i);
    img.alt = 'Blue-lit platform from synchronized camera '+i;
    buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(j===i)));
  }
  choose(0);
  return step => choose((current+step+buttons.length)%buttons.length);
}
const bench = cameras();

// Genesis: the picture under the paper and its two lines of controls are in genesis.js.

// Move across the available samples only. No interpolation between cameras.
function swipe(id, step, compare) {
  const element = typeof id==='string' ? $('#'+id+' .picture') : id;
  let origin, restore;
  element.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || origin) return;
    origin = [e.clientX,e.clientY,e.pointerId];
    element.setPointerCapture(e.pointerId);
    restore=compare?.();
  };
  element.onpointerup = element.onpointercancel = element.onlostpointercapture = e => {
    if (!origin || e.pointerId!==origin[2]) return;
    let dx=e.clientX-origin[0],dy=e.clientY-origin[1];
    origin=null;
    restore?.();
    restore=null;
    if (e.type==='pointerup' && Math.abs(dx)>26 && Math.abs(dx)>1.3*Math.abs(dy)) step(dx>0?1:-1);
  };
}
swipe($('.eye-images'),()=>stereo(1-eyeView),()=>{
  const prior=eyeView;
  stereo(1-prior);
  return ()=>{if(!pair.hidden) stereo(prior)};
});
swipe('uni',d=>{
  if(scene!=='uni')return showView((viewIndex+d+viewButtons.length)%viewButtons.length);
  slider.value=(Number(slider.value)+d+baselines.length)%baselines.length;
  setBaseline();
},()=>{
  if(scene!=='city')return;
  const prior=viewIndex, playing=!movie.paused;
  if(playing) movie.pause();
  showView(prior===1 ? 0 : 1);
  return ()=>{
    if(scene!=='city')return;
    showView(prior);
    if(playing && !document.hidden)movie.play().catch(()=>clipState(false));
  };
});
swipe('bench',bench);
document.querySelectorAll('a[href^="https:"],a[href$=".pdf"]').forEach(a=>{
  a.target='_blank';a.rel='noopener noreferrer';
});

// Education. A school's emblem opens what is behind it: the honours and GPA under its record, and
// its photo albums across the section. One school is open at a time. All of it is static HTML.
const emblems = [...document.querySelectorAll('.emblem')];
const schoolOf = button => button.closest('.school-record');
const albumsOf = button => document.getElementById(button.getAttribute('aria-controls'));
const openSchool = () => {
  const button = emblems.find(b=>b.getAttribute('aria-expanded')==='true');
  return button ? schoolOf(button).dataset.school : '';
};
let counting = 0;
// Counts a GPA up to what the page says, once the lines above it have been typed.
function count(figure, wait) {
  const value = figure.dataset.value, places = (value.split('.')[1]||'').length;
  const start = performance.now()+wait;
  figure.textContent = (0).toFixed(places);
  const tick = now => {
    const t = Math.max(0,Math.min(1,(now-start)/650));
    figure.textContent = t===1 ? value : (value*t*(2-t)).toFixed(places);
    if (t<1) counting = requestAnimationFrame(tick);
  };
  counting = requestAnimationFrame(tick);
}
// Opens the school with this key and shuts the other; '' shuts both. `arrive` plays it in order,
// which is for a press on the emblem and not for Back, Forward or a reload.
function showSchool(key, arrive) {
  cancelAnimationFrame(counting);
  arrive = arrive && !reduced.matches;
  for (const button of emblems) {
    const school = schoolOf(button), panel = albumsOf(button);
    const open = school.dataset.school === key;
    const lines = school.querySelectorAll('.honors li').length;
    const figure = school.querySelector('.gpa b');
    button.setAttribute('aria-expanded',String(open));
    school.classList.toggle('open',open);
    school.classList.toggle('arriving',open && arrive);
    panel.hidden = !open;
    panel.classList.toggle('arriving',open && arrive);
    if (open) school.querySelectorAll('.honors li span').forEach(line=>line.style.setProperty('--chars',line.textContent.length));
    // style.css types one line every 0.2s. The albums wait for the last of them.
    panel.style.setProperty('--wait',(lines*.2+.12)+'s');
    if (!figure) continue;
    figure.textContent = figure.dataset.value ??= figure.textContent;
    if (open && arrive) count(figure,(lines-1)*200);
  }
}
emblems.forEach(button=>button.addEventListener('click',()=>{
  const key = schoolOf(button).dataset.school, open = openSchool() !== key;
  showSchool(open ? key : '',true);
  if (open) {
    // As with a paper's details: if the albums open at the very bottom, bring them up.
    const top = albumsOf(button).getBoundingClientRect().top;
    if (top > innerHeight*.72) window.scrollBy({top:top-innerHeight*.45,behavior:reduced.matches?'instant':'smooth'});
  }
  record();
}));

// The photographs in the albums, enlarged. All versions are local, and the originals keep their
// framing. The arrows step through the photographs of the school that is open.
const photoDialog = $('#campus-view');
const shots = [...document.querySelectorAll('.shot')];
const versions = [...photoDialog.querySelectorAll('[data-version]')];
const beside = shot => shots.filter(s=>s.closest('.albums')===shot.closest('.albums'));
shots.forEach(shot=>shot.style.setProperty('--n',beside(shot).indexOf(shot)));
let selectedShot = 0;
let selectedVersion = 'edit';
function showShot() {
  const shot = shots[selectedShot];
  const photo = $('#large-photo');
  const emblem = emblems.find(b=>albumsOf(b)===shot.closest('.albums'));
  const twice = 'original' in shot.dataset;
  if (!twice) selectedVersion = 'edit';
  $('#photo-title').textContent = schoolOf(emblem).querySelector('h3').textContent;
  photo.alt = shot.querySelector('span').textContent;
  photo.src = 'assets/campus/' + shot.dataset.photo + (selectedVersion==='original' ? '-original.jpg' : '.webp');
  versions.forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.version===selectedVersion)));
  // Controls with nothing to change to keep their place and are out of reach.
  versions[0].parentElement.style.visibility = twice ? '' : 'hidden';
  photoDialog.querySelectorAll('[data-dir]').forEach(b=>b.style.visibility = beside(shot).length>1 ? '' : 'hidden');
}
function changePhoto(step) {
  const row = beside(shots[selectedShot]);
  selectedShot = shots.indexOf(row[(row.indexOf(shots[selectedShot])+step+row.length)%row.length]);
  showShot();
  record();
}
shots.forEach((b,i)=>b.addEventListener('click',()=>{
  selectedShot = i;
  selectedVersion = 'edit';
  showShot();
  photoDialog.showModal();
  updateReading();
  record();
}));
photoDialog.addEventListener('close',()=>record());
versions.forEach(b=>b.onclick=()=>{selectedVersion=b.dataset.version;showShot()});
photoDialog.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>changePhoto(+b.dataset.dir));
photoDialog.addEventListener('keydown', e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    changePhoto(e.key==='ArrowLeft'?-1:1);
  }
});
photoDialog.addEventListener('click', e=>{
  if(e.target!==photoDialog)return;
  const rect=photoDialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)photoDialog.close();
});

// Paper details. The panels are static HTML. This only opens and closes them.
// A panel can also be opened by its address, for example #genesis-details.
const detailButtons = [...document.querySelectorAll('.more[aria-controls]')];
const detailsOf = button => document.getElementById(button.getAttribute('aria-controls'));
function showDetails(button, open) {
  const panel = detailsOf(button);
  if (!panel) return;
  panel.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  // enter.js shows an open project as a view of its own. It has to lay the page out before the theme looks at it.
  if (typeof globalThis.roomSync === 'function') globalThis.roomSync(panel, open);
  if (!open) {
    if (reading === panel) clearGaze();
    dismissed.delete(panel);
  }
  updateReading();
}
detailButtons.forEach(button => {
  const panel = detailsOf(button);
  if (!panel) return;
  const toggle = () => {
    showDetails(button, panel.hidden);
    // At the bottom of a small viewport, opening often revealed no text.
    // Keep the project controls in view along with the first few paragraphs.
    if (!panel.hidden) {
      const top = panel.getBoundingClientRect().top;
      if (top > innerHeight*.72) window.scrollBy({top:top-innerHeight*.45,behavior:reduced.matches?'instant':'smooth'});
    }
    record();
  };
  button.addEventListener('click', toggle);
  // A long panel ends far below the button that opened it, so it also closes from its end.
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'back';
  back.textContent = 'Back ×';
  back.setAttribute('aria-label','Close these details');
  back.addEventListener('click', () => {
    showDetails(button, false);
    // The page is now much shorter. Land on the project that was being read.
    button.closest('article')?.scrollIntoView({block:'nearest'});
    record();
  });
  panel.append(back);
  const title = button.closest('article')?.querySelector('h3');
  if (!title) return;
  title.classList.add('opens');
  title.addEventListener('click', () => { if (!String(getSelection()).trim()) toggle(); });
});
function openFromAddress() {
  const button = detailButtons.find(b => '#' + b.getAttribute('aria-controls') === location.hash);
  if (!button) return;
  showDetails(button, true);
  // The address names the panel, but the reader should land on the project title.
  // On first load the browser jumps to the panel after this script, so scroll again.
  const article = button.closest('article');
  article?.scrollIntoView();
  setTimeout(() => article?.scrollIntoView());
  record();
}

// The browser's Back and Forward step through what is open: project details, the
// stereo pair, the full portrait viewer, a school and an album photo. Each history entry
// holds what was open (`ui`) and what the entries before it held (`trail`).
const opened = () => ({
  details: detailButtons.filter(b=>b.getAttribute('aria-expanded')==='true').map(b=>b.getAttribute('aria-controls')),
  pair: !pair.hidden,
  album: document.body.classList.contains('open'),
  school: openSchool(),
  photo: photoDialog.open ? selectedShot : -1,
});
const sameUi = (a,b) => JSON.stringify(a) === JSON.stringify(b);
// True when `next` shows something that `prior` did not.
const opensMore = (prior,next) => next.details.some(id=>!prior.details.includes(id)) ||
  (next.pair && !prior.pair) || (next.album && !prior.album) || (next.photo >= 0 && prior.photo < 0) ||
  (!!next.school && next.school !== prior.school);
let restoring = false, keepScroll = null;
// Called after anything opens or closes. Opening adds an entry. Closing returns
// to the entry that already held this state if there is one, so that Back never
// has a step with nothing to undo. Otherwise it corrects the current entry.
function record() {
  if (restoring) return;
  const now = opened(), entry = history.state;
  // A panel opened by its address and since closed should not reopen on reload.
  const named = location.hash.slice(1);
  const url = named.endsWith('-details') && !now.details.includes(named) ? location.pathname+location.search : undefined;
  if (!entry || !entry.ui) return history.replaceState({ui:now,trail:[]},'',url);
  if (sameUi(now,entry.ui)) return;
  if (opensMore(entry.ui,now)) return history.pushState({ui:now,trail:[...entry.trail,entry.ui]},'',url);
  const held = entry.trail.map(ui=>JSON.stringify(ui)).lastIndexOf(JSON.stringify(now));
  if (held >= 0) {
    keepScroll = scrollY;
    return history.go(held-entry.trail.length);
  }
  history.replaceState({ui:now,trail:entry.trail},'',url);
}
function restore(ui, onlyDetails) {
  restoring = true;
  for (const button of detailButtons) {
    const open = ui.details.includes(button.getAttribute('aria-controls'));
    if ((button.getAttribute('aria-expanded')==='true') !== open) showDetails(button,open);
  }
  // An entry written before this section could open has no school.
  if ((ui.school||'') !== openSchool()) showSchool(ui.school||'',false);
  if (!onlyDetails) {
    if (ui.pair) { if (pair.hidden) stereo(eyeView); } else closeStereo();
    // The viewer answers with a message, which arrives after this and changes nothing more.
    if (ui.album !== document.body.classList.contains('open')) album.contentWindow.postMessage(ui.album?'portrait:expand':'portrait:close','*');
    if (ui.photo >= 0 && shots[ui.photo]) {
      selectedShot = ui.photo;
      showShot();
      if (!photoDialog.open) photoDialog.showModal();
    } else if (photoDialog.open) photoDialog.close();
  }
  restoring = false;
}
window.addEventListener('popstate', event=>{
  if (event.state && event.state.ui) restore(event.state.ui);
  if (keepScroll === null) return;
  // This step was taken by a control on the page, not by the reader's Back. The
  // browser returns to where that entry was last scrolled, so put the page back.
  const top = keepScroll;
  keepScroll = null;
  scrollTo({top,behavior:'instant'});
  requestAnimationFrame(()=>scrollTo({top,behavior:'instant'}));
});
// Basalt at the two edges, generated once at pixel-art resolution. The
// difference between the two closest cell distances traces a rock seam.
function paintRift() {
  const ctx = rift.getContext('2d');
  if (!ctx) return;
  const pixel = innerWidth < 700 ? 1.35 : 2;
  const w = rift.width = Math.ceil(root.clientWidth/pixel);
  const h = rift.height = Math.ceil(innerHeight/pixel);
  const edge = Math.min(155, $('main').getBoundingClientRect().left / pixel);
  const width = Math.min(Math.ceil(edge+48),w>>1);
  const clamp = t => Math.max(0,Math.min(1,t));
  let seed = 9713;
  const rand = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
  for (let side=0;side<2;side++) {
    const start = side ? w-width : 0;
    const layer = ctx.createImageData(width,h);
    const cells = new Map();
    const scale = Math.min(34, Math.max(22,edge*.5));
    function cell(i,j) {
      const key = j*2048+i;
      if (!cells.has(key)) cells.set(key,[i+rand(),j+rand(),rand()]);
      return cells.get(key);
    }
    for (let y=0;y<h;y++) {
      const t = y/h*9 + side*4;
      const river = (.44+.25*Math.sin(t*1.24)+.12*Math.cos(t*3.1)) * edge;
      const heat = .76+.24*Math.cos(t*1.61);
      for (let x=0;x<width;x++) {
        const u = (x+3*Math.sin(.22*y)+.65*Math.sin(.72*y)+.42*Math.sin(x+y))/scale;
        const v = (y+2.5*Math.cos(.23*x)+Math.cos(.4*x+.21*y))/(scale*1.23);
        let near=9, second=9, tone=0;
        for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++) {
          for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++) {
            const [cx,cy,c] = cell(i,j);
            const d = (cx-u)**2 + (cy-v)**2;
            if(d<near) { second=near; near=d; tone=c; }
            else if(d<second) second=d;
          }
        }
        const gap = (Math.sqrt(second)-Math.sqrt(near))*scale;
        const power = heat*Math.exp(-Math.pow((x-river)/(edge*.44+4),2));
        const grain = rand();
        const depth = clamp((edge+43-x)/45) * (.11+.89*clamp((edge*1.05+2-x)/(edge*.64+1)));
        const lava = clamp((power*3.5-gap+.5+grain*.55)*.76);
        const glow = Math.exp(-gap/3.8)*power;
        const base = (4+tone*9+grain*6+near*14)*(.33+power);
        const k = 4*(y*width+(side ? width-1-x : x));
        const color = layer.data;
        color[k] = base + glow*91 + lava*(160+power*160);
        color[k+1] = base*.23+glow*9+lava*lava*(14+121*power**2)*(.6+grain*.5);
        color[k+2] = base*.26+lava*(7+22*power**4);
        color[k+3] = (edge<30 ? 158 : 205)*depth;
      }
    }
    ctx.putImageData(layer,start,0);
    // Pinpricks of ember along the rim, away from the text.
    for (let n=0;n<h*.13;n++) {
      const x = Math.floor(rand()*(edge+26)), y = Math.floor(rand()*h);
      ctx.fillStyle = rand()>.87 ? '#ff963e' : '#ee3016';
      ctx.globalAlpha = (.2+.8*rand())*clamp((edge+23-x)/26);
      ctx.fillRect(side?w-x-1:x,y,1,rand()>.87?2:1);
    }
    ctx.globalAlpha=1;
  }
}

// Count only time with an expanded project actually in view. Reset never
// closes the project, changes the scroll position or immediately re-arms it.
const root = document.documentElement;
const resetGaze = $('#cool-gaze'), rift = $('#rift');
const dismissed = new WeakSet();
// Opening a project is the cue: the eyes react at once and catch fire after
// this wind-up. Keep it equal to the `notice` animation in style.css.
const dwell = 1100;
let reading = null, noticeTimer, emberTimer, pendingFrame = 0, fadeTimer;
const isHot = () => root.dataset.gaze === 'ember';
function syncPortrait() {
  album.contentWindow.postMessage(isHot() ? 'portrait:ember' : 'portrait:green','*');
}
album.addEventListener('load',syncPortrait);
window.addEventListener('message', event=>{
  if (event.source!==album.contentWindow) return;
  if (event.data==='portrait:reset' || (event.data==='portrait:escape' && root.dataset.winter)) dismissGaze();
  if (event.data==='portrait:close'||event.data==='portrait:expand') updateReading();
});
function clearGaze() {
  // Out of the ember theme the page first passes through the garden of bloom.js, which takes over
  // from here when it can and calls endGaze() when it is done.
  if (isHot() && typeof globalThis.bloomOut === 'function' && globalThis.bloomOut()) return;
  clearTimeout(noticeTimer);
  clearTimeout(emberTimer);
  reading = null;
  if (!root.dataset.gaze) return;
  delete root.dataset.gaze;
  resetGaze.hidden = true;
  syncPortrait();
  fadeTimer = setTimeout(()=>{rift.hidden=true}, reduced.matches ? 0 : 720);
}
// The end of the garden. The project that lit the theme, if it is still open, must not light it again at once.
function endGaze() {
  if (reading && !reading.hidden) dismissed.add(reading);
  clearGaze();
}
function dismissGaze() {
  // The garden a long visit grows (bloom.js) has no project behind it; the black hole's ember
  // theme has none either, and it resets the page itself.
  if (!root.dataset.gaze || (!reading && root.dataset.gaze !== 'bloom')) return;
  if (reading) dismissed.add(reading);
  clearGaze();
}
// bloom.js grows its garden straight from the plain page after a long visit: the cracks come first.
function showRift() {
  clearTimeout(fadeTimer);
  resetGaze.hidden = false;
  paintRift();
  rift.hidden = false;
}
resetGaze.addEventListener('click',dismissGaze);

function visibleProject() {
  if (document.hidden || photoDialog.open || document.body.classList.contains('open')) return null;
  let candidate = null, best = 0;
  for (const button of detailButtons) {
    const panel = detailsOf(button);
    if (!panel || panel.hidden || dismissed.has(panel)) continue;
    const {top,bottom,height} = panel.getBoundingClientRect();
    const visible = Math.min(innerHeight,bottom) - Math.max(0,top);
    // A small scroll during the wind-up should not cancel it.
    const threshold = (reading===panel && root.dataset.gaze==='watch') ? 40 : Math.min(150,innerHeight*.23,height*.35);
    if (visible >= threshold && visible > best) {
      best = visible;
      candidate = panel;
    }
  }
  return candidate;
}
function updateReading() {
  // The ember theme stays until it is reset, and so does what bloom.js turns it into.
  if (isHot() || (root.dataset.gaze === 'bloom' && !root.dataset.winter)) return;
  const panel = visibleProject();
  if (reading === panel) return;
  clearGaze();
  if (!panel) return;
  reading = panel;
  noticeTimer = setTimeout(()=>{
    if (visibleProject() !== panel) return updateReading();
    clearTimeout(fadeTimer);
    resetGaze.hidden = false;
    root.dataset.gaze = 'watch';
    paintRift();
    rift.hidden = false;
  },0);
  emberTimer = setTimeout(()=>{
    if (visibleProject() !== panel) return updateReading();
    root.dataset.gaze = 'ember';
    syncPortrait();
  },dwell);
}
function scheduleReading() {
  if (pendingFrame) return;
  pendingFrame = requestAnimationFrame(()=>{pendingFrame=0;updateReading()});
}
window.addEventListener('scroll',scheduleReading,{passive:true});
let resizeRift;
window.addEventListener('resize',()=>{
  scheduleReading();
  clearTimeout(resizeRift);
  resizeRift = setTimeout(()=>{if (root.dataset.gaze) paintRift()},140);
});
document.addEventListener('visibilitychange',updateReading);
photoDialog.addEventListener('close',updateReading);
new ResizeObserver(scheduleReading).observe($('main'));

// The signature does not scroll away. Once it reaches the top of the window
// its top edge stays there while the page pushes its bottom edge up, so it
// shrinks into a small mark that remains in a strip. Its place in the bio is
// kept by the heading, which has the same proportions.
const nameSlot = wordmark.parentNode;
const dock = $('#dock');
// The larger pair in the strip follows the pointer in the same loop as the signature.
dock.querySelectorAll('.fire>g').forEach((eye,i)=>{
  pupils.push({eye, node:dock.querySelectorAll('.pupil')[i], rx:3.2, ry:1.6, x:0, y:0},
              {eye, node:eye.querySelector('.slit'), rx:i?-2.2:2.2, ry:.9, x:0, y:0});
});
let docked = false;
function foldName() {
  const slot = nameSlot.getBoundingClientRect();
  // Docked, the name is 36px tall (30 on a phone, to leave room for the pair
  // beside it), centred in the 48px of the strip below any notch.
  const small = innerWidth < 420 ? 30 : 36, pin = dock.offsetHeight-24-small/2;
  const room = slot.bottom-pin;
  // With reduced motion the name scrolls off as usual and the mark simply takes over.
  const fold = slot.height > small && slot.top < pin && !(reduced.matches && room > small);
  if (fold !== docked) {
    docked = fold;
    wordmark.classList.toggle('docked',fold);
    if (!fold) {
      wordmark.style.cssText = '';
      root.style.removeProperty('--fold');
      root.style.removeProperty('--name-left');
    }
  }
  if (!fold) return;
  const height = Math.max(small,room);
  wordmark.style.width = slot.width+'px';
  wordmark.style.transform = 'translate('+Math.round(slot.left)+'px,'+pin+'px) scale('+height/slot.height+')';
  // Where the docked name ends, so that the pair can sit clear of it on a narrow screen.
  dock.style.setProperty('--name-end',Math.round(slot.left+small*160/30)+'px');
  root.style.setProperty('--fold',((slot.height-height)/(slot.height-small)).toFixed(3));
  // The stylesheet moves the docked name clear of the language switch, which keeps that corner.
  root.style.setProperty('--name-left',Math.round(slot.left)+'px');
}
window.addEventListener('scroll',()=>{
  foldName();
  // The eyes move with the page, so a still pointer is now somewhere else for them.
  if (aim) lookAt(aim);
},{passive:true});
window.addEventListener('resize',foldName);
new ResizeObserver(foldName).observe(nameSlot);
wordmark.addEventListener('click',()=>{
  if (docked) window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
});
foldName();

// Each heading, project and school rises into place the first time it is reached.
// The class is added here, so nothing is ever hidden without this script.
// It starts only after the page has loaded: decoding the portrait keeps the page
// busy until then, and a section must never sit hidden waiting for that. Whatever
// is already on screen, or was scrolled past, by then is left as it is.
function armArrivals() {
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const arrive = new IntersectionObserver(entries=>entries.forEach(entry=>{
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    arrive.unobserve(entry.target);
  }),{rootMargin:'0px 0px -5% 0px'});
  document.querySelectorAll('main h2,#research article,.school-record').forEach(el=>{
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('rise');
    arrive.observe(el);
  });
}
if (document.readyState === 'complete') armArrivals();
else window.addEventListener('load',armArrivals,{once:true});
// After a reload the entry still says which projects were open, and the browser
// returns to the old scroll position, so open them again. A first visit follows the address.
if (history.state && history.state.ui) {
  restore(history.state.ui,true);
  history.replaceState({ui:opened(),trail:history.state.trail || []},'');
} else {
  openFromAddress();
  record();
}
window.addEventListener('hashchange', openFromAddress);
// style.css hides the link row under the name, expecting ask.js to show the same links
// in its strip at the bottom. ask.js runs after this file. If the strip did not come, show the row.
document.addEventListener('DOMContentLoaded',()=>root.classList.toggle('no-strip',!$('#ask nav a')));

// The introduction is typed out on arrival, as on an old terminal. The whole text is in the
// paragraph from the start and is only made visible letter by letter, so nothing moves while
// it types and a screen reader has all of it at once. The inline script in the head asks for
// this by a class on <html>, which it leaves off for reduced motion; until this file takes
// over, style.css keeps the paragraph out of sight, and shows it by itself after 3s.
// It is typed again, in the new language, when lang.js changes the language of the page.
let settleIntro = () => {};
function typeIntro(again) {
  const line = $('.interests');
  if (!again && !root.classList.contains('typing')) return;
  root.classList.remove('typing');
  settleIntro();
  if (!line || reduced.matches) return;
  line.querySelector('.caret')?.remove();
  const caret = document.createElement('span');
  caret.className = 'caret';
  caret.setAttribute('aria-hidden','true');
  // Too late to stage it, or it is not on screen: the text stays as it is, with the caret at its end.
  const box = line.getBoundingClientRect();
  if ((!again && performance.now() > 2600) || box.bottom < 0 || box.top > innerHeight) {
    caret.classList.add('idle');
    line.append(caret);
    line.dataset.typed = '';
    return;
  }
  const original = [...line.childNodes].map(node=>node.cloneNode(true));
  // Each run of text between the line breaks becomes a typed half and a half still to come.
  const runs = [];
  // When each letter appears, in ms. The end of a sentence and a comma are followed by a short
  // pause, and a Chinese character takes the time of a short word.
  const due = [];
  const pause = letter => '.。!?！？'.includes(letter) ? 480 : ',，、;；:：'.includes(letter) ? 220 : letter > '\u2e7f' ? 120 : 40;
  let at = again ? 250 : 450;
  for (const node of original) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const text = node.data;
    for (let i=0; i<text.length; i++) {
      due.push(at);
      at += pause(text[i]);
    }
    runs.push({text, typed:document.createElement('span'), rest:document.createElement('span')});
  }
  let next = 0;
  for (const node of [...line.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const run = runs[next++];
    run.rest.className = 'untyped';
    node.replaceWith(run.typed,run.rest);
  }
  let shown = -1, start = 0, frame = 0, done = false;
  function show(count) {
    if (count === shown) return;
    shown = count;
    let left = count, current = runs[0];
    for (const run of runs) {
      const n = Math.min(left,run.text.length);
      run.typed.textContent = run.text.slice(0,n);
      run.rest.textContent = run.text.slice(n);
      if (n) current = run;
      left -= n;
    }
    if (caret.previousSibling !== current.typed) current.typed.after(caret);
  }
  const hurry = ['pointerdown','keydown','wheel','touchstart'];
  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    for (const type of hurry) removeEventListener(type,finish,true);
    document.removeEventListener('visibilitychange',watch);
    clearTimeout(guard);
    // Back to the paragraph as it was written, with the caret left blinking at its end.
    line.replaceChildren(...original,caret);
    line.dataset.typed = '';
    caret.classList.add('idle');
  }
  // Counted against the clock, so a busy page catches up instead of typing late, and a tab
  // opened in the background starts when it is first looked at.
  function tick(now) {
    if (done) return;
    if (!start) start = now;
    let count = Math.max(shown,0);
    while (count < due.length && due[count] <= now-start) count++;
    show(count);
    if (count === due.length) finish();
    else frame = requestAnimationFrame(tick);
  }
  // A page that is on screen and yet gets no frames must not be left half typed.
  let guard = 0;
  function watch() {
    clearTimeout(guard);
    if (!done && document.visibilityState === 'visible') guard = setTimeout(finish,at+1500);
  }
  document.addEventListener('visibilitychange',watch);
  watch();
  delete line.dataset.typed;
  show(0);
  settleIntro = finish;
  // Any sign that the visitor wants to get on shows the rest at once.
  for (const type of hurry) addEventListener(type,finish,{capture:true,passive:true});
  // Wait for the pixel font, briefly: its arrival mid-sentence would change where the lines break.
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fonts,new Promise(resolve=>setTimeout(resolve,400))]).then(()=>{ frame = requestAnimationFrame(tick); });
}
typeIntro(false);
document.addEventListener('pagelanguage',event=>{
  if (event.detail.phase === 'before') settleIntro();
  else typeIntro(true);
});

