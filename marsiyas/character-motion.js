/* Local 2-D character rigging for the existing painted artwork. The image is
   unchanged: a continuously skinned mesh moves only designated body regions.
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
function deform(mesh,time,react=0,walk=0){
 const {rig:r,aspect:a,vertices:v,positions:p,seed}=mesh,t=time+seed,kind=r.kind;
 const mood=moods[r.mood]||moods.warm,g=bump(t,mood.period),side=wave(t,mood.period*1.7),gesture=Math.max(g,react),nod=wave(t,mood.period*.74);
 const breath=wave(t,3.8),flap=wave(t,1.35),tail=wave(t,1.65),step=wave(t,.96)*walk;
 const leftShoulder=r.left?.slice(0,2),leftElbow=r.left?.slice(2,4),rightShoulder=r.right?.slice(0,2),rightElbow=r.right?.slice(2,4);
 const angleHead=deg(mood.head*(.55*side+.45*nod*gesture)+react*4);
 // The two arm actions alternate, rather than moving the entire character in sync.
 const leftU=deg(mood.upper*gesture*(.75+.24*wave(t,1.3))+step*5);
 const rightU=deg(-mood.upper*(.4*g+.65*react)*(.7+.25*wave(t,1.15))-step*5);
 const leftF=deg(mood.fore*gesture*(.73+.25*wave(t,1.2)));
 const rightF=deg(-mood.fore*(.22*g+.8*react)*(.70+.26*wave(t,1.1)));
 const o=[0,0];
 for(let i=0;i<v.length;i++){
   const z=v[i],x=z.x,y=z.y;o[0]=o[1]=0;
   if(kind==='human'){
     rotation(x,y,r.neck,angleHead,a,z.head,o);o[1]+=-.0045*breath*z.chest-.009*react*z.head;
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
const api={rigs,rigKey,makeMesh,deform,paint2D};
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
  return {draw,texture,dispose:tx=>gl.deleteTexture(tx)}
 }catch{return null}
}
function discard(item){
  obs?.unobserve(item.wrap);if(item.texture&&renderer)try{renderer.dispose(item.texture)}catch{}
  if(item.host?.style)item.host.style.removeProperty('translate');
  item.wrap.classList.remove('rig-ready');item.canvas.remove();items.delete(item);byHost.delete(item.host);
}
function clear(){generation++;if(raf){root.cancelAnimationFrame(raf);raf=0}for(const i of [...items])discard(i);lastFrame=0}
function schedule(){if(!raf&&enabled&&!d.hidden&&[...items].some(i=>i.visible&&!i.external))raf=root.requestAnimationFrame(tick)}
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
    deform(i.mesh,sec,reaction,wander);
    if(renderer&&i.texture){try{renderer.draw(i)}catch{renderer=null;i.mesh=makeMesh(i.id,i.aspect,11,15);deform(i.mesh,sec,reaction,wander);paint2D(i.ctx,i.image,i.mesh,i.canvas.width,i.canvas.height)}}else{if(i.mesh.cols>11){i.mesh=makeMesh(i.id,i.aspect,11,15);deform(i.mesh,sec,reaction,wander)}paint2D(i.ctx,i.image,i.mesh,i.canvas.width,i.canvas.height)}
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
   const item={id,host,wrap,image,canvas,ctx,aspect,mesh:makeMesh(id,aspect,renderer?24:11,renderer?30:15),start:performance.now(),reactAt:null,visible:true,outdoor:false,external:false,texture:null};
   if(renderer)try{item.texture=renderer.texture(image)}catch{renderer=null;item.mesh=makeMesh(id,aspect,11,15)}
   wrap.append(canvas);items.add(item);byHost.set(host,item);if(obs)obs.observe(wrap);schedule()
  }catch{/* The untouched original stays visible. */}
 };
 if(image.complete&&image.naturalWidth)ready();else image.addEventListener('load',ready,{once:true});
 return true
}
function setEnabled(on){
 enabled=!!on;
 if(!enabled){if(raf){root.cancelAnimationFrame(raf);raf=0}for(const i of items){i.wrap.classList.remove('rig-ready');i.host.style.removeProperty('translate')}}
 else schedule()
}
function hold(host,on){const i=byHost.get(host);if(i){i.external=!!on;i.host.style.removeProperty('translate');if(!on)schedule()}}
function react(host){const i=byHost.get(host);if(i&&enabled){i.reactAt=performance.now();schedule()}}
if('IntersectionObserver' in root)obs=new IntersectionObserver(entries=>{for(const e of entries)for(const i of items)if(i.wrap===e.target)i.visible=e.isIntersecting;schedule()},{rootMargin:'60px'});
d.addEventListener('visibilitychange',()=>{if(d.hidden&&raf){root.cancelAnimationFrame(raf);raf=0}else schedule()});
root.MarsiyasMotion={mount,clear,setEnabled,react,hold,has:id=>!!rigs[rigKey(id)]};
})(typeof window==='object'?window:null);
