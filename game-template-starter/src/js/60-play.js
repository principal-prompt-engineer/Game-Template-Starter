/* ---------- round setup ---------- */
function startRound(next){   // next=true: another round of the same series (keeps totals)
  const hum=slots.filter(Boolean);
  if(!hum.length)return;
  if(!next){series.n=CFG.series;series.round=1;series.totals={};}
  buildWorld(true);
  const m=curMode(),aiN=clamp(CFG.ai,0,MAX_PLAYERS-hum.length);
  const used=new Set(hum.map(p=>p.slot)),free=[];
  for(let i=0;i<MAX_PLAYERS;i++)if(!used.has(i))free.push(i);
  const roles=[];
  for(let i=0;i<aiN;i++)roles.push({ai:true,ci:free[i%free.length],n:i+1});
  hum.forEach(p=>roles.push({ai:false,p}));
  players=[];
  roles.forEach((r,k)=>{
    const sp=m.spawn(k,roles.length),human=!r.ai,ci=human?r.p.slot:r.ci,tag=human?'P'+(r.p.slot+1):'CPU';
    players.push({human,dev:human?r.p.dev:null,slot:human?r.p.slot:-1,tag,
      label:human?(r.p.name?tag+' '+r.p.name:'Player '+(r.p.slot+1)):'CPU '+r.n,profName:human?r.p.name:'',
      lv:human?r.p.lv:-1,assist:0,stunT:0,grace:0,ci,color:COLORS[ci%8],
      x:sp.x,y:sp.y,vx:0,vy:0,score:0,leg:0,prog:0,lastT:0,finished:false,finT:0,inv:0,out:false,team:-1,
      skill:.8+rand()*.15,wob:rand()*6,cam:{x:sp.x,y:sp.y,s:.6}});
  });
  for(const c of players)c.prog=m.progress(c);
  state='count';cdT=3.6;roundT=0;doneT=0;holdMsg='';firstFinT=null;results=null;roundSaved=false;set.open=false;
  m.start();snapCams();
  if(IS_TOUCH)document.getElementById('touch').style.visibility='visible';
}

/* ---------- movement, assist, AI ---------- */
function aiControl(c){
  const t=curMode().aiTarget(c);
  if(!t)return NO_INPUT;
  let dx=t.x-c.x,dy=t.y-c.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
  const w=Math.sin(roundT*1.3+c.wob)*.18;                      // a little wander so CPUs are not clones
  const ax=dx-dy*w,ay=dy+dx*w,m=Math.hypot(ax,ay)||1;
  return {mx:ax/m*c.skill,my:ay/m*c.skill};
}
function stepWalker(c,inp,dt,P,boost){
  let mx=inp.mx,my=inp.my;const mag=Math.hypot(mx,my);
  if(mag>.05&&(P.as>0)){
    let ux=mx/mag,uy=my/mag;
    const t=curMode().aiTarget(c);
    if(t){                                                     // pull towards the target, but never against what the player wants
      const tx=t.x-c.x,ty=t.y-c.y,td=Math.hypot(tx,ty)||1,align=(ux*tx+uy*ty)/td;
      if(align>-.3){const k=.4*P.as;ux=ux*(1-k)+tx/td*k;uy=uy*(1-k)+ty/td*k;}
    }
    for(const r of obstacles()){                                   // slide round rocks
      const dx=c.x-r.x,dy=c.y-r.y,dd=Math.hypot(dx,dy)-r.r-WALK.r;
      if(dd<70&&dd>-5){const w=(1-Math.max(0,dd)/70)*P.as*1.2,l=Math.hypot(dx,dy)||1;ux+=dx/l*w;uy+=dy/l*w;}
    }
    const ul=Math.hypot(ux,uy)||1;mx=ux/ul*mag;my=uy/ul*mag;
  }
  const sp=WALK.max*boost,k=Math.min(1,dt*WALK.acc);
  c.vx+=(mx*sp-c.vx)*k;c.vy+=(my*sp-c.vy)*k;
  c.x+=c.vx*dt;c.y+=c.vy*dt;
  c.x=clamp(c.x,44,WW-44);c.y=clamp(c.y,44,WH-44);
  for(const r of obstacles()){
    const dx=c.x-r.x,dy=c.y-r.y,d=Math.hypot(dx,dy),min=r.r+WALK.r;
    if(d<min&&d>.01){
      const nx=dx/d,ny=dy/d,vn=c.vx*nx+c.vy*ny;
      c.x=r.x+nx*min;c.y=r.y+ny*min;
      if(vn<0){c.vx-=vn*nx*1.3;c.vy-=vn*ny*1.3;if(-vn>CRASH_V&&state==='play')crashHit(c);}   // slide along, hard hits stun
    }
  }
}
function crashHit(c){
  if(!c.human||c.stunT>0||c.grace>0)return;
  const P=prm(c);
  if(P.stun<=0){c.vx*=.5;c.vy*=.5;c.grace=.9;}        // soft bump: keep going at half speed
  else{c.stunT=P.stun;c.grace=P.stun+.9;c.vx=c.vy=0;}
}
function collide(){
  for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
    const a=players[i],b=players[j];if(a.inv>0||b.inv>0||a.out||b.out)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),min=WALK.r*2;
    if(d<min&&d>.01){
      const nx=dx/d,ny=dy/d,ov=(min-d)/2;
      a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
      const rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      if(rv>0){
        const im=rv*.65;a.vx-=im*nx;a.vy-=im*ny;b.vx+=im*nx;b.vy+=im*ny;
        if(rv>CRASH_V*1.4&&state==='play'){crashHit(a);crashHit(b);}
      }
    }
  }
}
function missingDevice(){
  for(const c of players)if(c.human&&!devAlive(c.dev))return c.label+' ('+devLabel(c.dev)+')';
  return '';
}

