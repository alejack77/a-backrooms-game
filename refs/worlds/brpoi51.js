// POI-51: Keep Exploring levels (Thalassophobia, Lights Out, Level Fun, Pipe Dreams),
// original paranoia entities, creepier jump scares, and a scarier Abomination scare.
// Everything is hostile except the partygoers. No gore. Beginner-friendly.
(function(){
  const ADD=[
    {id:'thalasso', name:'THALASSOPHOBIA', safe:false},
    {id:'lights',   name:'LIGHTS OUT',     safe:false},
    {id:'fun',      name:'LEVEL FUN',      safe:true},
    {id:'pipe',     name:'PIPE DREAMS',    safe:false}
  ];
  if(typeof BR_LEVELS!=='undefined') for(const z of ADD) if(!BR_LEVELS.some(x=>x.id===z.id)) BR_LEVELS.push(z);
  if(typeof BR_EXPLORE!=='undefined') for(const id of ['thalasso','lights','fun','pipe']) if(!BR_EXPLORE.includes(id)) BR_EXPLORE.push(id);
})();

{ const _safe=brLevelSafe;
  brLevelSafe=function(){
    const id=typeof brZoneId==='function'?brZoneId():'home';
    if(id==='fun') return true;
    if(id==='thalasso'||id==='lights'||id==='pipe') return false;
    return _safe();
  };
}

function poiHostile(){ const id=brZoneId(); return id==='thalasso'||id==='lights'||id==='pipe'; }
function poiFun(){ return brZoneId()==='fun'; }
function poiSkipScare(){ return poiFun()||!!(MCS&&MCS.br&&(MCS.br.slideAnim||dialog||MENU||MCS.cut)); }

function poiFrames(name,fw,fh){
  const key='_poi_'+name+'_'+fw+'x'+fh;
  if(BR&&BR[key]) return BR[key];
  const im=IMG[name]; if(!im) return null;
  const cv=document.createElement('canvas'); cv.width=im.width; cv.height=im.height;
  const c=cv.getContext('2d'); c.drawImage(im,0,0);
  const cols=Math.max(1,Math.floor(im.width/fw)), rows=Math.max(1,Math.floor(im.height/fh)), out=[];
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){ const d=c.getImageData(x*fw,y*fh,fw,fh); out.push({w:fw,h:fh,d:d.data}); }
  if(BR) BR[key]=out; return out;
}

function poiFarFloor(px,py,walk,minD){
  minD=minD||8; let best=null,bd=-1;
  const N=BR_N, M=BR.M;
  for(let y=2;y<N-2;y++) for(let x=2;x<N-2;x++){
    if(!walk(M[y][x])) continue;
    const d=Math.hypot(x+0.5-px,y+0.5-py); if(d<minD) continue;
    if(d>bd){ bd=d; best=[x+0.5,y+0.5]; }
  }
  return best||[px+4,py+4];
}

// ---------- zone textures + maps ----------
function poiTexThalasso(mk,r){
  const T={};
  T.y=mk((x,y)=>[4,8,16]);                 // dark rock / void walls
  T.c=mk((x,y)=>{ const n=r()*6; return [6+n,18+n,32]; }); // platform planks
  T.pt=mk((x,y)=>{ const n=r()*10; return [4+n,16+n,36]; }); // deep water seen through
  T.ce=mk((x,y)=>[2,6,14]); T.lp=mk((x,y)=>[20,40,70]);
  T.p=T.y; T.pc=T.ce; T.X=T.y;
  return T;
}
function poiTexLights(mk,r){
  const T={};
  T.y=mk((x,y)=>[8+r()*4,8,10]);
  T.c=mk((x,y)=>[6+r()*4,6,8]);
  T.ce=mk((x,y)=>[2,2,4]); T.lp=mk((x,y)=>[40,40,48]);
  T.p=T.y; T.pt=T.c; T.pc=T.ce; T.X=T.y;
  return T;
}
function poiTexFun(mk,r){
  const T={};
  T.y=mk((x,y)=>{ const stripe=Math.floor(x/2)%2; return stripe?[230,70,120]:[80,180,230]; });
  T.c=mk((x,y)=>{ const tile=(Math.floor(x/4)+Math.floor(y/4))%2; return tile?[255,230,80]:[255,120,180]; });
  T.ce=mk((x,y)=>[255,200,230]); T.lp=mk((x,y)=>[255,250,180]);
  T.p=T.y; T.pt=T.c; T.pc=T.ce; T.X=T.y;
  return T;
}
function poiTexPipe(mk,r){
  const T={};
  T.y=mk((x,y)=>{ const rust=r()*30; return [70+rust,32+rust*0.3,18]; });
  T.c=mk((x,y)=>{ const wet=r()*10; return [36+wet,22,14]; });
  T.ce=mk((x,y)=>[18,10,6]); T.lp=mk((x,y)=>[180,110,40]);
  T.p=T.y; T.pt=T.c; T.pc=T.ce; T.X=T.y;
  return T;
}

{ const _tex=brZoneTex;
  brZoneTex=function(id){
    let s=19; const r=()=>((s=(s*16807)%2147483647)/2147483647);
    const mk=fn=>{ const a=new Uint8ClampedArray(16*16*4); for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const c=fn(x,y), i=(y*16+x)*4; a[i]=c[0]; a[i+1]=c[1]; a[i+2]=c[2]; a[i+3]=255; } return a; };
    if(id==='thalasso') return poiTexThalasso(mk,r);
    if(id==='lights') return poiTexLights(mk,r);
    if(id==='fun') return poiTexFun(mk,r);
    if(id==='pipe') return poiTexPipe(mk,r);
    return _tex(id);
  };
}

function poiGenBase(seed, fill, carve){
  let s=seed||4242; const rnd=()=>((s=(s*16807)%2147483647)/2147483647);
  const N=BR_N, M=[]; for(let y=0;y<N;y++){ M.push([]); for(let x=0;x<N;x++) M[y].push('#'); }
  const W=41, H=41, ox=2, oy=2;
  const set=(x,y,c)=>{ if(M[y]&&x>0&&y>0&&x<N-1&&y<N-1) M[y][x]=c; };
  for(let y=oy;y<oy+H&&y<N-1;y++) for(let x=ox;x<ox+W&&x<N-1;x++) set(x,y,fill);
  carve(set, rnd, ox, oy, W, H, M);
  const flc=c=>c==='.'||c==='~'||c==='t';
  // ensure start pad
  set(ox+2,oy+2,'.'); set(ox+3,oy+2,'.'); set(ox+2,oy+3,'.'); set(ox+3,oy+3,'.');
  const walk=(x,y)=>M[y]&&flc(M[y][x]);
  const d=new Array(N*N).fill(-1), q=[[ox+2,oy+2]]; d[(oy+2)*N+(ox+2)]=0;
  for(let h=0;h<q.length;h++){ const [x,y]=q[h]; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a,ny=y+b; if(walk(nx,ny)&&d[ny*N+nx]<0){ d[ny*N+nx]=d[y*N+x]+1; q.push([nx,ny]); } } }
  let key=[ox+W-4,oy+H-4], kd=-1, st=[ox+W-6,oy+4], sd=-1;
  for(let y=oy;y<oy+H;y++) for(let x=ox;x<ox+W;x++) if(walk(x,y)&&d[y*N+x]>kd){ kd=d[y*N+x]; key=[x,y]; }
  for(let y=oy;y<oy+H;y++) for(let x=ox;x<ox+W;x++) if(walk(x,y)&&d[y*N+x]>8){ const sc=d[y*N+x]+Math.hypot(x-key[0],y-key[1])*0.4; if(sc>sd&&!(x===key[0]&&y===key[1])){ sd=sc; st=[x,y]; } }
  // platform around slides
  let s2x=st[0]+2, s2y=st[1]; if(!walk(s2x,s2y)){ s2x=st[0]-2; s2y=st[1]; }
  if(!walk(s2x,s2y)){ s2x=st[0]; s2y=st[1]+2; }
  for(let y=Math.min(st[1],s2y)-2;y<=Math.max(st[1],s2y)+2;y++)
    for(let x=Math.min(st[0],s2x)-1;x<=Math.max(st[0],s2x)+1;x++) set(x,y,'.');
  set(key[0],key[1],'.');
  return {M, sx:ox+2.5, sy:oy+2.5, levelKey:{x:key[0]+0.5,y:key[1]+0.5}, slideLeave:{x:st[0]+0.5,y:st[1]+0.5}, slideExplore:{x:s2x+0.5,y:s2y+0.5}, props:[], rnd};
}

