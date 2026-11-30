// v34: one original signature entity per Backrooms / Keep Exploring level.
// Exclusive to its level, named on first sight, unique art / sound / behaviour.
// No gore. Poolrooms + Grocery + Host are harmless. Partygoers stay friendly.
function sigZone(){ return (typeof brZoneId==='function'?brZoneId():'home')||'home'; }
function sigInPool(){ return typeof brInPoolrooms==='function' && brInPoolrooms(); }

const SIG={
  home:     {id:'crawler',    name:'THE CRAWLER',    asset:'br_crawler',    fw:64,fh:64, hh:0.55, existing:1},
  pool:     {id:'lifeguard',  name:'THE LIFEGUARD',  asset:'sig_lifeguard', fw:64,fh:64, hh:0.95, harmless:1},
  office:   {id:'supervisor', name:'THE SUPERVISOR', asset:'sig_supervisor',fw:64,fh:128,hh:1.35},
  red:      {id:'attendant',  name:'THE ATTENDANT',  asset:'sig_attendant', fw:64,fh:128,hh:1.4},
  garage:   {id:'idle',       name:'THE IDLE',       asset:'sig_idle',      fw:64,fh:64, hh:0.95},
  fields:   {id:'scarecrow',  name:'THE SCARECROW',  asset:'sig_scarecrow', fw:64,fh:128,hh:1.45},
  thalasso: {id:'below',      name:'THE BELOW',      asset:'th_figure',     fw:128,fh:128,hh:1.1, existing:1},
  lights:   {id:'hallface',   name:'THE HALL FACE',  asset:'lo_monster',    fw:128,fh:128,hh:1.15, existing:1},
  fun:      {id:'host',       name:'THE HOST',       asset:'sig_host',      fw:64,fh:64, hh:0.95, harmless:1},
  pipe:     {id:'pressure',   name:'THE PRESSURE',   asset:'sig_pressure',  fw:64,fh:128,hh:1.3},
  grocery:  {id:'clerk',      name:'THE CLERK',      asset:'sig_clerk',     fw:64,fh:64, hh:0.9,  harmless:1}
};

function sigMeta(){
  const z=sigZone();
  if(z==='home'||z==='pool'||!z){
    // home map: crawler in halls, lifeguard only in the Poolrooms
    return sigInPool()?SIG.pool:SIG.home;
  }
  return SIG[z]||null;
}

function sigFrames(meta){
  if(!meta) return null;
  if(typeof poiFrames==='function') return poiFrames(meta.asset, meta.fw, meta.fh);
  return null;
}

function sigSeenSet(name){
  MCS.sigSeen=MCS.sigSeen||{};
  if(MCS.sigSeen[name]) return false;
  MCS.sigSeen[name]=1;
  if(typeof mcSave==='function') mcSave();
  return true;
}
function sigNamecard(meta, line){
  const S=MCS&&MCS.br; if(!S||!meta) return;
  if(S._poiShot||S.noRide) return;
  if(!sigSeenSet(meta.name)) return;
  S.sigCard={name:meta.name, line:line||'', t:2.8};
  sigSting(meta.id);
}
function sigSting(id){
  if(!AC) return;
  try{
    const t=AC.currentTime, g1=AC.createGain();
    g1.gain.setValueAtTime(0.0001,t); g1.gain.exponentialRampToValueAtTime(0.08,t+0.03); g1.gain.exponentialRampToValueAtTime(0.0001,t+0.7);
    g1.connect(AC.destination);
    const o=AC.createOscillator();
    const table={
      lifeguard:[880,660], supervisor:[140,110], attendant:[210,160],
      idle:[70,55], scarecrow:[320,180], host:[523,659],
      pressure:[90,140], clerk:[700,520], below:[40,60], hallface:[50,40], crawler:[90,70]
    };
    const p=table[id]||[120,80];
    o.type=id==='host'?'triangle':'sine';
    o.frequency.setValueAtTime(p[0],t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30,p[1]),t+0.45);
    o.connect(g1); o.start(); o.stop(t+0.75);
  }catch(e){}
}
function sigCue(id, kind){
  if(!AC) return;
  try{
    const t=AC.currentTime, g1=AC.createGain();
    g1.gain.setValueAtTime(0.04,t); g1.gain.exponentialRampToValueAtTime(0.0001,t+0.35);
    g1.connect(AC.destination);
    const o=AC.createOscillator();
    if(kind==='whistle'){ o.type='sine'; o.frequency.setValueAtTime(980,t); o.frequency.linearRampToValueAtTime(760,t+0.25); g1.gain.setValueAtTime(0.03,t); }
    else if(kind==='shoes'){ o.type='square'; o.frequency.value=90; g1.gain.setValueAtTime(0.02,t); }
    else if(kind==='engine'){ o.type='sawtooth'; o.frequency.setValueAtTime(50,t); o.frequency.linearRampToValueAtTime(70,t+0.3); }
    else if(kind==='rustle'){ o.type='triangle'; o.frequency.value=180+Math.random()*40; g1.gain.setValueAtTime(0.025,t); }
    else if(kind==='hiss'){ o.type='sawtooth'; o.frequency.value=240; g1.gain.setValueAtTime(0.03,t); }
    else if(kind==='squeak'){ o.type='sine'; o.frequency.setValueAtTime(820,t); o.frequency.linearRampToValueAtTime(400,t+0.12); g1.gain.setValueAtTime(0.02,t); }
    else if(kind==='hum'){ o.type='sine'; o.frequency.value=140; }
    else { o.type='sine'; o.frequency.value=100; }
    o.connect(g1); o.start(); o.stop(t+0.4);
  }catch(e){}
}