/* ---------- one fixed 1/60 s step ---------- */
function update(dt){
  const m=curMode();
  if(state==='count'){
    const miss=missingDevice();
    if(miss){holdMsg='Waiting for '+miss+'...';return;}   // countdown holds while a joined device is missing
    holdMsg='';
    const before=Math.ceil(cdT);cdT-=dt;
    if(Math.ceil(cdT)!==before&&cdT>0&&cdT<3)beep(440,.12);
    if(cdT<=0){state='play';beep(880,.4);}
  }else if(state==='play'){
    const miss=missingDevice();
    if(miss){openPause('kb','Controller disconnected: '+miss);return;}
  }
  if(state==='play'){m.tick(dt);roundT+=dt;}else if(state==='done')roundT+=dt;
  const humans=players.filter(c=>c.human);
  // snapshot of every player's progress before anyone moves, so update order never decides who gets help
  for(const c of players)c.prog=m.progress(c);
  const lead=state==='play'?adaptiveStep(players,dt):Math.max.apply(null,players.filter(c=>!c.out).map(c=>c.prog).concat([0]));
  dbg.lead=lead;
  for(const c of players){
    const P=prm(c);
    if(c.out){c.vx=c.vy=0;continue;}                  // eliminated (set by the mode): no movement, no help, not the lead
    if(c.inv>0)c.inv-=dt;
    if(c.grace>0)c.grace-=dt;
    if(c.stunT>0){c.stunT-=dt;c.vx=c.vy=0;if(c.stunT<=0)c.stunT=0;}
    else{
      let inp;
      if(state==='count'||c.finished)inp=NO_INPUT;
      else if(c.human)inp=getInput(c.dev);
      else inp=aiControl(c);
      let boost=1;
      if(c.human&&state==='play'&&P.cu>0)boost=1+clamp((lead-c.prog)/600,0,P.cu);   // catch-up speed boost
      stepWalker(c,inp,dt,P,boost);
    }
    if(state==='play'&&!c.finished){
      const was=c.finished;m.touch(c,P);
      if(c.finished&&!was&&c.human&&humans.length>1&&firstFinT===null)firstFinT=roundT;
    }
  }
  collide();
  if(state==='play'){
    const timedOut=firstFinT!==null&&roundT-firstFinT>=FIRST_FIN_TIMEOUT;
    if(m.over(humans)||timedOut){doneT+=dt;if(doneT>1.2||timedOut){state='done';finishRound();}}
  }
}
const standings=()=>curMode().rank(players);
const rankHumans=list=>curMode().rank(list);
function finishRound(){
  if(roundSaved)return;roundSaved=true;
  const m=curMode(),st=standings(),humans=players.filter(c=>c.human);
  for(const c of players)c.prog=m.progress(c);
  const classes=[];
  for(const lv of LV_SHOW){
    const list=rankHumans(humans.filter(c=>c.lv===lv));
    if(list.length)classes.push({lv,list});
  }
  const hr0=rankHumans(humans);                // series points: 1st human gets n, last gets 1
  hr0.forEach((c,i)=>{series.totals[c.slot]=(series.totals[c.slot]||0)+(humans.length-i);});
  results={overall:st,classes,multi:humans.length>1,summary:m.summary?m.summary():[],round:series.round,n:series.n};
  for(const c of humans){                      // saved profiles: named players only
    if(!c.profName)continue;
    const p=getProf(c.profName);
    p.rounds++;if(c.finished)p.fin++;p.pts+=c.score||0;
    const b=m.bestOf(c);
    if(b!=null){const old=p.best[m.id];if(old==null||(m.bestHigh?b>old:b<old))p.best[m.id]=b;}
  }
  if(humans.length>1){
    const hr=rankHumans(humans);
    if(hr[0].profName)getProf(hr[0].profName).overall++;
    for(const cl of classes){const w=cl.list[0];if(w.profName)getProf(w.profName).wins[LEVELS[cl.lv].name]++;}
  }
  saveProfiles();
}