function poiGenThalasso(seed){
  const pack=poiGenBase(seed,'~', (set,rnd,ox,oy,W,H)=>{
    // a few dark rock islets
    for(let k=0;k<10;k++){
      const rx=ox+4+Math.floor(rnd()*(W-10)), ry=oy+4+Math.floor(rnd()*(H-10)), rw=1+Math.floor(rnd()*3);
      for(let y=ry;y<ry+rw;y++) for(let x=rx;x<rx+rw;x++) if(rnd()<0.85) set(x,y,'y');
    }
    // starting raft
    for(let y=oy+1;y<=oy+5;y++) for(let x=ox+1;x<=ox+6;x++) set(x,y,'.');
  });
  pack.props=pack.props||[];
  return pack;
}
function poiGenLights(seed){
  return poiGenBase(seed,'y', (set,rnd,ox,oy,W,H)=>{
    let x=ox+2, y=oy+Math.floor(H/2); set(x,y,'.');
    for(let i=0;i<520;i++){
      const dirs=[[1,0],[-1,0],[0,1],[0,-1]]; const [a,b]=dirs[Math.floor(rnd()*4)];
      x=Math.max(ox+1,Math.min(ox+W-2,x+a)); y=Math.max(oy+1,Math.min(oy+H-2,y+b));
      set(x,y,'.'); if(rnd()<0.08) set(x+(rnd()<0.5?1:0),y,'.');
    }
    for(let yy=oy+2;yy<=oy+Math.floor(H/2);yy++) set(ox+2,yy,'.');   // v37: always connect the start pad to the maze
  });
}
function poiGenFun(seed){
  return poiGenBase(seed,'y', (set,rnd,ox,oy,W,H)=>{
    // party rooms connected by halls
    const rooms=[[ox+2,oy+2,10,8],[ox+16,oy+4,12,10],[ox+6,oy+18,14,10],[ox+24,oy+20,12,10],[ox+20,oy+8,8,8]];
    for(const [rx,ry,rw,rh] of rooms){
      for(let y=ry;y<ry+rh;y++) for(let x=rx;x<rx+rw;x++) set(x,y,'.');
    }
    // corridors
    for(let x=ox+4;x<ox+W-4;x++) set(x,oy+10,'.');
    for(let y=oy+4;y<oy+H-4;y++) set(ox+12,y,'.');
    for(let y=oy+4;y<oy+H-4;y++) set(ox+26,y,'.');
    for(let x=ox+4;x<ox+W-4;x++) set(x,oy+24,'.');
  });
}
function poiGenPipe(seed){
  return poiGenBase(seed,'y', (set,rnd,ox,oy,W,H)=>{
    let x=ox+2, y=oy+2; set(x,y,'.');
    for(let i=0;i<680;i++){
      const dirs=[[1,0],[-1,0],[0,1],[0,-1]]; const [a,b]=dirs[Math.floor(rnd()* (rnd()<0.7?2:4))];
      // prefer long straight runs
      x=Math.max(ox+1,Math.min(ox+W-2,x+a)); y=Math.max(oy+1,Math.min(oy+H-2,y+b));
      set(x,y,'.');
    }
  });
}

{ const _gen=brGenZone;
  brGenZone=function(id, seed){
    if(id==='thalasso') return poiGenThalasso(seed);
    if(id==='lights') return poiGenLights(seed);
    if(id==='fun') return poiGenFun(seed);
    if(id==='pipe') return poiGenPipe(seed);
    return _gen(id, seed);
  };
}

// ---------- kick back to the level start, items kept ----------
function poiKick(lines){
  const S=MCS&&MCS.br; if(!S) return;
  S.poiJS=null;
  const sx=(BR&&BR._poiStart&&BR._poiStart.x)||4.5, sy=(BR&&BR._poiStart&&BR._poiStart.y)||4.5;
  S.x=sx; S.y=sy; S.a=0;
  if(S.poi){ if(S.poi.fig) S.poi.fig.mode='lurk'; if(S.poi.lo){ S.poi.lo.stun=0; S.poi.lo.cd=3; } }
  mcSave();
  say(lines||['* You snap back to where you started.','* (Your items are still with you.)']);
}

function poiScream(){
  if(!AC) return;
  try{
    const t=AC.currentTime, out=AC.createGain();
    out.gain.setValueAtTime(0.0001,t); out.gain.exponentialRampToValueAtTime(0.55,t+0.02); out.gain.exponentialRampToValueAtTime(0.0001,t+0.7);
    out.connect(AC.destination);
    const o=AC.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(620,t); o.frequency.exponentialRampToValueAtTime(70,t+0.6); o.connect(out); o.start(t); o.stop(t+0.7);
    const o2=AC.createOscillator(); o2.type='square'; o2.frequency.setValueAtTime(180,t); o2.frequency.exponentialRampToValueAtTime(40,t+0.7); o2.connect(out); o2.start(t); o2.stop(t+0.75);
  }catch(e){}
}

// ---------- per-zone state ----------
function poiReset(id){
  const S=MCS&&MCS.br; if(!S) return;
  BR._poiStart={x:S.x,y:S.y};
  S.poi={id, t:0, fig:null, lo:null, party:[], pipe:[], echo:null, watch:null, door:null, caller:null, still:null, scare:{cd:20+Math.random()*10, t:0, kind:null}};
  if(id==='thalasso'){
    const [fx,fy]=poiFarFloor(S.x,S.y,c=>c==='~'||c==='.',12);
    S.poi.fig={x:fx,y:fy, mode:'lurk', t:4+Math.random()*6, rise:0, a:0};
  }
  if(id==='lights'){
    const [x,y]=poiFarFloor(S.x,S.y,c=>c==='.',10);
    S.poi.lo={x,y, mode:'wander', stun:0, cd:2, a:0, path:[], js:0};
  }
  if(id==='fun'){
    const spots=[];
    for(let i=0;i<4;i++){ const [x,y]=poiFarFloor(S.x+i,S.y+i,c=>c==='.',4+i*2); spots.push({x,y,a:0,f:i, talk:0, follow:0, v:i%4}); }
    S.poi.party=spots;
  }
  if(id==='pipe'){
    S.poi.pipe=[];
    for(let i=0;i<6;i++){ const [x,y]=poiFarFloor(S.x,S.y,c=>c==='.',5+i); S.poi.pipe.push({x,y,k:i%2?'valve':'steam'}); }
  }
  // entities (never in Level Fun)
  if(id!=='fun'){
    if(id==='home'||id==='pipe'||id==='office'||!id) S.poi.echo={buf:[], t:0, sil:null, silT:0};
    if(id==='lights'||id==='red'||id==='home'||id==='garage') S.poi.watch={stage:0, edge:0, vis:0, cd:6+Math.random()*8, x:0, y:0};
    if(id==='office'||id==='garage'||id==='pipe'||id==='home') S.poi.door={cd:10+Math.random()*10, on:0, x:0, y:0, used:0};
    if(id==='fields'||id==='home'||id==='thalasso') S.poi.caller={cd:12+Math.random()*10, t:0, x:0, y:0};
    if(id==='pipe'||id==='lights'||id==='garage'||id==='home') S.poi.still={x:0,y:0, dist:14, stare:0, cd:8, born:0};
  }
}

