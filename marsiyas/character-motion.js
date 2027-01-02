/* Local 2-D character rigging and eyelid animation for existing painted art.
   The source images are unchanged: only designated regions are animated.
   No audio, new story material, or network request is needed. */
(function(root){
'use strict';
const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v)};
const wave=(t,p,off=0)=>Math.sin(TAU*t/p+off);
const bump=(t,p,start=.18,end=.66)=>{const f=((t%p)+p)%p/p;return smooth(start,start+.12,f)*(1-smooth(end-.13,end,f))};
const rigKey=id=>{let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return String(h>>>0)};
const human=(neck,left,right,mood,extra={})=>({kind:'human',neck,left,right,mood,...extra});
const rigs={
 '107128107':human([.50,.20],[.33,.25,.23,.43,.27,.60],[.66,.25,.78,.43,.77,.60],'reserved',{eyes:[.49,.11]}),
 '3641460236':human([.50,.18],[.40,.23,.34,.40,.38,.55],[.59,.23,.66,.41,.65,.54],'warm',{eyes:[.51,.115]}),
 '2142469272':human([.51,.21],[.42,.27,.37,.40,.41,.55],[.57,.27,.62,.42,.62,.56],'strict',{eyes:[.53,.13]}),
 '2628475519':human([.49,.19],[.34,.26,.29,.40,.31,.54],[.68,.26,.69,.42,.68,.54],'strict'),
 '2787394379':human([.52,.31],[.37,.36,.32,.49,.36,.63],[.60,.35,.67,.49,.68,.63],'playful',{eyes:[.53,.20],steps:true}),
 '143625228':human([.51,.21],[.39,.26,.34,.41,.42,.56],[.64,.27,.69,.44,.67,.57],'shy'),
 '2541851547':human([.49,.35],[.35,.41,.31,.52,.33,.62],[.70,.43,.76,.53,.79,.62],'warm'),
 '4290822450':human([.50,.23],[.43,.30,.39,.42,.42,.55],[.61,.30,.68,.43,.69,.55],'airy',{wings:true}),
 '838542299':human([.50,.23],[.43,.30,.39,.42,.42,.55],[.61,.30,.68,.43,.69,.55],'airy'),
 '3048611014':human([.52,.25],[.45,.31,.41,.43,.41,.58],[.62,.32,.69,.46,.69,.58],'airy',{wings:true,steps:true}),
 '2773501236':human([.53,.24],[.39,.29,.33,.44,.37,.60],[.62,.29,.68,.44,.67,.60],'shy'),
 '2945775946':human([.49,.25],[.34,.31,.29,.44,.39,.57],[.60,.30,.68,.45,.73,.31],'warm'),
 '516916335':human([.48,.22],[.35,.27,.29,.37,.45,.36],[.58,.27,.66,.37,.70,.24],'busy'),
 '976840358':human([.52,.22],[.34,.28,.25,.43,.23,.57],[.66,.28,.81,.39,.73,.48],'busy'),
 '2718800619':human([.48,.22],[.36,.29,.27,.43,.42,.47],[.60,.29,.67,.44,.60,.52],'warm'),
 '2792780455':human([.50,.22],[.41,.28,.37,.42,.48,.48],[.61,.28,.66,.42,.59,.51],'playful',{tail:true}),
 '1001907311':human([.48,.21],[.34,.28,.27,.42,.52,.43],[.62,.28,.72,.43,.43,.38],'reserved',{folded:true}),
 '1136963490':human([.51,.26],[.35,.30,.27,.45,.29,.59],[.65,.30,.74,.45,.75,.59],'warm'),
 '2836472064':human([.48,.22],[.37,.27,.34,.42,.37,.56],[.62,.27,.66,.43,.65,.56],'shy'),
 '1731404275':{kind:'cat'},
 '1215667557':{kind:'dog'},
 '379112320':{kind:'dragon'},
 '2768934548':{kind:'blob'}
};
// Eye apertures are calibrated against native painted sprites.
const eyelids={"107128107":[427,640,[205,66,9,6.5,0],[235,65,8.7,6.4,0]],"143625228":[427,640,[216,65,8.3,5,-4],[241,66,6.5,5,-2]],"379112320":[640,427,[223,64,18,13.5,0]],"516916335":[427,640,[200,71,9,5.4,-14],[227,63,7,5.2,-12]],"838542299":[427,640,[211,68,12,6.3,-19],[240,60,9,6,-19]],"976840358":[427,640,[201,75,11,7,-4],[235,70,9.5,6.5,-5]],"1001907311":[427,640,[191,66,10,5.2,-13],[216,59,8.5,4.8,-13]],"1136963490":[427,640,[206,79,11.5,8.7,-9],[239,72,10.3,9.2,-9]],"1215667557":[640,427,[194,101,11.5,11.6,-31],[239,117,14,13.5,23]],"1731404275":[640,585,[155,132,18,13,10],[225,132,24,14,-12]],"2142469272":[427,640,[206,69,11,4.8,-6],[229,65,7,3.8,-9]],"2541851547":[427,640,[213,141,13,7,-5],[258,135,9.5,7,-13]],"2628475519":[427,640,[199,54,8.5,4.5,-7],[220,49,6.8,4.5,-8]],"2718800619":[427,640,[200,65,10,5.5,-14],[224,57,8.2,4.8,-12]],"2768934548":[531,640,[232,30,15,14,12],[336,54,15,14,12]],"2773501236":[427,640,[212,81,12,9,-14],[244,73,10,9,-12]],"2787394379":[427,640,[198,130,15.5,11.8,-15],[244,118,12.8,11.6,-15]],"2792780455":[427,640,[229,81,11.5,10,-13],[259,73,9.4,9.5,-10]],"2836472064":[427,640,[199,68,10.2,5.2,-9],[228,64,9.5,5,-9]],"2945775946":[427,640,[199,128,11,5.5,-17],[229,116,8,7,-20]],"3048611014":[427,640,[215,86,10.5,7,-12],[247,75,8.4,7,-12]],"3641460236":[427,640,[207,61,9,5.5,-8],[226,57,7,5,-8]],"4290822450":[427,640,[211,68,12,6.3,-19],[240,60,9,6,-19]]};
const moods={
 reserved:{head:3.5,upper:5,fore:9,period:8.7},
 strict:{head:5,upper:3,fore:5,period:9.6},
 warm:{head:5,upper:10,fore:16,period:7.2},
 playful:{head:7,upper:13,fore:20,period:5.8},
 shy:{head:4,upper:6,fore:9,period:8.2},
 airy:{head:5,upper:7,fore:12,period:6.7},
 busy:{head:5,upper:7,fore:13,period:6.4}
};
function distToSegment(x,y,ax,ay,bx,by,aspect){
 const dx=(bx-ax)*aspect,dy=by-ay,px=(x-ax)*aspect,py=y-ay;
 const u=clamp((px*dx+py*dy)/(dx*dx+dy*dy||1));
 return Math.hypot(px-u*dx,py-u*dy);
}
function capsule(x,y,a,b,aspect,r0,r1){return 1-smooth(r0,r1,distToSegment(x,y,a[0],a[1],b[0],b[1],aspect))}
function area(x,y,l,t,r,b,soft=.07){
 return smooth(l-soft,l,x)*(1-smooth(r,r+soft,x))*smooth(t-soft,t,y)*(1-smooth(b,b+soft,y));
}
function rotation(x,y,pivot,angle,aspect,w,out){
 if(w<.0001||Math.abs(angle)<.0001)return;
 const ax=(x-pivot[0])*aspect,ay=y-pivot[1],c=Math.cos(angle),s=Math.sin(angle);
 out[0]+=w*((c*ax-s*ay)/aspect-(x-pivot[0]));
 out[1]+=w*(s*ax+c*ay-ay);
}
const deg=n=>n*Math.PI/180;
function makeMesh(id,aspect,cols=24,rows=30){
 const rig=rigs[rigKey(id)];if(!rig)return null;
 const uv=new Float32Array((cols+1)*(rows+1)*2),vertices=[],indices=[];
 const h=rig.kind==='human',n=rig.neck;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const x=i/cols,y=j/rows;const v={x,y};uv[vertices.length*2]=x;uv[vertices.length*2+1]=y;
   if(h){
     v.head=(1-smooth(n[1]-.02,n[1]+.085,y))*(1-smooth(.17,.32,Math.abs(x-n[0])));
     v.chest=area(x,y,n[0]-.14,n[1]+.06,n[0]+.14,.51,.10);
     v.left=armWeights(x,y,rig.left,aspect);v.right=armWeights(x,y,rig.right,aspect);
     if(!['busy','folded'].includes(rig.mood)&&!rig.folded){const lm=1-smooth(n[0]-.10,n[0]+.025,x),rm=smooth(n[0]-.025,n[0]+.10,x);v.left=v.left.map(q=>q*lm);v.right=v.right.map(q=>q*rm)}
     v.legL=area(x,y,n[0]-.17,.64,n[0]-.015,.97,.07)*smooth(.64,.80,y);
     v.legR=area(x,y,n[0]+.014,.64,n[0]+.17,.97,.07)*smooth(.64,.80,y);
     if(rig.wings){v.wLeft=smooth(.055,.28,n[0]-x)*area(x,y,.12,.10,n[0]-.045,.38,.055);v.wRight=smooth(.055,.28,x-n[0])*area(x,y,n[0]+.045,.10,.87,.38,.055)}
     if(rig.tail)v.tail=capsule(x,y,[.14,.58],[.43,.47],aspect,.025,.072)*smooth(.02,.27,.44-x);
   }else if(rig.kind==='cat'){
     v.head=area(x,y,.17,.075,.46,.41,.09)*(1-smooth(.40,.56,y));
     v.tail=area(x,y,.65,.19,.85,.56,.085)*smooth(.56,.76,x);
     v.earL=area(x,y,.18,.07,.32,.23,.035);v.earR=area(x,y,.37,.06,.49,.23,.035);
     v.legL=area(x,y,.25,.68,.42,.93,.055);v.legR=area(x,y,.54,.69,.75,.95,.055);
   }else if(rig.kind==='dog'){
     v.head=area(x,y,.25,.075,.51,.40,.085);
     v.tail=area(x,y,.61,.16,.83,.54,.07)*smooth(.54,.73,x);
     v.earL=area(x,y,.31,.05,.40,.22,.035);v.earR=area(x,y,.44,.11,.53,.28,.035);
     v.legL=area(x,y,.29,.70,.47,.93,.055);v.legR=area(x,y,.56,.70,.75,.94,.055);
   }else if(rig.kind==='dragon'){
     v.head=area(x,y,.23,.06,.47,.29,.078)*(1-smooth(.28,.45,y));
     v.wLeft=area(x,y,.14,.27,.36,.73,.055)*smooth(.0,.20,.38-x);
     v.wRight=area(x,y,.49,.28,.79,.65,.055)*smooth(.01,.25,x-.49);
     v.tail=area(x,y,.57,.60,.84,.90,.08)*smooth(.48,.83,x);
     v.legL=area(x,y,.31,.68,.44,.92,.05);v.legR=area(x,y,.45,.68,.57,.93,.05);
   }else{
     v.eyeL=area(x,y,.31,0,.48,.31,.045)*smooth(.35,.04,y);
     v.eyeR=area(x,y,.53,0,.72,.36,.045)*smooth(.39,.06,y);
     v.left=area(x,y,.12,.27,.36,.57,.08)*smooth(.04,.25,.39-x);
     v.right=area(x,y,.68,.28,.89,.58,.08)*smooth(.03,.23,x-.64);
     v.body=area(x,y,.31,.41,.72,.78,.10);
   }
   vertices.push(v);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;indices.push(a,b,c,b,d,c)
 }
 return {rig,aspect,cols,rows,vertices,uv,indices:new Uint16Array(indices),positions:new Float32Array(uv.length),seed:[...id].reduce((a,x)=>a+x.charCodeAt(0),0)*.013};
}
function armWeights(x,y,arm,a){
 const shoulder=arm.slice(0,2),elbow=arm.slice(2,4),hand=arm.slice(4,6);
 const upper=capsule(x,y,shoulder,elbow,a,.028,.094);
 const lower=capsule(x,y,elbow,hand,a,.026,.085);
 const shoulderFade=smooth(0,.09,Math.hypot((x-shoulder[0])*a,y-shoulder[1]));
 const elbowFade=smooth(0,.065,Math.hypot((x-elbow[0])*a,y-elbow[1]));
 return [Math.max(upper,lower)*shoulderFade,lower*elbowFade];
}
function deform(mesh,time,react=0,walk=0,action=null){
 const {rig:r,aspect:a,vertices:v,positions:p,seed}=mesh,t=time+seed,kind=r.kind;
 const mood=moods[r.mood]||moods.warm,g=bump(t,mood.period),side=wave(t,mood.period*1.7),gesture=Math.max(g,react),nod=wave(t,mood.period*.74);
 const breath=wave(t,3.8),flap=wave(t,1.35),tail=wave(t,1.65),step=wave(t,.96)*walk;
 const leftShoulder=r.left?.slice(0,2),leftElbow=r.left?.slice(2,4),rightShoulder=r.right?.slice(0,2),rightElbow=r.right?.slice(2,4);
 const amount=clamp(action?.amount||0),greet=action?.kind==='greet'?amount:0,reach=action?.kind==='reach'?amount:0;
 const angleHead=deg(-7*greet+5*reach+mood.head*(.55*side+.45*nod*gesture)+react*4);
 // The two arm actions alternate, rather than moving the entire character in sync.
 const leftU=deg(-16*greet+mood.upper*gesture*(.75+.24*wave(t,1.3))+step*5);
 const rightU=deg(-8*reach-mood.upper*(.4*g+.65*react)*(.7+.25*wave(t,1.15))-step*5);
 const leftF=deg(28*greet+mood.fore*gesture*(.73+.25*wave(t,1.2)));
 const rightF=deg(-8*reach-mood.fore*(.22*g+.8*react)*(.70+.26*wave(t,1.1)));
 const o=[0,0];
 for(let i=0;i<v.length;i++){
   const z=v[i],x=z.x,y=z.y;o[0]=o[1]=0;
   if(kind==='human'){
     rotation(x,y,r.neck,angleHead,a,z.head,o);o[1]+=-.0045*breath*z.chest-.009*react*z.head;
     // Lean toward the luggage while keeping the feet on their painted plane.
     const bend=reach*(1-smooth(.48,.95,y));
     o[0]+=.038*bend;o[1]+=.035*bend;
     if(!r.folded){
      rotation(x,y,leftShoulder,leftU,a,z.left[0],o);
      rotation(x,y,leftElbow,leftF,a,z.left[1],o);
      rotation(x,y,rightShoulder,rightU,a,z.right[0],o);
      rotation(x,y,rightElbow,rightF,a,z.right[1],o);
     }else {o[0]+=.004*wave(t,2.9)*z.chest;o[1]+=.004*gesture*z.chest}
     if(r.wings){
       // The painted wings fold about their attachment points, not the whole body.
       const f=.10+.27*(.5+.5*flap)+.06*react;
       o[0]+=(r.neck[0]-x)*f*((z.wLeft||0)+(z.wRight||0));
       o[1]+=.026*flap*((z.wLeft||0)-(z.wRight||0));
     }
     if(r.tail){rotation(x,y,[.43,.48],deg(12*tail+10*react),a,z.tail||0,o)}
     o[0]+=.023*step*(z.legL-z.legR);
     o[1]-=.028*walk*(Math.max(0,step)*z.legL+Math.max(0,-step)*z.legR);
   }else if(kind==='cat'||kind==='dog'){
     const cat=kind==='cat';
     rotation(x,y,cat?[.35,.39]:[.40,.37],deg(8*wave(t,5.5)+7*react),a,z.head,o);
     rotation(x,y,cat?[.26,.20]:[.36,.20],deg(8*wave(t,3.7)),a,z.earL,o);
     rotation(x,y,cat?[.43,.20]:[.48,.23],deg(-8*wave(t,3.2)),a,z.earR,o);
     rotation(x,y,cat?[.67,.55]:[.65,.50],deg((cat?19:27)*tail+(cat?8:14)*react),a,z.tail,o);
     o[0]+=.025*step*(z.legL-z.legR);o[1]-=.02*walk*(Math.max(0,step)*z.legL+Math.max(0,-step)*z.legR);
   }else if(kind==='dragon'){
     rotation(x,y,[.36,.29],deg(10*wave(t,4.1)+10*react),a,z.head,o);
     rotation(x,y,[.37,.42],deg(-18*flap-9*react),a,z.wLeft,o);
     rotation(x,y,[.49,.39],deg(18*flap+9*react),a,z.wRight,o);
     o[0]+=(.37-x)*.17*(1+flap)*z.wLeft+(.49-x)*.17*(1+flap)*z.wRight;
     rotation(x,y,[.59,.69],deg(18*tail+11*react),a,z.tail,o);
     o[1]-=.012*Math.max(0,flap)*(z.legL+z.legR);
   }else{
     rotation(x,y,[.39,.34],deg(12*wave(t,3.2)+9*react),a,z.eyeL,o);
     rotation(x,y,[.61,.36],deg(-12*wave(t,3.9)-9*react),a,z.eyeR,o);
     rotation(x,y,[.36,.52],deg(22*wave(t,2.9)-13*react),a,z.left,o);
     rotation(x,y,[.67,.52],deg(-22*wave(t,3.4)+13*react),a,z.right,o);
     o[0]+=.012*breath*z.body;o[1]-=.014*breath*z.body+.014*react*z.body;
   }
   // Extra transparent room around the original protects hair, wings and tails.
   p[i*2]=.065+.87*(x+o[0]);p[i*2+1]=.065+.87*(y+o[1]);
 }
 // Avoid folding a triangle when multiple small joint movements coincide.
 let factor=1;const indices=mesh.indices,baseArea=.87*.87/(mesh.cols*mesh.rows),floor=.16*baseArea;
 for(let k=0;k<indices.length;k+=3){const i=indices[k]*2,j=indices[k+1]*2,l=indices[k+2]*2;
   const ax=.87*(mesh.uv[j]-mesh.uv[i]),ay=.87*(mesh.uv[j+1]-mesh.uv[i+1]),
         bx=.87*(mesh.uv[l]-mesh.uv[i]),by=.87*(mesh.uv[l+1]-mesh.uv[i+1]);
   const dx=p[j]-p[i]-ax,dy=p[j+1]-p[i+1]-ay,ex=p[l]-p[i]-bx,ey=p[l+1]-p[i+1]-by;
   const area=f=>(ax+dx*f)*(by+ey*f)-(ay+dy*f)*(bx+ex*f);
   if(area(factor)<floor){
    let lo=0,hi=factor;for(let j=0;j<9;j++){const mid=(lo+hi)/2;if(area(mid)>=floor)lo=mid;else hi=mid}factor=lo;
   }
 }
 if(factor!==1)for(let i=0;i<p.length;i++){const base=.065+.87*mesh.uv[i];p[i]=base+(p[i]-base)*factor}
 return p;
}
// Canvas2D renderer is also the portable fallback when WebGL cannot start.
// Each triangle uses an affine transform of the original artwork.
function paint2D(ctx,image,mesh,w,h){
 const pos=mesh.positions,uv=mesh.uv,ix=mesh.indices,sw=image.naturalWidth||image.width,sh=image.naturalHeight||image.height;
 ctx.clearRect(0,0,w,h);
 for(let k=0;k<ix.length;k+=3){
  const i=ix[k]*2,j=ix[k+1]*2,l=ix[k+2]*2;
  const x0=pos[i]*w,y0=pos[i+1]*h,x1=pos[j]*w,y1=pos[j+1]*h,x2=pos[l]*w,y2=pos[l+1]*h;
  const u0=uv[i]*sw,v0=uv[i+1]*sh,u1=uv[j]*sw,v1=uv[j+1]*sh,u2=uv[l]*sw,v2=uv[l+1]*sh;
  const d=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(d)<1e-7)continue;
  const A=((x1-x0)*(v2-v0)-(x2-x0)*(v1-v0))/d,
        C=((u1-u0)*(x2-x0)-(u2-u0)*(x1-x0))/d,
        B=((y1-y0)*(v2-v0)-(y2-y0)*(v1-v0))/d,
        D=((u1-u0)*(y2-y0)-(u2-u0)*(y1-y0))/d;
  // Overlap by a fraction of a display pixel to avoid antialias seams.
  const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3,ex=.55;
  const expand=(x,y)=>{const d=Math.hypot(x-cx,y-cy)||1;return [x+ex*(x-cx)/d,y+ex*(y-cy)/d]};
  ctx.save();ctx.beginPath();ctx.moveTo(...expand(x0,y0));ctx.lineTo(...expand(x1,y1));ctx.lineTo(...expand(x2,y2));ctx.closePath();ctx.clip();
  ctx.transform(A,B,C,D,x0-A*u0-C*v0,y0-B*u0-D*v0);ctx.drawImage(image,0,0);ctx.restore();
 }
}
// Irregular per-actor blink cadence; the eyelids close rapidly and reopen
// a little more slowly. No simultaneous global CSS blink or frame jump.
function blinkPlan(id){
 let seed=Number(rigKey(id))>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const times=[];let at=.65+random()*2.7;
 for(let n=0;n<10;n++){
   const duration=.205+random()*.075;times.push([at,duration]);
   if(random()<.19){at+=duration+.095+random()*.1;times.push([at,.18+random()*.055])}
   at+=2.8+random()*3.5;
 }
 return {times,period:at,phase:random()*.6};
}
function blinkValue(plan,seconds){
 const t=((seconds+plan.phase)%plan.period+plan.period)%plan.period;
 for(const [at,duration] of plan.times){
   const p=(t-at)/duration;if(p<0||p>1)continue;
   return p<.39?smooth(0,.39,p):p<.53?1:1-smooth(.53,1,p);
 }
 return 0;
}
// Warp the original eyelid texture in eye-aligned local coordinates. Compress
// the painted eye aperture and stretch only the neighboring lid skin. This
// preserves the original eyelashes, skin/fur colors and character identity;
// the resulting texture is passed through the existing head/body rig.
function makeBlinkArtwork(image,id,createCanvas){
 const spec=eyelids[rigKey(id)];if(!spec)return null;
 const W=image.naturalWidth||image.width,H=image.naturalHeight||image.height;
 const result=createCanvas(W,H),ctx=result.getContext('2d');if(!ctx)return null;
 const patches=[];
 for(const e of spec.slice(2)){
   const [ex,ey,rx0,ry0,angle]=e,scaleX=W/spec[0],scaleY=H/spec[1];
   const cx=ex*scaleX,cy=ey*scaleY,rx=rx0*scaleX,ry=ry0*scaleY,a=deg(angle);
   const kind=rigs[rigKey(id)].kind,blob=kind==='blob',marginX=Math.max(2*scaleX,rx*.20),marginY=Math.max(2*scaleY,ry*.30);
   const w=Math.ceil(2*(rx+marginX)),h=Math.ceil(2*(ry+marginY));
   const source=createCanvas(w,h),src=source.getContext('2d'),work=createCanvas(w,h),draw=work.getContext('2d');
   if(!src||!draw)return null;
   src.translate(w/2,h/2);src.rotate(-a);src.translate(-cx,-cy);src.drawImage(image,0,0,W,H);
   const mask=createCanvas(w,h),m=mask.getContext('2d');
   m.translate(w/2,h/2);m.scale(w/2,h/2);
   const fade=m.createRadialGradient(0,0,0,0,0,1);fade.addColorStop(0,'#fff');fade.addColorStop(.79,'#fff');fade.addColorStop(1,'transparent');
   m.fillStyle=fade;m.fillRect(-1,-1,2,2);
   patches.push({cx,cy,rx,ry,a,w,h,source,work,draw,mask,blob,kind})
 }
 let previous=-1;
 function frame(amount){
   amount=clamp(amount);if(amount===previous)return result;previous=amount;
   ctx.clearRect(0,0,W,H);ctx.drawImage(image,0,0,W,H);
   if(amount<.005)return result;
   for(const p of patches){
    const {cx,cy,ry,a,w,h,source,work,draw,mask,blob,kind}=p;
    const top=h/2-ry,bottom=h/2+ry;
    const closeTop=top+(blob?.18:1.42)*ry*amount,closeBottom=bottom-(blob?1.78:.54)*ry*amount;
    draw.clearRect(0,0,w,h);draw.globalCompositeOperation='source-over';
    for(let y=0;y<h;y++){
      const v=y+.5;
      const srcY=v<closeTop?v*top/closeTop:v<=closeBottom?top+(v-closeTop)*(bottom-top)/(closeBottom-closeTop):bottom+(v-closeBottom)*(h-bottom)/(h-closeBottom);
      // A stretched eyebrow is not an eyelid. For the newly covered eye
      // area, sample the painted skin/fur immediately below the aperture.
      const covered=(v>=top&&v<closeTop)||(v>closeBottom&&v<=bottom);
      const skinY=Math.min(h-1,bottom+(h-bottom)*.68);
      const sample=covered?skinY:srcY;
      if(covered&&kind==='dog'){
        // The muzzle crosses beneath the left eye; never stretch that dark
        // nose or white marking up over the eyelid.
        const grad=draw.createLinearGradient(0,0,w,0);grad.addColorStop(0,'#b08860');grad.addColorStop(.5,'#c7a27d');grad.addColorStop(1,'#b48d68');draw.fillStyle=grad;draw.fillRect(0,y,w,1);
      }else draw.drawImage(source,0,clamp(sample-.5,0,h-1),w,1,0,y,w,1)
    }
    if(amount>.78){
      const y=(closeTop+closeBottom)/2,half=p.rx*.82;
      draw.save();draw.globalAlpha=.67*smooth(.78,1,amount);draw.strokeStyle=blob?'#65602e':'#392a26';draw.lineWidth=Math.max(.65,ry*.115);draw.lineCap='round';draw.beginPath();draw.moveTo(w/2-half,y-ry*.13);draw.quadraticCurveTo(w/2,y+ry*.12,w/2+half,y-ry*.13);draw.stroke();draw.restore();
    }
    draw.globalCompositeOperation='destination-in';draw.drawImage(mask,0,0);draw.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(cx,cy);ctx.rotate(a);ctx.drawImage(work,-w/2,-h/2);ctx.restore();
   }
   return result;
 }
 return {frame,canvas:result,patches};
}

