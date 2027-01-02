'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const a=(text,href,cls='secondary-next')=>{const n=el('a',text,cls);n.href=href;return n;};
 const button=(text,cls='secondary-next')=>{const n=el('button',text,cls);n.type='button';return n;};
 const check=r=>{if(r.error)throw r.error;return r.data;};
 const hub=(db,action,p_data={})=>db.rpc('rc_club_hub',{p_action:action,p_data}).then(check);
 const num=x=>Math.max(0,Number(x)||0);
 const formatRange=x=>/^\d+(?:\s*[–—-]\s*\d+)?$/.test(x||'')?((x.match(/[–—-]/)?'Розділи ':'Розділ ')+x):x||'';
 const href=(s,stage=null)=>s.id==='christmas-flight'?'./winter/'+(Number.isInteger(stage)?'stage.html?stage='+stage:'ticket.html'):s.id==='marsiyas'?'./marsiyas/'+(Number.isInteger(stage)?'#stage/'+stage:''):'#season/'+encodeURIComponent(s.id)+(Number.isInteger(stage)?'/'+stage:'');
 const isDone=s=>num(s.total)>0&&num(s.completed)>=num(s.total);
 const announced=Object.freeze({id:'marsiyas',title:'Марсіяс',book_title:'Дім у волошковому морі',author:'Т. Дж. Клюн'});
 const cover=(s,edition=false)=>{const n=el('div',undefined,'cp-book-cover');n.dataset.theme=s.id==='christmas-flight'?'winter':s.id==='marsiyas'?'marsiyas':'neutral';
  if(edition&&(s.id==='christmas-flight'||s.id==='marsiyas')){n.classList.add('cp-edition-cover');n.setAttribute('aria-hidden','true');n.append(el('small',s.id==='marsiyas'?'СЕЗОН 002':'СЕЗОН 001','cp-edition-num'),el('span',s.id==='marsiyas'?'✿':'✈','cp-edition-mark'),el('strong',s.id==='marsiyas'?'Марсіяс':'Рейс до Різдва'));}else n.append(el('span','✦'),el('strong',s.book_title),el('small',s.author));return n;};

 let state=null,registration=0,loading=false,seasonRevision=0,lastRefresh=0,refreshTimer=null,libraryFilter='all',lanternLit=true,peekOpen={home:false,library:false};
 function reset(){libraryFilter='all';lanternLit=true;peekOpen={home:false,library:false};registration++;seasonRevision++;state=null;loading=false;clearTimeout(refreshTimer);document.body.classList.remove('cp-signed','cp-catalog-ready','cp-other-memberships','cp-profile-ready');for(const id of ['cp-home','cp-library','cp-profile-books','cp-profile-passport','cp-profile-stats','cp-journal','cp-season']){const root=$(id);if(root){root.replaceChildren();if(id!=='cp-season')root.hidden=true;}}document.querySelectorAll('.cp-nav-badge').forEach(x=>x.remove());}
 function progress(s){const group=el('div',undefined,'cp-progress'),m=el('progress');m.value=num(s.completed);m.max=Math.max(1,num(s.total));m.setAttribute('aria-label','Прогрес читання');group.append(m,el('small',num(s.completed)+' із '+num(s.total)+' етапів'));return group;}
 function book(s,{personal=false}={}){
  const item=el('article',undefined,'cp-book-card'),copy=el('div',undefined,'cp-book-info');
  copy.append(el('span',!s.published?'🔒 Приватний перегляд':isDone(s)?'✓ Сезон завершено':s.main_complete?'✓ Книжку прочитано':s.joined?'Читаю':s.registration_open?'Доступний для читання':'Набір завершено','cp-book-status'),el('h3',s.book_title),el('p',s.author,'fine'),el('p',s.title,'fine'));
  if(s.joined&&num(s.total)>0)copy.append(progress(s));
  const next=s.joined&&!isDone(s)&&s.next_stage!=null?Number(s.next_stage):null;copy.append(a(next!==null&&s.joined?'Продовжити читання →':isDone(s)?'Переглянути сезон →':'Відкрити сезон →',href(s,next),'primary link-button'));
  item.append(personal?cover(s,true):interactiveCover(s,href(s,next)),copy);if(personal&&s.rating!=null)copy.append(el('small','Моя оцінка: '+s.rating+' / 5','fine'));return item;
 }
 function section(title,items){const group=el('section',undefined,'cp-library-group');group.append(el('h2',title));const grid=el('div',undefined,'cp-library-grid');items.forEach(s=>grid.append(book(s)));group.append(grid);return group;}
 function notices(data){const n=data.unread||{},hasNews=num(n.lounge)+num(n.recommendations)+num(n.announcements)>0||!!(data.poll&&!data.poll.voted),root=el('section',undefined,'cp-notice-card'),head=el('div',undefined,'cp-notice-heading');head.append(el('h2',hasNews?'Новини спільноти':'Спільнота'),el('span',hasNews?'🔔':'💬'));root.append(head);
  const list=el('div',undefined,'cp-notice-list');
  for(const [label,key,hash] of [['Книжкова вітальня','lounge','#community'],['Рекомендації','recommendations','#community/recommendations'],['Оголошення клубу','announcements','#community/announcements']]){const row=a(label,hash,'cp-notice-row');if(num(n[key]))row.append(el('strong',num(n[key]),'cp-count'));else row.append(el('span','›','fine'));list.append(row);}
  if(data.poll){const row=a(data.poll.question,'#community/polls','cp-notice-row');row.append(el('strong',data.poll.voted?'✓':'Голосувати','cp-count'));list.append(row);}
  root.append(list);return root;
 }
 // Each cover acts as a single accessible entry to its season. Ambient art
 // is decorative, so the same tap never triggers a second, competing action.
 function animatedCover(s){
  const face=cover(s,true);
  if(s.id==='marsiyas'||s.id==='christmas-flight'){
   face.classList.add('cp-live-cover');const atmo=el('span',undefined,'cp-cover-atmo');atmo.setAttribute('aria-hidden','true');
   for(let i=0;i<4;i++)atmo.append(el('i'));face.append(atmo);
  }
  return face;
 }
 function interactiveCover(s,link){
  const control=a('',link,'cp-cover-link');control.setAttribute('aria-label','Відкрити «'+s.book_title+'»');control.append(animatedCover(s));return control;
 }
 function upcoming(slot='library'){
  const group=el('section',undefined,'cp-feature cp-upcoming-feature');group.append(el('h2','Наступний сезон'));
  const card=el('div',undefined,'cp-feature-body'),copy=el('div',undefined,'cp-feature-copy');
  copy.append(el('span','Сезон 002 · готується','cp-book-status'),el('h3',announced.book_title),el('p',announced.author+' · '+announced.title,'fine'),el('p','Відкриємо історію, щойно завершимо підготовку.','cp-feature-note'));
  const peek=el('details',undefined,'cp-season-peek'),summary=el('summary','Зазирнути в сезон'),desc=el('div',undefined,'cp-peek-content');peek.id='cp-peek-'+slot;
  desc.append(el('p','На читачів чекає подорож до острова, де кожне нове місце відкриватиметься в міру читання.'),el('p','🌊 Інтерактивні локації · 📝 Щоденник · 💬 Обговорення','fine'));
  peek.append(summary,desc);peek.open=!!peekOpen[slot];
  const control=button('','cp-cover-link cp-cover-peek');control.setAttribute('aria-label','Зазирнути в майбутній сезон «Марсіяс»');control.setAttribute('aria-controls',peek.id);control.setAttribute('aria-expanded',String(peek.open));control.append(animatedCover(announced));
  const sync=()=>{peekOpen[slot]=!!peek.open;control.setAttribute('aria-expanded',String(peek.open));};
  peek.addEventListener('toggle',sync);control.onclick=()=>{peek.open=!peek.open;sync();};
  card.append(control,copy);group.append(card,peek);return group;
 }
 function feature(title,s,preview=false){const group=el('section',undefined,'cp-feature');group.classList.toggle('cp-feature-preview',preview);group.append(el('h2',title),book(s));if(preview)group.append(el('p','Доступний лише учасникам приватної перевірки.','cp-feature-note'));return group;}
 function category(s){return s.published!==true?'private':isDone(s)?'done':s.joined?'reading':s.registration_open?'available':'other';}
 function libraryControls(groups){
  const nav=el('div',undefined,'cp-library-filters');nav.setAttribute('role','group');nav.setAttribute('aria-label','Відфільтрувати сезони');
  const empty=el('p','Тут поки немає сезонів.','cp-filter-empty fine');empty.setAttribute('role','status');
  const controls=[['all','Усі'],['reading','Читаю'],['done','Завершені'],['available','Доступні']].map(([key,label])=>[key,button(label,'cp-filter')]);
  function apply(){
   let shown=0;for(const {node,kind} of groups){node.hidden=libraryFilter!=='all'&&kind!==libraryFilter;if(!node.hidden)shown++;}
   for(const [key,b] of controls)b.setAttribute('aria-pressed',String(libraryFilter===key));
   empty.hidden=shown>0;
  }
  for(const [key,b] of controls){b.onclick=()=>{libraryFilter=key;apply();};nav.append(b);}
  apply();return {nav,empty};
 }
 // The entrance is one coherent illustrated room; links retain ordinary
 // hash navigation, and the decorative lighting never intercepts touches.
 function greetingCard(name,reading,unread){
  const lounge=el('section',undefined,'cp-lounge'),heading=el('div',undefined,'cp-lounge-heading');
  heading.append(el('h1','Вітаємо, '+name+'!'));
  const scene=el('div',undefined,'cp-room');scene.dataset.lit=String(lanternLit);
  const bg=el('img',undefined,'cp-room-art');bg.src='./assets/art/club-lounge.webp';bg.alt='Затишна бібліотека із книжковою шафою, каміном, кріслом та письмовим столом';bg.width=960;bg.height=1280;bg.decoding='async';
  const effects=el('div',undefined,'cp-room-effects');effects.setAttribute('aria-hidden','true');
  effects.append(el('span',undefined,'cp-room-sun'),el('span',undefined,'cp-room-glow'),el('span',undefined,'cp-room-fire'));
  const dust=el('span',undefined,'cp-room-dust');for(let i=0;i<6;i++)dust.append(el('i'));effects.append(dust);
  const steam=el('span',undefined,'cp-room-steam');for(let i=0;i<3;i++)steam.append(el('i'));effects.append(steam);
  scene.append(bg,effects);
  function spot(label,target,kind,icon,count=0){
   const link=a('',target,'cp-room-hotspot cp-room-'+kind),pin=el('span',icon,'cp-room-pin');
   pin.setAttribute('aria-hidden','true');link.append(pin,el('span',label,'cp-room-label'));
   if(count){const badge=el('span',count>99?'99+':String(count),'cp-room-count');badge.setAttribute('aria-label',count+' нових сповіщень');link.append(badge);}
   return link;
  }
  scene.append(spot('Сезони','#seasons','shelf','✦'),spot('Спільнота','#community','board','✦',unread),spot('Моя полиця','#profile','desk','✦'));
  if(reading)scene.append(spot('Читати',href(reading,reading.next_stage!=null?Number(reading.next_stage):null),'chair','→'));
  const lamp=button('','cp-welcome-lamp');lamp.classList.add('cp-room-hotspot','cp-room-lamp');
  const lampPin=el('span','☀','cp-room-pin'),lampLabel=el('span','Світло','cp-room-label');lampPin.setAttribute('aria-hidden','true');lamp.append(lampPin,lampLabel);
  lamp.setAttribute('aria-label','Світло читацької вітальні');
  const sync=()=>{scene.dataset.lit=String(lanternLit);lamp.setAttribute('aria-pressed',String(lanternLit));lamp.title=lanternLit?'Приглушити світло':'Запалити світло';};
  lamp.onclick=()=>{lanternLit=!lanternLit;sync();};sync();scene.append(lamp);
  lounge.append(heading,scene);return lounge;
 }
 function render(){
  if(!state||!state.active())return;const data=state.data;if(!data)return;const rows=Array.isArray(data.seasons)?data.seasons:[],published=rows.filter(s=>s.published===true),previews=rows.filter(s=>s.published===false),current=published.find(s=>s.id!=='christmas-flight'),preview=previews.find(s=>s.id==='marsiyas'),inProgress=published.filter(s=>s.joined&&!isDone(s)).sort((a,b)=>Number(b.id===current?.id)-Number(a.id===current?.id));
  const library=$('cp-library');if(library){library.replaceChildren();const groups=[],add=(node,kind)=>groups.push({node,kind});
   if(preview&&!current)add(feature('Новий сезон · приватний перегляд',preview,true),'private');
   else if(current)add(feature(isDone(current)?'Поточний сезон':'Читаємо зараз',current),category(current));
   else add(upcoming('library'),'upcoming');
   const others=published.filter(s=>s.id!==current?.id&&!isDone(s)),reading=others.filter(s=>s.joined),available=others.filter(s=>!s.joined&&s.registration_open),closed=others.filter(s=>!s.joined&&!s.registration_open);
   if(reading.length)add(section('Мої читання',reading),'reading');
   if(available.length)add(section('Бібліотека сезонів',available),'available');
   if(closed.length)add(section('Попередні сезони',closed),'other');
   const completed=published.filter(s=>isDone(s)&&s.id!==current?.id);if(completed.length)add(section('Мої завершені читання',completed),'done');
   const otherPreviews=previews.filter(s=>s.id!==preview?.id||!!current);if(otherPreviews.length)add(section('Приватні перегляди',otherPreviews),'private');
   const filter=state.user&&state.profile?libraryControls(groups):null;
   if(filter)library.append(filter.nav);
   for(const {node} of groups)library.append(node);
   if(filter)library.append(filter.empty);
   library.append(a('🗳️ Обрати наступну книжку разом','#community/polls','cp-wide-link'));
   document.body.classList.add('cp-catalog-ready');library.hidden=false;
  }
  const publicTitle=$('next-season-title'),publicStatus=$('public-season-status'),publicDesc=$('public-season-desc');
  if(publicTitle&&publicStatus&&publicDesc){const s=current||announced;publicTitle.textContent=s.book_title;publicStatus.textContent=current?'Поточний сезон':'Сезон 002 · готується';publicDesc.textContent=s.author+' · '+s.title; }
  if(!state.user||!state.profile)return;
  document.body.classList.add('cp-signed');
  const total=num(data.unread?.lounge)+num(data.unread?.recommendations)+num(data.unread?.announcements)+(data.poll&&!data.poll.voted?1:0);
  const home=$('cp-home');if(home){home.replaceChildren();home.append(greetingCard(state.profile.display_name,inProgress[0]||null,total));
   if(preview&&!current)home.append(feature('Новий сезон · приватний перегляд',preview,true));
   else if(current)home.append(feature(current.joined&&!isDone(current)?'Продовжити читання':'Поточний сезон',current));
   else home.append(upcoming('home'));
   const resume=inProgress.find(s=>s.id!==current?.id);if(resume)home.append(feature('Продовжити читання',resume));
   home.append(notices(data));home.hidden=false;
  }
  document.querySelectorAll('[data-nav="community"]').forEach(n=>{n.querySelector('.cp-nav-badge')?.remove();if(total)n.append(el('span',total>99?'99+':String(total),'cp-nav-badge'));});
  renderProfile(rows);
 }
 // Profile is a cross-season shelf. The legacy winter widgets remain as an
 // offline/API fallback, never mixed with the unified profile.
 function renderProfile(rows){
  const joined=rows.filter(s=>s.joined),active=joined.filter(s=>s.published===true),privateRows=joined.filter(s=>s.published===false);
  const profileBooks=$('cp-profile-books');
  if(profileBooks){
   profileBooks.replaceChildren();
   for(const s of active)profileBooks.append(book(s,{personal:true}));
   if(privateRows.length){const group=el('section',undefined,'cp-profile-private');group.append(el('h3','Приватний перегляд'));for(const s of privateRows)group.append(book(s,{personal:true}));profileBooks.append(group);}
   if(!joined.length)profileBooks.append(el('p','На полиці з’являться книжки, коли ти приєднаєшся до сезону.','fine'),a('Обрати книжку →','#seasons','secondary-next'));
   profileBooks.hidden=false;
  }
  const passport=$('cp-profile-passport');
  if(passport){
   passport.replaceChildren();
   const awarded=active.filter(s=>s.main_complete||isDone(s)),pending=active.filter(s=>!s.main_complete&&!isDone(s));
   for(const s of awarded){
    const stamp=el('article',undefined,'cp-passport-stamp');const crown=el('span',isDone(s)?'🏅':'✓');crown.setAttribute('aria-hidden','true');const copy=el('div');copy.append(el('strong',s.book_title),el('small',isDone(s)?'Сезон завершено':'Книжку прочитано'));stamp.append(crown,copy);passport.append(stamp);
   }
   if(!awarded.length)passport.append(el('p','Тут з’являться твої відзнаки після завершення книжок.','fine'));
   for(const s of pending){const stamp=el('article',undefined,'cp-passport-stamp cp-passport-pending'),icon=el('span','🔒');icon.setAttribute('aria-hidden','true');const copy=el('div');copy.append(el('strong',s.book_title),el('small','Відзнака після завершення книжки'));stamp.append(icon,copy);passport.append(stamp);}
   passport.hidden=false;
  }
  const stats=$('cp-profile-stats');
  if(stats){
   stats.replaceChildren();
   const counts=[['Книжок прочитано',active.filter(s=>s.main_complete||isDone(s)).length],['Сезонів завершено',active.filter(isDone).length],['Етапів завершено',active.reduce((n,s)=>n+num(s.completed),0)],['Записів у щоденнику',active.reduce((n,s)=>n+num(s.journal_count),0)]];
   const grid=el('div',undefined,'cp-stat-grid');for(const [label,value] of counts){const c=el('div',undefined,'cp-stat');c.append(el('strong',value),el('span',label));grid.append(c);}stats.append(grid);
   if(privateRows.length)stats.append(el('p','Приватні тестові читання не враховуються до відкриття сезону.','fine'));
   stats.hidden=false;
  }
  const jr=$('cp-journal');
  if(jr&&!jr.children.length){
   const details=el('details',undefined,'cp-journal-details'),summary=el('summary','📔 Мої записи за книжками'),content=el('div');details.append(summary,content);jr.append(details);jr.hidden=false;
   details.addEventListener('toggle',async()=>{
    if(!details.open||content.dataset.loading==='true'||!state?.active())return;const own=state;content.dataset.loading='true';content.replaceChildren(el('p','Завантажуємо…','fine'));
    try{const j=await hub(own.db,'journal');if(state!==own||!own.active())return;renderJournalGroups(content,j);}
    catch{if(state===own&&own.active())content.replaceChildren(el('p','Не вдалося завантажити записи. Закрий та відкрий розділ знову.','fine'));}
    finally{delete content.dataset.loading;}
   });
  }
  document.body.classList.add('cp-profile-ready');
 }
 function renderJournalGroups(content,j){
  content.replaceChildren();
  const groups=new Map();
  function group(title){const key=String(title||'Книжка');if(!groups.has(key))groups.set(key,{entries:[],reviews:[]});return groups.get(key);}
  for(const e of j.entries||[])group(e.book_title).entries.push(e);
  for(const r of j.reviews||[])group(r.book_title).reviews.push(r);
  for(const [title,data] of groups){
   const section=el('section',undefined,'cp-journal-book');section.append(el('h3',title));
   const entries=data.entries.sort((a,b)=>Number(a.stage_no)-Number(b.stage_no));
   for(const e of entries){
    const c=el('article',undefined,'cp-journal-entry');c.append(el('strong','Етап '+String(e.stage_no).padStart(2,'0')));
    if(e.favorite_quote)c.append(el('blockquote',e.favorite_quote));
    if(e.notes)c.append(el('p',e.notes));
    const moods={sad:'😢 Сум',anxious:'😟 Тривога',calm:'😌 Спокій',tender:'🥰 Ніжність',happy:'😊 Радість',delighted:'🤩 Захват',other:'💭 Інша емоція'};
    if(Object.hasOwn(moods,e.emotion))c.append(el('p',moods[e.emotion],'fine'));
    else if(!e.favorite_quote&&!e.notes)c.append(el('p','Запис без тексту.','fine'));
    section.append(c);
   }
   for(const r of data.reviews){const c=el('article',undefined,'cp-journal-entry');c.append(el('strong','Мій відгук'+(r.rating?' · '+r.rating+'/5':'')));if(r.body)c.append(el('p',r.body));section.append(c);}
   content.append(section);
  }
  if(!groups.size)content.append(el('p','Тут з’являться твої записи після читання.','fine'));
 }
 async function refresh(){if(!state||!state.active()||loading)return;const own=state,version=registration;loading=true;lastRefresh=Date.now();try{const result=own.user&&own.profile?await hub(own.db,'list'):{seasons:check(await own.db.from('seasons').select('id,title,book_title,author,published,registration_open,created_at').eq('published',true).order('created_at',{ascending:false}))};if(version!==registration||state!==own||!own.active())return;own.data=result;render();}catch{if(version===registration&&own.user&&own.profile&&!own.data){const root=$('cp-home');if(root)root.hidden=true;}}finally{if(version===registration)loading=false;}}
 function start(config){reset();state={...config,data:null};void refresh();}
 function schedule(){if(!state||!state.active()||document.hidden)return;clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>void refresh(),Math.max(100,1200-(Date.now()-lastRefresh)));}
 window.addEventListener('rc-hub-changed',schedule);window.addEventListener('hashchange',()=>{if(Date.now()-lastRefresh>10000)schedule();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
 setInterval(()=>{if(state?.user&&state.active()&&!document.hidden&&Date.now()-lastRefresh>25000)schedule();},15000);

 // Future seasons reuse one neutral, data-driven route and stage page.
 async function openSeason(root,id,no,{db,user,profile,active,login}){
  if(id==='marsiyas'){location.replace('./marsiyas/'+(Number.isInteger(no)?'#stage/'+no:''));return;}
  const revision=++seasonRevision,ready=()=>revision===seasonRevision&&active()&&root.isConnected;root.replaceChildren(el('p','Завантажуємо сезон…','fine'));
  const error=()=>{if(ready()){root.replaceChildren(a('← Усі сезони','#seasons'),el('p','Не вдалося відкрити матеріали. Онови сторінку.','fine'));}};
  try{
   const s=check(await db.from('seasons').select('id,title,book_title,author,published,registration_open').eq('id',id).maybeSingle());if(!ready())return;
   if(!s){root.replaceChildren(a('← Усі сезони','#seasons'),el('h2','Сезон ще недоступний'));return;}
   root.replaceChildren(a('← Усі сезони','#seasons'));const header=el('section',undefined,'cp-season-hero');header.append(cover(s),el('h1',s.title),el('p',s.book_title+' · '+s.author));root.append(header);
   if(!user||!profile){const p=el('section',undefined,'panel'),b=button('Увійти до клубу','primary');b.onclick=login;p.append(el('p','Увійди, щоб приєднатися до цього сезону.'),b);root.append(p);return;}
   const [membership,stages,progressRows]=await Promise.all([db.from('memberships').select('season_id').eq('season_id',id).eq('user_id',user.id).maybeSingle(),db.from('stages').select('stage_no,title,reading_range,is_final').eq('season_id',id).order('stage_no'),db.from('stage_progress').select('stage_no').eq('season_id',id).eq('user_id',user.id)]).then(rs=>rs.map(check));if(!ready())return;
   const done=new Set(progressRows.map(x=>x.stage_no));s.joined=!!membership;s.total=stages.length;s.completed=done.size;
   const panel=el('section',undefined,'panel cp-season-panel');root.append(panel);
   if(!membership){panel.append(el('h2','Приєднатися до читань'));if(!s.registration_open){panel.append(el('p','Набір до сезону завершено.'));return;}const b=button('Приєднатися до сезону','primary');b.onclick=async()=>{if(!ready())return;b.disabled=true;try{const r=await db.from('memberships').insert({user_id:user.id,season_id:id});if(r.error&&r.error.code!=='23505')throw r.error;if(ready()){window.dispatchEvent(new CustomEvent('rc-hub-changed'));void openSeason(root,id,no,{db,user,profile,active,login});}}catch{if(ready())b.disabled=false;}};panel.append(b);return;}
   const base='#season/'+encodeURIComponent(id),selected=stages.find(t=>t.stage_no===no);
   if(!selected){panel.append(el('h2','Маршрут читання'),progress(s));for(const t of stages){const row=a(t.title,base+'/'+t.stage_no,'cp-stage-row');row.append(el('small',formatRange(t.reading_range)),el('span',done.has(t.stage_no)?'✓':'→'));panel.append(row);}if(!stages.length)panel.append(el('p','Етапи ще готуються.','fine'));return;}
   panel.append(a('← До маршруту',base),el('h2',selected.title),el('p',formatRange(selected.reading_range),'fine'));
   const materials=check(await db.from('stage_materials').select('phase,content').eq('season_id',id).eq('stage_no',selected.stage_no));if(!ready())return;
   const before=materials.find(x=>x.phase==='before'),after=done.has(no)?materials.find(x=>x.phase==='after'):null;
   function textBlock(title,value){if(typeof value!=='string'&&!Array.isArray(value))return;const c=el('div',undefined,'reading-block');c.append(el('h3',title));if(Array.isArray(value)){const ul=el('ul');value.filter(x=>typeof x==='string').forEach(x=>ul.append(el('li',x)));c.append(ul);}else c.append(el('p',value));panel.append(c);}
   if(before){textBlock('Перед читанням',before.content?.intro);textBlock('На що звернути увагу',before.content?.focus);}
   if(!done.has(no)){if(!before){panel.append(el('p','Матеріали готуються.','fine'));return;}const b=button('Позначити прочитаним','primary');b.onclick=async()=>{if(!ready())return;b.disabled=true;try{const r=await db.from('stage_progress').insert({user_id:user.id,season_id:id,stage_no:no});if(r.error&&r.error.code!=='23505')throw r.error;if(ready()){window.dispatchEvent(new CustomEvent('rc-hub-changed'));void openSeason(root,id,no,{db,user,profile,active,login});}}catch{if(ready()){b.disabled=false;panel.append(el('p','Не вдалося зберегти прогрес.','fine error'));}}};panel.append(b);}
   if(after){textBlock('Після читання',after.content?.analysis);textBlock('Обговорімо',after.content?.discussion);textBlock('Літературна майстерня',after.content?.editorial);const pollQuestion=after.content?.poll_question,options=after.content?.poll_options;
    if(typeof pollQuestion==='string'&&Array.isArray(options)&&options.length>=2&&options.every(x=>typeof x==='string'&&x.length>0&&x.length<=120)){
     const v=check(await db.from('reader_votes').select('choice').eq('user_id',user.id).eq('season_id',id).eq('stage_no',no).maybeSingle());if(!ready())return;
     const f=el('form',undefined,'cp-private-form'),pick=el('select'),submit=el('button','Зберегти голос','primary'),msg=el('p','','fine');submit.type='submit';pick.required=true;const placeholder=el('option','Обери відповідь');placeholder.value='';pick.append(placeholder);for(const choice of options){const o=el('option',choice);o.value=choice;pick.append(o);}pick.value=v?.choice||'';f.append(el('h3','📊 Голосування'),el('p',pollQuestion),pick,submit,msg);let exists=!!v;
     f.onsubmit=async e=>{e.preventDefault();if(!ready()||submit.disabled||!options.includes(pick.value))return;submit.disabled=true;try{const table=db.from('reader_votes'),payload={choice:pick.value};check(await(exists?table.update(payload).eq('user_id',user.id).eq('season_id',id).eq('stage_no',no):table.insert({...payload,user_id:user.id,season_id:id,stage_no:no})));exists=true;if(ready())msg.textContent='Твій голос збережено.';}catch{if(ready())msg.textContent='Не вдалося зберегти голос.';}finally{submit.disabled=false;}};panel.append(f);
    }
    const thread=el('section',undefined,'club-stage-thread');panel.append(thread);window.RCCommunity?.mountThread(thread,{db,profile,scope:{channel:'stage',season:id,stage:no},active:ready});
    const entry=check(await db.from('journal_entries').select('notes,favorite_quote,emotion').eq('user_id',user.id).eq('season_id',id).eq('stage_no',no).maybeSingle());if(!ready())return;
    const form=el('form',undefined,'cp-private-form'),notes=el('textarea'),quote=el('textarea'),emotion=el('select'),save=el('button','Зберегти щоденник','primary'),msg=el('p','','fine');save.type='submit';notes.rows=4;notes.maxLength=20000;notes.value=entry?.notes||'';quote.rows=2;quote.maxLength=2000;quote.value=entry?.favorite_quote||'';
    for(const [value,label] of [['','Не обрано'],['sad','😢 Сум'],['anxious','😟 Тривога'],['calm','😌 Спокій'],['tender','🥰 Ніжність'],['happy','😊 Радість'],['delighted','🤩 Захват'],['other','💭 Інше']]){const opt=el('option',label);opt.value=value;emotion.append(opt);}emotion.value=entry?.emotion||'';
    function label(t,input){const x=el('label',t);x.append(input);return x;}
    form.append(el('h3','Мій щоденник'),label('Мої думки',notes),label('Улюблена коротка цитата',quote),label('Моя емоція',emotion),save,msg,el('p','Ці записи доступні лише тобі.','fine'));
    let exists=!!entry;form.onsubmit=async e=>{e.preventDefault();if(!ready()||save.disabled)return;save.disabled=true;try{const payload={notes:notes.value,favorite_quote:quote.value,emotion:emotion.value||null};const table=db.from('journal_entries');check(await(exists?table.update(payload).eq('user_id',user.id).eq('season_id',id).eq('stage_no',no):table.insert({...payload,user_id:user.id,season_id:id,stage_no:no})));exists=true;if(ready()){msg.textContent='Збережено.';window.dispatchEvent(new CustomEvent('rc-hub-changed'));}}catch{if(ready())msg.textContent='Не вдалося зберегти. Спробуй ще раз.';}finally{save.disabled=false;}};panel.append(form);
    const final=stages.find(t=>t.is_final);if(final&&no===final.stage_no&&stages.filter(t=>t.stage_no<=final.stage_no).every(t=>done.has(t.stage_no))){
     const review=check(await db.from('reviews').select('rating,body').eq('user_id',user.id).eq('season_id',id).maybeSingle());if(!ready())return;
     const f=el('form',undefined,'cp-private-form'),rating=el('select'),body=el('textarea'),submit=el('button','Зберегти відгук','primary'),status=el('p','','fine');submit.type='submit';for(let i=0;i<=5;i++){const o=el('option',i?i+' / 5':'Не оцінено');o.value=i?String(i):'';rating.append(o);}rating.value=review?.rating?String(review.rating):'';body.value=review?.body||'';body.rows=4;body.maxLength=20000;f.append(el('h3','Мій фінальний відгук'),label('Оцінка',rating),label('Враження від книжки',body),submit,status);let has=!!review;
     f.onsubmit=async e=>{e.preventDefault();if(!ready()||submit.disabled)return;submit.disabled=true;try{const payload={rating:rating.value?Number(rating.value):null,body:body.value},table=db.from('reviews');check(await(has?table.update(payload).eq('season_id',id).eq('user_id',user.id):table.insert({...payload,user_id:user.id,season_id:id})));has=true;if(ready()){status.textContent='Відгук збережено.';window.dispatchEvent(new CustomEvent('rc-hub-changed'));}}catch{if(ready())status.textContent='Не вдалося зберегти відгук.';}finally{submit.disabled=false;}};panel.append(f);
    }
   }
   const next=stages.find(t=>t.stage_no>no);panel.append(a(next?'Наступний етап →':'До маршруту →',next?base+'/'+next.stage_no:base));
  }catch{error();}
 }

 function initMotion(){const year=$('club-year');if(year)year.textContent=String(new Date().getFullYear());if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js').catch(()=>{});const root=$('club-charms');if(!root)return;const media=matchMedia('(prefers-reduced-motion: reduce)');let disabled=false;try{disabled=localStorage.getItem('rc-neutral-motion')==='off';}catch{}const toggle=$('neutral-toggle');
  function renderMotion(){root.hidden=disabled||media.matches;document.body.classList.toggle('cp-motion-off',disabled||media.matches);toggle.textContent=disabled?'Увімкнути книжкові анімації':'Вимкнути книжкові анімації';toggle.hidden=media.matches;}
  for(const [i,symbol,label] of [[0,'✦','Книжкова іскра'],[1,'📖','Відкрити книжкову іскру'],[2,'☕','Затишна чашка']]){const b=button(symbol,'cp-charm');b.style.setProperty('--i',i);b.setAttribute('aria-label',label);b.onclick=()=>{if(!root.hidden){b.classList.remove('cp-charm-burst');void b.offsetWidth;b.classList.add('cp-charm-burst');setTimeout(()=>b.classList.remove('cp-charm-burst'),700);}};root.append(b);}toggle.onclick=()=>{disabled=!disabled;try{localStorage.setItem('rc-neutral-motion',disabled?'off':'on');}catch{}renderMotion();};media.addEventListener?.('change',renderMotion);renderMotion();}
 window.RCPlatform=Object.freeze({start,reset,refresh,openSeason,initMotion});
})();