{ const _ez=brEnterZone;
  brEnterZone=function(id){
    const r=_ez(id);
    if(MCS&&MCS.br){ poiReset(id); MCS.visited=MCS.visited||{}; MCS.visited.br=1; MCS.visited.zones=MCS.visited.zones||{}; MCS.visited.zones[id]=1; }
    return r;
  };
}

// ---------- THALASSOPHOBIA figure ----------
function poiFigTick(dt){
  const S=MCS.br, F=S.poi&&S.poi.fig; if(!F) return;
  F.t-=dt;
  const dx=S.x-F.x, dy=S.y-F.y, d=Math.hypot(dx,dy);
  if(F.mode==='lurk'){
    // slowly pass under the player
    F.x+=Math.cos(F.a||0)*0.55*dt; F.y+=Math.sin(F.a||0)*0.55*dt;
    if(F.t<=0){ F.mode='rise'; F.t=2.2; F.rise=0; poiLowRumble(); }
    if(d>22){ F.a=Math.atan2(dy,dx); }
  } else if(F.mode==='rise'){
    F.rise=Math.min(1,F.rise+dt/2.0);
    if(F.t<=0){ F.mode='linger'; F.t=2.4; }
    if(d<2.3 && F.rise>0.55) poiFigSwipe();
  } else if(F.mode==='linger'){
    F.rise=1;
    if(d<2.4) poiFigSwipe();
    if(F.t<=0){ F.mode='sink'; F.t=2.0; }
  } else if(F.mode==='sink'){
    F.rise=Math.max(0,F.rise-dt/1.8);
    if(F.t<=0){ F.mode='lurk'; F.t=8+Math.random()*8; F.a=Math.random()*6.28; const p=poiFarFloor(S.x,S.y,c=>c==='~'||c==='.',10); F.x=p[0]; F.y=p[1]; }
  } else if(F.mode==='swipe'){
    F.t-=0; if(F.t<=0){ /* kick already fired */ }
  }
}
function poiFigSwipe(){
  const S=MCS.br, F=S.poi&&S.poi.fig; if(!F||F.mode==='swipe') return;
  F.mode='swipe'; F.t=1.2; F.rise=1;
  poiScream();
  S.poiJS={kind:'figure', t:0, dur:1.35};
}
function poiLowRumble(){
  if(!AC) return;
  try{ const t=AC.currentTime, o=AC.createOscillator(), g1=AC.createGain();
    o.type='sine'; o.frequency.setValueAtTime(38,t); o.frequency.linearRampToValueAtTime(28,t+1.2);
    g1.gain.setValueAtTime(0.0001,t); g1.gain.linearRampToValueAtTime(0.12,t+0.3); g1.gain.exponentialRampToValueAtTime(0.0001,t+1.4);
    o.connect(g1); g1.connect(AC.destination); o.start(t); o.stop(t+1.45);
  }catch(e){}
}
function poiFigDraw(){
  const S=MCS.br, F=S.poi&&S.poi.fig; if(!F) return;
  const fr=poiFrames('th_figure',128,128); if(!fr) return;
  let i=0;
  if(F.mode==='swipe') i=3;
  else if(F.mode==='lurk') i=0;
  else if(F.rise<0.45) i=1;
  else i=2;
  const hh=F.mode==='lurk'?0.35+0.15*Math.sin((S.t||0)*0.8): 0.7+1.6*(F.rise||0);
  brBlitFrame(fr[i], F.x, F.y, hh, false, false);
}

// ---------- LIGHTS OUT ----------
function poiInBeam(x,y){
  const S=MCS.br, dx=x-S.x, dy=y-S.y, d=Math.hypot(dx,dy); if(d<0.2) return true;
  const fx=Math.cos(S.a), fy=Math.sin(S.a), dot=(dx*fx+dy*fy)/d;
  return d<9 && dot>0.55 && brLOS(S.x,S.y,x,y);
}
function poiLoTick(dt){
  const S=MCS.br, M=S.poi&&S.poi.lo; if(!M) return;
  if(M.js>0){ M.js+=dt; if(M.js>1.25){ M.js=0; poiKick(['* The dark swallows you.','* You are back at the start. (Your items are still with you.)']); } return; }
  if(M.stun>0){ M.stun-=dt; M.mode='stun'; return; }
  const d=Math.hypot(M.x-S.x,M.y-S.y);
  if(d<0.72){ M.js=0.001; poiScream(); S.poiJS={kind:'lights',t:0,dur:1.25}; return; }
  const lit=poiInBeam(M.x,M.y);
  if(lit){ M.mode='freeze'; M.path=[]; return; }
  M.mode='chase';
  const sp=1.55;
  if(!M.path||!M.path.length) M.path=brPath(M.x,M.y,S.x,S.y,c=>c==='.'||c==='~'||c==='t');
  if(M.path&&M.path.length){
    const p=M.path[0], l=Math.hypot(p[0]-M.x,p[1]-M.y);
    if(l<0.18) M.path.shift();
    else { const k=Math.min(l,sp*dt); M.x+=(p[0]-M.x)/l*k; M.y+=(p[1]-M.y)/l*k; M.a=Math.atan2(p[1]-M.y,p[0]-M.x); }
  }
}
function poiLoFire(){
  const S=MCS&&MCS.br, M=S&&S.poi&&S.poi.lo; if(!M||M.js>0) return false;
  if(!poiInBeam(M.x,M.y) && Math.hypot(M.x-S.x,M.y-S.y)>1.2) return false;
  M.stun=2.1; M.mode='stun'; M.path=[];
  if(typeof brCrawlerGunSnd==='function') brCrawlerGunSnd();
  mcToast('* The shot STUNS the thing in the dark!',1.6);
  return true;
}
function poiLoDraw(){
  const S=MCS.br, M=S.poi&&S.poi.lo; if(!M||M.js>0) return;
  const fr=poiFrames('lo_monster',128,128); if(!fr) return;
  const i=M.mode==='stun'?2:M.mode==='chase'?1:0;
  brBlitFrame(fr[i], M.x, M.y, 1.05, false, M.stun>0);
}

{ const _fire=typeof brCrawlerFire==='function'?brCrawlerFire:null;
  brCrawlerFire=function(){
    const z=typeof brZoneId==='function'?brZoneId():'home';
    if(z==='lights') return poiLoFire();
    if(z!=='home') return false;
    return _fire?_fire():false;
  };
}