const api={rigs,rigKey,makeMesh,deform,paint2D,eyelids,blinkPlan,blinkValue,makeBlinkArtwork};
if(typeof module==='object'&&module.exports){module.exports=api;return}
if(!root||!root.document)return;
const d=root.document, items=new Set(), byHost=new WeakMap();
let enabled=true,raf=0,lastFrame=0,renderer=null,obs=null,generation=0;
function makeGL(){
 try{
  const canvas=d.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});
  if(!gl)return null;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader');return s}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 p;attribute vec2 uv;varying vec2 tex;void main(){tex=uv;gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 tex;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,tex);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('program');
  gl.useProgram(program);const pa=gl.getAttribLocation(program,'p'),ua=gl.getAttribLocation(program,'uv'),pb=gl.createBuffer(),ub=gl.createBuffer(),ib=gl.createBuffer();
  function texture(image){
    const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return tx
  }
  function update(tx,image){
    if(gl.isContextLost())throw Error('context');
    gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,image);
  }
  function draw(item){
    if(gl.isContextLost())throw Error('context');
    if(canvas.width!==item.canvas.width||canvas.height!==item.canvas.height){canvas.width=item.canvas.width;canvas.height=item.canvas.height}
    gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,item.mesh.positions,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,item.mesh.uv,gl.STATIC_DRAW);gl.enableVertexAttribArray(ua);gl.vertexAttribPointer(ua,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,item.mesh.indices,gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,item.texture);gl.drawElements(gl.TRIANGLES,item.mesh.indices.length,gl.UNSIGNED_SHORT,0);
    item.ctx.clearRect(0,0,item.canvas.width,item.canvas.height);item.ctx.drawImage(canvas,0,0)
  }
  return {draw,texture,update,dispose:tx=>gl.deleteTexture(tx)}
 }catch{return null}
}
function discard(item){
  obs?.unobserve(item.wrap);if(item.texture&&renderer)try{renderer.dispose(item.texture)}catch{}
  if(item.host?.style)item.host.style.removeProperty('translate');
  item.wrap.classList.remove('rig-ready');item.canvas.remove();items.delete(item);byHost.delete(item.host);
}
function clear(){generation++;if(raf){root.cancelAnimationFrame(raf);raf=0}for(const i of [...items])discard(i);lastFrame=0}
function schedule(){if(!raf&&enabled&&!d.hidden&&[...items].some(i=>i.visible&&!i.external))raf=root.requestAnimationFrame(tick)}
const canvasFactory=(w,h)=>{const c=d.createElement('canvas');c.width=w;c.height=h;return c};
const outdoors=new Set(['rain-street','house','garden','beach','pier','bay','cottage','entrance','forest','village','finale']);
function tick(now){
 raf=0;if(!enabled||d.hidden)return;
 const interval=renderer?1000/30:1000/16;
 if(now-lastFrame>=interval-1){
  lastFrame=now;
  for(const i of [...items]){
   if(!i.wrap.isConnected){discard(i);continue}
   if(!i.visible||i.external)continue;
   try{
    const sec=(now-i.start)/1000;
    const r=i.reactAt===null?0:clamp((now-i.reactAt)/1450);
    const reaction=i.reactAt===null?0:Math.sin(Math.PI*r);
    if(r>=1)i.reactAt=null;
    const wander=i.outdoor?bump(sec+i.mesh.seed,15,.20,.58):0;
    deform(i.mesh,sec,reaction,wander,i.action);
    // Allocate blink textures only when a visible actor first closes its eyes.
    // No work or texture upload is required during the open-eye interval.
    const amount=blinkValue(i.blinkPlan,sec);let art=i.image;
    if(amount>.005){
      try{
        if(i.blinkArtwork===null)i.blinkArtwork=makeBlinkArtwork(i.image,i.id,canvasFactory)||false;
        if(i.blinkArtwork)art=i.blinkArtwork.frame(amount);
      }catch{i.blinkArtwork=false;art=i.image}
    }
    if(renderer&&i.texture){
      try{
        if(art!==i.textureSource||(art!==i.image&&amount!==i.textureAmount)){
          renderer.update(i.texture,art);i.textureSource=art;i.textureAmount=amount;
        }
        renderer.draw(i)
      }catch{renderer=null;i.mesh=makeMesh(i.id,i.aspect,11,15);deform(i.mesh,sec,reaction,wander,i.action);paint2D(i.ctx,art,i.mesh,i.canvas.width,i.canvas.height)}
    }else{if(i.mesh.cols>11){i.mesh=makeMesh(i.id,i.aspect,11,15);deform(i.mesh,sec,reaction,wander,i.action)}paint2D(i.ctx,art,i.mesh,i.canvas.width,i.canvas.height)}
    if(i.outdoor){const shift=9*wave(sec+i.mesh.seed,15)*wander;i.host.style.translate=shift.toFixed(2)+'% 0'}
    i.wrap.classList.add('rig-ready')
   }catch{discard(i)}
  }
 }
 schedule()
}
function mount(host,wrap,image,id,scene){
 if(!rigs[rigKey(id)]||!host||!wrap||!image)return false;
 const token=generation;
 const ready=()=>{
  if(token!==generation||!wrap.isConnected||!image.naturalWidth)return;
  try{
   if(renderer===null)renderer=makeGL();
   const aspect=image.naturalWidth/image.naturalHeight,scale=Math.min(1,380/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=d.createElement('canvas');canvas.width=Math.max(24,Math.round(image.naturalWidth*scale));canvas.height=Math.max(24,Math.round(image.naturalHeight*scale));
   canvas.className='rig-canvas';canvas.setAttribute('aria-hidden','true');const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
   const item={id,host,wrap,image,canvas,ctx,aspect,mesh:makeMesh(id,aspect,renderer?24:11,renderer?30:15),start:performance.now(),reactAt:null,action:null,visible:true,outdoor:false,external:false,texture:null,textureSource:image,textureAmount:0,blinkPlan:blinkPlan(id),blinkArtwork:null};
   if(renderer)try{item.texture=renderer.texture(image)}catch{renderer=null;item.mesh=makeMesh(id,aspect,11,15)}
   wrap.append(canvas);items.add(item);byHost.set(host,item);if(obs)obs.observe(wrap);schedule()
  }catch{/* The untouched original stays visible. */}
 };
 if(image.complete&&image.naturalWidth)ready();else image.addEventListener('load',ready,{once:true});
 return true
}
function setEnabled(on){
 enabled=!!on;
 if(!enabled){if(raf){root.cancelAnimationFrame(raf);raf=0}for(const i of items){i.action=null;i.wrap.classList.remove('rig-ready');i.host.style.removeProperty('translate')}}
 else schedule()
}
function hold(host,on){const i=byHost.get(host);if(i){i.external=!!on;i.host.style.removeProperty('translate');if(!on)schedule()}}
function gesture(host,kind,amount){const i=byHost.get(host);if(i){i.action=amount>0?{kind,amount:clamp(amount)}:null;if(enabled)schedule()}}
function react(host){const i=byHost.get(host);if(i&&enabled){i.reactAt=performance.now();schedule()}}
if('IntersectionObserver' in root)obs=new IntersectionObserver(entries=>{for(const e of entries)for(const i of items)if(i.wrap===e.target)i.visible=e.isIntersecting;schedule()},{rootMargin:'60px'});
d.addEventListener('visibilitychange',()=>{if(d.hidden&&raf){root.cancelAnimationFrame(raf);raf=0}else schedule()});
root.MarsiyasMotion={mount,clear,setEnabled,react,hold,gesture,has:id=>!!rigs[rigKey(id)]};
})(typeof window==='object'?window:null);
