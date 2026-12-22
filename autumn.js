// The same garden changes pigment in place. Extra maple crowns and climbable boughs
// stay on the two outer banks. The text and photo remain selectable beneath the air.
(() => {
  'use strict';
  // Pixel sprites in local coordinates. The front paw is the origin on the branch.
  const treeSquirrel = (() => {
    'use strict';
    const fur = ['#351419','#833022','#c04a24','#f17c34','#ffaf51','#ffdc93','#fff1cb','#231520','#ff9990'];
    const masks = {
      peek: [
        '..oo.......oo..','.ohgo.....ogho.','.ohpgooooogpho.','.ohgghhhhhggho.',
        '.ogghhhhhhhggo.','ofggggghgggggfo','ogghggggggghggo','ogkkwgggggwkkgo',
        'ogkkkssssskkkgo','ofkkkwwkwwkkkfo','ofsppwwwwwppsfo',
        '.ossswwwwwssso.','..oswwwwwwwso..','...oosssssoo...','.....ooooo.....'
      ],
      red: [
        '..oo..........','..ogo...oo....','..ohgo.ogo....','..ohphoghho...',
        '..ofphhhhggo..','.ofghhhhhhggo.','.ogghggghgggo.','ofgggggokwhgo.',
        'ofgggggokkhsso','offgggghkksswk','.offgpphhwwwwo','..ofggsswwwoo.',
        '...odfggssoo..','.....oooo.....'
      ],
      nut: ['...o..','..og..','.oooo.','odffdo','ohhhgo','.oggo.','..oo..'],
    };
    const bank = {};
    {
      const table = Object.fromEntries([...('odfghswkp')].map((k,i)=>[k,fur[i]]));
      for (const [key,rows] of Object.entries(masks)) {
        const img = document.createElement('canvas');
        img.width = Math.max(...rows.map(row=>row.length)); img.height = rows.length;
        const ctx = img.getContext('2d');
        rows.forEach((row,y)=>[...row].forEach((c,x)=>{
          if (!table[c]) return;
          ctx.fillStyle=table[c];ctx.fillRect(x,y,1,1);
        }));
        bank[key] = img;
      }
    }

    // Every route has bark contacts, measured in sprite pixels. A bound starts
    // and ends at rest. During support the corresponding paw stays on that contact.
    const clip=x=>Math.min(1,Math.max(0,x));
    const smooth=(a,b,x)=>{const t=clip((x-a)/(b-a));return t*t*(3-2*t)};
    const mix=(a,b,t)=>a+(b-a)*t;
    const bell=(a,b,c,x)=>smooth(a,b,x)*(1-smooth(b,c,x));
    const pi=Math.PI;
    function plan(span,alternate) {
      const pace=span>320 ? .80 : 1;
      const clips=[];
      let time=0,y=span,dir=-1;
      function add(kind,dt,to=y,meta={}){
        clips.push({kind,time,dt,dir,from:y,to,...meta}); time+=dt; y=to;
      }
      add('perch',.77,y,{sniff:true});
      for(let lap=0;lap<2;lap++){
        const down=lap===1, end=down?span:0;
        const count=Math.max(2,Math.round(span/(down?14.5:16.2)));
        const fractions=Array.from({length:count},(_,j)=>[.91,1.07,1.02,.94,1.1][(j+lap*3+alternate)%5]);
        const length=span/fractions.reduce((a,b)=>a+b,0);
        const rhythm=[3,2,4,3];
        let at=0,group=0;
        while(at<count){
          const n=Math.min(count-at,rhythm[(alternate+group+lap)%rhythm.length]+(span>320?2:0));
          const launch=time,first=clips.length;
          for(let i=0;i<n;i++){
            const dt=pace*(down?.286:.266)*(i===0?1.18:i===n-1?1.07:.91);
            const dest=at===count-1?end:y+dir*length*fractions[at];
            add('bound',dt,dest,{first:i===0,last:i===n-1,lead:(at+alternate)%2});
            at++;
          }
          for(let k=first;k<clips.length;k++)Object.assign(clips[k],{launch,land:time});
          if(at<count){
            const watch=[.56,.45,.82,.51][(group+lap+alternate)%4]*pace;
            add('watch',watch,y,{sniff:watch>.45,land:time});
          }
          group++;
        }
        add('watch',down?.38:1.05,y,{sniff:true,land:time});
        add('turn',pace*(down?.43:.51));
        dir=-dir;
        if(!down)add('look',.24);
      }
      add('perch',1.18,y,{nut:true});
      return {clips,duration:time};
    }

    // The centre of mass drops into the push, accelerates, coasts and settles
    // a little past the landing site. The feet follow separate take-off clocks.
    function pose(clip,t) {
      const {dir,kind,from,to,dt}=clip, u=(t-clip.time)/dt;
      const bound=kind==='bound',turn=kind==='turn',rest=!bound&&!turn;
      const turnAngle=turn?pi*smooth(.07,.93,u):0;
      const wrap=Math.sin(turnAngle),axis=dir*Math.cos(turnAngle);
      const load=bound?bell(0,.145,.36,u):0;
      const reach=bound?bell(.16,.46,.74,u):0;
      const catchPaw=bound?bell(.57,.78,1,u):0;
      const move=bound?smooth(.155,.826,u)-.045*load+.027*bell(.72,.855,1,u):0;
      const y=mix(from,to,move);
      const settle=rest&&clip.land!=null?Math.exp(-12*(t-clip.land))*Math.sin(31*(t-clip.land)):0;
      const run=bound?smooth(0,.195,t-clip.launch)*(1-smooth(clip.land-.13,clip.land,t)):0;
      const sniff=clip.sniff?bell(.09,.39,.86,u):0;
      const eat=clip.nut?bell(0,.19,.98,u):0;
      const breath=rest?Math.sin(2*pi*u):0;
      const tuck=load+.73*catchPaw;
      const stretch=1.95*reach-1.48*tuck;
      const chest=[-6.1-3.8*wrap+.76*reach-.54*tuck,axis*(2.38+.61*stretch)+.3*breath];
      const hip=[-8.2+2.1*wrap+1.47*reach-1.21*tuck,-axis*(3.87+.62*stretch)+.3*settle];
      const head=[chest[0]-2.12-.37*Math.max(0,axis)-5.7*wrap-1.05*sniff-.48*tuck,
        axis*(8.73+.73*stretch+.92*sniff-.8*eat)+.28*breath+.43*settle+.46*eat*Math.sin(u*31)];
      const tilt=axis*(axis>0?.75:.07)+(axis<0?axis*(.265*reach+.31*sniff+.175*run-.16*eat):.18*reach);
      function paw(front,near){
        const bias=near?1:-1, push=front?1:-1;
        const spread=(front?5.15:6.45)+bias*(front?.82:-.96);
        const offset=(near===!!clip.lead?-.032:.032)*(front?1:-1);
        const a=(front?.137:.317)+offset,b=(front?.57:.845)+offset;
        const travel=bound?smooth(a,b,u):0;
        const swing=bound?Math.sin(pi*travel):0;
        const swingTurn=turn?smooth(near?.11:.37,near?.63:.91,u):0;
        const footDir=turn?dir*(1-2*swingTurn):dir;
        const footY=mix(from,to,travel)+push*footDir*spread;
        const retract=(front?2.35:3.1)*swing+Math.sin(pi*swingTurn)*(front?3.8:1.6);
        return {y:footY-y,dx:retract};
      }
      return {kind,u,y,chest,hip,head,axis,wrap,tilt,load,reach,catchPaw,eat,sniff,settle,
        paws:[paw(true,false),paw(false,false),paw(false,true),paw(true,true)]};
    }
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=72;
    const g=canvas.getContext('2d');
    g.translate(36,36);
    g.imageSmoothingEnabled=false;

    // Rasterise the joints, fur and tail on the same integer grid as the faces.
    function oval(x,y,w,h,color){
      g.fillStyle=color;
      for(let row=Math.ceil(y-h);row<=y+h;row++){
        const r=w*Math.sqrt(Math.max(0,1-((row-y)/h)**2)),left=Math.ceil(x-r);
        const len=Math.floor(x+r)-left+1;
        if(len>0)g.fillRect(left,row,len,1);
      }
    }
    function link(a,b,r,color){
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]));
      for(let i=0;i<=n;i++){
        const f=i/(n||1);
        oval(mix(a[0],b[0],f),mix(a[1],b[1],f),r,r,color);
      }
    }
    function tail(p,t){
      const c=fur, [x,y]=p.hip;
      // The root follows the pelvis. The tip follows later and curls up on landing.
      const below=Math.max(0,p.axis);
      const flick=Math.sin(4.9*t)+.53*Math.sin(9.1*t);
      const sway=1.6*p.load-1.75*p.reach+.9*p.catchPaw;
      const wave=flick*.58+1.2*p.settle;
      // A chain of fixed-length bones swings from the haunch. Phase delay
      // travels down the tail, preserving its length through the change of direction.
      const nodes=[[x-.9,y-2*p.axis,1.72]];
      const rest=[-12,32,74,116,161,224], boost=[-58,-54,-49,-24,13,74];
      const high=[21,48,80,112,131,166], descending=[27,61,94,100,81,42], widths=[2.32,3.23,3.92,3.4,2.58,1.2];
      const lengths=[5.75,5.2,5.38,4.85,4.32,3.35];
      for(let i=0;i<6;i++){
        const inertial=p.delay[i];
        const lift=clip(below*1.5+.66*p.wrap);
        const posture=mix(mix(rest[i],boost[i],inertial),mix(high[i],descending[i],inertial),lift);
        const waveAngle=Math.sin(5.15*t-i*.71)*(i+1)*1.58+wave*(i-2)*1.6;
        const angle=(posture+waveAngle+sway*(i<3?4.2:-3))*pi/180;
        const a=nodes[i],l=lengths[i];
        nodes.push([a[0]-Math.cos(angle)*l,a[1]-Math.sin(angle)*l,widths[i]]);
      }
      const points=[];
      for(let i=0;i<nodes.length-1;i++){
        const a=nodes[Math.max(0,i-1)],b=nodes[i],d=nodes[i+1],e=nodes[Math.min(i+2,6)];
        for(let j=0;j<6;j++){
          const f=j/6;
          const knot=k=>b[k]+.5*f*(d[k]-a[k]+f*(2*a[k]-5*b[k]+4*d[k]-e[k]+f*(3*(b[k]-d[k])+e[k]-a[k])));
          const shape=.9;
          points.push([knot(0),knot(1),shape*knot(2)]);
        }
      }
      for(const [a,b,r] of points)oval(a,b,r+.76,r+.76,c[0]);
      for(const [a,b,r] of points)oval(a,b,r,r,c[2]);
      for(const [i,[a,b,r]] of points.entries()){
        if(r>1.5)oval(a-.65,b-.65,r*.68,r*.68,c[3]);
        if(i>=6&&i<28)oval(a-r*.52,b-r*.36,r*.32,r*.37,c[4]);
        if(i>=14&&i<21)oval(a-r*.62,b-r*.55,.74,.8,c[5]);
      }
    }
    function paint(p,t,contacts){
      const c=fur;
      const {chest,hip,head,axis,wrap,eat,tilt,reach}=p;

      g.clearRect(-36,-36,72,72);
      tail(p,t);

      function limb(index) {
        const front=index===0||index===3, near=index>=2;
        const tip=contacts[index].slice();
        const from=front?chest:hip;
        if(front&&near&&eat){
          tip[0]=mix(tip[0],head[0]+3,eat);tip[1]=mix(tip[1],head[1]+6.4,eat);
        }
        const elbow=[mix(from[0],tip[0],front?.18:.51)+(front?-1:1),
          mix(from[1],tip[1],.44)+(front?-axis*2.35:axis*2.25)];
        const muscle=front?1.48:2.55;
        link(from,elbow,muscle+.7,c[0]);link(elbow,tip,1.81,c[0]);
        link(from,elbow,muscle,near?c[3]:c[1]);
        link(elbow,tip,1.12,near?c[2]:c[1]);
        oval(tip[0],tip[1],1.5,1.55,c[0]);
        oval(tip[0]-.3,tip[1]-.22,1.35,1.08,near?c[4]:c[2]);
        oval(tip[0]+.6,tip[1]-.36,.74,.61,c[5]);
      }
      limb(0);limb(1);
      const mid=[(chest[0]+hip[0])/2,(chest[1]+hip[1])/2];
      const width=4.9-.55*reach+.38*p.load;
      link(hip,chest,width+.9,c[0]);
      link(hip,chest,width,c[2]);
      link([hip[0]-.32,hip[1]-.54],[chest[0]-.4,chest[1]-.5],width-.65,c[3]);
      link([hip[0]+2.3,hip[1]],[chest[0]+2.2,chest[1]],2.45,c[5]);
      link([mid[0]+2.8,mid[1]],[chest[0]+2.6,chest[1]],1.72,c[6]);
      limb(2);
      oval(hip[0]-.6,hip[1],3.52,3.54,c[3]);
      oval(hip[0]-1.35,hip[1]-.86,2.1,2.12,c[4]);
      oval(hip[0]-.95,hip[1]+.25,2.26,2.26,c[3]);

      limb(3);
      // Nose leads the next reach. When turning or listening it looks out at us.
      const forward=wrap>.58||p.sniff>.71;
      const face=forward;
      const blink=(t+.08)%3.07<.112;
      g.save();g.translate(Math.round(head[0]),Math.round(head[1]));
      const angle=forward?0:Math.round(tilt*10)/10;
      g.rotate(angle);
      g.drawImage(bank[forward?'peek':'red'],-7,-7);
      if(blink){
        g.fillStyle=c[3];
        if(face){g.fillRect(-5,0,4,4);g.fillRect(2,0,4,4)}
        else g.fillRect(0,0,3,3);
        g.fillStyle=c[7];
        if(face){g.fillRect(-5,2,3,1);g.fillRect(3,2,3,1)}
        else g.fillRect(0,2,3,1);
      }
      g.restore();
      // Restore a one-cell catchlight even at steep face angles.
      if(!blink){
        const eye=(u,v)=>{
          const ex=Math.round(head[0])+Math.round(u*Math.cos(angle)-v*Math.sin(angle));
          const ey=Math.round(head[1])+Math.round(u*Math.sin(angle)+v*Math.cos(angle));
          oval(ex,ey,1.45,1.48,c[7]);
          g.fillStyle='#fffdee';g.fillRect(ex,ey-1,1,1);
        };
        if(face){eye(-4,1.45);eye(4,1.45)}else eye(1.1,1.1);
      }
      if(eat>.25)g.drawImage(bank.nut,Math.round(head[0]+2),Math.round(head[1]+2.75));
    }

    function create(route,top,bottom,unit,face,options={}){
      const span=(bottom-top)/unit;
      const {clips,duration}=plan(span,options.variant||0);
      function sample(time){
        const t=(time+(options.offset||0))%duration;
        const step=clips.find(k=>t<k.time+k.dt)||clips[clips.length-1];
        const p=pose(step,t);
        p.delay=Array.from({length:6},(_,i)=>{
          if(step.land==null)return 0;
          const dt=i*.022;
          if(step.kind==='bound')return smooth(.015,.27,t-step.launch-dt);
          return 1-smooth(.015,Math.min(.335,step.dt-dt),t-step.land-dt);
        });
        const y=top+unit*p.y, x=route(y);
        const localY=dy=>face*(route(y+unit*dy)-x)/unit;
        // The trunk may bend between the feet. Follow it with shoulders and hips separately.
        for(const point of [p.head,p.chest,p.hip])point[0]+=localY(point[1])*.7;
        const contacts=p.paws.map(foot=>[localY(foot.y)-foot.dx-.36,foot.y]);
        return {x,y,p,contacts,t};
      }
      function draw(ctx,time,alpha=1){
        const {x,y,p,contacts}=sample(time);
        paint(p,time,contacts);
        ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;
        ctx.translate(Math.round(x),Math.round(y));ctx.scale(face*unit,unit);
        ctx.drawImage(canvas,-36,-36);
        ctx.restore();
      }
      return {draw};
    }
    return create;
  })();

  // Maple leaves. Positions, velocities, the gust radius and the ground are all in CSS pixels.
  const mapleArt = (() => {
    'use strict';
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), tau=Math.PI*2;
    const tints=[
      ['#ae4821','#e58919','#ffbc2c','#ffe579','#fff4ae'],
      ['#aa331b','#ed661b','#ff9430','#ffc352','#ffdd82'],
      ['#85192b','#be2824','#eb4124','#ff7841','#ffac54'],
      ['#78232a','#a42f25','#c74c1f','#f99426','#ffd05c'],
      ['#996029','#d88838','#ffbb4d','#ffdf8b','#fff8c7'],
      ['#801f34','#b43636','#db5444','#ff9764','#ffdda9']
    ];
    const colors=[0,0,0,4,4,1,1,2,3];
    const maple=[
      '.......4.......','......343......','......343......','....4334323....',
      '.4..3334322..3.','.43..33422..32.','.333.33422.322.',
      '433333242222222','.3333324222221.','..33232222111..',
      '...222142212...','..211..1..111..','.......1.......','......1........'
    ];
    const atlas=tints.map(pal=>{
      const image=document.createElement('canvas');image.width=image.height=15;
      const g=image.getContext('2d');
      maple.forEach((row,y)=>[...row].forEach((s,x)=>{
        if(s==='.')return;
        g.fillStyle=pal[Number(s)-1];g.fillRect(x,y,1,1);
      }));
      return image;
    });
    function stamp(g,x,y,color,r,angle,roll) {
      const n=Math.round(r*2);
      g.save();g.translate(Math.round(x),Math.round(y));
      g.rotate(Math.round(angle*8/Math.PI)*Math.PI/8);
      const dx=Math.round(n*roll);
      g.drawImage(atlas[color],-Math.floor(dx/2),-Math.floor(n/2),dx,n);
      g.restore();
    }
    function pile(random) {
      const leaves=[];
      let width=0,floor=0,age=0,spawn=0;
      const hue=()=>colors[Math.floor(random()*colors.length)];
      function resize(w,y) {
        if (width && floor) for(const p of leaves) {
          p.x*=w/width;
          p.y=p.down ? y-p.height : p.y*y/floor;
        }
        width=w;floor=y;
      }
      function drop(origin) {
        const side=random()<.48, u=random();
        const x=side?(random()<.5?u*.17:1-u*.17):u;
        const r=(width<620?6:8)+random()*(side?5.3:3.2);
        leaves.push({x:origin?.x??x*width,y:origin?.y??-r*2,r,color:origin?.color??hue(),
          vx:random()*30-15,vy:32+random()*42,phase:random()*tau,pace:1.1+random()*2,
          angle:random()*tau,spin:random()-.5,speed:62+random()*51+r*1.5,down:false,
          flight:0,delay:0,z:.6+random()*.4});
      }
      function settle(p) {
        const depth=leaves.reduce((h,q)=>q.down&&Math.abs(q.x-p.x)<(p.r+q.r)*.44?Math.max(h,q.height):h,0);
        const lip=Math.min(p.x,width-p.x)<width*.128 ? 26:8;
        p.height=clamp(depth+p.r*(depth ? .56 : .43),p.r*.4,lip+random()*4);
        p.y=floor-p.height;
        p.down=true;p.vx=p.vy=p.flight=0;
        p.angle=Math.round(p.angle*8/Math.PI)*Math.PI/8;
        p.roll=.64+random()*.35;
      }
      function gust(x,y) {
        if(y<floor-48 || y>floor+2)return 0;
        const radius=clamp(width*.21,115,280),dir=x<width*.56?1:-1;
        let n=0;
        for(const p of leaves){
          const d=(p.x-x)/radius;
          if(!p.down||p.delay||Math.abs(d)>1)continue;
          p.delay=.004+Math.abs(d)*.27;
          p.breeze={d,dir,force:(1-.66*d*d)*(.76+random()*.44)};
          n++;
        }
        return n;
      }
      function launch(p) {
        const {d,dir,force}=p.breeze,scale=clamp(floor/740,.62,1.25);
        p.down=false;p.delay=0;p.flight=.001;
        p.spin=(random()*4+3)*(d<0?-1:1);
        p.vx=dir*(132+random()*160)*force;
        p.vy=-(185+random()*225)*force*scale;
      }
      function step(dt,until,origins) {
        age+=dt;
        const max=Math.round(clamp(width*.145,76,262));
        spawn+=dt*clamp(width/185,4,11);
        while(until>2&&spawn>=1){
          spawn--;
          if(leaves.length>=max){
            const oldest=leaves.findIndex(l=>l.down&&!l.delay);
            if(oldest<0)break;
            leaves.splice(oldest,1);
          }
          const o=origins.length&&(random()<.36||age<1.8)?origins[Math.floor(random()*origins.length)]:null;
          drop(o);
        }
        for(const p of leaves){
          if(p.delay>0){p.delay-=dt;if(p.delay<=0)launch(p)}
          if(p.down)continue;
          const t=age*p.pace+p.phase, f=p.flight;
          const sway=Math.sin(t)*34+Math.cos(t*.48)*18, lift=Math.sin(t*2)*.28;
          let airX=sway+10*Math.sin(age*.73),airY=p.speed*(1+lift);
          let drag=2.45,friction=2.8;
          if(f){
            p.flight+=dt;
            airX+=p.breeze.dir*155*Math.exp(-f*1.65);
            airY-=90*Math.exp(-f*2.3);
            drag=1.45;friction=1.75;
            if(f>3.25)p.flight=0;
          }
          p.vx+=(airX-p.vx)*dt*drag;
          p.vy+=(airY-p.vy)*dt*friction;
          p.x+=p.vx*dt;p.y+=p.vy*dt;
          p.angle+=(p.spin+Math.sin(t)*1.26)*dt;
          p.spin*=Math.exp(-dt*(f?.94:.14));
          p.roll=.32+.68*Math.abs(Math.cos(t*.96));
          if(p.x<p.r||p.x>width-p.r){
            p.x=clamp(p.x,p.r,width-p.r);
            p.vx*=-.42;
          }
          if(p.y>=floor-p.r*.37&&p.vy>0)settle(p);
        }
      }
      function draw(g,alpha) {
        for(const p of leaves) {
          const edge=Math.min(p.x,width-p.x)/width;
          g.globalAlpha=alpha*(p.down ? (edge<.128?.99:.58) : p.flight?.98:edge<.15?.96:p.z*.56);
          stamp(g,p.x,p.y,p.color,p.r,p.angle,p.roll||.8);
        }
        g.globalAlpha=1;
      }
      return {resize,step,gust,draw};
    }
    return {stamp,pile,colors};
  })();

  const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,u)=>a+(b-a)*clamp(u);
  const tones=[[0x7a3c18,0xb06a1c,0xe3a52b,0xffd044,0xffdf59,0xfff2a6],
        [0x6d2922,0xa93719,0xe35e23,0xff912f,0xffaf46,0xffd267]];
  const shades={'#1c5230':0,'#27733f':1,'#37984f':2,'#5cc873':3,'#4fbf6a':3,'#7be695':4,'#a8ffbd':5};
  function pigment() {
    const red=.84;
    return (x,y,ink,flower)=>{
      const patch=Math.sin(y*.063+x*.051)+.65*Math.cos(y*.127-x*.11);
      const shade=flower?(Math.sin(x*.7+y*.9)>.12?5:4):(shades[ink]??3);
      return tones[patch>red?1:0][shade];
    };
  }

  // Join nearby points on the original vines into a narrow, continuous climbing path.
  function branch(points,w,h,side,margin,unit){
    const near=side?x=>w-x:x=>x, nodes=[];
    const room=clamp(margin,9,198), low=Math.min(room*.92,unit*32+1), high=Math.max(low,room-unit*3);
    let last=(low+high)*.5;
    for(let y=0;y<h+50;y+=43) {
      const wish=clamp(last*.48+(.67+.24*Math.sin(y*.013+side*3))*room*.52,low,high);
      let best=Infinity,px=wish,py=y;
      for(const q of points){
        const x=near(q.x);
        if(x<low||x>high||Math.abs(q.y-y)>13)continue;
        const score=Math.abs(q.y-y)*.42+Math.abs(x-wish)+Math.abs(x-last)*.55;
        if(score<best){best=score;px=x;py=q.y}
      }
      last=clamp(px,last-19,last+19);
      nodes.push({x:near(last),y:py});
    }
    return y=>{
      const i=Math.max(1,nodes.findIndex(p=>p.y>y));
      const a=nodes[i-1],b=nodes[i];
      return mix(a.x,b.x,(y-a.y)/(b.y-a.y));
    };
  }
  globalThis.autumnGarden=(garden,plants,done)=>{
    const ink=pigment(), field=garden.getContext('2d');
    const sky=document.createElement('canvas'),g=sky.getContext('2d');
    if(!g||!field||!garden.width)return null;
    sky.id='maple-air';sky.setAttribute('aria-hidden','true');
    document.body.append(sky);
    root.dataset.autumn='maple';
    const bar=document.querySelector('.ask-bar'),main=document.querySelector('main');
    let state=plants.seed;
    const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    const {pile,stamp,colors}=mapleArt;
    const bed=pile(random);
    let w,h,floor,margin,unit,img,painted=-1,frame,t=0,last=0;
    let cells,origins,branches,canopy,layer,climbers=[];
    const duration=26;
    const floorY=()=>Math.min(h,Math.round(bar?.getBoundingClientRect().top||h));
    function resizeBed(){
      floor=floorY();
      bed.resize(w,floor);
      if(branches){
        const top=Math.min(floor*.39,48+unit*29);
        const bottom=Math.max(top+unit*4,floor-26*unit);
        climbers=branches.map((path,side)=>{
          // In very narrow gutters perch on the inside, keeping the whole tail visible.
          const face=(side?-1:1)*(margin<39?-1:1);
          return treeSquirrel(path,top,bottom,unit,face,{variant:side,offset:side?3.19:0});
        });
      }
    }
    const resize=new ResizeObserver(resizeBed);
    if(bar)resize.observe(bar);
    function replant({surface,wood,seed}){
      state=seed;
      w=sky.width=sky.clientWidth;h=sky.height=sky.clientHeight;
      g.imageSmoothingEnabled=false;
      margin=main.getBoundingClientRect().left;
      unit=margin>114?3:margin>75?2:1;
      const sx=w/garden.width,sy=h/garden.height;
      img=field.createImageData(garden.width,garden.height);
      cells=[];origins=[];canopy=[];
      const points=[], candidates=[], used=new Set();
      for(const [i,[,x,y,c,opacity,flower]] of surface){
        const at=.06+2.75*y/garden.height+.4*Math.sin(y*.074+x*.042)+random()*.36;
        cells.push({k:i*4,a:opacity,from:parseInt(c.slice(1),16),to:ink(x,y,c,flower),at});
        const px=x*sx,py=y*sy;
        if(Math.min(px,w-px)>margin+4)continue;
        if(wood.has(i))points.push({x:px,y:py});
        if(flower||!wood.has(i))candidates.push({px,py});
      }
      branches=[0,1].map(side=>branch(points,w,h,side,margin,unit));
      resizeBed();
      for(const {px,py} of candidates){
        const density=36;
        const key=Math.floor(px/density)+','+Math.floor(py/density);
        if(py<49 || used.has(key)||random()<.68 || Math.min(px,w-px)>margin-3)continue;
        used.add(key);
        const color=colors[Math.floor(random()*colors.length)];
        const r=7*(.72+random()*.55)*(margin<45?.72:1);
        const bud={x:px,y:py,color,angle:random()*5.6,r};
        canopy.push(bud);
        if(py<floor*.88)origins.push(bud);
      }
      // Fixed branch art is rasterised just once at this viewport size.
      layer=document.createElement('canvas');layer.width=w;layer.height=h;
      const bg=layer.getContext('2d');bg.imageSmoothingEnabled=false;
      const pixel=margin>50?2:1;
      for(const [side,path] of branches.entries()){
        for(let y=0;y<h;y+=pixel){
          const x=Math.round(path(y)/pixel)*pixel;
          bg.fillStyle='#764126';bg.fillRect(x-pixel,y,pixel*2,pixel);
          bg.fillStyle='#dda44e';bg.fillRect(x-pixel*side,y,pixel,pixel);
        }
        for(let i=38;i<floor;i+=49+Math.floor(random()*36)){
          const len=clamp(margin*.19,5,29),dir=side?1:-1;
          for(let k=0;k<len;k+=pixel){
            bg.fillStyle=k%4?'#ee952a':'#b46b26';
            bg.fillRect(Math.round(path(i)+k*dir),Math.round(i-k*.8),pixel+1,pixel);
          }
          stamp(bg,path(i)+len*dir,i-len*.8,colors[Math.floor(random()*colors.length)],unit*3+1,dir*.84,1);
        }
      }
      for(const p of canopy){
        stamp(bg,p.x,p.y,p.color,p.r,p.angle,.98);
      }
      paint(t);
    }
    function paint(age){
      const a=img.data;
      for(const {k,from,to,at,a:opacity} of cells){
        const f=clamp((age-at)/1.82);
        a[k]=mix(from>>16,to>>16,f);
        a[k+1]=mix(from>>8&255,to>>8&255,f);
        a[k+2]=mix(from&255,to&255,f);
        a[k+3]=255*opacity;
      }
      field.putImageData(img,0,0);painted=age;
    }
    function blow(e){
      if(e.button||e.target.closest?.('a,button,input,textarea,select,[role=button],#ask,dialog'))return;
      bed.gust(e.clientX,e.clientY);
    }
    function draw(){
      g.clearRect(0,0,w,h);
      const fade=clamp((duration-t)/1.6),show=clamp((t-1.3)/3)*fade;
      g.globalAlpha=show;
      g.drawImage(layer,0,49,w,h-49,0,49,w,h-49);
      g.globalAlpha=1;
      bed.draw(g,fade);
      for(let side=margin<46?1:0;side<2;side++){
        const visible=clamp((t-2.6-side*1.9)/.65)*clamp((duration-t-1)/1.6);
        if(!visible)continue;
        climbers[side].draw(g,t,visible);
      }
    }
    function step(now){
      frame=requestAnimationFrame(step);
      if(reduced.matches){cancelAnimationFrame(frame);done(ink);return}
      if(document.hidden||document.body.classList.contains('open')||document.querySelector('dialog[open],#ask-void')){
        last=now;return;
      }
      if(last&&now-last<1000/60-1)return;
      let dt=Math.min(.13,(now-(last||now))/1000);last=now;
      t+=dt;
      if(t>=duration){cancelAnimationFrame(frame);done(ink);return}
      if(painted<5.45&&t-painted>.078)paint(t);
      while(dt>0){
        const d=Math.min(dt,1/70);
        bed.step(d,duration-t,origins);dt-=d;
      }
      draw();
    }
    replant(plants);
    document.addEventListener('click',blow,true);
    frame=requestAnimationFrame(step);
    return {replant,stop(){
      cancelAnimationFrame(frame);resize.disconnect();
      document.removeEventListener('click',blow,true);
      delete root.dataset.autumn;
      sky.remove();
    }};
  };
})();