// ---------- LEVEL FUN ----------
function poiPartyTick(dt){
  const S=MCS.br, list=S.poi&&S.poi.party; if(!list) return;
  for(const p of list){
    p.f+=(dt*2);
    if(p.follow>0){ p.follow-=dt; const dx=S.x-p.x, dy=S.y-p.y, d=Math.hypot(dx,dy);
      if(d>1.2){ p.x+=dx/d*0.7*dt; p.y+=dy/d*0.7*dt; } }
    else if(Math.random()<0.006){ p.a=Math.random()*6.28; }
    else { const nx=p.x+Math.cos(p.a)*0.35*dt, ny=p.y+Math.sin(p.a)*0.35*dt;
      if(brFloor(brCell(nx,ny))) { p.x=nx; p.y=ny; } else p.a+=1.2; }
    const d=Math.hypot(p.x-S.x,p.y-S.y);
    if(d<3.2) p.follow=2.5;
  }
}
function poiPartyUse(){
  const S=MCS&&MCS.br, list=S&&S.poi&&S.poi.party; if(!list) return false;
  let best=null,bd=1.2;
  for(const p of list){ const d=Math.hypot(p.x-S.x,p.y-S.y); if(d<bd){ bd=d; best=p; } }
  if(!best) return false;
  const lines=[
    ['* PARTYGOER: Come have a slice! The cake is for you.'],
    ['* PARTYGOER: We are so glad you came to the party.'],
    ['* PARTYGOER: One of us... just kidding. Want a balloon?'],
    ['* PARTYGOER: The music never ends in here. Isn\'t that nice?']
  ];
  say(lines[Math.floor(Math.random()*lines.length)]);
  return true;
}
function poiPartyDraw(){
  const S=MCS.br, list=S.poi&&S.poi.party; if(!list) return;
  const fr=poiFrames('partygoer',64,64); if(!fr) return;
  for(const p of list){
    const i=(Math.floor(p.f)%2)+((p.follow>0)?2:0);
    brBlitFrame(fr[i%fr.length], p.x, p.y, 0.9, false, false);
  }
}

{ const _use=typeof brPoolUse==='function'?brPoolUse:null;
  brPoolUse=function(){
    if(poiFun()&&poiPartyUse()) return true;
    return _use?_use():false;
  };
}

function poiFunMusic(dt){
  if(!AC||!poiFun()||dialog) return;
  const S=MCS.br; S.poi=S.poi||{};
  if(S.poi._mus) return;
  try{
    const t=AC.currentTime, g1=AC.createGain(); g1.gain.value=0.04; g1.connect(AC.destination);
    const notes=[392,494,587,698];
    const nodes=[];
    notes.forEach((f,i)=>{ const o=AC.createOscillator(); o.type='triangle'; o.frequency.value=f;
      const gg=AC.createGain(); gg.gain.value=0.2; o.connect(gg); gg.connect(g1); o.start(t+i*0.05); nodes.push(o); });
    S.poi._mus={g:g1, nodes, on:1};
  }catch(e){}
}
function poiFunMusicStop(){
  const S=MCS&&MCS.br, m=S&&S.poi&&S.poi._mus; if(!m) return;
  try{ m.nodes.forEach(n=>{ try{n.stop();}catch(e){} }); m.g.disconnect(); }catch(e){}
  S.poi._mus=null;
}

// ---------- PIPE props ----------
function poiPipeDraw(){
  const S=MCS.br, list=S.poi&&S.poi.pipe; if(!list) return;
  const fr=poiFrames('pipe_props',32,32); if(!fr) return;
  for(const p of list) brBlitFrame(fr[p.k==='valve'?0:1], p.x, p.y, 0.35, false, false);
}

// ---------- ENTITIES ----------
// ---------- unsettling audio + short appearance scares ----------
function poiNoiseBurst(dur, vol, freq, freq2){
  if(!AC) return;
  try{
    const n=Math.max(1,Math.floor(AC.sampleRate*dur)), buf=AC.createBuffer(1,n,AC.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<n;i++) d[i]=(Math.random()*2-1);
    const src=AC.createBufferSource(); src.buffer=buf;
    const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.setValueAtTime(freq||700, AC.currentTime);
    if(freq2) f.frequency.exponentialRampToValueAtTime(Math.max(40,freq2), AC.currentTime+dur);
    const g1=AC.createGain();
    g1.gain.setValueAtTime(0.0001,AC.currentTime);
    g1.gain.exponentialRampToValueAtTime(vol||0.08,AC.currentTime+0.02);
    g1.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+dur);
    src.connect(f); f.connect(g1); g1.connect(AC.destination); src.start(); src.stop(AC.currentTime+dur+0.02);
  }catch(e){}
}
function poiTone(type,f0,f1,dur,vol){
  if(!AC) return;
  try{
    const t=AC.currentTime, o=AC.createOscillator(), g1=AC.createGain();
    o.type=type||'sine'; o.frequency.setValueAtTime(f0,t);
    if(f1) o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g1.gain.setValueAtTime(0.0001,t); g1.gain.exponentialRampToValueAtTime(vol||0.06,t+0.02); g1.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g1); g1.connect(AC.destination); o.start(t); o.stop(t+dur+0.02);
  }catch(e){}
}
function poiWetStep(){
  poiTone('sine',110,70,0.16,0.05);
  poiTone('triangle',200,90,0.12,0.03);
  poiNoiseBurst(0.1,0.03,400,180);
}
function poiRing(){
  poiTone('sine',1860,1320,0.85,0.045);
  poiTone('sine',420,280,0.5,0.03);
  poiNoiseBurst(0.2,0.04,2000,900);
}
function poiCreak(){
  poiTone('sawtooth',220,70,0.55,0.07);
  poiNoiseBurst(0.25,0.04,300,80);
  poiTone('square',90,70,0.09,0.045);
}
function poiInhale(){
  poiNoiseBurst(0.55,0.07,900,180);
  poiTone('sine',70,40,0.6,0.06);
}
function poiAppearSting(kind){
  if(kind==='watch'||kind==='watchlunge'){ poiRing(); poiTone('sawtooth',520,90,0.35,0.12); }
  else if(kind==='door'||kind==='doorpeek'){ poiCreak(); poiTone('sawtooth',400,80,0.3,0.1); }
  else if(kind==='caller'){ poiNoiseBurst(0.4,0.06,600,120); poiTone('sine',160,70,0.5,0.05); }
  else if(kind==='still'){ poiInhale(); poiTone('sawtooth',300,60,0.35,0.1); }
  else { poiWetStep(); poiTone('sawtooth',360,80,0.28,0.1); poiNoiseBurst(0.18,0.05,800,200); }
}
function poiEntAppear(kind){
  const S=MCS&&MCS.br; if(!S||!S.poi||poiFun()||poiSkipScare()) return;
  if(S.poiJS) return;
  if(S.poi.scare&&S.poi.scare.t>0) return;
  if(S.poi.entJS && S.poi.entJS.t < (S.poi.entJS.dur||0.55)*0.6) return;
  S.poi.entJS={kind,t:0,dur: (kind==='watchlunge'||kind==='doorpeek')?0.7:0.55};
  poiAppearSting(kind);
}
function poiEntJSTick(dt){
  const S=MCS&&MCS.br; if(!S||!S.poi||!S.poi.entJS) return;
  S.poi.entJS.t+=dt;
  if(S.poi.entJS.t>=(S.poi.entJS.dur||0.55)) S.poi.entJS=null;
}
function poiEntJSDraw(){
  const S=MCS&&MCS.br, js=S&&S.poi&&S.poi.entJS; if(!js) return;
  const k=js.kind;
  g.fillStyle='rgba(0,0,0,0.82)'; g.fillRect(0,0,VW,VH);
  const sh=(Math.random()-0.5)*10;
  let im,fw=64,fh=64,fr=0;
  if(k==='echo'){ im=IMG.ent_echo; fr=3; }
  else if(k==='watch'||k==='watchlunge'){ im=IMG.ent_watcher; fr=k==='watchlunge'?2:1; }
  else if(k==='door'||k==='doorpeek'){ im=IMG.ent_door; fr=3; }
  else if(k==='caller'){ im=IMG.ent_caller; fr=2; }
  else { im=IMG.ent_still; fh=128; fr=2; }
  if(!im) return;
  const sc=(k==='watchlunge'||k==='doorpeek')?4.2:3.2;
  const w=fw*sc, h=fh*sc;
  g.imageSmoothingEnabled=false;
  if(Math.random()<0.16) {
    for(let i=0;i<18;i++){ g.fillStyle=Math.random()<0.5?'#ccc':'#111'; g.fillRect(Math.random()*VW,Math.random()*VH,2+Math.random()*6,1); }
    return;
  }
  g.drawImage(im, fr*fw, 0, fw, fh, VW/2-w/2+sh, VH/2-h/2, w, h);
  for(let n=0;n<5;n++){
    const sy=Math.random()*fh, shh=3+Math.random()*6, dx=(Math.random()-0.5)*28;
    g.drawImage(im, fr*fw, sy, fw, shh, VW/2-w/2+dx+sh, VH/2-h/2+(sy/fh)*h, w, (shh/fh)*h);
  }
  for(let i=0;i<20;i++){ g.fillStyle=Math.random()<0.5?'#ccc':'#111'; g.fillRect(Math.random()*VW,Math.random()*VH,2+Math.random()*6,1); }
}
function poiFlickerSkip(){ if(MCS&&MCS.br&&MCS.br._poiShot) return false; return Math.random()<0.16; }
function poiFrameAt(n, speed){ return Math.floor((typeof T==='number'?T:0)*(speed||6))%n; }

