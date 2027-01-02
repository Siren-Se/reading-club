/* Season 002 only. Foot-anchored walk cycles, scene-specific safe paths, and
   reversible prop actions. Nothing here changes progress or writes user data. */
(function(root){
'use strict';
const paths={
 'rain-street':{linus:[52,89]},
 'office':{linus:[52,83]},
 'station':{linus:[43,72.5],calliope:[64,83]},
 'house':{linus:[49.5,85],arthur:[49,76],calliope:[65,92]},
 'rain-home-inside':{calliope:[79,76]},
 'cottage-interior':{calliope:[73,87]},
 'entrance':{arthur:[66,87],calliope:[58,93]},
 'living':{calliope:[59,95]},
 'study':{arthur:[65,91]},
 'class':{arthur:[56,83]}
};
const sheets={'char-linus':'walk-linus','char-arthur':'walk-arthur','char-calliope':'walk-calliope'};
const mix=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const distance=(a,b)=>Math.hypot(a[0]-b[0],1.35*(a[1]-b[1]));
const depth=(start,end)=>clamp(1+(end-start)*.018,.85,1.12);
// The station plate's painted horizon is at 41.9% of the scene height.
// Scale in proportion to distance from this horizon, rather than treating
// all different scene depths as having the same linear calibration.
const stationDepth=(start,end)=>clamp((end-41.9)/Math.max(1,start-41.9),.78,1.25);
// The painted sea horizon on the Arthur house plate sits at 40.5%.
const houseDepth=(start,end)=>clamp((end-40.5)/Math.max(1,start-40.5),.78,1.25);
const sceneDepth=(scene,start,end)=>scene==='station'?stationDepth(start,end):scene==='house'?houseDepth(start,end):depth(start,end);
const frameAt=(distance,width)=>Math.floor((distance/Math.max(4,width*.48))*8)%8;
const walk=(p)=>({type:'walk',p}), wait=(ms)=>({type:'wait',ms});
// A quiet walk down the pavement, with the previously painted front,
 // three-quarter and profile views acting as the turning keyframes.
const cityTurn=(frames,ms=430)=>({type:'pose',frames,ms});
const cityStand=(frame,ms=2200)=>cityTurn([frame],ms);
const hop=(p,dir)=>({type:'hop',p,dir,ms:580});
const stationGesture=(kind,ms)=>({type:'gesture',kind,ms});
const stationTurn=(frames,ms=420)=>cityTurn(frames,ms);
const welcome=()=>({type:'welcome',ms:1600});
const stationActor=(scene,id)=>scene==='station'&&id==='zoe-wingless';
const quietScene=scene=>scene==='rain-street'||scene==='rain-home-inside';
function plan(scene,id,origin,prop,poses=true){
 // Home: walk to the bed, climb over the rim, wash/rest, then leave.
 // For an unavailable pose atlas the cat simply walks along the floor.
 if(scene==='rain-home-inside'&&id==='calliope')return poses?[
  cityTurn([[0,1],[1,1],[2,1]],430),walk([79,76]),
  hop([89,70.4],1),cityTurn([[2,1],[4,1]],650),cityStand([4,1],1400),
  cityTurn([[4,1],[5,1]],700),cityStand([5,1],7700),
  cityTurn([[5,1],[6,1],[3,1],[2,-1]],1150),
  hop([79,76],-1),walk(origin),cityTurn([[2,-1],[1,1],[0,1]],500)
 ]:[walk([76,81]),wait(800),walk(origin)];
 if(scene==='rain-street'&&id==='linus')return [
  cityTurn([[0,1],[1,1],[2,1]]),walk([52,89]),
  cityTurn([[2,1],[1,1]]),cityStand([1,1],2250),
  cityTurn([[1,1],[0,1],[1,-1],[2,-1]],650),
  walk(origin),cityTurn([[2,-1],[1,-1],[0,1]],500)
 ];
 if(scene==='station'){
  if(id==='zoe-wingless')return [stationGesture('greet',1550),wait(900)];
  if(id==='linus')return poses?[
   stationTurn([[0,1],[1,1],[2,1]]),walk([43,72.5]),
   stationTurn([[2,1],[1,1]]),welcome(),cityStand([1,1],1000),
   stationTurn([[1,1],[0,1],[1,-1],[2,-1]],650),walk(origin),
   stationTurn([[2,-1],[1,-1],[0,1]],460)
  ]:[walk([43,72.5]),welcome(),walk(origin)];
  if(id==='calliope')return poses?[
   stationTurn([[0,1],[1,1],[2,1]]),walk([64,83]),
   stationTurn([[2,1],[3,1]],520),cityStand([3,1],550),
   stationTurn([[3,1],[6,1]],540),cityStand([6,1],2300),
   cityTurn([[6,1],[4,1]],550),cityStand([4,1],1400),
   stationTurn([[4,1],[1,-1],[2,-1]],650),walk(origin),
   stationTurn([[2,-1],[1,1],[0,1]],480)
  ]:[walk([64,83]),wait(1600),walk(origin)];
  if(id==='suitcase'&&prop)return [
   stationTurn([[0,1],[1,1],[2,1]]),walk([40.2,79]),
   stationTurn([[2,1],[1,1],[0,1]]),stationGesture('reach',500),
   {type:'lift',ms:650},wait(350),
   stationTurn([[0,1],[1,-1],[2,-1]]),walk([31,81]),
   stationTurn([[2,-1],[1,-1],[0,1],[1,1],[2,1]],850),walk([40.2,79]),
   stationTurn([[2,1],[1,1],[0,1]]),{type:'lower',ms:650},wait(300),
   stationTurn([[0,1],[1,-1],[2,-1]]),walk(origin),
   stationTurn([[2,-1],[1,-1],[0,1]],480)
  ];
 }
 const dest=paths[scene]?.[id];return dest?[walk(dest),wait(650),walk(origin)]:[];
}
if(typeof module==='object'&&module.exports)module.exports={paths,sheets,plan,depth,stationDepth,houseDepth,sceneDepth,frameAt,distance};
if(!root||!root.document)return;
const d=root.document;
let entries=[],active=null,raf=0,timer=0,enabled=false,epoch=0,lastAuto=0,cityWalked=false,stationMoved=false;
const css=(el,n)=>parseFloat(root.getComputedStyle(el).getPropertyValue(n));
const origin=el=>[css(el,'--hx'),css(el,'--hy')];
function propGroundY(scene,prop){
 const anchor=css(prop,'--anchor-y'),gap=css(prop,'--ground-gap');
 const h=prop.getBoundingClientRect().height/Math.max(1,scene.getBoundingClientRect().height)*100;
 return origin(prop)[1]+h*(1+(Number.isFinite(anchor)?anchor/100:-.5)-(Number.isFinite(gap)?gap/100:0));
}
const point=(scene,id)=>scene.querySelector('[data-hot="'+id+'"].hotpoint');
function position(el,p,w){
 el.style.setProperty('left',p[0]+'%','important');
 el.style.setProperty('top',p[1]+'%','important');
 if(w!=null)el.style.setProperty('width',w+'%','important');
}
function reset(el){if(!el)return;for(const n of ['left','top','width','translate'])el.style.removeProperty(n)}
function resetActive(){
 if(!active)return;
 const e=active.e;e.host.classList.remove('action-walking','action-active','action-posing','action-resting','action-hopping','action-sleeping');e.layer?.style.removeProperty('transform');if(e.pose)e.pose.style.removeProperty('transform');
 reset(e.host);root.MarsiyasMotion?.hold(e.host,false);root.MarsiyasMotion?.gesture?.(e.host,'',0);
 if(active.partner)root.MarsiyasMotion?.gesture?.(active.partner.host,'',0);
 if(active.prop){reset(active.prop);active.prop.classList.remove('action-carried')}
 active=null;
}
function clear(){
 epoch++;cityWalked=false;stationMoved=false;lastAuto=0;if(raf)root.cancelAnimationFrame(raf);raf=0;clearTimeout(timer);resetActive();
 for(const e of entries){e.layer?.remove();e.pose?.remove()}
 entries=[];
}
function schedule(){
 if(!enabled||!entries.some(e=>e.host.isConnected)||d.hidden)return;
 clearTimeout(timer);timer=root.setTimeout(()=>{if(!enabled||active||d.hidden){schedule();return}
  const modal=d.getElementById('overlay');const usable=entries.filter(e=>e.ready&&(paths[e.scene]?.[e.id]||stationActor(e.scene,e.id))&&e.host.isConnected&&visible(e.el));
  if(modal&&!modal.hidden||!usable.length){schedule();return;}
  start(usable[lastAuto++%usable.length],null);}, entries.some(e=>e.scene==='station')?(stationMoved?11500+Math.random()*6500:4200+Math.random()*2200):entries.some(e=>quietScene(e.scene))?(cityWalked?22000+Math.random()*10000:8500+Math.random()*3500):5000+Math.random()*2800);
}
function visible(el){const r=el.getBoundingClientRect();return r.height>0&&r.width>0&&r.bottom>80&&r.top<root.innerHeight-80}
function mount(app,cache){
 clear();const token=epoch;
 for(const el of app.querySelectorAll('[data-live-scene]')){
  const scene=el.dataset.liveScene;
  for(const host of el.querySelectorAll('.hotpoint.actor')){
   const original=host.querySelector('.natural-original'),wrap=host.querySelector('.natural-actor'),id=host.dataset.hot,
   src=cache.get(sheets[original?.dataset.artId]);
   const gestures=stationActor(scene,id);
   if(!wrap||(!gestures&&(!src||!paths[scene]?.[id])))continue;
   const base=origin(host),w=css(host,'--hs');
   if(![...base,w].every(Number.isFinite))continue;
   let layer=null;if(!gestures){layer=d.createElement('span');layer.className='action-walk-art';layer.setAttribute('aria-hidden','true');
   layer.style.backgroundImage='url("'+src+'")';wrap.append(layer);}
   const e={el,scene,host,id,base,w,layer,ready:gestures,pose:null,poseReady:false,poseCount:3};entries.push(e);
   const poseId=(scene==='rain-street'||scene==='station')&&id==='linus'?'motion-linus':(scene==='rain-home-inside'||scene==='station')&&id==='calliope'?'motion-calliope':'';
   if(poseId&&cache.has(poseId)){
    e.poseCount=id==='calliope'?7:3;
    const pose=d.createElement('span');pose.className='action-pose-art';pose.setAttribute('aria-hidden','true');pose.style.backgroundImage='url("'+cache.get(poseId)+'")';pose.style.backgroundSize=(e.poseCount*100)+'% 100%';wrap.append(pose);e.pose=pose;
    const portrait=new Image();portrait.onload=()=>{if(token===epoch&&host.isConnected)e.poseReady=true};portrait.src=cache.get(poseId);
   }
   if(!gestures){const pre=new Image();pre.onload=()=>{if(token===epoch&&host.isConnected)e.ready=true};pre.src=src;}
  }
 }
 schedule()
}
function find(scene,id){return entries.find(e=>e.scene===scene&&e.id===(id==='suitcase'?'linus':id)&&e.ready)}
function label(scene,id){if(!find(scene,id))return '';if(id==='suitcase')return scene==='station'?'Підняти валізу й пройтися':'';if(scene==='station')return {'linus':'Прогулятися пероном','calliope':'Поспостерігати за Калліопою','zoe-wingless':'Привітатися з Зої'}[id]||'';return paths[scene]?.[id]?(scene==='rain-street'?'Пройтися дощовою вулицею':scene==='rain-home-inside'?'Поспостерігати за Калліопою':'Прогулятися'):''}
function start(e,prop){
 if(!enabled||active||!e?.ready||!e.host.isConnected)return false;
 const route=plan(e.scene,prop?'suitcase':e.id,e.base,prop,e.poseReady);
 if(!route.length)return false;
 clearTimeout(timer);if(quietScene(e.scene))cityWalked=true;if(e.scene==='station')stationMoved=true;
 root.MarsiyasMotion?.hold(e.host,e.scene!=='station');
 e.host.classList.add('action-active');
 active={e,route,index:0,from:e.base.slice(),p:e.base.slice(),traveled:0,dir:1,prop,propBase:prop?origin(prop):null,propW:prop?css(prop,'--hs'):0,propFoot:prop?propGroundY(e.el,prop):null,carry:0,partner:e.scene==='station'&&e.id==='linus'?find('station','zoe-wingless'):null,handX:.29,handY:.32,walkFrame:0,start:performance.now(),duration:0};
 raf=root.requestAnimationFrame(tick);return true
}
function play(scene,id){
 const e=find(scene,id);if(!e||!enabled)return false;
 if(active){if(raf)root.cancelAnimationFrame(raf);raf=0;resetActive()}
 const prop=id==='suitcase'?point(e.el,'suitcase'):null;
 if(id==='suitcase'&&!prop)return false;
 return start(e,prop)
}
function carriedPos(a,w){
 const r=a.e.el.getBoundingClientRect(),h=a.e.host.getBoundingClientRect().height/r.height*100;
 // Carry the case at hand height; the case remains upright and its handle
 // is above its center. Same attachment point follows the actor's feet.
 const caseH=a.prop.getBoundingClientRect().height/r.height*100;
 // The painted near hand alternates position across the walk atlas. Keep the
 // suitcase handle close to that hand, including a mirrored turn.
 const hand=[-.36,-.32,-.21,-.35,-.34,-.29,-.09,-.04];
 const walking=a.e.host.classList.contains('action-walking'),posing=a.e.host.classList.contains('action-posing')&&a.poseFrame!==0;
 const x=walking?hand[a.walkFrame]*a.dir:posing?-.14*a.poseDir:.29;
 const y=walking?.39:posing?.36:.32;
 a.handX=mix(a.handX,x,.22);a.handY=mix(a.handY,y,.22);
 return [a.p[0]+w*a.handX,a.p[1]-h*a.handY+caseH*.40]
}
function tick(now){
 raf=0;const a=active;if(!a)return;
 if(!enabled||d.hidden||!a.e.host.isConnected||!visible(a.e.el)){resetActive();schedule();return}
 const e=a.e,seg=a.route[a.index];
 if(!seg){resetActive();schedule();return}
 if(!a.duration){
  a.from=a.p.slice();
  a.start=now;
  a.duration=seg.type==='walk'?Math.max(750,distance(a.from,seg.p)*100):seg.ms;
  if(seg.type==='walk')a.dir=seg.p[0]<a.from[0]?-1:1;
 }
 const t=clamp((now-a.start)/a.duration,0,1),ease=t*t*(3-2*t);
 if(e.scene==='station'){
  const showingArt=seg.type==='walk'||((seg.type==='pose'||seg.type==='welcome')&&e.poseReady);
  root.MarsiyasMotion?.hold(e.host,showingArt);
  const kind=seg.type==='gesture'?seg.kind:(seg.type==='lift'||seg.type==='lower')?'reach':'';
  const amount=seg.type==='gesture'?(kind==='reach'?ease:Math.sin(Math.PI*t)):seg.type==='lift'?1-ease:seg.type==='lower'?Math.sin(Math.PI*t):0;
  root.MarsiyasMotion?.gesture?.(e.host,kind,amount);
  if(a.partner)root.MarsiyasMotion?.gesture?.(a.partner.host,'greet',seg.type==='welcome'?Math.sin(Math.PI*t):0);
 }
 if(seg.type==='walk'){
  // Uniform speed and distance-based frame progression keep footfalls tied
  // to movement; no oscillating translate on a static pose.
  a.p=[mix(a.from[0],seg.p[0],t),mix(a.from[1],seg.p[1],t)];
  const f=frameAt(a.traveled+distance(a.from,a.p),e.w*(e.scene==='rain-street'?.78:1));
  a.walkFrame=f;e.layer.style.backgroundPositionX=(f*100/7)+'%';
  e.layer.style.transform='scaleX('+a.dir+')';
  e.host.classList.remove('action-posing','action-hopping','action-sleeping');e.host.classList.add('action-walking');
 }else{
  e.host.classList.remove('action-walking');
  if(seg.type==='hop'&&e.poseReady){
   a.p=[mix(a.from[0],seg.p[0],t),mix(a.from[1],seg.p[1],t)];
   e.pose.style.backgroundPositionX=(2*100/(e.poseCount-1))+'%';e.pose.style.transform='scaleX('+seg.dir+')';
   e.host.classList.remove('action-sleeping');e.host.classList.add('action-posing','action-hopping');
  }else if((seg.type==='pose'||seg.type==='welcome')&&e.poseReady){
   const [frame,dir]=seg.type==='welcome'?[1,1]:seg.frames[Math.min(seg.frames.length-1,Math.floor(t*seg.frames.length))];
   a.poseFrame=frame;a.poseDir=dir;e.pose.style.backgroundPositionX=(frame*100/(e.poseCount-1))+'%';e.pose.style.transform='scaleX('+dir+')';
   e.host.classList.add('action-posing');e.host.classList.remove('action-hopping');e.host.classList.toggle('action-sleeping',e.scene==='rain-home-inside'&&frame===5);
  }else e.host.classList.remove('action-posing','action-hopping','action-sleeping');
  if(seg.type==='lift')a.carry=ease;else if(seg.type==='lower')a.carry=1-ease;
 }
 const w=e.w*sceneDepth(e.scene,e.base[1],a.p[1]);
 const lift=seg.type==='hop'?Math.sin(Math.PI*t)*2.8:0;
 if(e.scene==='rain-home-inside')e.host.classList.toggle('action-resting',a.p[0]>83&&a.p[1]<73.8);
 position(e.host,[a.p[0],a.p[1]-lift],w);
 if(a.prop){
  const hand=carriedPos(a,w);
  a.prop.classList.toggle('action-carried',a.carry>0);
  position(a.prop,[mix(a.propBase[0],hand[0],a.carry),mix(a.propBase[1],hand[1],a.carry)], a.propW*mix(1,sceneDepth(e.scene,e.scene==='station'?a.propFoot:e.base[1],a.p[1]),a.carry));
 }
 if(t===1){
  if(seg.type==='walk')a.traveled+=distance(a.from,a.p);
  a.index++;a.duration=0;
 }
 raf=root.requestAnimationFrame(tick);
}
function stop(){if(raf)root.cancelAnimationFrame(raf);raf=0;clearTimeout(timer);resetActive();schedule()}
function setEnabled(on){enabled=!!on;if(!enabled)stop();else schedule()}
d.addEventListener('visibilitychange',()=>{if(d.hidden){if(raf)root.cancelAnimationFrame(raf);raf=0;clearTimeout(timer);resetActive()}else schedule()});
root.MarsiyasActions={mount,clear,stop,setEnabled,label,play};
})(typeof window==='object'?window:null);
