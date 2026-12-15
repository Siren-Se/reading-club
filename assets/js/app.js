'use strict';
(() => {
 const $=id=>document.getElementById(id), show=(id,on=true)=>{$(id).hidden=!on;};
 const SUPABASE_URL='https://ryiwxvvjwrutphhherhi.supabase.co';
 const KEY='sb_publishable_Da-mtVkijGC4mG27Tl0Whg_f9Vk2HOO';
 const REDIRECT='https://siren-se.github.io/reading-club/';
 const season='christmas-flight';
 let db,user=null,profile=null,joined=false,stages=[],done=new Set(),selected=null,epoch=0;
 function notice(message='',bad=false){$('notice').textContent=message;$('notice').classList.toggle('error',bad);show('notice',!!message);}
 function check(r){if(r.error)throw r.error;return r.data;}
 function fail(e){notice('Не вдалося виконати дію. Спробуй ще раз або звернися до адміністратора.',true);console.warn('Reading Club:',e?.code||e?.name||'request failed');}
 function run(fn){return async event=>{event?.preventDefault();try{await fn();}catch(e){fail(e);}};}
 function setView(name,{scroll=true}={}){
 const allowed=['home','seasons','profile','christmas-flight'];
 if(!allowed.includes(name)||(!user&&name!=='home'))name='home';
 if(user&&!profile&&name!=='home'&&name!=='profile')name='profile';
 for(const view of allowed)show('view-'+view,view===name);
 for(const a of document.querySelectorAll('[data-nav]')){if(a.dataset.nav===(name==='christmas-flight'?'seasons':name))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 if(scroll)window.scrollTo(0,0);
 }
 function navigate(name){if(location.hash!=='#'+name)location.hash=name;setView(name);}
 function routeFromHash(){const name=location.hash.slice(1);setView(['home','seasons','profile','christmas-flight'].includes(name)?name:(user?(profile?'seasons':'profile'):'home'));}
 function authChrome(){show('club-nav',!!user);show('enter-club',!!user);show('login',!user);document.body.classList.toggle('has-nav',!!user);}
 function intro(){let seen=false;try{seen=sessionStorage.getItem('rc-intro-v2')==='1';}catch{}if(seen||new URLSearchParams(location.search).has('code')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;show('splash');const close=()=>{show('splash',false);try{sessionStorage.setItem('rc-intro-v2','1');}catch{}};$('skip-intro').addEventListener('click',close,{once:true});setTimeout(close,2700);}
 window.addEventListener('hashchange',routeFromHash);
 function reset(){profile=null;joined=false;stages=[];done=new Set();selected=null;['profile','logout','join','boarding','route','stage-detail'].forEach(x=>show(x,false));$('display-name').value='';$('passenger').textContent='';$('stage-content').replaceChildren();$('stages').replaceChildren();$('season-status').textContent='Сезон готується до відкриття.';}
 async function refresh(){
 const token=++epoch;const u=check(await db.auth.getUser());if(token!==epoch)return;
 user=u?.user||null;reset();authChrome();$('login').disabled=false;
 if(!user){navigate('home');return;}
 show('profile');show('logout');
 let result=check(await db.from('profiles').select('display_name').eq('user_id',user.id).maybeSingle());
 if(token!==epoch)return;profile=result;authChrome();routeFromHash();
 $('display-name').value=profile?.display_name||(typeof user.user_metadata?.name==='string'?user.user_metadata.name.slice(0,80):'');
 $('greeting').textContent=profile?'Вітаємо, '+profile.display_name+'!':'Створи свій читацький профіль';
 const s=check(await db.from('seasons').select('id').eq('id',season).maybeSingle());if(token!==epoch)return;
 if(!s){$('season-status').textContent='Сезон ще не відкрито. Профіль можна створити вже зараз.';return;}
 $('season-status').textContent='Сезон відкрито. Читай у своєму темпі.';
 if(!profile){$('season-status').textContent='Спочатку збережи читацьке ім’я.';return;}
 const m=check(await db.from('memberships').select('season_id').eq('user_id',user.id).eq('season_id',season).maybeSingle());if(token!==epoch)return;
 joined=!!m;show('join',!joined);show('boarding',joined);show('route',joined);
 if(!joined)return;
 $('passenger').textContent=profile.display_name;
 const [a,b]=await Promise.all([db.from('stages').select('stage_no,title,reading_range').eq('season_id',season).order('stage_no'),db.from('stage_progress').select('stage_no').eq('user_id',user.id).eq('season_id',season)]);
 if(token!==epoch)return;stages=check(a);done=new Set(check(b).map(x=>x.stage_no));renderStages();
 }
 function renderStages(){
 const root=$('stages');root.replaceChildren();$('meter').max=Math.max(stages.length,1);$('meter').value=done.size;$('progress-text').textContent=done.size+' із '+stages.length+' етапів завершено';
 for(const s of stages){const b=document.createElement('button');b.type='button';b.className='stage';const num=document.createElement('span');num.textContent=String(s.stage_no).padStart(2,'0');const title=document.createElement('span');title.textContent=s.title;const sub=document.createElement('small');sub.textContent=s.reading_range;title.append(sub);const status=document.createElement('span');status.textContent=done.has(s.stage_no)?'✓':'›';b.append(num,title,status);b.addEventListener('click',run(()=>openStage(s)));root.append(b);}
 }
 async function openStage(s){
 const token=epoch;selected=s;show('stage-detail');$('stage-title').textContent=s.title;$('stage-range').textContent=s.reading_range;$('stage-content').replaceChildren();show('complete',!done.has(s.stage_no));
 const rows=check(await db.from('stage_materials').select('phase,content').eq('season_id',season).eq('stage_no',s.stage_no).order('phase',{ascending:false}));
 if(token!==epoch||selected!==s)return;
 if(!rows.length){$('stage-content').textContent='Матеріали цього етапу ще готуються.';show('complete',false);}
 for(const row of rows){const heading=document.createElement('h3');heading.textContent=row.phase==='before'?'Перед читанням':'Після читання';const section=document.createElement('div');section.className='material';section.append(heading);for(const [key,value] of Object.entries(row.content||{})){if(typeof value==='string'||Array.isArray(value)&&value.every(v=>typeof v==='string')){const p=document.createElement('p');p.textContent=Array.isArray(value)?value.join('\n• '):value;section.append(p);}}$('stage-content').append(section);}
 $('stage-detail').scrollIntoView({behavior:'smooth',block:'start'});
 }
 async function boot(){
 intro();
 if(!window.supabase){notice('Не вдалося завантажити сервіс входу. Онови сторінку.',true);return;}
 db=window.supabase.createClient(SUPABASE_URL,KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
 $('login').addEventListener('click',run(async()=>{const b=$('login');b.disabled=true;try{check(await db.auth.signInWithOAuth({provider:'custom:telegram',options:{redirectTo:REDIRECT}}));}finally{b.disabled=false;}}));
 $('logout').addEventListener('click',run(async()=>{check(await db.auth.signOut());++epoch;user=null;reset();authChrome();navigate('home');notice('Ти вийшла з акаунта.');}));
 $('profile-form').addEventListener('submit',run(async()=>{if(!user)return;const name=$('display-name').value.trim();if(!name||name.length>80)return;const first=!profile;const table=db.from('profiles');check(await(profile?table.update({display_name:name}).eq('user_id',user.id):table.insert({user_id:user.id,display_name:name})));await refresh();if(first)navigate('seasons');notice('Профіль збережено.');}));
 $('join').addEventListener('click',run(async()=>{if(!user||!profile)return;check(await db.from('memberships').insert({user_id:user.id,season_id:season}));await refresh();notice('Посадковий талон створено.');}));
 $('complete').addEventListener('click',run(async()=>{if(!user||!joined||!selected)return;const s=selected;check(await db.from('stage_progress').insert({user_id:user.id,season_id:season,stage_no:s.stage_no}));done.add(s.stage_no);renderStages();await openStage(s);notice('Етап завершено.');}));
 const params=new URLSearchParams(location.search);if(params.has('error')||params.has('error_description')){notice('Вхід не завершено. Перевір налаштування Telegram або спробуй ще раз.',true);history.replaceState(null,'',location.pathname);}
 db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){++epoch;user=null;reset();authChrome();navigate('home');}else if(event==='SIGNED_IN'&&session?.user?.id!==user?.id){setTimeout(()=>refresh().catch(fail),0);}});
 const session=check(await db.auth.getSession());if(session?.session)await refresh();else{$('login').disabled=false;authChrome();routeFromHash();}
 }
 boot().catch(fail);
})();