function poiEchoTick(dt){
  const S=MCS.br, E=S.poi&&S.poi.echo; if(!E||poiFun()) return;
  E.buf=E.buf||[]; E.buf.push({x:S.x,y:S.y,t:S.t, step:!!(held&&(held.up||held.down||held.left||held.right))});
  while(E.buf.length && S.t-E.buf[0].t>1.15) E.buf.shift();
  const old=E.buf.find(b=>Math.abs((S.t-b.t)-1.0)<0.05);
  if(old&&old.step){
    try{ if(AC){ const t=AC.currentTime, o=AC.createOscillator(), g1=AC.createGain(); o.type='sine'; o.frequency.value=84; g1.gain.setValueAtTime(0.04,t); g1.gain.exponentialRampToValueAtTime(0.0001,t+0.14); o.connect(g1); g1.connect((typeof BRAU!=='undefined'&&BRAU&&BRAU.dry)||AC.destination); o.start(t); o.stop(t+0.16);} }catch(e){}
    if(Math.random()<0.4) poiWetStep();
  }
  E.silT=(E.silT||0)-dt;
  E.cd=(E.cd==null?4+Math.random()*5:E.cd)-dt;
  if(E.silT<=0) E.sil=null;
  if(!E.sil && E.cd<=0){
    const behind=Math.random()<0.5;
    if(behind){ E.sil={x:S.x-Math.cos(S.a)*1.8, y:S.y-Math.sin(S.a)*1.8}; }
    else { const b=E.buf[0]; E.sil={x:b?b.x:S.x-2, y:b?b.y:S.y}; }
    if(typeof brFloor==='function' && !brFloor(brCell(E.sil.x,E.sil.y))){ const p=poiFarFloor(S.x,S.y,c=>brFloor(c),2); E.sil={x:p[0],y:p[1]}; }
    E.silT=2.8; E.cd=7+Math.random()*8; poiEntAppear('echo');
  }
  if(E.sil){
    const dx=S.x-E.sil.x, dy=S.y-E.sil.y, d=Math.hypot(dx,dy);
    if(d>0.85){ E.sil.x+=dx/d*0.7*dt; E.sil.y+=dy/d*0.7*dt; }
  }
}
function poiEchoDraw(){
  const E=MCS.br.poi&&MCS.br.poi.echo; if(!E||!E.sil) return;
  const fr=poiFrames('ent_echo',64,64); if(!fr) return;
  if(poiFlickerSkip()) return;
  const i=poiFrameAt(4,7);
  brBlitFrame(fr[i]||fr[0], E.sil.x, E.sil.y, 1.05, false, false);
}

function poiWatchTick(dt){
  const S=MCS.br, W=S.poi&&S.poi.watch; if(!W||poiFun()) return;
  W.cd-=dt;
  if(W.vis>0){
    W.vis-=dt;
    if(Math.abs((S.a-(W.a0||0)+Math.PI)%(Math.PI*2)-Math.PI)>0.7){ W.vis=0; W.stage=(W.stage||0)+1; W.cd=4+Math.random()*5; }
    if(W.vis<=0){ W.stage=(W.stage||0)+1; W.cd=4+Math.random()*5; }
  } else if(W.cd<=0){
    W.stage=W.stage||0;
    W.vis=2.8; W.edge=Math.floor(Math.random()*4); W.a0=S.a; W.cd=99;
    if(W.stage>=3) poiEntAppear('watchlunge');
    else poiEntAppear('watch');
  }
}
function poiWatchOverlay(){
  const W=MCS.br&&MCS.br.poi&&MCS.br.poi.watch; if(!W||!(W.vis>0)) return;
  const im=IMG.ent_watcher; if(!im) return;
  if(poiFlickerSkip()) return;
  const close=Math.min(3,W.stage||0);
  const sc=0.85+close*0.55, w=64*sc, h=64*sc;
  let x=0,y=VH/2-h/2;
  if(W.edge===0){ x=-8+close*10; }
  else if(W.edge===1){ x=VW-w+8-close*10; }
  else if(W.edge===2){ x=VW/2-w/2; y=-6+close*12; }
  else { x=VW/2-w/2; y=VH-h+6-close*12; }
  const fr=Math.min(3, close>=3?2:close);
  const flickFr=(MCS.br._poiShot?fr:(Math.random()<0.2?3:fr));
  g.imageSmoothingEnabled=false;
  g.globalAlpha=MCS.br._poiShot?0.95:(0.72+0.25*Math.random());
  if(!MCS.br._poiShot && Math.random()<0.35){
    g.globalCompositeOperation='screen';
    g.drawImage(im,flickFr*64,0,64,64,x-2,y,w,h);
    g.drawImage(im,flickFr*64,0,64,64,x+2,y,w,h);
    g.globalCompositeOperation='source-over';
  }
  g.drawImage(im,flickFr*64,0,64,64,x,y,w,h);
  g.globalAlpha=1; g.globalCompositeOperation='source-over';
}