function sigCardTick(dt){
  const S=MCS&&MCS.br, c=S&&S.sigCard; if(!c) return;
  c.t-=dt; if(c.t<=0) S.sigCard=null;
}
function sigCardDraw(){
  const S=MCS&&MCS.br, c=S&&S.sigCard; if(!c||typeof g==='undefined') return;
  const a=Math.max(0, Math.min(1, c.t/0.4, (2.8-c.t)/0.3));
  g.fillStyle='rgba(0,0,0,'+(0.55*a)+')';
  g.fillRect(0, VH*0.36, VW, 52);
  txt(c.name, 200, 200, '#f0e6d8', 16, 'center');
  if(c.line) txt(c.line, 200, 218, '#c8c0b4', 8, 'center');
}

function sigKick(lines){
  if(typeof poiKick==='function') poiKick(lines||['* You black out.','* You are back at the start. (Your items are still with you.)']);
}

function sigFar(px,py,minD, filter){
  minD=minD||10;
  if(typeof poiFarFloor==='function'){
    const walk=c=>c==='.'||c==='~'||c==='t';
    const p=poiFarFloor(px,py,walk,minD);
    if(p && (!filter || filter(p[0],p[1]))) return {x:p[0],y:p[1]};
  }
  return {x:px+6,y:py};
}

function sigWalk(x,y){
  if(typeof brFloor!=='function') return true;
  return brFloor(brCell(x,y));
}
function sigMove(e,tx,ty,spd,dt, rad){
  rad=rad||0.28;
  const a=Math.atan2(ty-e.y, tx-e.x);
  const step=(ang,sp)=>{
    const nx=e.x+Math.cos(ang)*sp*dt, ny=e.y+Math.sin(ang)*sp*dt;
    if(!sigWalk(nx,ny)) return false;
    if(typeof redBlocked==='function' && redIn && redIn() && redBlocked(nx,ny,rad)) return false;
    if(typeof houseIn==='function' && houseIn(nx,ny) && (e.id==='scarecrow'||e.k==='scarecrow')) return false;
    e.x=nx; e.y=ny; return true;
  };
  if(step(a,spd)) return true;
  for(const off of [0.6,-0.6,1.2,-1.2,Math.PI/2,-Math.PI/2]) if(step(a+off,spd*0.9)) return true;
  return false;
}
function sigLookingAt(ex,ey){
  const S=MCS.br; if(!S) return false;
  const a=Math.atan2(ey-S.y, ex-S.x);
  let d=a-S.a; while(d>Math.PI)d-=Math.PI*2; while(d<-Math.PI)d+=Math.PI*2;
  return Math.abs(d)<0.7;
}

