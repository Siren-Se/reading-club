'use strict';
(() => {
 const $=id=>document.getElementById(id), show=(id,on=true)=>{$(id).hidden=!on;};
 const SUPABASE_URL='https://ryiwxvvjwrutphhherhi.supabase.co';
 const KEY='sb_publishable_Da-mtVkijGC4mG27Tl0Whg_f9Vk2HOO';
 const REDIRECT='https://siren-se.github.io/reading-club/';
 const season='christmas-flight';
 let db,user=null,profile=null,joined=false,stages=[],done=new Set(),selected=null,epoch=0,authReady=false,refreshPending=null,currentView=null,journeyRevision=0,journeyRows=[];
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
 function resetJourney(){++journeyRevision;journeyRows=[];renderJourney();}
 function renderJourney(){
 const stops=$('journey-stops'),memories=$('memory-grid'),notes=$('character-notes'),detail=$('journey-detail');stops.replaceChildren();memories.replaceChildren();notes.replaceChildren();detail.replaceChildren();show('journey-detail',false);
 const items=joined?stages:[];const available=new Map(journeyRows.filter(r=>done.has(r.stage_no)).map(r=>[r.stage_no,r.content||{}]));const total=items.length||11;
 $('journey-progress').textContent=joined?done.size+' із '+total+' читацьких етапів завершено':'Отримай квиток, щоб розпочати подорож';
 $('memory-count').textContent=available.size+' / '+total;
 for(let i=0;i<total;i++){
 const s=items[i],num=s?.stage_no??i,finished=!!s&&done.has(num),material=available.get(num);
 const b=el('button',String(num).padStart(2,'0'),'map-stop');b.type='button';b.disabled=!s;b.dataset.finished=String(finished);b.setAttribute('aria-label',s?String(num)+' '+s.title+(finished?' — завершено':' — не завершено'):'Етап '+num+' — очікує');b.addEventListener('click',()=>{if(!joined||!s)return;detail.replaceChildren(el('h3',s.title),el('p',s.reading_range),el('p',finished?'Етап завершено.':'Етап ще не завершено.','fine'));if(typeof material?.discovery==='string')detail.append(el('p',material.discovery));const go=el('button','До матеріалів етапу','primary');go.type='button';go.addEventListener('click',run(()=>openStage(s)));detail.append(go);show('journey-detail',true);});stops.append(b);
 const tile=el('article',undefined,'memory-stamp');tile.dataset.unlocked=String(!!material);tile.append(el('span',String(num).padStart(2,'0'),'stamp-number'),el('span',material?'✦':'◇','stamp-symbol'),el('strong',typeof material?.discovery==='string'?material.discovery:'Спогад ще закрито'));memories.append(tile);
 }
 for(const s of items){const m=available.get(s.stage_no);if(!m||!Array.isArray(m.discussion))continue;const questions=m.discussion.filter(x=>typeof x==='string'&&/Моллі|Ендрю|геро[їяів]|герої|попутник/iu.test(x));if(!questions.length)continue;const card=el('details',undefined,'character-entry');card.append(el('summary',s.title));const ul=el('ul');for(const q of questions)ul.append(el('li',q));card.append(ul);notes.append(card);}
 if(!notes.childElementCount)notes.append(el('p',joined?'Нотатки з’являться після завершення відповідних етапів.':'Нотатки відкриються після приєднання до сезону та читання.','fine'));
 }
 async function loadJourney(){
 const revision=++journeyRevision,token=epoch,uid=user?.id;
 if(!joined||!uid){journeyRows=[];renderJourney();return;}
 try{const data=check(await db.from('stage_materials').select('stage_no,content').eq('season_id',season).eq('phase','after').order('stage_no'));if(revision!==journeyRevision||token!==epoch||uid!==user?.id||!joined)return;journeyRows=data.filter(r=>done.has(r.stage_no));renderJourney();}
 catch(e){if(revision!==journeyRevision||token!==epoch||uid!==user?.id)return;journeyRows=[];renderJourney();$('journey-progress').textContent='Не вдалося завантажити спогади. Онови сторінку.';}
 }
 function reset(){profile=null;$('reader-welcome').textContent='';$('library-status').textContent='Готується до відкриття';joined=false;stages=[];done=new Set();selected=null;resetJourney();['profile','logout','join','route','stage-detail'].forEach(x=>show(x,false));$('display-name').value='';renderTicket();$('stage-content').replaceChildren();stageMessage('');$('stages').replaceChildren();$('season-status').textContent='Сезон готується до відкриття.';}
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
 if(token!==epoch)return;stages=check(a);done=new Set(check(b).map(x=>x.stage_no));renderStages();await loadJourney();
 }
 function renderStages(){
 const root=$('stages');root.replaceChildren();$('meter').max=Math.max(stages.length,1);$('meter').value=done.size;$('progress-text').textContent=done.size+' із '+stages.length+' етапів завершено';
 for(const s of stages){const b=document.createElement('button');b.type='button';b.className='stage';const num=document.createElement('span');num.textContent=String(s.stage_no).padStart(2,'0');const title=document.createElement('span');title.textContent=s.title;const sub=document.createElement('small');sub.textContent=s.reading_range;title.append(sub);const status=document.createElement('span');status.textContent=done.has(s.stage_no)?'ПРОЙДЕНО':'ВІДКРИТИ';b.append(num,title,status);b.addEventListener('click',run(()=>openStage(s)));root.append(b);}
 }
 function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
 function stageMessage(text,bad=false){$('stage-feedback').textContent=text;$('stage-feedback').classList.toggle('error',bad);}
 function textSection(root,title,value){if(typeof value!=='string'&&!(Array.isArray(value)&&value.every(v=>typeof v==='string')))return;const block=el('section',undefined,'reading-block');block.append(el('h4',title));if(Array.isArray(value)){const ul=el('ul');for(const item of value)ul.append(el('li',item));block.append(ul);}else block.append(el('p',value));root.append(block);}
 async function readerTools(root,content,s,token){
 const uid=user?.id;if(!uid||!joined)return;
 const base=t=>db.from(t).select('*').eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no).maybeSingle();
 const [vr,jr]=await Promise.all([base('reader_votes'),base('journal_entries')]);
 if(token!==epoch||selected!==s||user?.id!==uid)return;
 let vote=check(vr),entry=check(jr);
 const active=()=>token===epoch&&selected===s&&user?.id===uid&&joined;
 const keys={user_id:uid,season_id:season,stage_no:s.stage_no};
 const save=async(table,exists,payload)=>{let query=db.from(table);let result=await(exists?query.update(payload).eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no):query.insert({...keys,...payload}));if(!exists&&result.error?.code==='23505')result=await db.from(table).update(payload).eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no);check(result);};
 if(typeof content.poll_question==='string'&&Array.isArray(content.poll_options)){
 const form=el('form',undefined,'reading-block reading-form');const field=el('fieldset');field.append(el('legend',content.poll_question));const opts=content.poll_options.filter(v=>typeof v==='string');
 for(const option of opts){const label=el('label',undefined,'vote-option');const input=el('input');input.type='radio';input.name='vote';input.value=option;input.checked=vote?.choice===option;input.required=true;label.append(input,el('span',option));field.append(label);}
 const submit=el('button',vote?'Оновити відповідь':'Зберегти відповідь','primary');submit.type='submit';form.append(el('h4','Голосування'),field,submit,el('p','Твій вибір зберігається приватно. Спільні підсумки поки не відображаються.','fine'));
 form.addEventListener('submit',async e=>{e.preventDefault();if(!active()||submit.disabled)return;const choice=new FormData(form).get('vote');if(!opts.includes(choice))return;submit.disabled=true;try{await save('reader_votes',!!vote,{choice});vote={choice};if(active()){submit.textContent='Оновити відповідь';stageMessage('Відповідь збережено.');}}catch(err){if(active())stageMessage('Не вдалося зберегти відповідь. Спробуй ще раз.',true);}finally{submit.disabled=false;}});
 root.append(form);
 }
 const form=el('form',undefined,'reading-block reading-form');form.append(el('h4','Мій щоденник'),el('p',typeof content.journal_prompt==='string'?content.journal_prompt:'Запиши власні враження.'));
 const field=(labelText,id,limit,value)=>{const label=el('label',labelText);label.htmlFor=id;const area=el('textarea');area.id=id;area.maxLength=limit;area.rows=4;area.value=value||'';form.append(label,area);return area;};
 const notes=field('Мої думки','reader-notes',20000,entry?.notes);
 const quote=field('Улюблена коротка цитата','reader-quote',2000,entry?.favorite_quote);
 const label=el('label','Моя емоція');label.htmlFor='reader-emotion';const emotion=el('select');emotion.id='reader-emotion';
 for(const [v,t] of [['','Не обрано'],['sad','Сум'],['anxious','Тривога'],['calm','Спокій'],['tender','Ніжність'],['happy','Радість'],['delighted','Захват'],['other','Інша емоція']]){const opt=el('option',t);opt.value=v;emotion.append(opt);}emotion.value=entry?.emotion||'';
 const submit=el('button','Зберегти щоденник','primary');submit.type='submit';form.append(label,emotion,submit,el('p','Записи доступні лише тобі серед учасників клубу.','fine'));
 form.addEventListener('submit',async e=>{e.preventDefault();if(!active()||submit.disabled)return;const payload={notes:notes.value,favorite_quote:quote.value,emotion:emotion.value||null};submit.disabled=true;try{await save('journal_entries',!!entry,payload);entry=payload;if(active())stageMessage('Щоденник збережено.');}catch(err){if(active())stageMessage('Не вдалося зберегти щоденник. Спробуй ще раз.',true);}finally{submit.disabled=false;}});root.append(form);
 }
 async function openStage(s){
 const token=epoch;selected=s;show('stage-detail');$('stage-title').textContent=s.title;$('stage-range').textContent=s.reading_range;$('stage-content').replaceChildren();stageMessage('');show('complete',false);
 const rows=check(await db.from('stage_materials').select('phase,content').eq('season_id',season).eq('stage_no',s.stage_no).order('phase',{ascending:false}));
 if(token!==epoch||selected!==s)return;
 if(!rows.length){$('stage-content').textContent='Матеріали цього етапу ще готуються.';return;}
 const before=rows.find(r=>r.phase==='before'),after=rows.find(r=>r.phase==='after');
 if(before){const section=el('div',undefined,'material before-material');section.append(el('h3','Перед читанням'));textSection(section,'Вступ',before.content.intro);textSection(section,'На що звернути увагу',before.content.focus);$('stage-content').append(section);}
 if(after&&done.has(s.stage_no)){const section=el('div',undefined,'material after-material');section.append(el('h3','Після читання'));textSection(section,'Між рядками',after.content.analysis);textSection(section,'Обговорімо',after.content.discussion);textSection(section,'Тематичне відкриття (ілюстрації готуються)',after.content.discovery);$('stage-content').append(section);await readerTools(section,after.content,s,token);}
 else if(before){$('stage-content').append(el('p','Літературний розбір, голосування та щоденник відкриються після позначення етапу завершеним.','stage-lock'));show('complete',!done.has(s.stage_no));}
 if(token!==epoch||selected!==s)return;
 $('complete').textContent=s.stage_no===0?'Завершити знайомство':'Позначити прочитаним';
 $('stage-detail').scrollIntoView({behavior:motion.matches?'auto':'smooth',block:'start'});
 }
 function loadAccount(){if(!refreshPending)refreshPending=refresh().finally(()=>{refreshPending=null;});return refreshPending;}
 async function boot(){
 renderJourney();intro();
 if(!window.supabase){notice('Не вдалося завантажити сервіс входу. Онови сторінку.',true);return;}
 db=window.supabase.createClient(SUPABASE_URL,KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
 $('login').addEventListener('click',run(async()=>{const b=$('login');b.disabled=true;try{check(await db.auth.signInWithOAuth({provider:'custom:telegram',options:{redirectTo:REDIRECT}}));}finally{b.disabled=false;}}));
 $('logout').addEventListener('click',run(async()=>{check(await db.auth.signOut());++epoch;user=null;reset();authChrome();navigate('home');notice('Ти вийшла з акаунта.');}));
 $('profile-form').addEventListener('submit',run(async()=>{if(!user)return;const name=$('display-name').value.trim();if(!name||name.length>80)return;const first=!profile;const table=db.from('profiles');check(await(profile?table.update({display_name:name}).eq('user_id',user.id):table.insert({user_id:user.id,display_name:name})));await refresh();if(first)navigate('seasons');notice('Профіль збережено.');}));
 $('join').addEventListener('click',run(async()=>{if(!user||!profile||joined||$('join').disabled)return;$('join').disabled=true;try{const result=await db.from('memberships').insert({user_id:user.id,season_id:season});if(result.error&&result.error.code!=='23505')throw result.error;await refresh();if(joined)notice('Посадковий талон готовий.');}finally{$('join').disabled=false;}}));
 $('complete').addEventListener('click',run(async()=>{if(!user||!joined||!selected||$('complete').disabled)return;const s=selected,token=epoch;$('complete').disabled=true;try{const r=await db.from('stage_progress').insert({user_id:user.id,season_id:season,stage_no:s.stage_no});if(r.error&&r.error.code!=='23505')throw r.error;if(token!==epoch)return;done.add(s.stage_no);renderStages();await loadJourney();if(token!==epoch)return;if(selected===s){await openStage(s);stageMessage('Етап завершено.');}}finally{$('complete').disabled=false;}}));
 const params=new URLSearchParams(location.search);if(params.has('error')||params.has('error_description')){notice('Вхід не завершено. Перевір налаштування Telegram або спробуй ще раз.',true);history.replaceState(null,'',location.pathname);}
 db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){++epoch;user=null;reset();authChrome();navigate('home');}else if(event==='SIGNED_IN'&&session?.user?.id!==user?.id){setTimeout(()=>loadAccount().catch(fail),0);}});
 const session=check(await db.auth.getSession());if(session?.session)await loadAccount();else{authReady=true;$('login').disabled=false;authChrome();routeFromHash();}
 }
 boot().catch(fail);
})();