function poiDoorTick(dt){
  const S=MCS.br, D=S.poi&&S.poi.door; if(!D||poiFun()){
    if(S&&S.poi&&S.poi.doorPeek){ S.poi.doorPeek.t=(S.poi.doorPeek.t||0)+dt; if(S.poi.doorPeek.t>2.2) S.poi.doorPeek=null; }
    return;
  }
  D.cd-=dt;
  if(!D.on && D.cd<=0){
    const fx=Math.cos(S.a), fy=Math.sin(S.a);
    for(let s=2;s<7;s+=0.5){
      const x=S.x+fx*s, y=S.y+fy*s, c=brCell(x,y);
      if(!brFloor(c)){ D.on=1; D.x=Math.floor(x)+0.5; D.y=Math.floor(y)+0.5; D.used=0; D.lean=0; D._lunged=0; D.cd=14+Math.random()*10; poiEntAppear('door'); break; }
    }
    if(!D.on) D.cd=5;
  }
  if(D.on){
    D.lean=Math.min(3,(D.lean||0)+dt*0.7);
    if(Math.hypot(D.x-S.x,D.y-S.y)>16){ D.on=0; }
    else if(D.lean>=2.6 && Math.hypot(D.x-S.x,D.y-S.y)<2.2 && !D._lunged){
      D._lunged=1; poiEntAppear('door');
    }
  }
  if(S.poi.doorPeek){
    S.poi.doorPeek.t=(S.poi.doorPeek.t||0)+dt;
    if(S.poi.doorPeek.t>2.2) S.poi.doorPeek=null;
  }
}
function poiDoorUse(){
  const S=MCS&&MCS.br, D=S&&S.poi&&S.poi.door; if(!D||!D.on||D.used) return false;
  if(Math.hypot(D.x-S.x,D.y-S.y)>1.3) return false;
  D.used=1; D.on=0; D.cd=18;
  S.poi.doorPeek={t:0, dur:2.2};
  poiEntAppear('doorpeek');
  say(['* A door that was not here a moment ago.','* Through it: this same hall. Something is standing behind you.']);
  return true;
}
function poiDoorDraw(){
  const D=MCS.br.poi&&MCS.br.poi.door; if(!D||!D.on) return;
  const fr=poiFrames('ent_door',64,64); if(!fr) return;
  if(poiFlickerSkip()) return;
  const i=Math.max(0, Math.min(3, Math.floor(D.lean||0)));
  brBlitFrame(fr[((!MCS.br._poiShot)&&Math.random()<0.15)?3:i]||fr[0], D.x, D.y, 1.05, false, false);
}
function poiDoorPeekDraw(){
  const S=MCS&&MCS.br, P=S&&S.poi&&S.poi.doorPeek; if(!P) return;
  g.fillStyle='rgba(0,0,0,0.7)'; g.fillRect(0,0,VW,VH);
  txt('the same hall',200,28,'#888',10,'center');
  const im=IMG.ent_still; if(!im) return;
  const u=P.t||0, sc=2.1+Math.min(1,u)*0.8;
  const sh=(Math.random()-0.5)*8;
  g.imageSmoothingEnabled=false;
  if(Math.random()>=0.12 || (S&&S._poiShot)){
    g.drawImage(im, 128, 0, 64, 128, VW/2-32*sc+sh, 20, 64*sc, 128*sc);
  }
  for(let n=0;n<4;n++){
    const sy=Math.random()*128, shh=6, dx=(Math.random()-0.5)*20;
    g.drawImage(im,128,sy,64,shh, VW/2-32*sc+dx+sh, 20+(sy/128)*128*sc, 64*sc, (shh/128)*128*sc);
  }
}

function poiCallerTick(dt){
  const S=MCS.br, C=S.poi&&S.poi.caller; if(!C||poiFun()) return;
  C.cd-=dt;
  if(C.cd<=0){
    C.cd=14+Math.random()*12; C.t=4.2; C._near=0;
    const [x,y]=poiFarFloor(S.x,S.y,c=>brFloor(c),6); C.x=x; C.y=y;
    poiCallSpeak();
    poiEntAppear('caller');
  }
  if(C.t>0){
    C.t-=dt;
    const dx=S.x-C.x, dy=S.y-C.y, d=Math.hypot(dx,dy);
    if(d>0.9){ C.x+=dx/d*0.75*dt; C.y+=dy/d*0.75*dt; }
    if(d<2.0 && !C._near){ C._near=1; poiEntAppear('caller'); }
  }
}
function poiCallSpeak(){
  const name='FILE '+(((typeof MCSLOT==='number'?MCSLOT:0)+1));
  const line=name+'... come back...';
  try{ if(window.speechSynthesis){ const u=new SpeechSynthesisUtterance(line); u.rate=0.42; u.pitch=0.2; u.volume=0.6; speechSynthesis.speak(u); } }catch(e){}
  if(!AC) return;
  try{
    const t=AC.currentTime;
    const o=AC.createOscillator(), g1=AC.createGain();
    o.type='sine'; o.frequency.setValueAtTime(130,t); o.frequency.linearRampToValueAtTime(70,t+1.8);
    g1.gain.setValueAtTime(0.0001,t); g1.gain.linearRampToValueAtTime(0.06,t+0.2); g1.gain.exponentialRampToValueAtTime(0.0001,t+2.0);
    o.connect(g1); g1.connect(AC.destination); o.start(t); o.stop(t+2.1);
    const o2=AC.createOscillator(), g2=AC.createGain();
    o2.type='sine'; o2.frequency.setValueAtTime(136,t); o2.frequency.linearRampToValueAtTime(66,t+1.8);
    g2.gain.setValueAtTime(0.0001,t); g2.gain.linearRampToValueAtTime(0.04,t+0.3); g2.gain.exponentialRampToValueAtTime(0.0001,t+2.0);
    o2.connect(g2); g2.connect(AC.destination); o2.start(t); o2.stop(t+2.1);
  }catch(e){}
  poiNoiseBurst(0.8,0.05,500,140);
}
function poiCallerDraw(){
  const C=MCS.br.poi&&MCS.br.poi.caller; if(!C||!(C.t>0)) return;
  const fr=poiFrames('ent_caller',64,64); if(!fr) return;
  if(poiFlickerSkip()) return;
  const i=poiFrameAt(4,6);
  const d=Math.hypot((MCS.br.x||0)-C.x,(MCS.br.y||0)-C.y);
  const hh=0.7+Math.max(0, 3.5-d)*0.18;
  brBlitFrame(fr[i]||fr[0], C.x, C.y, hh, false, false);
}

function poiStillTick(dt){
  const S=MCS.br, T=S.poi&&S.poi.still; if(!T||poiFun()) return;
  if(!T.born){ const p=poiFarFloor(S.x,S.y,c=>brFloor(c),12); T.x=p[0]; T.y=p[1]; T.born=1; T.dist=12; T.hop=3.5+Math.random()*2; poiEntAppear('still'); poiInhale(); }
  const hopCloser=()=>{
    T.dist=Math.max(1.2, T.dist-2.4);
    const a=Math.atan2(S.y-T.y,S.x-T.x); T.x=S.x-Math.cos(a)*T.dist; T.y=S.y-Math.sin(a)*T.dist;
    if(!brFloor(brCell(T.x,T.y))){ const p=poiFarFloor(S.x,S.y,c=>brFloor(c),T.dist); T.x=p[0]; T.y=p[1]; }
    poiInhale();
    if(T.dist<5 && !T._near){ T._near=1; poiEntAppear('still'); }
  };
  const ft=(S.t||0)%11; const flick=(ft>7.0&&ft<7.25);
  if(flick && !T.flipped){ T.flipped=1; hopCloser(); }
  if(!flick) T.flipped=0;
  T.hop=(T.hop==null?4:T.hop)-dt;
  if(T.hop<=0){ T.hop=3.2+Math.random()*2.4; hopCloser(); }
  const looking=poiInBeam(T.x,T.y) || (brLOS(S.x,S.y,T.x,T.y)&&((T.x-S.x)*Math.cos(S.a)+(T.y-S.y)*Math.sin(S.a)>0));
  if(looking && T.dist<9){ T.stare+=(dt); if(T.stare>2.0){ T.stare=0; poiScream(); S.poiJS={kind:'still',t:0,dur:1.3}; } }
  else T.stare=Math.max(0,T.stare-dt*0.5);
}
function poiStillDraw(){
  const T=MCS.br.poi&&MCS.br.poi.still; if(!T||!T.born) return;
  const fr=poiFrames('ent_still',64,128); if(!fr) return;
  if(poiFlickerSkip()) return;
  const i=(T.dist<4)?2: poiFrameAt(4,4);
  const hh=Math.min(1.48, 1.12+Math.max(0, (10-T.dist))*0.05);
  brBlitFrame(fr[i]||fr[0], T.x, T.y, hh, false, false);
}