function sigReset(){
  const S=MCS&&MCS.br; if(!S) return;
  const meta=sigMeta(); if(!meta){ S.sig=null; return; }
  const z=sigZone();
  if(S.sig && S.sig.zone===z && S.sig.id===meta.id) return;
  const sp={x:S.x,y:S.y};
  let pos;
  if(meta.id==='lifeguard'){
    const ch=BR&&BR._pcreep&&BR._pcreep.chair;
    pos=ch?{x:ch.x,y:ch.y}:sigFar(sp.x,sp.y,8, (x,y)=>typeof brPool==='function'&&brPool(x,y));
  } else if(meta.id==='attendant'){
    const sl=BR&&BR.slideLeave;
    pos=sl?{x:sl.x-2,y:sl.y}:{x:sp.x+20,y:sp.y};
  } else if(meta.id==='clerk'){
    const G=BR&&BR._groc;
    pos=G?{x:G.x1-12,y:(G.aisleY&&G.aisleY[2]||sp.y)}:sigFar(sp.x,sp.y,14);
  } else {
    pos=sigFar(sp.x,sp.y,12);
  }
  S.sig={
    zone:z, id:meta.id, name:meta.name, harmless:!!meta.harmless, existing:!!meta.existing,
    x:pos.x, y:pos.y, t:0, cd:0, mode:'idle', lit:0, bob:0
  };
}

function sigTick(dt){
  const S=MCS&&MCS.br; if(!S||dialog||MENU||MCS.cut||S.slideAnim) return;
  // Poolrooms on the home map must never run hall entities
  if(sigInPool() && S.sig && S.sig.id!=='lifeguard') S.sig=null;
  if(!sigInPool() && sigZone()==='home' && S.sig && S.sig.id==='lifeguard') S.sig=null;
  sigReset();
  sigCardTick(dt);
  const e=S.sig, meta=sigMeta(); if(!e||!meta) return;
  if(e.zone!==sigZone() || e.id!==meta.id){ sigReset(); return; }
  if(S._poiShot||S.noRide) return;
  e.t+=dt; e.bob=(e.bob||0)+dt; e.cd=Math.max(0,(e.cd||0)-dt);

  // Existing unique monsters: only name them when first seen, don't replace their AI
  if(meta.existing){
    if(meta.id==='crawler' && S.cr && S.cr.seen && !MCS.sigSeen[meta.name]){
      sigNamecard(meta, 'Something low and long in the halls.');
    }
    if(meta.id==='below' && S.poi&&S.poi.fig){
      const F=S.poi.fig, d=Math.hypot(F.x-S.x,F.y-S.y);
      if((F.mode==='rise'||F.mode==='linger'||F.rise>0.3) && d<16) sigNamecard(meta, 'It is under you, and then it is not.');
      // beam catch is drawn elsewhere
    }
    if(meta.id==='hallface' && S.poi&&S.poi.lo){
      const M=S.poi.lo, d=Math.hypot(M.x-S.x,M.y-S.y);
      if(d<14) sigNamecard(meta, 'A grey face in the dark.');
    }
    return;
  }

  const d=Math.hypot(e.x-S.x,e.y-S.y);
  if(d<14 && d>0.8 && !MCS.sigSeen[meta.name]){
    const lines={
      lifeguard:'It waves from a chair nobody sits in.',
      supervisor:'It would like a word about your work.',
      attendant:'It is coming down the hall to meet you.',
      idle:'Two lights come on in the dark.',
      scarecrow:'It only moves when you look away.',
      host:'It would like you to have some cake.',
      pressure:'The pipes exhale, and something steps out.',
      clerk:'It restocks a shelf that is already full.'
    };
    sigNamecard(meta, lines[meta.id]||'');
  }

  if(meta.id==='lifeguard') sigTickLifeguard(e,S,dt,d);
  else if(meta.id==='supervisor') sigTickChase(e,S,dt,d,1.15,'shoes', '* The Supervisor ticks a box on its clipboard.','* You are back at the start of the Offices.');
  else if(meta.id==='attendant') sigTickChase(e,S,dt,d,1.25,'shoes', '* Pale hands find your shoulders.','* You are back at the start of the hall.');
  else if(meta.id==='idle') sigTickIdle(e,S,dt,d);
  else if(meta.id==='scarecrow') sigTickScarecrow(e,S,dt,d);
  else if(meta.id==='host') sigTickHost(e,S,dt,d);
  else if(meta.id==='pressure') sigTickPressure(e,S,dt,d);
  else if(meta.id==='clerk') sigTickClerk(e,S,dt,d);
}

