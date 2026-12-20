// Personal life: the circuits with a car that laps them, and a chess board to play against a small
// engine. The rules of chess and the engine come first and touch nothing on the page
// (work/chess-rules.cjs checks them by counting positions). The circuits follow, then the board.
(() => {
// <rules>
// Squares are numbered 0 to 63 from a8 to h1. A piece is a letter, upper case for white, and '.' is
// an empty square. A position is {b, white, castle, ep, half}: the board, whose move it is, the
// castling rights left ('KQkq'), the square a pawn may take en passant (or -1), and the count of
// half-moves since a pawn moved or a piece was taken.
const FILES = 'abcdefgh';
const KNIGHT = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
const DIAGONAL = [[1,1],[1,-1],[-1,1],[-1,-1]], STRAIGHT = [[1,0],[-1,0],[0,1],[0,-1]];
const AROUND = [...DIAGONAL,...STRAIGHT];
const on = (f,r) => f>=0 && f<8 && r>=0 && r<8;
const owns = (p,white) => p!=='.' && (p<'a')===white;
const squareName = s => FILES[s&7]+(8-(s>>3));
const start = () => ({b:[...'rnbqkbnrpppppppp'+'.'.repeat(32)+'PPPPPPPPRNBQKBNR'],white:true,castle:'KQkq',ep:-1,half:0});

// Whether the side `by` (true for white) attacks square s.
function attacked(b,s,by) {
  const f=s&7, r=s>>3;
  const at = (df,dr) => on(f+df,r+dr) ? b[(r+dr)*8+f+df] : '';
  // White pawns move towards rank 8, which is row 0, so one that attacks s stands a row below it.
  const row = by ? 1 : -1, pawn = by ? 'P' : 'p', knight = by ? 'N' : 'n', king = by ? 'K' : 'k';
  if (at(-1,row)===pawn || at(1,row)===pawn) return true;
  for (const [df,dr] of KNIGHT) if (at(df,dr)===knight) return true;
  for (const [df,dr] of AROUND) if (at(df,dr)===king) return true;
  const along = (ways,piece,queen) => {
    for (const [df,dr] of ways) {
      for (let x=f+df, y=r+dr; on(x,y); x+=df, y+=dr) {
        const p = b[y*8+x];
        if (p==='.') continue;
        if (p===piece || p===queen) return true;
        break;
      }
    }
    return false;
  };
  return along(DIAGONAL, by?'B':'b', by?'Q':'q') || along(STRAIGHT, by?'R':'r', by?'Q':'q');
}
const kingOf = (b,white) => b.indexOf(white ? 'K' : 'k');
const inCheck = st => attacked(st.b,kingOf(st.b,st.white),!st.white);

// Every move that the pieces can make, including those that would leave the mover's king in check.
// A move is {from, to, piece, take, promo, flag}; flag marks a double pawn step ('two'), taking en
// passant ('ep') and castling on the king's or queen's side ('ck', 'cq').
function reach(st) {
  const {b,white} = st, out = [];
  const add = (from,to,more) => out.push({from,to,piece:b[from],take:b[to],...more});
  for (let s=0; s<64; s++) {
    const p = b[s];
    if (!owns(p,white)) continue;
    const f=s&7, r=s>>3, kind=p.toUpperCase();
    if (kind==='P') {
      const d = white ? -1 : 1, home = white ? 6 : 1, last = white ? 0 : 7;
      const arrive = to => {
        if ((to>>3)!==last) return add(s,to);
        for (const q of 'QRBN') add(s,to,{promo:white ? q : q.toLowerCase()});
      };
      if (b[s+8*d]==='.') {
        arrive(s+8*d);
        if (r===home && b[s+16*d]==='.') add(s,s+16*d,{flag:'two'});
      }
      for (const df of [-1,1]) {
        if (!on(f+df,r+d)) continue;
        const to = (r+d)*8+f+df;
        if (b[to]!=='.' && !owns(b[to],white)) arrive(to);
        else if (to===st.ep) add(s,to,{flag:'ep',take:white ? 'p' : 'P'});
      }
    } else if (kind==='N' || kind==='K') {
      for (const [df,dr] of kind==='N' ? KNIGHT : AROUND) {
        if (!on(f+df,r+dr)) continue;
        const to = (r+dr)*8+f+df;
        if (!owns(b[to],white)) add(s,to);
      }
      // Castling: the king is on its square and not in check, the squares between are empty, and
      // it does not pass over an attacked one. Where it lands is checked with every other move.
      if (kind==='K' && s===(white ? 60 : 4) && !attacked(b,s,!white)) {
        if (st.castle.includes(white ? 'K' : 'k') && b[s+1]==='.' && b[s+2]==='.' && !attacked(b,s+1,!white)) add(s,s+2,{flag:'ck'});
        if (st.castle.includes(white ? 'Q' : 'q') && b[s-1]==='.' && b[s-2]==='.' && b[s-3]==='.' && !attacked(b,s-1,!white)) add(s,s-2,{flag:'cq'});
      }
    } else {
      for (const [df,dr] of kind==='B' ? DIAGONAL : kind==='R' ? STRAIGHT : AROUND) {
        for (let x=f+df, y=r+dr; on(x,y); x+=df, y+=dr) {
          const to = y*8+x;
          if (owns(b[to],white)) break;
          add(s,to);
          if (b[to]!=='.') break;
        }
      }
    }
  }
  return out;
}
// A king or rook that leaves its square, or a rook taken on its square, ends that castling.
const ENDS = {60:/[KQ]/g, 4:/[kq]/g, 63:'K', 56:'Q', 7:'k', 0:'q'};
// The position after a move. The one before is left as it was.
function play(st,m) {
  const b = st.b.slice(), white = st.white;
  b[m.to] = m.promo || m.piece;
  b[m.from] = '.';
  if (m.flag==='ep') b[m.to+(white ? 8 : -8)] = '.';
  if (m.flag==='ck') { b[m.to-1] = b[m.to+1]; b[m.to+1] = '.'; }
  if (m.flag==='cq') { b[m.to+1] = b[m.to-2]; b[m.to-2] = '.'; }
  let castle = st.castle;
  for (const s of [m.from,m.to]) if (s in ENDS) castle = castle.replace(ENDS[s],'');
  const quiet = m.piece.toUpperCase()!=='P' && m.take==='.';
  return {b, white:!white, castle, ep:m.flag==='two' ? (m.from+m.to)/2 : -1, half:quiet ? st.half+1 : 0};
}
// The moves the rules allow: those after which the mover's own king is not attacked.
function legal(st) {
  return reach(st).filter(m => {
    const next = play(st,m);
    return !attacked(next.b,kingOf(next.b,st.white),next.white);
  });
}
// A move as it is written down, for example Nf3, exd5, O-O, e8=Q+ or Qh4#.
function written(st,m,moves) {
  let text;
  if (m.flag==='ck') text = 'O-O';
  else if (m.flag==='cq') text = 'O-O-O';
  else {
    const kind = m.piece.toUpperCase(), takes = m.take!=='.';
    if (kind==='P') text = (takes ? FILES[m.from&7]+'x' : '')+squareName(m.to)+(m.promo ? '='+m.promo.toUpperCase() : '');
    else {
      // Another piece of the same kind that could go there is told apart by file, then by rank.
      const twins = moves.filter(o => o.piece===m.piece && o.to===m.to && o.from!==m.from);
      const which = !twins.length ? '' : !twins.some(o => (o.from&7)===(m.from&7)) ? FILES[m.from&7] :
        !twins.some(o => (o.from>>3)===(m.from>>3)) ? String(8-(m.from>>3)) : squareName(m.from);
      text = kind+which+(takes ? 'x' : '')+squareName(m.to);
    }
  }
  const next = play(st,m);
  return text+(inCheck(next) ? (legal(next).length ? '+' : '#') : '');
}
// What a position is for repetition: the same pieces, side to move, castling rights and en passant square.
const sameAs = st => st.b.join('')+(st.white ? 'w' : 'b')+st.castle+st.ep;
// Neither side can mate with a bare king, or with a king and one knight or bishop.
function bare(b) {
  const rest = b.filter(p => p!=='.' && p.toUpperCase()!=='K').map(p => p.toUpperCase());
  return !rest.length || (rest.length===1 && 'NB'.includes(rest[0]));
}

// The engine. It counts material, likes pieces near the centre, pawns far advanced and a king
// tucked away while the heavy pieces are on, looks `depth` moves ahead, and follows captures to
// their end so that it does not stop in the middle of an exchange.
const WORTH = {P:100, N:320, B:330, R:500, Q:900, K:0};
function weigh(b) {
  let score = 0, heavy = 0;
  for (const p of b) if ('QqRr'.includes(p)) heavy++;
  for (let s=0; s<64; s++) {
    const p = b[s];
    if (p==='.') continue;
    const white = p<'a', kind = p.toUpperCase(), f = s&7;
    // `far` is 0 on the side's own back rank and 7 on the last; `centre` is 0 at the rim and 3 in the middle.
    const far = white ? 7-(s>>3) : s>>3;
    const centre = 3.5-Math.max(Math.abs(f-3.5),Math.abs((s>>3)-3.5));
    let v = WORTH[kind];
    if (kind==='P') v += (far-1)*(far-1)*2+(f>1 && f<6 ? centre*7 : 0);
    else if (kind==='N') v += centre*12-18;
    else if (kind==='B') v += centre*6-6;
    else if (kind==='R') v += far===6 ? 20 : 0;
    else if (kind==='Q') v += centre*2;
    else v += heavy>2 ? (far===0 && (f<3 || f>5) ? 30 : 0)-centre*22 : centre*14;
    score += white ? v : -v;
  }
  return score;
}
// Captures first, the most valuable victim by the least valuable piece.
const eager = moves => moves.sort((a,c) => gain(c)-gain(a));
const gain = m => m.take==='.' ? (m.promo ? 800 : 0) : WORTH[m.take.toUpperCase()]*10-WORTH[m.piece.toUpperCase()]+1000;
function settle(st,alpha,beta,left) {
  const stand = weigh(st.b)*(st.white ? 1 : -1);
  if (stand>=beta || !left) return stand;
  if (stand>alpha) alpha = stand;
  for (const m of eager(legal(st).filter(m => m.take!=='.' || m.promo))) {
    const v = -settle(play(st,m),-beta,-alpha,left-1);
    if (v>=beta) return v;
    if (v>alpha) alpha = v;
  }
  return alpha;
}
function look(st,depth,alpha,beta) {
  const moves = legal(st);
  // Mated sooner is worse, so that the engine takes the quickest mate it sees.
  if (!moves.length) return inCheck(st) ? -100000-depth : 0;
  if (st.half>=100 || bare(st.b)) return 0;
  if (depth<=0) return settle(st,alpha,beta,4);
  for (const m of eager(moves)) {
    const v = -look(play(st,m),depth-1,-beta,-alpha);
    if (v>=beta) return v;
    if (v>alpha) alpha = v;
  }
  return alpha;
}
// The engine's move. A little chance among moves it finds nearly equal keeps the games different.
function choose(st,depth=2,chance=Math.random) {
  let best = null, top = -Infinity;
  for (const m of legal(st)) {
    const v = -look(play(st,m),depth-1,-Infinity,Infinity)+chance()*14;
    if (v>top) { top = v; best = m; }
  }
  return best;
}
// </rules>

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Formula 1. One circuit shows at a time. Each is static SVG that carries one lap in data-lap: the
// first cell, then a direction for every step (index.html says how). A car runs that lap while the
// picture is on screen, as a white cell with a short tail.
const circuit = $('circuit');
if (circuit) {
  const WAYS = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const SPEED = 46, TAIL = 4;
  const tracks = [...circuit.querySelectorAll('svg')];
  const picks = [...document.querySelectorAll('#f1 .switches button')];
  const lines = [...document.querySelectorAll('#f1 .laps li')];
  const laps = tracks.map(svg => {
    const [from,steps] = svg.dataset.lap.split(':');
    let [x,y] = from.split(',').map(Number);
    const cells = [[x,y]];
    for (const way of steps) cells.push([x += WAYS[way][0], y += WAYS[way][1]]);
    return cells;
  });
  // The car's cells, head last so that it is drawn over its tail.
  const cars = tracks.map(svg => Array.from({length:TAIL},(_,i) => {
    const cell = document.createElementNS('http://www.w3.org/2000/svg','rect');
    cell.setAttribute('width',1);
    cell.setAttribute('height',1);
    cell.setAttribute('class',i===TAIL-1 ? 'car' : 'tail');
    cell.style.opacity = i===TAIL-1 ? 1 : (i+1)/TAIL*.7;
    svg.append(cell);
    return cell;
  }));
  let shown = 0, along = 0, at = -1, frame = 0, then = 0, seen = false;
  function place() {
    const lap = laps[shown], head = Math.floor(along)%lap.length;
    if (head===at) return;
    at = head;
    cars[shown].forEach((cell,i) => {
      const [x,y] = lap[(head-(TAIL-1-i)+lap.length)%lap.length];
      cell.setAttribute('x',x);
      cell.setAttribute('y',y);
    });
  }
  function tick(now) {
    along += Math.min(.1,(now-then)/1000)*SPEED;
    then = now;
    place();
    frame = requestAnimationFrame(tick);
  }
  // The car runs only while it can be seen, and stays on the line where motion is not wanted.
  function run() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!seen || document.hidden || reduced.matches) return;
    then = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function show(i) {
    shown = i;
    along = 0;
    at = -1;
    // An SVG element has no `hidden` property of its own, only the attribute.
    tracks.forEach((svg,n) => svg.toggleAttribute('hidden',n!==i));
    lines.forEach((line,n) => { line.hidden = n!==i; });
    picks.forEach((pick,n) => pick.setAttribute('aria-pressed',String(n===i)));
    place();
  }
  picks.forEach((pick,i) => {
    pick.addEventListener('click',() => show(i));
    pick.addEventListener('keydown',event => {
      if (event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
      event.preventDefault();
      const to = (i+(event.key==='ArrowRight' ? 1 : picks.length-1))%picks.length;
      show(to);
      picks[to].focus();
    });
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { seen = entries[entries.length-1].isIntersecting; run(); }).observe(circuit);
  else seen = true;
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',run);
  circuit.nextElementSibling.hidden = false;
  show(0);
  run();
}

// League: a weapon opens its champion's figure on the stage under the row, one at a time.
const stage = document.querySelector('#league .stage');
if (stage) {
  const arms = [...document.querySelectorAll('.arsenal button')];
  const open = pick => {
    for (const arm of arms) {
      arm.setAttribute('aria-expanded',String(arm===pick));
      // An SVG element has no `hidden` property of its own, only the attribute.
      $(arm.getAttribute('aria-controls')).toggleAttribute('hidden',arm!==pick);
    }
    stage.hidden = !pick;
  };
  arms.forEach(arm => arm.addEventListener('click',() => {
    open(arm.getAttribute('aria-expanded')==='true' ? null : arm);
    if (stage.hidden) return;
    // Opened at the foot of the window, the figure would be out of sight.
    const low = stage.getBoundingClientRect().bottom-innerHeight;
    if (low>0) window.scrollBy({top:low+24,behavior:reduced.matches ? 'instant' : 'smooth'});
  }));
}

const host = $('board');
if (!host) return;
const status = $('chess-status'), record = $('chess-moves');

// The men, drawn on a grid of twelve by twelve. White and black share a shape and differ in colour.
const MEN = {
  P:'............|............|.....##.....|....####....|....####....|.....##.....|....####....|.....##.....|....####....|...######...|..########..|..########..',
  R:'............|.##.####.##.|.##.####.##.|.##########.|..########..|...######...|...######...|...######...|...######...|..########..|.##########.|.##########.',
  N:'............|....#.#.....|...#####....|..#######...|.###.#####..|.###.#####..|.##..#####..|....######..|...#######..|...######...|..########..|.##########.',
  B:'.....##.....|....####....|...###.##...|...##.###...|...######...|....####....|.....##.....|....####....|....####....|...######...|..########..|.##########.',
  Q:'............|#..#.##.#..#|#..#.##.#..#|##.######.##|.##########.|.##########.|..########..|...######...|...######...|..########..|.##########.|.##########.',
  K:'.....##.....|...######...|.....##.....|..##.##.##..|.##########.|.##########.|.##########.|..########..|...######...|..########..|.##########.|.##########.',
};
const outline = rows => rows.split('|').map((row,y) => row.replace(/#+/g,(run,x) => 'M'+x+' '+y+'h'+run.length+'v1h-'+run.length+'z').replace(/\./g,'')).join('');
const SHAPES = Object.fromEntries(Object.entries(MEN).map(([kind,rows]) => [kind,outline(rows)]));
const NAMES = {P:'pawn', N:'knight', B:'bishop', R:'rook', Q:'queen', K:'king'};

// The game: the position, the positions before it with the move that left each, and which side the
// reader plays. `thinking` is the timer of the engine's reply.
let game, human = true, picked = -1, cursor = 52, thinking = 0;
const squares = [];
function begin() {
  clearTimeout(thinking);
  thinking = 0;
  game = {st:start(), past:[]};
  picked = -1;
  cursor = human ? 52 : 11;
  draw();
  if (!human) reply();
}
// How the game stands: '' while it goes on, or the reason it is over.
function ended() {
  const {st,past} = game;
  if (!legal(st).length) return inCheck(st) ? 'mate' : 'stalemate';
  if (bare(st.b)) return 'material';
  if (st.half>=100) return 'fifty';
  const now = sameAs(st);
  return past.filter(step => sameAs(step.st)===now).length>=2 ? 'repetition' : '';
}
const OVER = {
  stalemate:'Draw by stalemate', material:'Draw: not enough material to mate',
  fifty:'Draw by the fifty-move rule', repetition:'Draw by repetition',
};
function draw() {
  const {st,past} = game, over = ended();
  const last = past[past.length-1];
  const targets = picked<0 ? [] : legal(st).filter(m => m.from===picked).map(m => m.to);
  const checked = inCheck(st) ? kingOf(st.b,st.white) : -1;
  host.classList.toggle('flipped',!human);
  for (let s=0; s<64; s++) {
    const cell = squares[s], p = st.b[s];
    const man = p==='.' ? '' : '<svg viewBox="0 0 12 12" class="'+(p<'a' ? 'white' : 'black')+'" aria-hidden="true"><path d="'+SHAPES[p.toUpperCase()]+'"/></svg>';
    if (cell.dataset.man!==p) { cell.innerHTML = man; cell.dataset.man = p; }
    cell.classList.toggle('picked',s===picked);
    cell.classList.toggle('target',targets.includes(s));
    cell.classList.toggle('last',!!last && (s===last.m.from || s===last.m.to));
    cell.classList.toggle('checked',s===checked);
    cell.setAttribute('aria-label',squareName(s)+(p==='.' ? '' : ' '+(p<'a' ? 'white ' : 'black ')+NAMES[p.toUpperCase()]));
    cell.tabIndex = s===cursor ? 0 : -1;
  }
  status.textContent = over==='mate' ? (st.white===human ? 'Checkmate. The engine wins.' : 'Checkmate. You win.') :
    over ? OVER[over] : thinking ? 'Thinking…' : checked>=0 ? 'Check. Your move.' : 'Your move';
  // The record, as pairs of moves.
  record.textContent = past.map((step,i) => (i%2 ? '' : (i/2+1)+'. ')+step.text).join(' ');
  record.scrollTop = record.scrollHeight;
  $('chess-undo').disabled = !past.some((step,i) => (i%2===0)===human);
}
function move(m) {
  const {st,past} = game;
  past.push({st, m, text:written(st,m,legal(st))});
  game.st = play(st,m);
  picked = -1;
}
function reply() {
  if (ended()) return draw();
  // A pause first, so that the reader's own move is seen to land.
  thinking = setTimeout(() => {
    thinking = 0;
    const m = choose(game.st);
    if (m) move(m);
    draw();
  },360);
  draw();
}
function press(s) {
  const {st} = game;
  cursor = s;
  if (thinking || st.white!==human || ended()) return draw();
  // A pawn that reaches the last rank becomes a queen.
  const m = legal(st).find(m => m.from===picked && m.to===s && (!m.promo || m.promo.toUpperCase()==='Q'));
  if (m) {
    move(m);
    return reply();
  }
  picked = owns(st.b[s],human) && s!==picked ? s : -1;
  draw();
}
for (let s=0; s<64; s++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = ((s&7)+(s>>3))%2 ? 'dark' : 'light';
  // The names of the files and ranks sit in the squares along two edges (life.css).
  cell.dataset.file = FILES[s&7];
  cell.dataset.rank = 8-(s>>3);
  cell.addEventListener('click',() => press(s));
  squares.push(cell);
  host.append(cell);
}
// One square takes the focus, and the arrow keys move it as the board is seen.
host.addEventListener('keydown',event => {
  const step = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[event.key];
  if (!step) return;
  event.preventDefault();
  const turn = human ? 1 : -1, f = (cursor&7)+step[0]*turn, r = (cursor>>3)+step[1]*turn;
  if (!on(f,r)) return;
  squares[cursor].tabIndex = -1;
  cursor = r*8+f;
  squares[cursor].tabIndex = 0;
  squares[cursor].focus();
});
$('chess-new').addEventListener('click',begin);
$('chess-swap').addEventListener('click',() => { human = !human; begin(); });
// Takes back the reader's last move, with the engine's answer to it if there is one.
$('chess-undo').addEventListener('click',() => {
  const {past} = game;
  clearTimeout(thinking);
  thinking = 0;
  while (past.length) {
    const step = past.pop();
    game.st = step.st;
    if (step.st.white===human) break;
  }
  picked = -1;
  draw();
  if (game.st.white!==human) reply();
});
$('chess').hidden = false;
begin();
})();