// ---------- ambient jump scares (skip Level Fun) ----------
function poiScareTick(dt){
  const S=MCS.br; if(!S||!S.poi||poiSkipScare()) return;
  const sc=S.poi.scare; if(!sc) return;
  if(S.poiJS){ S.poiJS.t+=dt; if(S.poiJS.t>=(S.poiJS.dur||1.2)){
      const k=S.poiJS.kind; S.poiJS=null;
      if(k==='figure') poiKick(['* The figure pulls you under... then you are back on the raft.','* (Your items are still with you.)']);
      else if(k==='lights') poiKick(['* The dark swallows you.','* You are back at the start. (Your items are still with you.)']);
      else if(k==='still') poiKick(['* You looked too long.','* You are back at the start. (Your items are still with you.)']);
    } return; }
  sc.cd-=dt;
  if(sc.t>0){ sc.t-=dt; if(sc.t<=0){ sc.kind=null; if(sc.after) sc.after=0.5; } return; }
  if(sc.after>0){ sc.after-=dt; return; }
  if(sc.cd<=0){
    sc.cd=18+Math.random()*17;
    const kinds=['quiet','staticface','glitch','blackface','drop','banner'];
    sc.kind=kinds[Math.floor(Math.random()*kinds.length)];
    sc.t=sc.kind==='quiet'?1.4: sc.kind==='banner'?2.2: 1.15;
    sc.face=Math.floor(Math.random()*4);
    if(sc.kind!=='quiet'&&sc.kind!=='banner') poiScareSting();
  }
}
function poiScareSting(){
  if(!AC) return;
  try{
    const t=AC.currentTime, out=AC.createGain();
    out.gain.setValueAtTime(0.0001,t); out.gain.exponentialRampToValueAtTime(0.4,t+0.02); out.gain.exponentialRampToValueAtTime(0.0001,t+0.45);
    out.connect(AC.destination);
    const o=AC.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(500,t); o.frequency.exponentialRampToValueAtTime(90,t+0.4); o.connect(out); o.start(t); o.stop(t+0.45);
  }catch(e){}
}
function poiFace(i,x,y,w,h,glitch){
  const im=IMG.scare_faces; if(!im) return;
  const fw=128,fh=96, sx=(i||0)*fw;
  g.imageSmoothingEnabled=false;
  if(glitch){
    for(let n=0;n<8;n++){ const sy=Math.floor(Math.random()*fh), sh=4+Math.random()*10, dx=(Math.random()-0.5)*18;
      g.drawImage(im,sx,sy,fw,sh, x+dx, y+(sy/fh)*h, w, (sh/fh)*h); }
  } else g.drawImage(im,sx,0,fw,fh,x,y,w,h);
}
function poiScareDraw(){
  const S=MCS&&MCS.br, js=S&&S.poiJS, sc=S&&S.poi&&S.poi.scare;
  if(js){
    g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
    const u=js.t, sh=(u>0.15?12:0)*Math.sin(u*40);
    if(js.kind==='figure'&&IMG.th_figure){ const scx=2.6+u*2.2; g.drawImage(IMG.th_figure,256,0,128,128, VW/2-64*scx+sh, VH/2-64*scx+sh*0.4, 128*scx, 128*scx); }
    else if(js.kind==='lights'&&IMG.lo_monster){ const scx=2.4+u*2; g.drawImage(IMG.lo_monster,384,0,128,128, VW/2-64*scx+sh, VH/2-64*scx, 128*scx, 128*scx); }
    else if(js.kind==='still'&&IMG.ent_still){ const scx=2+u*2.4; g.drawImage(IMG.ent_still,0,0,64,128, VW/2-32*scx+sh, VH/2-64*scx, 64*scx, 128*scx); }
    for(let i=0;i<50;i++){ g.fillStyle=Math.random()<0.5?'#ccc':'#111'; g.fillRect(Math.random()*VW,Math.random()*VH,2+Math.random()*6,1+Math.random()*3); }
    return;
  }
  if(!sc||!(sc.t>0)&&!(sc.after>0)) return;
  if(sc.after>0){ g.globalAlpha=Math.min(0.35,sc.after); poiFace(sc.face, VW/2-80, 40, 160, 120, false); g.globalAlpha=1; return; }
  const t=sc.t, kind=sc.kind;
  if(kind==='quiet'){ if(t<0.4){ g.fillStyle='#000'; g.fillRect(0,0,VW,VH); } return; }
  if(kind==='banner'){
    // canvas-only fake update; never touches the real #upd banner
    const u=2.2-t;
    g.fillStyle='#111'; g.fillRect(30,20,340,70);
    g.strokeStyle='#ffe14a'; g.strokeRect(30.5,20.5,339,69);
    if(u<1.15){ txt('NEW UPDATE!',200,32,'#ffe14a',16,'center'); txt('Tap to reload',200,58,'#eee',10,'center'); }
    else { g.fillStyle='#000'; g.fillRect(30,20,340,70); poiFace(sc.face, 80, 8, 240, 90, true); poiScareStingOnce(sc); }
    return;
  }
  g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
  const sh=10*Math.sin((2-t)*30);
  if(kind==='staticface'||kind==='glitch'||kind==='blackface'||kind==='drop'){
    if(kind==='blackface' && (2.2-t)<0.2){ return; } // lights snap off first
    const y=kind==='drop'? (-80+(2.2-t)*160) : 40;
    poiFace(sc.face, VW/2-90+sh, y, 180, 135, kind==='glitch');
    for(let i=0;i<40;i++){ g.fillStyle=Math.random()<0.5?'#ddd':'#222'; g.fillRect(Math.random()*VW,Math.random()*VH,2+Math.random()*7,1); }
  }
}
function poiScareStingOnce(sc){ if(sc._stung) return; sc._stung=1; poiScareSting(); }

function poiFlashlight(){
  if(brZoneId()!=='lights') return;
  const cx=VW/2, cy=VH;
  g.save();
  g.beginPath(); g.rect(0,0,VW,VH);
  g.moveTo(cx, cy);
  g.lineTo(cx-155, 0); g.lineTo(cx+155, 0);
  g.closePath();
  g.fillStyle='rgba(0,0,0,0.9)'; g.fill('evenodd');
  const grd=g.createRadialGradient(cx,VH*0.62,16,cx,VH*0.5,230); grd.addColorStop(0,'rgba(255,240,180,0.14)'); grd.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grd; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx-155,0); g.lineTo(cx+155,0); g.closePath(); g.fill();
  g.restore();
}

// ---------- world draw (before putImageData) + tick ----------
{ const _props=brDrawPoolProps;
  brDrawPoolProps=function(){
    _props();
    const S=MCS&&MCS.br; if(!S||!S.poi||S.slideAnim) return;
    const z=brZoneId();
    if(z==='thalasso') poiFigDraw();
    if(z==='lights') poiLoDraw();
    if(z==='fun') poiPartyDraw();
    if(z==='pipe') poiPipeDraw();
    poiEchoDraw(); poiDoorDraw(); poiCallerDraw(); poiStillDraw();
  };
}

