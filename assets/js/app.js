'use strict';
(() => {
 const $=id=>document.getElementById(id), show=(id,on=true)=>{$(id).hidden=!on;};
 const SUPABASE_URL='https://ryiwxvvjwrutphhherhi.supabase.co';
 const KEY='sb_publishable_Da-mtVkijGC4mG27Tl0Whg_f9Vk2HOO';
 const REDIRECT='https://siren-se.github.io/reading-club/';
 const season='christmas-flight';
 let db,user=null,profile=null,joined=false,stages=[],done=new Set(),selected=null,epoch=0,authReady=false,refreshPending=null,currentView=null;
 function notice(message='',bad=false){$('notice').textContent=message;$('notice').classList.toggle('error',bad);show('notice',!!message);}
 function check(r){if(r.error)throw r.error;return r.data;}
 function fail(e){notice('Не вдалося виконати дію. Спробуй ще раз або звернися до адміністратора.',true);console.warn('Reading Club:',e?.code||e?.name||'request failed');}
 function run(fn){return async event=>{event?.preventDefault();try{await fn();}catch(e){fail(e);}};}
 function setView(name,{scroll=true}={}){
 const allowed=['home','seasons','profile','christmas-flight'];
 if(!allowed.includes(name)||(!user&&name!=='home'))name='home';
 if(user&&!profile&&name!=='home'&&name!=='profile')name='profile';
 if(name!=='christmas-flight'){selected=null;show('stage-detail',false);}
 if(authReady&&location.hash&&location.hash!=='#'+name)history.replaceState(null,'',location.pathname+location.search+'#'+name);
 const changed=currentView!==name;currentView=name;
 for(const view of allowed){const el=$('view-'+view);show('view-'+view,view===name);if(view!==name)el.classList.remove('page-enter');}
 if(changed){const active=$('view-'+name);active.classList.remove('page-enter');void active.offsetWidth;active.classList.add('page-enter');}
 document.body.classList.toggle('home-visible',name==='home');
 document.body.classList.toggle('winter-visible',name==='christmas-flight');
 for(const a of document.querySelectorAll('[data-nav]')){if(a.dataset.nav===(name==='christmas-flight'?'seasons':name))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 if(scroll&&changed)window.scrollTo(0,0);
 }
 function navigate(name){if(location.hash!=='#'+name)location.hash=name;setView(name);}
 function routeFromHash(){if(!authReady)return;const name=location.hash.slice(1);setView(['home','seasons','profile','christmas-flight'].includes(name)?name:(user?(profile?'seasons':'profile'):'home'));}
 function authChrome(){show('club-nav',!!user);show('enter-club',!!user);show('login',!user);document.body.classList.toggle('has-nav',!!user);}
 function intro(force=false){if(!$('splash').hidden)return;let seen=false;try{seen=sessionStorage.getItem('rc-intro-v5')==='1';}catch{}if(!force&&(seen||new URLSearchParams(location.search).has('code')||new URLSearchParams(location.search).has('error')||matchMedia('(prefers-reduced-motion: reduce)').matches))return;$('splash').classList.remove('leaving');const prior=document.activeElement;const blocks=['site-header','site-main','site-footer','club-nav'].map($);blocks.forEach(e=>e.inert=true);show('splash');$('skip-intro').focus({preventScroll:true});let closed=false;const listeners=new AbortController();const close=()=>{if(closed)return;closed=true;listeners.abort();$('splash').classList.add('leaving');try{sessionStorage.setItem('rc-intro-v5','1');}catch{}setTimeout(()=>{show('splash',false);blocks.forEach(e=>e.inert=false);if(prior&&prior!==document.body&&prior.isConnected)prior.focus({preventScroll:true});else document.querySelector('.brand')?.focus({preventScroll:true});},350);};$('skip-intro').addEventListener('click',close,{once:true,signal:listeners.signal});$('splash').addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Tab'){e.preventDefault();$('skip-intro').focus();}},{signal:listeners.signal});setTimeout(close,2350);}
 window.addEventListener('hashchange',routeFromHash);
 for(const button of document.querySelectorAll('[data-terminal]'))button.addEventListener('click',()=>{const target=$(button.dataset.terminal);if(currentView==='christmas-flight'&&target)target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});});
 function renderTicket(){const issued=joined&&!!profile;show('boarding',true);$('boarding').dataset.issued=String(issued);$('passenger').textContent=issued?profile.display_name:'Майбутній читач';$('ticket-state').textContent=issued?'КВИТОК ВИДАНО':'ЗРАЗОК · НЕ ВИДАНО';$('ticket-caption').textContent=issued?'Твій єдиний квиток на цей сезон. Він зберігається разом із профілем.':'Зразок. Персональний квиток буде видано один раз після відкриття сезону та приєднання.';show('board-preview',!issued);}

 $('replay-intro').addEventListener('click',()=>intro(true));
 document.addEventListener('visibilitychange',()=>document.body.classList.toggle('motion-paused',document.hidden));
 document.body.classList.add('home-visible');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=$('library-scene');
 if(scene){scene.addEventListener('pointermove',e=>{if(motion.matches||e.pointerType==='touch')return;const b=scene.getBoundingClientRect();if(!b.width||!b.height)return;scene.style.setProperty('--rx',((.5-(e.clientY-b.top)/b.height)*7).toFixed(2)+'deg');scene.style.setProperty('--ry',(((e.clientX-b.left)/b.width-.5)*9).toFixed(2)+'deg');});scene.addEventListener('pointerleave',()=>{scene.style.setProperty('--rx','0deg');scene.style.setProperty('--ry','0deg');});}
 const seasonBook=$('season-book');
 if(seasonBook){seasonBook.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||motion.matches||e.detail===0)return;e.preventDefault();if(seasonBook.classList.contains('opening'))return;seasonBook.classList.add('opening');setTimeout(()=>{seasonBook.classList.remove('opening');if(location.hash==='#seasons'||!location.hash)navigate('christmas-flight');},360);});}

 document.querySelector('[data-home-anchor]').addEventListener('click',e=>{e.preventDefault();$('about-club').focus({preventScroll:true});$('about-club').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
 function reset(){profile=null;$('reader-welcome').textContent='';$('library-status').textContent='Готується до відкриття';joined=false;stages=[];done=new Set();selected=null;['profile','logout','join','route','stage-detail'].forEach(x=>show(x,false));$('display-name').value='';renderTicket();$('stage-content').replaceChildren();$('stages').replaceChildren();$('season-status').textContent='Сезон готується до відкриття.';}
 async function refresh(){
 const token=++epoch;const u=check(await db.auth.getUser());if(token!==epoch)return;
 user=u?.user||null;reset();authChrome();$('login').disabled=false;
 if(!user){authReady=true;navigate('home');return;}
 show('profile');show('logout');
 let result=check(await db.from('profiles').select('display_name').eq('user_id',user.id).maybeSingle());
 if(token!==epoch)return;profile=result;authReady=true;authChrome();if(!profile)navigate('profile');else routeFromHash();$('reader-welcome').textContent=profile?'Раді бачити тебе, '+profile.display_name+'!':'';
 $('display-name').value=profile?.display_name||(typeof user.user_metadata?.name==='string'?user.user_metadata.name.slice(0,80):'');
 $('greeting').textContent=profile?'Вітаємо, '+profile.display_name+'!':'Створи свій читацький профіль';
 const s=check(await db.from('seasons').select('id').eq('id',season).maybeSingle());if(token!==epoch)return;
 if(!s){$('season-status').textContent='Сезон ще не відкрито. Профіль можна створити вже зараз.';return;}
 $('season-status').textContent='Сезон відкрито. Читай у своєму темпі.';$('library-status').textContent='Відкрито для читачів';
 if(!profile){$('season-status').textContent='Спочатку збережи читацьке ім’я.';return;}
 const m=check(await db.from('memberships').select('season_id').eq('user_id',user.id).eq('season_id',season).maybeSingle());if(token!==epoch)return;
 joined=!!m;show('join',!joined);renderTicket();show('route',joined);
 if(!joined)return;
 $('passenger').textContent=profile.display_name;
 const [a,b]=await Promise.all([db.from('stages').select('stage_no,title,reading_range').eq('season_id',season).order('stage_no'),db.from('stage_progress').select('stage_no').eq('user_id',user.id).eq('season_id',season)]);
 if(token!==epoch)return;stages=check(a);done=new Set(check(b).map(x=>x.stage_no));renderStages();
 }
 function renderStages(){
 const root=$('stages');root.replaceChildren();$('meter').max=Math.max(stages.length,1);$('meter').value=done.size;$('progress-text').textContent=done.size+' із '+stages.length+' етапів завершено';
 for(const s of stages){const b=document.createElement('button');b.type='button';b.className='stage';const num=document.createElement('span');num.textContent=String(s.stage_no).padStart(2,'0');const title=document.createElement('span');title.textContent=s.title;const sub=document.createElement('small');sub.textContent=s.reading_range;title.append(sub);const status=document.createElement('span');status.textContent=done.has(s.stage_no)?'ПРОЙДЕНО':'ВІДКРИТИ';b.append(num,title,status);b.addEventListener('click',run(()=>openStage(s)));root.append(b);}
 }
 async function openStage(s){
 const token=epoch;selected=s;show('stage-detail');$('stage-title').textContent=s.title;$('stage-range').textContent=s.reading_range;$('stage-content').replaceChildren();show('complete',false);
 const rows=check(await db.from('stage_materials').select('phase,content').eq('season_id',season).eq('stage_no',s.stage_no).order('phase',{ascending:false}));
 if(token!==epoch||selected!==s)return;
 if(!rows.length){$('stage-content').textContent='Матеріали цього етапу ще готуються.';}else{show('complete',!done.has(s.stage_no)&&rows.some(row=>row.phase==='before'));}
 for(const row of rows){const heading=document.createElement('h3');heading.textContent=row.phase==='before'?'Перед читанням':'Після читання';const section=document.createElement('div');section.className='material';section.append(heading);for(const [key,value] of Object.entries(row.content||{})){if(typeof value==='string'||Array.isArray(value)&&value.every(v=>typeof v==='string')){const p=document.createElement('p');p.textContent=Array.isArray(value)?value.join('\n• '):value;section.append(p);}}$('stage-content').append(section);}
 $('stage-detail').scrollIntoView({behavior:'smooth',block:'start'});
 }
 function loadAccount(){if(!refreshPending)refreshPending=refresh().finally(()=>{refreshPending=null;});return refreshPending;}
 async function boot(){
 intro();
 if(!window.supabase){notice('Не вдалося завантажити сервіс входу. Онови сторінку.',true);return;}
 db=window.supabase.createClient(SUPABASE_URL,KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
 $('login').addEventListener('click',run(async()=>{const b=$('login');b.disabled=true;try{check(await db.auth.signInWithOAuth({provider:'custom:telegram',options:{redirectTo:REDIRECT}}));}finally{b.disabled=false;}}));
 $('logout').addEventListener('click',run(async()=>{check(await db.auth.signOut());++epoch;user=null;reset();authChrome();navigate('home');notice('Ти вийшла з акаунта.');}));
 $('profile-form').addEventListener('submit',run(async()=>{if(!user)return;const name=$('display-name').value.trim();if(!name||name.length>80)return;const first=!profile;const table=db.from('profiles');check(await(profile?table.update({display_name:name}).eq('user_id',user.id):table.insert({user_id:user.id,display_name:name})));await refresh();if(first)navigate('seasons');notice('Профіль збережено.');}));
 $('join').addEventListener('click',run(async()=>{if(!user||!profile||joined||$('join').disabled)return;$('join').disabled=true;try{const result=await db.from('memberships').insert({user_id:user.id,season_id:season});if(result.error&&result.error.code!=='23505')throw result.error;await refresh();if(joined)notice('Посадковий талон готовий.');}finally{$('join').disabled=false;}}));
 $('complete').addEventListener('click',run(async()=>{if(!user||!joined||!selected)return;const s=selected;check(await db.from('stage_progress').insert({user_id:user.id,season_id:season,stage_no:s.stage_no}));done.add(s.stage_no);renderStages();if(selected===s)await openStage(s);notice('Етап завершено.');}));
 const params=new URLSearchParams(location.search);if(params.has('error')||params.has('error_description')){notice('Вхід не завершено. Перевір налаштування Telegram або спробуй ще раз.',true);history.replaceState(null,'',location.pathname);}
 db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){++epoch;user=null;reset();authChrome();navigate('home');}else if(event==='SIGNED_IN'&&session?.user?.id!==user?.id){setTimeout(()=>loadAccount().catch(fail),0);}});
 const session=check(await db.auth.getSession());if(session?.session)await loadAccount();else{authReady=true;$('login').disabled=false;authChrome();routeFromHash();}
 }
 boot().catch(fail);
})();