/* ---------- world: arena floor, rocks, shared round state G ---------- */
let world=null, wctx=null, seed=1;
const G={t:0,len:0,items:[],rocks:[],zones:[],route:[],legLen:[],cum:[],total:0};
function rnd(s){let a=s;return()=>{a=(a*16807)%2147483647;return(a-1)/2147483646;};}
const curMode=()=>MODES[CFG.mode]||MODES[0];
function lenOf(m){const i=clamp(CFG.len[m.id]!=null?CFG.len[m.id]:m.lenDef,0,m.lens.length-1);return m.lens[i];}
const obstacles=()=>G.rocks;   // what blocks movement (circles {x,y,r}); the shell and the maps only ever ask for this
function pickSpot(R,margin){   // a free spot: clear of rocks and of the mode's keep-clear zones
  for(let k=0;k<60;k++){
    const x=margin+R()*(WW-2*margin),y=margin+R()*(WH-2*margin);
    if(G.rocks.every(r=>Math.hypot(r.x-x,r.y-y)>r.r+30)&&G.zones.every(z=>z.hard!==true||Math.hypot(z.x-x,z.y-y)>z.r))return {x,y};
  }
  return {x:WW/2,y:WH/2};
}
function buildWorld(fresh){
  if(fresh||!seed)seed=1+Math.floor(rand()*2e9);
  const R=rnd(seed),m=curMode();
  G.items=[];G.rocks=[];G.zones=[];G.route=[];G.legLen=[];G.cum=[];G.total=0;G.t=0;G.len=lenOf(m).v;
  m.plan(R);                                   // mode decides spawn area / route: rocks keep clear of it
  for(let i=0;i<18;i++)for(let k=0;k<40;k++){
    const r=24+R()*24,x=r+70+R()*(WW-2*r-140),y=r+70+R()*(WH-2*r-140);
    if(G.zones.some(z=>Math.hypot(z.x-x,z.y-y)<z.r+r+20))continue;
    if(G.rocks.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+r+70))continue;
    G.rocks.push({x,y,r});break;
  }
  m.fill(R);
  paintWorld();
}
function paintWorld(){
  if(!world){world=document.createElement('canvas');world.width=WW;world.height=WH;wctx=world.getContext('2d');}
  const R=rnd(seed+7),c=wctx;
  c.fillStyle=THEME.floor[0];c.fillRect(0,0,WW,WH);
  for(let y=0,i=0;y<WH;y+=170,i++){c.fillStyle=THEME.floor[i%2];c.fillRect(0,y,WW,170);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,y,WW,3);}
  c.lineCap='round';
  for(let i=0;i<900;i++){c.strokeStyle=R()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.05)';c.lineWidth=1+R()*2;const x=R()*WW,y=R()*WH;c.beginPath();c.moveTo(x,y);c.lineTo(x+30+R()*90,y+(R()-.5)*6);c.stroke();}
  c.strokeStyle=THEME.frame;c.lineWidth=44;c.strokeRect(0,0,WW,WH);      // table edge
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=4;c.strokeRect(22,22,WW-44,WH-44);
  for(const r of G.rocks){
    c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(r.x+6,r.y+9,r.r*1.05,r.r*.9,0,0,7);c.fill();
    c.fillStyle='#7b7f88';c.beginPath();c.arc(r.x,r.y,r.r,0,7);c.fill();
    c.fillStyle='#9aa0aa';c.beginPath();c.arc(r.x-r.r*.2,r.y-r.r*.25,r.r*.62,0,7);c.fill();
    c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=2;c.beginPath();c.arc(r.x,r.y,r.r,0,7);c.stroke();
  }
}
