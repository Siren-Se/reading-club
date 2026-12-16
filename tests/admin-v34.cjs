const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync('assets/js/admin.js','utf8');
function setup(page='index',{signed=true,admin=true,requested='',published=false}={}){
 class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.events={};this.attributes={};this.style={};this.hidden=false;this.value='';this.checked=false;this.disabled=false;this._text='';this.className='';}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}replaceChildren(...nodes){this.children=[];this._text='';this.append(...nodes)}
  set textContent(t){this._text=String(t);this.children=[]}get textContent(){return this._text+this.children.map(n=>n.textContent).join(' ')}
  setAttribute(name,v){this.attributes[name]=v}addEventListener(name,fn){(this.events[name]??=[]).push(fn)}querySelector(sel){return sel==='button[type=submit]'?walk(this).find(x=>x.tagName==='button'&&x.type==='submit'):null}
  reportValidity(){return true}scrollIntoView(){}focus(){}
 }
 const walk=n=>[n,...n.children.flatMap(walk)],html=fs.readFileSync('admin/'+page+'.html','utf8'),ids=new Map([...html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>[m[2],new Node(m[1])]));
 ids.get('admin-shell').hidden=true;if(ids.has('period'))ids.get('period').value='30';
 const nav=['index','participants','seasons','editor','audit'].map(p=>{const n=new Node('a');n.href='https://test/reading-club/admin/'+p+'.html';return n});
 const loc=new URL('https://test/reading-club/admin/'+page+'.html'+requested),redirects=[],calls=[],saved=[],errors=[],winEvents={},doc={body:{dataset:{adminPage:page}},getElementById:id=>ids.get(id)||null,createElement:t=>new Node(t),querySelectorAll:s=>s==='.admin-nav a'?nav:[]};
 loc.assign=loc.replace=v=>redirects.push(v);
 const season={id:'christmas-flight',title:'Рейс до Різдва',book_title:'Святковий роман',author:'Кетрін Волш',published,registration_open:true,implemented:true,preview:true,members:1,stages:11};
 const stages=Array.from({length:11},(_,i)=>({stage_no:i,title:'Етап '+i,reading_range:'Розділ '+i,is_final:i===9,before_ready:true,after_ready:true}));
 const editor={stage_no:2,title:'Етап 2',reading_range:'Розділи 3–5',is_final:false,version:'rev',stage_editable:false,poll_locked:true,before:{intro:'Вступ',focus:'Фокус'},after:{analysis:'Аналіз',discussion:['Питання 1','Питання 2'],editorial:'Майстерня',journal_prompt:'Щоденник',discovery:'Відкриття',poll_question:'Опитування',poll_options:['А','Б']},extras:['postcards','route_stops']};
 const stats={members:1,started:1,main_finished:1,all_finished:1,active7:1,active30:1,new_period:1,completions_period:11,completions_total:11,voters:1,votes:3,journals:4,capsules:1,reviews:1,days:[{date:'2026-12-15',done:2,joined:1},{date:'2026-12-16',done:9,joined:0}],stages:stages.map(x=>({...x,range:x.reading_range,completed:1,votes:0}))};
 let authChange,authAllowed=admin;
 const db={auth:{getUser:async()=>({data:{user:signed?{id:'test-admin'}:null}}),signOut:async()=>({error:null}),onAuthStateChange(fn){authChange=fn}},rpc:async(name,args)=>{calls.push([name,args]);if(name==='rc_admin_status')return {data:authAllowed,error:null};if(!authAllowed)return {error:{code:'42501'}};let p=args.p_data;switch(args.p_action){case 'list':return {data:{profiles:1,seasons:[season]}};case 'overview':return {data:stats};case 'participants':return {data:{total:p.search==='Ніхто'?0:1,stage_count:11,rows:p.search==='Ніхто'?[]:[{name:'Тестова читачка',joined_at:'2026-12-15T18:00:00Z',completed:11,last_read:'2026-12-16T12:00:00Z',last_action:'2026-12-16T12:00:00Z',state:'full'}]}};case 'season':return {data:{...season,draft_editable:false,stages}};case 'editor':return {data:{...editor,stage_no:p.stage_no}};case 'save_stage':saved.push(p);return {data:{ok:true}};case 'audit':return {data:[{action:'save_stage',season_id:season.id,stage_no:2,occurred_at:'2026-12-16T12:00:00Z'}]};default:saved.push(p);return {data:{id:season.id,ok:true}};}}};
 const ctx={document:doc,location:loc,history:{replaceState(a,b,v){loc.href=new URL(v,loc).href}},URL,URLSearchParams,Intl,setTimeout,console:{warn:(...a)=>errors.push(a)},window:{supabase:{createClient:()=>db},addEventListener:(n,f)=>winEvents[n]=f,confirm:()=>true},Date};
 vm.createContext(ctx);vm.runInContext(code,ctx);return {ids,root:ids.get('admin-content'),calls,saved,walk,loc,auth:()=>authChange,winEvents,redirects,errors,revoked:()=>{authAllowed=false}};
}
const settle=async()=>{await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r))};
const click=async node=>{for(const f of node.events.click||[])await f({preventDefault(){}});await settle()};
const submit=async node=>{for(const f of node.events.submit||[])await f({preventDefault(){}});await settle()};
(async()=>{
 for(const page of ['index','participants','seasons','editor','audit']){const t=setup(page,{requested:'?stage=2'});await settle();assert(!t.ids.get('admin-shell').hidden,page+' shell hidden');assert(t.root.textContent.length>40,page+' empty content');assert(!t.root.textContent.includes('Не вдалося'),page+' error '+t.root.textContent);assert(t.calls.every(([n])=>['rc_admin_status','rc_admin_panel'].includes(n)));console.log('PASS admin page',page);}
 const ov=setup();await settle();assert(ov.root.textContent.includes('Завершили весь сезон'));assert(ov.walk(ov.root).filter(x=>x.tagName==='progress').length===11);assert(ov.root.textContent.includes('Загальна залученість'));
 ov.ids.get('period').value='7';for(const fn of ov.ids.get('period').events.change)fn();await settle();assert(ov.calls.some(([n,a])=>a?.p_action==='overview'&&a.p_data.days===7));
 const p=setup('participants');await settle();assert(p.root.textContent.includes('Тестова читачка'));const form=p.walk(p.root).find(n=>n.tagName==='form');p.walk(form).find(n=>n.name==='q').value='Ніхто';await submit(form);assert(p.root.textContent.includes('Немає учасників'));
 const e=setup('editor',{requested:'?stage=2'});await settle();const f=e.walk(e.root).find(n=>n.tagName==='form');const iq=e.walk(f).find(n=>n.name==='poll_question');assert(iq.readOnly);const a=e.walk(f).find(n=>n.name==='analysis');a.value='Оновлений аналіз';await submit(f);assert.equal(e.saved[0].after.analysis,'Оновлений аналіз');assert.equal(e.saved[0].after.poll_question,'Опитування');assert.equal(e.saved[0].version,'rev');assert.deepEqual(JSON.parse(JSON.stringify(e.saved[0].after.poll_options)),['А','Б']);assert(e.ids.get('admin-notice').textContent.includes('збережено'));
 const s=setup('seasons');await settle();assert(s.root.textContent.includes('Публікація зимового сезону'));assert(!s.calls.some(([n,a])=>a?.p_action==='publish'));assert(s.root.textContent.includes('Створити чернетку'));
 const open=setup('seasons',{published:true});await settle();const close=open.walk(open.root).find(n=>n.tagName==='button'&&n.textContent==='Закрити набір');assert(close);await click(close);assert(open.saved.some(p=>p.open===false));
 for(const opts of [{signed:false},{admin:false}]){const t=setup('index',opts);await settle();assert(t.ids.get('admin-shell').hidden);assert.equal(t.root.children.length,0);assert(!t.calls.some(([n])=>n==='rc_admin_panel'));console.log('PASS unauthorized client gate',opts);}
 const revoke=setup();await settle();revoke.revoked();await click(revoke.ids.get('refresh'));assert(revoke.ids.get('admin-shell').hidden);assert.equal(revoke.root.children.length,0);
 const logout=setup();await settle();logout.auth()('SIGNED_OUT',null);assert(logout.ids.get('admin-shell').hidden);assert.equal(logout.root.children.length,0);
 console.log('PASS overview metrics, time filter, participants search, editor save + frozen polls, seasons publication opt-in, enrollment action, revocation/logout');
})().catch(e=>{console.error(e);process.exit(1)});
