const vm=require('node:vm');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/../assets/js/winter-magic.js','utf8');
const rect=(left=40,top=260,width=44,height=44)=>({left,top,width,height,right:left+width,bottom:top+height});
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.hidden=false;this.textContent='';this.handlers={};this.attributes={};this.styles={};this.bounds=rect();this.style={setProperty:(k,v)=>this.styles[k]=v};const cs=new Set();this.classList={add:k=>cs.add(k),remove:k=>cs.delete(k),contains:k=>cs.has(k),toggle:(k,on)=>on?cs.add(k):cs.delete(k)};}
 append(...children){children.forEach(c=>{c.parent=this;this.children.push(c)})}
 replaceChildren(...children){this.children=[];this.append(...children)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}
 contains(node){return this===node||this.children.some(c=>c.contains(node))}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,cb){this.handlers[k]=cb}
 closest(){return this.parent}
 getBoundingClientRect(){return this.bounds}
 get offsetWidth(){return 44}
}
function setup(page='ticket',reduced=false,desktop=false){
 const marker=new Element('div');marker.dataset.charm='snow';
 const winter=new Element('div');const home=new Element('div');winter.append(marker);
 const body=new Element('body');body.dataset.seasonPage=page;
 const splash=new Element('div');splash.hidden=true;
 const footer=new Element('footer');footer.bounds=rect(0,2000,300,100);
 const control=new Element('button');control.bounds=rect(0,1800,100,44);
 const doc=new Element('document');doc.body=body;doc.hidden=false;
 const root=!['home','seasons','profile'].includes(page);
 if(!root){body.dataset.seasonPage='';home.append(marker)}
 doc.querySelector=s=>s.startsWith('.winter-magic')?marker:null;
 doc.querySelectorAll=s=>s.startsWith('a[href]')?[control]:[];
 doc.getElementById=k=>({'view-christmas-flight':root?winter:null,'view-home':root?null:home,'splash':splash,'site-footer':footer})[k]||null;
 doc.createElement=t=>new Element(t);
 const win=new Element('window');win.matchMedia=()=>({matches:reduced});win.innerWidth=desktop?1000:390;win.innerHeight=844;
 const timers=new Map();let id=0;const intervals=new Map();
 const pref=new Map();const location={hash:root?'':'#'+page};
 const ctx={document:doc,window:win,location,sessionStorage:{getItem:k=>pref.get(k)??null,setItem:(k,v)=>pref.set(k,v)},MutationObserver:class{constructor(cb){this.cb=cb}observe(){}},setTimeout:cb=>{timers.set(++id,cb);return id},clearTimeout:id=>timers.delete(id),setInterval:cb=>{intervals.set(++id,cb);return id}};
 vm.runInNewContext(code,ctx);
 const scene=body.children[0];scene.bounds=rect(0,0,win.innerWidth,win.innerHeight);
 const toggle=footer.children[0];
 return {scene,toggle,win,doc,splash,winter,marker,timers,intervals,control,location,ctx};
}
const pages=['ticket','route','discover','book','map','characters','memories','capsule','emotions','music','album','stage','community','home','seasons','profile'];
const kinds=new Set();
for(const page of pages){
 const state=setup(page);
 const {scene,marker,toggle,timers,control,intervals,doc,win}=state;
 assert.equal(marker.children.length,0,'old frame must remain empty');
 assert.equal(scene.hidden,false);
 assert.equal(scene.children[0].children.length,26);
 const flyers=scene.children.slice(2);
 assert.equal(flyers.length,10);
 assert.ok(new Set(flyers.map(b=>b.dataset.charm)).size>=5);
 assert.ok(flyers.filter(b=>b.dataset.charm==='snow').length>=4);
 const burst=scene.children[1];
 const free={closest:()=>null};
 doc.handlers.click({target:free,detail:1,clientX:60,clientY:280});
 assert.equal(burst.children.length,26); [...timers.values()][0]();
 doc.handlers.click({target:{closest:()=>control},detail:1,clientX:60,clientY:280});
 assert.equal(burst.children.length,0);
 for(const b of flyers){
   kinds.add(b.dataset.charm);assert.ok(b.attributes['aria-label']);
   for(let n=0;n<3;n++){
     b.handlers.click();
     assert.equal(burst.children.length,b.dataset.charm==='snow'?26:18);
     assert.equal(timers.size,1);
     assert.ok(b.classList.contains('is-active'));
   }
   const cb=[...timers.values()][0];cb();
   assert.equal(burst.children.length,0);assert.equal(timers.size,0);
 }
 // Cover a moving decoration with a normal button; it must become untappable.
 control.bounds=rect(39,260,70,44);
 [...intervals.values()][0]();
 assert.ok(flyers.every(b=>b.classList.contains('wm-blocked')&&b.tabIndex===-1));
 flyers[0].handlers.click();assert.equal(burst.children.length,0);
 control.bounds=rect(0,1800,100,44);
 [...intervals.values()][0]();
 assert.ok(flyers.every(b=>!b.classList.contains('wm-blocked')&&b.tabIndex===0));
 win.handlers.scroll();assert.ok(scene.classList.contains('wm-scrolling'));
 [...timers.values()][0]();assert.ok(!scene.classList.contains('wm-scrolling'));
 toggle.handlers.click();assert.equal(scene.hidden,true);
 toggle.handlers.click();assert.equal(scene.hidden,false);
 doc.hidden=true;doc.handlers.visibilitychange();assert.equal(scene.hidden,true);
 doc.hidden=false;doc.handlers.visibilitychange();assert.equal(scene.hidden,false);
 state.splash.hidden=false;[...intervals.values()][0]();assert.equal(scene.hidden,true);
 state.splash.hidden=true;[...intervals.values()][0]();assert.equal(scene.hidden,false);
 if(!['home','seasons','profile'].includes(page)){state.winter.hidden=true;[...intervals.values()][0]();assert.equal(scene.hidden,true)}
 vm.runInNewContext(code,state.ctx);assert.equal(state.doc.body.children.length,2);
 console.log('PASS',page,'10 clickables, 26 flakes, tap safety and pause');
}
assert.equal(kinds.size,11);
const reduced=setup('ticket',true);
assert.equal(reduced.scene.hidden,true);reduced.toggle.handlers.click();assert.equal(reduced.scene.hidden,false);
reduced.scene.children[2].handlers.click();assert.equal(reduced.scene.children[1].children.length,0);
const wide=setup('map',false,true);assert.equal(wide.scene.children.length-2,12);assert.equal(wide.scene.children[0].children.length,36);
const root=setup('home');root.location.hash='#profile';root.win.handlers.hashchange();assert.equal(root.scene.children[2].dataset.charm,'cookie');
console.log('All 16 reader views, 11 motifs, reduced motion, desktop counts and root hash navigation passed');
