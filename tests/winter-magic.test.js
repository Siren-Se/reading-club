const vm=require('vm');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/../assets/js/winter-magic.js','utf8');
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.hidden=true;this.textContent='';this.handlers={};this.attributes={};this.styles={};this.style={setProperty:(k,v)=>this.styles[k]=v};const classes=new Set();this.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)}}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,cb){this.handlers[k]=cb}
 closest(s){return this.parent}
 get offsetWidth(){return 54}
}
function setup(kind,reduced=false,within=true){
 const root=new Element('div');root.dataset.charm=kind;root.parent=within?{}:null;
 const doc=new Element('document');doc.querySelector=()=>root;doc.createElement=t=>new Element(t);
 const timers=new Map();let id=0;
 const ctx={document:doc,window:{matchMedia:()=>({matches:reduced})},setTimeout:cb=>{timers.set(++id,cb);return id},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(code,ctx);
 return {root,doc,timers,ctx};
}
const all=['snow','cookie','mistletoe','gift','bell','candle','ornament','star'];
for(const kind of all){
 const {root,doc,timers,ctx}=setup(kind);
 assert.equal(root.hidden,false);assert.equal(root.children.length,1);assert.equal(root.dataset.ready,'true');
 const [button]=root.children;
 assert.equal(button.type,'button');assert.ok(button.attributes['aria-label']);
 const [ambient,bursts,art,copy,sparkle]=button.children;
 assert.equal(art.attributes['aria-hidden'],'true');
 assert.equal(ambient.children.length,kind==='snow'?7:0);
 const status=copy.children[1], initial=status.textContent;
 for(let i=0;i<10;i++){
   button.handlers.click();assert.ok(root.classList.contains('is-active'));
   assert.equal(bursts.children.length,kind==='snow'?14:9);
   assert.equal(timers.size,1);
   assert.notEqual(status.textContent,initial);
 }
 [...timers.values()][0]();assert.equal(bursts.children.length,0);assert.equal(timers.size,0);
 assert.equal(root.classList.contains('is-active'),false);
 button.handlers.click();doc.hidden=true;doc.handlers.visibilitychange();assert.equal(bursts.children.length,0);
 vm.runInNewContext(code,ctx);assert.equal(root.children.length,1);
 const reduced=setup(kind,true).root;
 reduced.children[0].handlers.click();
 assert.equal(reduced.children[0].children[1].children.length,0);
 assert.equal(reduced.classList.contains('is-active'),false);
 assert.notEqual(reduced.children[0].children[3].children[1].textContent,initial);
 console.log('PASS '+kind+' (10 repeated clicks, cleanup, reduced motion, idempotent init)');
}
assert.equal(setup('wrong').root.hidden,true);
assert.equal(setup('snow',false,false).root.hidden,true);
console.log('All interaction unit tests passed.');