function sigTickLifeguard(e,S,dt,d){
  // stay in the water / at the chair; wave when looked at; vanish and reappear if approached
  if(e.cd<=0 && (d<2.4 || (sigLookingAt(e.x,e.y)&&d<7 && Math.random()<0.4*dt))){
    sigCue('lifeguard','whistle');
    const ch=BR&&BR._pcreep&&BR._pcreep.chair;
    const p=sigFar(S.x,S.y,10,(x,y)=>typeof brPool==='function'&&brPool(x,y));
    if(ch && Math.random()<0.5){ e.x=ch.x; e.y=ch.y; }
    else { e.x=p.x; e.y=p.y; }
    e.cd=3+Math.random()*3;
  }
}
function sigTickChase(e,S,dt,d,spd,cue, l1,l2){
  if(d<0.62){ sigKick([l1,l2,'* (Your items are still with you.)']); sigReset(); return; }
  if(e.cd<=0){ sigCue(e.id,cue); e.cd=1.2+Math.random()*0.8; }
  sigMove(e,S.x,S.y,spd,dt);
}
function sigTickIdle(e,S,dt,d){
  if(d<0.62){ sigKick(['* The headlights swallow the dark.','* You are back at the start of the Garage.','* (Your items are still with you.)']); sigReset(); return; }
  if(d<8){
    if(e.mode!=='chase'){ e.mode='chase'; sigCue('idle','engine'); }
    sigMove(e,S.x,S.y,1.55,dt);
  } else {
    e.mode='idle';
  }
}
function sigTickScarecrow(e,S,dt,d){
  const H=BR&&BR._house;
  if(typeof houseIn==='function' && houseIn(e.x,e.y) && H){ e.x=H.dx; e.y=H.dy+2.5; } // never stays inside
  if(typeof houseIn==='function' && houseIn(S.x,S.y)){
    // wait in the yard, never comes inside
    if(H) sigMove(e,H.dx,H.dy+2,0.9,dt);
    return;
  }
  if(d<0.62){ sigKick(['* Straw fingers brush your face.','* You are back at the start of the Fields.','* (Your items are still with you.)']); sigReset(); return; }
  const look=sigLookingAt(e.x,e.y);
  if(look){ e.mode='still'; return; }
  e.mode='hop';
  if(e.cd<=0){ sigCue('scarecrow','rustle'); e.cd=0.55; }
  sigMove(e,S.x,S.y,2.35,dt);
}
function sigTickHost(e,S,dt,d){
  // follow politely, never closer than 2.4, never harms
  const want=4.2;
  if(d<2.2){
    // sidestep away
    const a=Math.atan2(S.y-e.y,S.x-e.x)+Math.PI;
    sigMove(e,e.x+Math.cos(a)*3,e.y+Math.sin(a)*3,1.4,dt);
    if(!e._cake){ e._cake=1; if(typeof mcToast==='function') mcToast('* The Host offers you a piece of cake. You decline.',2.2); }
  } else if(d>want+0.4){
    sigMove(e,S.x,S.y,1.3,dt);
  }
}
function sigTickPressure(e,S,dt,d){
  if(d<0.62){ sigKick(['* Hot steam and rust close around you.','* You are back at the start of the pipes.','* (Your items are still with you.)']); sigReset(); return; }
  e.steam=(e.steam||0)-dt;
  if(e.steam<=0){
    e.mode=(e.mode==='hide')?'chase':'hide';
    e.steam=e.mode==='chase'?1.4:3.2+Math.random()*1.5;
    if(e.mode==='chase') sigCue('pressure','hiss');
  }
  if(e.mode==='chase') sigMove(e,S.x,S.y,1.7,dt);
}
function sigTickClerk(e,S,dt,d){
  // wander aisles, walk away if approached, never harms
  const G=BR&&BR._groc;
  if(d<3.2){
    if(e.cd<=0){ sigCue('clerk','squeak'); e.cd=2; }
    const p=sigFar(S.x,S.y,10);
    sigMove(e,p.x,p.y,1.5,dt);
  } else if(e.cd<=0){
    const ay=(G&&G.aisleY&&G.aisleY[Math.floor(Math.random()*G.aisleY.length)])||e.y;
    e.tx= (G?G.x0+8+Math.random()*40:e.x+4);
    e.ty=ay+0.5;
    e.cd=5;
  }
  if(e.tx) sigMove(e,e.tx,e.ty,0.9,dt);
}

