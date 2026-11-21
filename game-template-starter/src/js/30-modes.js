/* ---------- game modes: plug-ins (skill 08). The shell never knows the rules, it only calls these hooks ----------
   THIS FILE IS THE GAME. Replace "Starter" (touch the dot, most points wins) with your rules; keep every hook (use a no-op, never leave one out):
   plan(R)        runs first: fill G.zones (keep-clear circles) and any route
   fill(R)        then place pickups
   spawn(k,n)     start position of player k of n
   start()        round begins (countdown over)
   tick(dt)       advance the round clock
   touch(c,P)     after a player moved: pickups, goals, scoring. P = that player's difficulty params (P.reach)
   over(humans)   true when the round should end (plus a 1.2 s delay)
   aiTarget(c)    where a CPU player (and the assist) should head, or null
   progress(c)    DISTANCE-LIKE units: used by Adaptive and by the position-bar maps
   maxProgress()  full scale of the position bars;  barEnd() label at the far end of the bars ('★' or a number)
   status/top/banner  HUD text;  rank/resultText/bestOf  results;  drawItems  world art
   marks()        [{x,y,col,r}] shown on the overview map (the shell never reads G.items / G.route itself)
   options()      optional rows [{label,val(),adj(d),lobby}] for this mode's own settings (lobby:true = also on the lobby)
   summary()      optional extra result lines (team totals ...)
   Elimination: a mode may set c.out=true; the shell then skips that player (no movement, no help, not the lead). */
const SCORE_UNIT=100;   // one point counts as this many "distance" units for Adaptive and the position bars
function opt(m,k,d){const o=CFG.opt[m.id];return o&&o[k]!=null?o[k]:d;}
function setOpt(m,k,v){(CFG.opt[m.id]=CFG.opt[m.id]||{})[k]=v;saveCfg();}
function rankByScore(list){return list.slice().sort((a,b)=>b.score-a.score||a.lastT-b.lastT);}
const MODES=[
 {id:'starter',name:'Starter: touch the dot',desc:'Placeholder game. Touch the dot to score; the most points when time runs out wins. Replace this mode.',
  lens:[{n:'30 seconds',v:30},{n:'60 seconds',v:60}],lenDef:0,
  plan(R){G.zones=[{x:WW/2,y:WH/2,r:240}];},
  fill(R){const p=pickSpot(R,80);G.items=[{x:p.x,y:p.y,v:1,r:14}];},
  spawn(k,n){const a=k/n*Math.PI*2-Math.PI/2;return {x:WW/2+Math.cos(a)*150,y:WH/2+Math.sin(a)*150};},
  start(){G.t=0;},
  tick(dt){G.t+=dt;},
  over(){return G.t>=G.len;},
  touch(c,P){
    const it=G.items[0];
    if(Math.hypot(it.x-c.x,it.y-c.y)<WALK.r+it.r*P.reach){c.score+=1;c.lastT=G.t;if(c.human)beep(660,.08);const p=pickSpot(rand,80);it.x=p.x;it.y=p.y;}
  },
  aiTarget(c){return G.items[0];},
  progress(c){return c.score*SCORE_UNIT;},
  maxProgress(){let m=6*SCORE_UNIT;for(const c of players)m=Math.max(m,c.prog*1.1);return m;},
  barEnd(){return String(Math.round(this.maxProgress()/SCORE_UNIT));},
  status(c){return c.score+(c.score===1?' pt':' pts');},
  top(){return Math.max(0,Math.ceil(G.len-G.t))+' s';},
  banner(c){return null;},
  rank:rankByScore,
  resultText(c){return c.score+(c.score===1?' pt':' pts');},
  bestOf(c){return c.score;}, bestHigh:true,
  options(){return [];},
  summary(){return [];},
  marks(){return G.items.map(it=>({x:it.x,y:it.y,col:'#ffd23f',r:2.6}));},
  drawItems(x){
    for(const it of G.items){
      x.fillStyle='#ffd23f';x.strokeStyle='#000';x.lineWidth=3;x.beginPath();x.arc(it.x,it.y,it.r,0,7);x.fill();x.stroke();
    }
  }}
];
CFG.mode=clamp(CFG.mode|0,0,MODES.length-1);