{ const _bu=brUpdate;
  brUpdate=function(dt){
    const r=_bu(dt);
    const S=MCS&&MCS.br; if(!S||!S.poi||S.slideAnim||dialog||MENU||MCS.cut) return r;
    if(S.poi.id && S.poi.id!==brZoneId()) poiReset(brZoneId());
    const z=brZoneId();
    if(z==='thalasso') poiFigTick(dt);
    if(z==='lights') poiLoTick(dt);
    if(z==='fun'){ poiPartyTick(dt); poiFunMusic(dt); } else poiFunMusicStop();
    poiEchoTick(dt); poiWatchTick(dt); poiDoorTick(dt); poiCallerTick(dt); poiStillTick(dt);
    poiEntJSTick(dt);
    poiScareTick(dt);
    return r;
  };
}

{ const _bd=brDraw;
  brDraw=function(){
    _bd();
    const S=MCS&&MCS.br; if(!S) return;
    poiFlashlight();
    poiWatchOverlay();
    if(typeof poiDoorPeekDraw==='function') poiDoorPeekDraw();
    if(typeof poiEntJSDraw==='function') poiEntJSDraw();
    poiScareDraw();
    if(brZoneId()!=='home') { if(typeof brZoneLabelDraw==='function') brZoneLabelDraw(); }
  };
}

// auto-init entity state if we load mid-zone
{ const _pr=typeof brPoolTick==='function'?brPoolTick:null;
  if(_pr) brPoolTick=function(dt){ const S=MCS&&MCS.br; if(S&&S.zone&&S.zone!=='home'&&(!S.poi||S.poi.id!==S.zone)) poiReset(S.zone); return _pr(dt); };
}

// ---------- scarier Abomination jump scare ----------
const ABOM_SCARE_T=1.55;
{ const _st=labScareSting, _tk=labScareTick, _dr=labScareDraw;
  labScareSting=function(){ /* sting is delayed until the lunge in labScareDraw/Tick */ };
  labScareTick=function(dt){
    const L=MCS&&MCS.lab; if(!L) return;
    if(L.boss||L.fighting||L.hide||dialog||MCS.cut||(LABRT&&LABRT.js)||L.luckShow){
      if(L.scareT>0) L.scareT=Math.max(0,L.scareT-dt); return;
    }
    if(L.scareT>0){
      const dur=ABOM_SCARE_T, u=Math.max(0,dur-L.scareT);
      if(u>=0.5 && !L.scareStung){ L.scareStung=true; poiAbomSting(); }
      L.scareT-=dt;
      if(L.scareT<=0){ L.scareT=0; L.scareBurn=0.55; }
      return;
    }
    if(L.scareBurn>0){ L.scareBurn-=dt; if(L.scareBurn<0) L.scareBurn=0; }
    L.scareCd=(L.scareCd==null?20+Math.random()*8:L.scareCd)-dt;
    if(L.scareCd<=0){
      L.scareCd=18+Math.random()*16;
      if((L.keys&&L.keys.length>0|| (typeof labVisit==='function'&&labVisit()>=1)||(L.doom&&L.doom.intro))&&Math.random()<0.72){
        L.scareT=ABOM_SCARE_T; L.scareStung=false;
      }
    }
  };
  labScareDraw=function(){
    const L=MCS&&MCS.lab;
    if(L&&L.scareBurn>0&&!(L.scareT>0)){
      g.globalAlpha=Math.min(0.4, L.scareBurn*0.8);
      if(IMG.lab_face){ g.drawImage(IMG.lab_face,0,0,128,96, VW/2-90, VH/2-70, 180, 135); }
      g.globalAlpha=1;
      return;
    }
    if(!L||!(L.scareT>0)) return;
    const dur=ABOM_SCARE_T, u=Math.max(0,dur-L.scareT);
    // dead-silent half second, a flicker of the face in the dark
    if(u<0.5){
      g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
      if((u>0.18&&u<0.26)||Math.random()<0.08){
        if(IMG.lab_face){ g.globalAlpha=0.55; g.drawImage(IMG.lab_face,0,0,128,96, VW/2-40, VH/2-30, 80, 60); g.globalAlpha=1; }
      }
      return;
    }
    const lu=Math.min(1,(u-0.5)/0.55), e=lu*lu*(3-2*lu);
    const sh=16+36*e, ox=(Math.random()-0.5)*sh, oy=(Math.random()-0.5)*sh*0.75;
    g.fillStyle='#000'; g.fillRect(0,0,VW,VH);
    if(typeof labStatic==='function') labStatic(0.18+0.28*e);
    g.fillStyle=Math.floor(u*28)%2?'rgba(90,0,0,0.62)':'rgba(20,0,0,0.3)'; g.fillRect(0,0,VW,VH);
    g.save(); g.translate(ox,oy);
    if(IMG.lab_face){
      // lunge + mouth stretching too wide (scale the lower half extra)
      const sc=1.1+e*3.1, w=128*sc, h=96*sc;
      g.imageSmoothingEnabled=false;
      g.drawImage(IMG.lab_face,0,0,128,50, VW/2-w/2, VH/2-h/2+8, w, h*0.52);
      const mh=h*0.52*(1+e*0.9);
      g.drawImage(IMG.lab_face,0,50,128,46, VW/2-w/2-(e*10), VH/2-h/2+8+h*0.50, w+e*20, mh);
      // glitch slices
      for(let n=0;n<6;n++){ const sy=Math.random()*96, shh=4+Math.random()*8, dx=(Math.random()-0.5)*24*e;
        g.drawImage(IMG.lab_face,0,sy,128,shh, VW/2-w/2+dx, VH/2-h/2+8+(sy/96)*h, w, (shh/96)*h); }
    }
    g.restore();
    g.fillStyle=`rgba(120,0,0,${0.1+0.25*Math.random()*e})`; g.fillRect(0,0,VW,VH);
  };
}

function poiAbomSting(){
  if(!AC) return;
  try{
    const t=AC.currentTime, out=AC.createGain();
    out.gain.setValueAtTime(0.0001,t); out.gain.exponentialRampToValueAtTime(0.7,t+0.02); out.gain.exponentialRampToValueAtTime(0.0001,t+1.1);
    out.connect(AC.destination);
    const ws=AC.createWaveShaper(), n=1024, cv=new Float32Array(n); for(let i=0;i<n;i++){ const x=i*2/n-1; cv[i]=Math.tanh(x*40); } ws.curve=cv; ws.connect(out);
    for(const [ty,f0,f1,d] of [['sawtooth',280,50,0.9],['square',900,140,0.5],['sawtooth',1600,380,0.4]]){
      const o=AC.createOscillator(); o.type=ty; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d); o.connect(ws); o.start(t); o.stop(t+d+0.05);
    }
    // low rumble
    const r=AC.createOscillator(), rg=AC.createGain(); r.type='sine'; r.frequency.value=32; rg.gain.setValueAtTime(0.18,t); rg.gain.exponentialRampToValueAtTime(0.0001,t+1.1); r.connect(rg); rg.connect(AC.destination); r.start(t); r.stop(t+1.15);
    if(typeof labStaticSnd==='function') labStaticSnd(0.8);
  }catch(e){}
}

{ const _bs0=brStart;
  brStart=function(){
    poiFunMusicStop();
    const r=_bs0.apply(this,arguments);
    if(MCS&&MCS.br&&!MCS.br.poi) poiReset('home');
    return r;
  };
}