function sigDraw(){
  const S=MCS&&MCS.br, e=S&&S.sig, meta=sigMeta();
  if(!e||!meta||meta.existing) return; // crawler / figure / hall face already draw themselves
  if(e.id!==meta.id) return;
  // isolation
  if(meta.id==='lifeguard' && !sigInPool()) return;
  if(meta.id!=='lifeguard' && sigInPool()) return;
  const fr=sigFrames(meta); if(!fr||!fr.length) return;
  let i=Math.floor((e.bob||0)*6)%fr.length;
  if(meta.id==='idle' && e.mode==='chase') i=Math.min(fr.length-1, 2+(Math.floor((e.bob||0)*8)%2));
  if(meta.id==='scarecrow' && e.mode==='still') i=0;
  if(meta.id==='lifeguard') i=Math.min(fr.length-1, Math.floor((e.t||0)*2)%fr.length);
  // beam: if below is existing, skip here
  let jx=e.x, jy=e.y, flash=false;
  if(Math.sin((e.t||0)*13+e.x*3)*Math.sin((e.t||0)*7)>0.88){ jx+=(Math.random()-0.5)*0.1; jy+=(Math.random()-0.5)*0.1; }
  if(Math.random()<0.015){ flash=true; i=(i+1)%fr.length; }
  if(typeof brBlitFrame==='function') brBlitFrame(fr[i], jx, jy, meta.hh, false, flash);
  else if(typeof brBlitSprite==='function') brBlitSprite(fr[i], jx, jy, meta.hh, true, flash);
}

// When the lighthouse beam catches THE BELOW, flash a brighter afterimage
function sigBelowBeamDraw(){
  if(sigZone()!=='thalasso') return;
  if(typeof lhFigLit!=='function' || !lhFigLit()) return;
  const F=MCS&&MCS.br&&MCS.br.poi&&MCS.br.poi.fig; if(!F) return;
  const fr=typeof poiFrames==='function'?poiFrames('th_figure',128,128):null;
  if(!fr||!fr[0]||typeof brBlitFrame!=='function') return;
  brBlitFrame(fr[Math.min(3,fr.length-1)], F.x, F.y, 1.35, false, true);
}

{ const _bu=typeof brUpdate==='function'?brUpdate:null;
  if(_bu) brUpdate=function(dt){
    const r=_bu(dt);
    sigTick(dt);
    return r;
  };
}
{ const _props=typeof brDrawPoolProps==='function'?brDrawPoolProps:null;
  if(_props) brDrawPoolProps=function(){
    _props();
    sigDraw();
    sigBelowBeamDraw();
  };
}
{ const _bd=typeof brDraw==='function'?brDraw:null;
  if(_bd) brDraw=function(){
    const r=_bd.apply(this,arguments);
    sigCardDraw();
    return r;
  };
}
{ const _ez=typeof brEnterZone==='function'?brEnterZone:null;
  if(_ez) brEnterZone=function(id){
    const r=_ez(id);
    const S=MCS&&MCS.br; if(S) S.sig=null;
    sigReset();
    return r;
  };
}
{ const _bs=typeof brStart==='function'?brStart:null;
  if(_bs) brStart=function(){
    const r=_bs.apply(this,arguments);
    const S=MCS&&MCS.br; if(S) S.sig=null;
    return r;
  };
}
