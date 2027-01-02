'use strict';
(() => {
const SEASON='marsiyas', URL='https://ryiwxvvjwrutphhherhi.supabase.co', KEY='sb_publishable_Da-mtVkijGC4mG27Tl0Whg_f9Vk2HOO';
const $=id=>document.getElementById(id), app=$('app'), nav=$('nav'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db,user,uid=null,profile,prog=-1,sealed=false,conf={},revision=0,busy=false,refreshTimer=null,toastTimer=null,focusBack=null;
let cfgCache=null;
let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches,mapChoice='',assetCache=new Map(),chatData=[],thisPath='',loaded=false;
const actorMotions={"char-linus":{"sheet":"motion-linus","frames":3,"emotion":"emotion-linus","portraits":3,"w":234,"h":350},"char-arthur":{"sheet":"motion-arthur","frames":3,"emotion":"emotion-arthur","portraits":3,"w":234,"h":350},"char-zoe":{"sheet":"motion-zoe","frames":3,"emotion":"emotion-zoe","portraits":3,"w":234,"h":350},"char-talia":{"sheet":"motion-talia","frames":3,"emotion":"emotion-talia","portraits":3,"w":234,"h":350},"char-theodore":{"sheet":"motion-theodore","frames":4,"emotion":"emotion-theodore","portraits":3,"w":350,"h":234},"char-phee":{"sheet":"motion-phee","frames":3,"emotion":"emotion-phee","portraits":3,"w":234,"h":350},"char-sal":{"sheet":"motion-sal","frames":3,"emotion":"emotion-sal","portraits":3,"w":234,"h":350},"char-chauncey":{"sheet":"motion-chauncey","frames":5,"emotion":"emotion-chauncey","portraits":3,"w":290,"h":350},"char-lucy":{"sheet":"motion-lucy","frames":3,"emotion":"emotion-lucy","portraits":3,"w":234,"h":350},"char-calliope":{"sheet":"motion-calliope","frames":7,"emotion":"emotion-calliope","portraits":3,"w":350,"h":320}};
const err=r=>{if(r.error)throw r.error;return r.data}, table=name=>db.from(name), alive=rev=>rev===revision&&uid&&user?.id===uid;
function status(m){$('toast').hidden=false;$('toast').textContent=m;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4000)}
function clearPrivate(){window.MarsiyasActions?.clear();window.MarsiyasMotion?.clear();revision++;uid=null;user=null;profile=null;prog=-1;sealed=false;conf={};cfgCache=null;assetCache.clear();app.style?.removeProperty("--leaf-art");chatData=[];loaded=false;clearInterval(refreshTimer);nav.replaceChildren();nav.hidden=true;$('page-loading').hidden=true;$('brand-img').hidden=true;close();app.replaceChildren();$('world-ambient').replaceChildren()}
function gatePage(title,msg,link='../#seasons',label='До клубу'){$('page-loading').hidden=true;app.innerHTML='<div class="narrow"><section class="card"><h1>'+esc(title)+'</h1><p>'+esc(msg)+'</p><a class="btn block" href="'+esc(link)+'">'+esc(label)+'</a></section></div>';app.setAttribute('aria-busy','false');nav.hidden=true}
function dialog(title,content){window.MarsiyasActions?.stop();focusBack=document.activeElement;$('dialog').innerHTML='<div class="row spread"><h2 id="dialog-title">'+esc(title)+'</h2><button class="secondary" data-act="close" aria-label="Закрити">×</button></div>'+content;$('overlay').hidden=false;$('dialog').querySelector('button')?.focus()}
function close(){$('overlay').hidden=true;$('dialog').replaceChildren();if(focusBack?.isConnected){focusBack.focus();window.MarsiyasMotion?.react(focusBack.closest?.('.hotpoint.actor')||focusBack)}focusBack=null}
function img(id,alt=''){const src=assetCache.get(id);return src?'<img style="width:min(170px,100%);max-height:220px;object-fit:contain" src="'+src+'" alt="'+esc(alt)+'">':''}
async function checkProgress(){const r=err(await db.rpc('rc_ms2_status'));if(!Number.isInteger(r?.progress)||r.progress<0||r.progress>12)throw Error('access');prog=r.progress;sealed=r.sealed===true;if(cfgCache?.progress!==prog)cfgCache=null}
async function loadAssets(ids,rev,strict=true){
 const wanted=[];for(const id of new Set(ids)){if(assetCache.has(id)){const value=assetCache.get(id);assetCache.delete(id);assetCache.set(id,value)}else wanted.push(id)}if(!wanted.length)return;
 const batch=async sub=>{const rows=err(await table('ms2_assets').select('slug,payload').in('slug',sub));if(!alive(rev))return;
  for(const row of rows??[])if(sub.includes(row.slug)&&/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(row.payload))assetCache.set(row.slug,row.payload);
  if(strict&&sub.some(k=>!assetCache.has(k)))throw Error('missing art');
 };
 // Two primary requests at most; optional atlases remain low-priority.
 const width=strict?10:5;
 for(let i=0;i<wanted.length;i+=width){if(!alive(rev))return;const jobs=[batch(wanted.slice(i,i+5))];if(strict&&i+5<wanted.length)jobs.push(batch(wanted.slice(i+5,i+10)));await Promise.all(jobs)}
}
async function readConfig(rev,progress){
 if(cfgCache?.progress===progress&&cfgCache.uid===uid&&Date.now()-cfgCache.at<60000)return cfgCache.content;
 const content=err(await table('ms2_config').select('content').eq('progress',progress).single()).content;
 if(alive(rev)&&prog===progress)cfgCache={uid,progress,content,at:Date.now()};
 return content;
}
// Retain current scene art; cap retained previous scene data independently
// of how many additional animation atlases are added to the season.
function trimAssetCache(keep,limit=8*1024*1024){
 let bytes=0;for(const value of assetCache.values())bytes+=value.length;
 for(const [id,value] of assetCache){if(bytes<=limit)break;if(keep.has(id))continue;assetCache.delete(id);bytes-=value.length}
}
function currentHash(){const h=location.hash.slice(1);if(h==='chat/0')return 'chat';return /^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(h)?h:(prog===0?'start':prog===12?'finale':'island')}
function navigation(path){const group=path.split('/')[0],active=group==='reading'||group==='stage'?'reading':group==='chat'?'chat':['cottage','cottage-outside','journal','letter','treasures','music','finale','keepsake'].includes(group)?'cottage':'island';nav.innerHTML=[['island','⌂','Острів'],['reading','▤','Читання'],['cottage','✿','Будиночок'],['chat','◔','Розмови']].map(([id,icon,label])=>'<a href="#'+id+'" '+(active===id?'class="active" aria-current="page"':'')+'><span class="glyph" aria-hidden="true">'+icon+'</span>'+label+'</a>').join('');nav.hidden=false}
// Keep navigation aligned with the reader's current progress, not the
// chapter in which a previously visited location was first unlocked.
const journeyChapters=['Розділи 1–3','Розділи 4–5','Розділи 6–7','Розділи 8–9','Розділ 10','Розділи 11–13','Розділ 14','Розділ 15','Розділ 16','Розділи 17–18','Розділ 19','Епілог'];
const journeyPlaces=new Set(['house','garden','city','city-home','city-home-inside','city-office','city-visit','city-council','city-jenkins','station','crossing','beach','entrance','forest','zoe-home','village','salt-road','cottage-outside','characters','music','report','memory','typewriter','treasures']);
function journeyNext(progress){return progress===12?{href:'#finale',label:'До фіналу →'}:{href:'#stage/'+(progress+1),label:(progress===0?'Почати · ':'Продовжити · ')+journeyChapters[progress]+' →'}}
function journeyHtml(html,path,progress,hasLetter){
 const next=journeyNext(progress),link='<a class="btn block" href="'+next.href+'">'+next.label+'</a>';
 if(path==='letter'&&progress<12){
  html=html.replace('<a class="btn block" href="#reading">До читання →</a>',hasLetter?link:'<a class="secondary block" href="'+next.href+'">'+(progress===0?'Почати читання без листа →':'Продовжити читання без листа →')+'</a>');
 }
 if(path==='start'&&progress===12){
  html=html.replace(/<a class="secondary block" href="#letter">[^<]*<\/a>/,'<a class="secondary block" href="#letter">'+(hasLetter?'Відкрити свій лист':'Лист до себе')+'</a>').replace('Можеш одразу перейти до читання без листа.','Твоя подорож завершена. Можеш повернутися до своїх спогадів.');
 }
 if(path==='reading'&&(progress>0||hasLetter)){
  html=html.replace('<a class="stage-entry" href="#start"><span class="num">✉</span><span><strong>Перед початком</strong><small>Необов’язковий лист до себе</small>', '<a class="stage-entry" href="#letter"><span class="num">✉</span><span><strong>Лист до себе</strong><small>'+(hasLetter?(progress===12?'Можна відкрити':'Запечатано до епілогу'):(progress===12?'Лист не залишено':'Необов’язково'))+'</small>');
 }
 if(path==='cottage'){
  html=html.replace('<strong>Лист до себе</strong><small>Написати лист</small>','<strong>Лист до себе</strong><small>'+(hasLetter?(progress===12?'Можна відкрити':'Запечатано'):(progress===12?'Лист не залишено':'Написати лист'))+'</small>');
 }
 if(/^stage\/\d+$/.test(path)&&Number(path.split('/')[1])<=progress){
  // Newly unlocked places are easy to find, but exploration is voluntary.
  if(progress<12&&Number(path.split('/')[1])===progress){
   html=html.replace(/<div class="stage-quick">(<a class="btn block"[^>]*>[^<]*<\/a>)<button class="secondary block" data-act="openings"[^>]*>[^<]*<\/button><\/div>/,(_,a)=>'<div class="stage-quick"><button class="btn block" data-act="openings">Переглянути нові відкриття ↓</button>'+a.replace('class="btn block"','class="secondary block"')+'</div>');
  }
  if(Number(path.split('/')[1])===12)html=html.replace('<h2>Продовжити читання</h2>','<h2>Завершення подорожі</h2>');
 }
 if((journeyPlaces.has(path)||/^(room|spot|character)\//.test(path))&&!html.includes('href="'+next.href+'"')){
  html+='<section class="narrow journey-return" aria-label="Подальший шлях">'+link+'</section>';
 }
 if(path==='finale'&&progress===12)html+='<aside class="rc-support-card rc-support-finale" aria-label="Добровільна підтримка клубу"><span class="rc-support-icon" aria-hidden="true">☕</span><div class="rc-support-copy"><h2>На нові книжкові світи</h2><p>Якщо ця подорож залишила приємні спогади, можеш підтримати створення наступних книжкових світів. Підтримка цілком добровільна.</p><a class="rc-support-link" href="https://send.monobank.ua/jar/2c5pDaKMHA" target="_blank" rel="noopener noreferrer">Підтримати клуб ↗</a></div></aside>';
 return html;
}
// Motion is decorative by default. Only content, characters and destinations are actionable.
const detailPulses=new Set(['rain-street:shelter','rain-home-inside:bed','class:board','class:map','class:compass','forest:leaf','icecream:vanilla','icecream:berry','icecream:pistachio','station:phone']);
const isDetailPulse=(id,h)=>h.kind==='pulse'&&detailPulses.has(id+':'+h.id);
function decorativeSprite(el,map=false){
 if(!map&&!el.querySelector('.sprite-art')){el.remove();return}
 const span=document.createElement('span');span.className=el.className+' ambient-sprite';span.style.cssText=el.style.cssText;
 for(const key of ['live','hot','channel'])if(el.dataset[key])span.dataset[key]=el.dataset[key];
 span.setAttribute('aria-hidden','true');
 for(const child of el.querySelectorAll(map?'img,i':'.sprite-art'))span.append(child);
 el.replaceWith(span);
}
function simplifyScene(){
 for(const scene of app.querySelectorAll('[data-live-scene]')){
  const id=scene.dataset.liveScene,items=conf.scene?.[id]?.hot??[];
  const byId=new Map(items.map(h=>[h.id,h]));
  for(const h of items){
   if(h.kind==='toggle'){
    scene.querySelectorAll('[data-fx="'+CSS.escape(h.channel)+'"]').forEach(el=>el.classList.remove('fx-channel-off'));
   }else if(h.kind==='pulse'&&!isDetailPulse(id,h)){scene.classList.add('ambient-cycle-'+h.channel)}
  }
  for(const el of app.querySelectorAll('[data-act="live-hot"][data-live="'+CSS.escape(id)+'"]')){
   const h=byId.get(el.dataset.hot);if(!h)continue;
   const isAmbient=h.kind==='toggle'||(h.kind==='pulse'&&!isDetailPulse(id,h));
   if(isAmbient){
    if(el.classList.contains('sprite'))decorativeSprite(el);else el.remove();
    continue
   }
   const isDialog=h.kind==='actor'||h.kind==='inspect'||isDetailPulse(id,h);
   el.classList.add(isDialog?'detail-marker':'travel-marker');
   if(isDialog)el.setAttribute('aria-haspopup','dialog');
   const mark=el.querySelector('.hot-icon,.hot-badge,.glyph');
   if(mark)mark.textContent=isDialog?'✦':h.kind==='scroll'?'↓':'→';
  }
  const panel=app.querySelector('[data-live-feedback="'+CSS.escape(id)+'"]');
  const active=items.filter(h=>h.kind==='actor'||h.kind==='inspect'||h.kind==='link'||h.kind==='scroll'||isDetailPulse(id,h));
  if(panel)panel.textContent=[id==='office-lemurs'?panel.textContent:'',active.some(h=>h.kind==='actor'||h.kind==='inspect'||isDetailPulse(id,h))?'✦ Відкрити деталь або героя':'',active.some(h=>h.kind==='link'||h.kind==='scroll')?'→ Перейти далі':''].filter(Boolean).join(' · ')||'Анімації відтворюються автоматично.';
  scene.classList.remove('hide-hints');
 }
 app.querySelectorAll('[data-act="hints"],[data-act="maptoggle"]').forEach(el=>el.remove());
 app.querySelectorAll('[data-act="mapflight"],[data-act="mapflutter"],[data-act="mapglow"]').forEach(el=>decorativeSprite(el,true));
 // The map uses the same single animation switch as the location scenes.
 app.querySelectorAll('.map-world-fx .fx-channel-off').forEach(el=>el.classList.remove('fx-channel-off'));
 const mapControls=app.querySelector('.island-map-controls');if(mapControls)mapControls.setAttribute('aria-label','Анімації мапи');
 if(!app.querySelector('[data-act="motion"]')){
  const title=app.querySelector('.page-title,.stage-header');
  if(title){const b=document.createElement('button');b.type='button';b.className='page-motion';b.dataset.act='motion';title.append(b)}
 }
}
function refineRainCity(){
 const scene=app.querySelector('[data-live-scene="rain-street"]');if(!scene)return;
 scene.classList.remove('ambient-cycle-ripple','ambient-cycle-bus','ambient-cycle-glass');
 const front=document.createElement('div');front.className='city-foreground-rain';front.setAttribute('aria-hidden','true');
 for(const drop of scene.querySelectorAll('.city-drop.near'))front.append(drop);
 scene.append(front);
 // The painted background already contains wet pavement and foliage:
 // a few local moving details are enough.
 scene.querySelectorAll('.city-leaf').forEach((leaf,i)=>{if(i%3!==0)leaf.remove()});
 scene.querySelector('.city-touch-ripples')?.remove();
 const note=scene.querySelector('.city-note');if(note)note.hidden=true;
}
function refineRainHome(){
 const outside=app.querySelector('[data-live-scene="rain-home"]');
 if(outside){
  outside.classList.remove('ambient-cycle-homeripple','ambient-cycle-petals','ambient-cycle-porchsteam');
  const front=document.createElement('div');front.className='city-foreground-rain';front.setAttribute('aria-hidden','true');
  for(const drop of outside.querySelectorAll('.city-drop.near'))front.append(drop);
  outside.append(front);
  outside.querySelectorAll('.city-leaf').forEach((leaf,i)=>{if(i%3!==0)leaf.remove()});
  outside.querySelector('.home-touch-fx')?.remove();
 }
 const inside=app.querySelector('[data-live-scene="rain-home-inside"]');
 if(inside){
  inside.classList.remove('ambient-cycle-paw','ambient-cycle-teasteam');
  inside.querySelector('.inside-paw-fx')?.remove();
  const light=document.createElement('i');light.className='home-floor-lamp-reflection';light.setAttribute('aria-hidden','true');
  inside.querySelector('.inside-world')?.append(light);
  const bg=inside.querySelector('.bg');
  if(bg&&inside.querySelector('.hotpoint.actor[data-hot="calliope"]')){
   const rim=document.createElement('img');rim.className='home-bed-front';rim.alt='';rim.setAttribute('aria-hidden','true');rim.src=bg.src;
   inside.append(rim);
  }
 }
}
function ambient(){const id=app.querySelector('[data-live-scene]')?.dataset.liveScene,theme=conf.scene?.[id]?.theme||(prog<2?'rain':'garden'),quiet=['inside','office'].includes(theme),rain=theme==='rain',target=$('world-ambient');target.innerHTML=quiet?'':Array.from({length:10},(_,i)=>'<i class="world-speck '+(rain?'rainy':'')+'" style="--px:'+((i*19+7)%100)+'%;--py:'+((i*29+10)%98)+'%;--delay:-'+(i*1.3)+'s"></i>').join('');target.classList.remove('city-rain-off')}
function syncMotion(){if(typeof window!=='undefined'){window.MarsiyasMotion?.setEnabled(motion);window.MarsiyasActions?.setEnabled(motion)}document.documentElement.classList.toggle('no-motion',!motion);app.querySelectorAll('[data-act="motion"]').forEach(el=>{el.setAttribute('aria-pressed',String(motion));el.setAttribute('aria-label',motion?'Призупинити всі анімації':'Відновити всі анімації');if(el.tagName==='BUTTON')el.textContent=motion?'❚❚ Пауза':'▶ Оживити'})}
// The motion art is optional and follows the original asset gate. Failed art
// never blocks reading, discussion, or navigation.
function motionIds(ids,html){
 if(!html.includes('data-live-scene=')&&!html.includes('island-map'))return [];
 return ['ambient-leaf',...ids.flatMap(id=>({'char-linus':'walk-linus','char-arthur':'walk-arthur','char-calliope':'walk-calliope'}[id]?[{'char-linus':'walk-linus','char-arthur':'walk-arthur','char-calliope':'walk-calliope'}[id]]:[])),...ids.flatMap(id=>actorMotions[id]?[actorMotions[id].sheet,actorMotions[id].emotion]:id==='gull'?['motion-gull']:[])];
}
function motionLayer(parent,cls){const el=document.createElement('i');el.className=cls;el.setAttribute('aria-hidden','true');parent.append(el);return el}
function sheetStyle(el,src,count){el.style.backgroundImage='url("'+src+'")';el.style.backgroundSize=(100*count)+'% 100%';el.dataset.frames=String(count);for(let i=1;i<count;i++)el.style.setProperty('--frame-'+i,(100*i/(count-1))+'%')}
function mountSheet(wrapper,layer,src,count){
 sheetStyle(layer,src,count);
 const pre=new Image();pre.onload=()=>{if(wrapper.isConnected)wrapper.classList.add('motion-ready')};pre.src=src;
}
function enhanceMotion(){
 window.MarsiyasMotion?.clear();
 const leaf=assetCache.get('ambient-leaf');if(app.style){if(leaf)app.style.setProperty('--leaf-art','url("'+leaf+'")');else app.style.removeProperty('--leaf-art')}
 const sprites=app.querySelectorAll('.hotpoint.actor img.sprite-art,.ambient-sprite img.sprite-art,.map-gull.ambient-sprite img,.map-butterfly.ambient-sprite img');
 for(const original of sprites){
  const id=original.dataset.artId,actor=actorMotions[id],source=actor&&assetCache.get(actor.sheet),bird=id==='gull',butterfly=id==='butterfly',rigged=window.MarsiyasMotion?.has(id);
  if(!source&&!bird&&!butterfly&&!rigged)continue;
  const host=original.parentElement,wrap=document.createElement('span');wrap.className='natural-motion-art '+((actor||rigged)?'natural-actor':bird?'natural-gull':'natural-butterfly');
  const map=host.classList.contains('map-live-button');if(map)wrap.classList.add('natural-map-art');
  original.replaceWith(wrap);wrap.append(original);original.className='natural-original';
  if(rigged&&window.MarsiyasMotion.mount(host,wrap,original,id,host.closest('[data-live-scene]')?.dataset.liveScene)){continue}
  if(actor&&source){const layer=motionLayer(wrap,'pose-sheet');mountSheet(wrap,layer,source,actor.frames);layer.style.animationDelay=-(Number(actor.w)%7)/1.5+'s';continue}
  const x=parseFloat(host.style.getPropertyValue(map?'--mx':'--hx'))||50;
  if(bird){
   const src=assetCache.get('motion-gull');if(src){wrap.style.aspectRatio='354 / 266';mountSheet(wrap,motionLayer(wrap,'gull-sheet'),src,6)}
   wrap.style.setProperty('--fly-start',-(x+14)+'cqw');wrap.style.setProperty('--fly-end',(114-x)+'cqw');wrap.style.setProperty('--flight-delay',-(x%10)+'s');
  }else if(butterfly){
   wrap.style.setProperty('--flutter-travel',(x<52?Math.min(38,86-x):-Math.min(38,x-12))+'cqw');
   wrap.style.setProperty('--flight-delay',-(x%9)+'s');
   for(const part of ['butterfly-left','butterfly-right','butterfly-body'])motionLayer(wrap,part).style.backgroundImage='url("'+original.src+'")';
   const pre=new Image();pre.onload=()=>{if(wrap.isConnected)wrap.classList.add('motion-ready')};pre.src=original.src;
  }
 }
}
function actorPortrait(id,alt){
 const item=actorMotions[id],src=item&&assetCache.get(item.emotion);
 if(!src)return img(id,alt);
 const poses=assetCache.get(item.sheet);
 const views=poses?'<details class="actor-poses"><summary>Пози та ракурси</summary><div class="actor-pose-strip" role="img" aria-label="Мальовані пози персонажа: '+esc(alt)+'">'+Array.from({length:item.frames},(_,i)=>'<span aria-hidden="true" style="aspect-ratio:'+item.w+'/'+item.h+';background-image:url('+poses+');background-size:'+(100*item.frames)+'% 100%;background-position:'+(100*i/(item.frames-1))+'% 50%"></span>').join('')+'</div></details>':'';
 return '<div class="actor-expression" role="img" aria-label="'+esc(alt)+'">'+[0,1,2].map(i=>'<span class="expression-blend expression-'+i+'" aria-hidden="true" style="background-image:url('+src+');background-position:'+i*50+'% 50%"></span>').join('')+'</div>'+views;
}
function splitNote(s){const key='\n\nМісце або деталь:\n',i=String(s??'').lastIndexOf(key);return i<0?[String(s??''),'']:[s.slice(0,i),s.slice(i+key.length)]}
const emotions=[null,'calm','tender','happy','sad','anxious','other','delighted','other'];
async function hydrate(path,rev){
 const n=Number(path.split('/')[1]), jf=app.querySelector('[data-form="journal"]'), pf=app.querySelector('[data-form="poll"]');
 if(jf&&Number.isInteger(n)){const row=err(await table('journal_entries').select('notes,favorite_quote,emotion').eq('user_id',uid).eq('season_id',SEASON).eq('stage_no',n).maybeSingle());if(!alive(rev))return;
 if(row){const [note,detail]=splitNote(row.notes);jf.elements.note.value=note;jf.elements.detail.value=detail;jf.elements.quote.value=row.favorite_quote??'';const emotion=row.emotion==='other'?8:emotions.indexOf(row.emotion??null);const el=jf.querySelector('[name="emotion"][value="'+Math.max(0,emotion)+'"]');if(el)el.checked=true;jf.querySelector('.journal-save-status').textContent='Є запис за цей етап.'}}
 if(pf&&Number.isInteger(n)){const row=err(await table('reader_votes').select('choice').eq('user_id',uid).eq('season_id',SEASON).eq('stage_no',n).maybeSingle());if(!alive(rev))return;if(row){const choice=[...pf.querySelectorAll('input[name="vote"]')].find(el=>el.parentElement.textContent.trim()===row.choice);if(choice)choice.checked=true;pf.parentElement.querySelector('.poll-save-status').textContent='✓ Твій голос збережено.'}}
 if(path==='journal'||path==='cottage'){const rows=err(await table('journal_entries').select('stage_no').eq('user_id',uid).eq('season_id',SEASON));if(!alive(rev))return;const ids=new Set(rows.map(r=>r.stage_no));app.querySelectorAll('.journal-list a').forEach(a=>{if(ids.has(Number(a.hash.split('/')[1])))a.querySelector('small').textContent=a.querySelector('small').textContent.replace('Додати запис','Є запис')});const p=app.querySelector('.page-title p');if(path==='journal'&&p)p.textContent=ids.size+' із '+prog+' етапів із записами';if(path==='cottage'){const j=app.querySelector('a[href="#journal"] small'),l=app.querySelector('a[href="#letter"] small');if(j)j.textContent=prog?ids.size+' із '+prog+' етапів із записами':'Записи після етапу 01';if(l)l.textContent=sealed?(prog===12?'Можна відкрити':'Запечатано'):(prog===12?'Лист не залишено':'Написати лист')}}
 if(path==='letter'&&sealed&&prog===12){const r=err(await table('ms2_letter').select('body').eq('user_id',uid).single());if(!alive(rev))return;const el=app.querySelector('.personal-letter');if(el)el.textContent=r.body}
 if(path==='keepsake'){const r=err(await table('ms2_keepsake').select('name,place,note').eq('user_id',uid).maybeSingle());if(!alive(rev))return;if(r){const f=app.querySelector('[data-form="final"]');f.elements.name.value=r.name;f.elements.place.value=r.place;f.elements.note.value=r.note;const dest=app.querySelector('.postcard-copy');for(const content of [r.name,r.place?'Моє місце: '+r.place:'',r.note])if(content){const p=document.createElement('p');p.textContent=content;dest.append(p)}}}
 if(path.startsWith('chat')){await chatRefresh(rev);if(alive(rev))refreshTimer=setInterval(()=>{if(alive(rev)&&!document.hidden)chatRefresh(rev).catch(()=>{})},10000)}
}
function chatScope(){const n=Number(thisPath.split('/')[1]||0);return n?{channel:'stage',season:SEASON,stage:n}:{channel:'lounge'}}
async function chatRefresh(rev){const r=err(await db.rpc('rc_club_discussion',{p_action:'list',p_data:chatScope()}));if(!alive(rev)||!thisPath.startsWith('chat'))return;const box=app.querySelector('.messages');if(!box)return;const bottom=box.scrollHeight-box.scrollTop-box.clientHeight<70;chatData=Array.isArray(r?.messages)?r.messages.slice().reverse():[];box.replaceChildren();if(!chatData.length){const p=document.createElement('p');p.className='empty-msg';p.textContent='Тут поки тихо. Почни розмову!';box.append(p)}for(const m of chatData){const b=document.createElement('div');b.className='bubble'+(m.mine?' mine':'');b.append(document.createTextNode(m.body));const s=document.createElement('small');s.textContent=(m.mine?'Ти':m.author)+' · '+new Date(m.created_at).toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'});b.append(s);box.append(b)}if(bottom)box.scrollTop=box.scrollHeight}
async function render({scroll=true}={}){
 if(!uid||prog<0)return;const rev=++revision;clearInterval(refreshTimer);window.MarsiyasActions?.clear();window.MarsiyasMotion?.clear();close();const path=currentHash();thisPath=path;
 app.setAttribute('aria-busy','true');$('page-loading').hidden=false;
 try{
 const p=path==='island'&&mapChoice?'island@'+mapChoice:(['letter','start'].includes(path)&&sealed?path+'@sealed':path);
 const [pageResult,content]=await Promise.all([table('ms2_pages').select('html').eq('progress',prog).eq('path',p).maybeSingle(),readConfig(rev,prog)]);if(!alive(rev))return;const page=err(pageResult);conf=content;
 if(!page){window.MarsiyasMotion?.clear();app.innerHTML='<div class="narrow"><section class="card"><h1>Матеріал ще закрито</h1><p>Нові місця з’являться після відповідного етапу.</p><a class="btn block" href="#reading">До читання →</a></section></div>';navigation(path);return}
 const ids=[...page.html.matchAll(/__MS2_ART_([a-z0-9-]+)__/g)].map(m=>m[1]);if(prog>=2)ids.push('cornflower');
 await loadAssets(ids,rev);if(!alive(rev))return;
 const extras=motionIds(ids,page.html),keep=new Set([...ids,...extras]);
 app.innerHTML=journeyHtml(page.html,path,prog,sealed).replace(/src="__MS2_ART_([a-z0-9-]+)__"/g,(_,id)=>'data-art-id="'+id+'" src="'+(assetCache.get(id)||'')+'"').replace(/__MS2_ART_([a-z0-9-]+)__/g,(_,id)=>assetCache.get(id)||'').replaceAll('__MS2_LETTER__','');
 if(prog>=2){$('brand-img').src=assetCache.get('cornflower');$('brand-img').hidden=false}
 navigation(path);simplifyScene();refineRainCity();refineRainHome();ambient();syncMotion();const heading=app.querySelector('h1');document.title=(heading?.textContent||'Марсіяс')+' · Reading Club';
 trimAssetCache(keep);
 // Optional assets must not delay normal navigation, content or hydration.
 // A stale request must never mount animation on a newer scene.
 void (async()=>{if(extras.length)await loadAssets(extras,rev,false).catch(()=>{});if(!alive(rev)||app.querySelector('h1')!==heading)return;trimAssetCache(keep);enhanceMotion();window.MarsiyasActions?.mount(app,assetCache);syncMotion()})().catch(()=>{if(alive(rev)&&app.querySelector('h1')===heading){window.MarsiyasActions?.clear();window.MarsiyasMotion?.clear()}});
 if(scroll){window.scrollTo({top:0,behavior:'instant'});app.focus({preventScroll:true})}
 await hydrate(path,rev);if(!alive(rev))return;
 }catch(e){if(alive(rev)){window.MarsiyasActions?.clear();window.MarsiyasMotion?.clear();app.innerHTML='<section class="card narrow"><h1>Не вдалося відкрити сторінку</h1><p>Перевір з’єднання та повтори спробу.</p><button class="btn block" data-act="retry">Повторити</button><a class="secondary block" href="../#seasons">До клубу</a></section>';console.warn('MS2 page unavailable',e?.code||'')}}finally{if(alive(rev)){app.setAttribute('aria-busy','false');$('page-loading').hidden=true}}
}
async function bootstrap(){
 try{
  if(!window.supabase)throw Error('SDK');db=window.supabase.createClient(URL,KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
  const u=await db.auth.getUser();if(u.error||!u.data?.user){gatePage('Увійди до клубу','Марсіяс використовує твій звичайний читацький акаунт.','../#seasons','Увійти до клубу');return}user=u.data.user;uid=user.id;
  db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(session?.user?.id&&session.user.id!==uid)){clearPrivate();gatePage('Сеанс завершено','Увійди знову, щоб продовжити.','../#seasons','До клубу')}});
  const [p,s,m]=await Promise.all([table('profiles').select('display_name').eq('user_id',uid).maybeSingle(),table('seasons').select('id,registration_open').eq('id',SEASON).maybeSingle(),table('memberships').select('season_id').eq('user_id',uid).eq('season_id',SEASON).maybeSingle()]);if(!uid)return;
  profile=err(p);const season=err(s),member=err(m);if(!profile){gatePage('Спочатку створи профіль','Вкажи читацьке ім’я у клубі.','../#profile','До профілю');return}
  if(!season){gatePage('Марсіяс ще готується','Сезон відкриється після завершення перевірки.');return}
  if(!member){if(!season.registration_open){gatePage('Реєстрація ще не відкрита','Повернися трохи пізніше.');return}app.innerHTML='<section class="card narrow"><h1>Вітаємо на Марсіясі</h1><p>Дім у волошковому морі · Т. Дж. Клюн. Подорож веде до нових місць після читання.</p><button class="btn block" data-act="join">Приєднатися до сезону</button><p class="small">Твій прогрес у першому сезоні не зміниться.</p></section>';app.setAttribute('aria-busy','false');return}
  await checkProgress();loaded=true;await render();
 }catch(e){gatePage('Сезон тимчасово недоступний','Спробуй оновити сторінку. Твої дані залишаються у клубі.');console.warn('MS2 boot',e?.code||'')}
}
function pulse(el,cls,ms=2400){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),ms)}
function feedback(id,t){const x=app.querySelector('[data-live-feedback="'+CSS.escape(id)+'"]');if(x)x.textContent=t;const y=app.querySelector('[data-live-scene="'+CSS.escape(id)+'"] .city-note');if(y){if(['rain-street','rain-home','rain-home-inside'].includes(id)){y.hidden=true;return}y.hidden=false;y.textContent=t}}
function sceneActionButton(id,hot){const label=typeof window!=='undefined'&&window.MarsiyasActions?.label(id,hot);return label?'<button class="btn block" data-act="scene-action" data-live="'+esc(id)+'" data-hot="'+esc(hot)+'">'+esc(motion?label:'Увімкнути анімації: '+label.toLowerCase())+' →</button>':''}
function liveHot(el){const id=el.dataset.live,h=conf.scene?.[id]?.hot.find(x=>x.id===el.dataset.hot);if(!h)return;const scene=app.querySelector('[data-live-scene="'+CSS.escape(id)+'"]');if(h.kind==='link')location.hash=h.to;else if(h.kind==='scroll')$(h.to)?.scrollIntoView({behavior:motion?'smooth':'auto'});else if(id==='rain-home-inside'&&h.id==='bed'){dialog(h.label,'<p>Калліопа має затишне місце для відпочинку. Поспостерігай, як вона вмоститься в лежанці.</p>'+sceneActionButton(id,'calliope'))}else if(isDetailPulse(id,h)){pulse(scene,'pulsing-'+h.channel);pulse(scene?.querySelector('[data-hot="'+CSS.escape(h.id)+'"]'),'burst');dialog(h.label,'<p>'+esc(h.text||'')+'</p>'+(id==='rain-street'&&h.id==='shelter'?'<p class="small">Придивися до контрасту холодної вулиці й теплого світла у вікнах. Який настрій створює це місто?</p>':''))}else if(h.kind==='actor'){window.MarsiyasMotion?.react(el);pulse(scene?.querySelector('[data-hot="'+CSS.escape(h.id)+'"]'),'reacting',800);const msg=h.actor?.text||h.label;feedback(id,msg);dialog(h.actor?.name||h.label,actorPortrait(h.art,h.label)+'<p>'+esc(msg)+'</p>'+sceneActionButton(id,h.id)+(h.profileLink?'<a class="btn block" href="#character/'+esc(h.profile)+'" data-act="close">До профілю →</a>':''))}else if(h.kind==='inspect'){feedback(id,'Відкрито: '+h.label);dialog(h.label,img(h.art,h.label)+'<p>'+esc(h.text||'')+'</p>'+sceneActionButton(id,h.id)+(h.to?'<a class="btn block" href="#'+esc(h.to)+'" data-act="close">'+esc(h.action||'Відкрити матеріал →')+'</a>':''))}}
async function runAction(el){const a=el.dataset.act,n=Number(el.dataset.n);if(a==='close'){close();return}if(a==='retry'){await render();return}
 if(a==='join'&&!loaded&&uid){const r=await table('memberships').insert({user_id:uid,season_id:SEASON});if(r.error&&r.error.code!=='23505')throw r.error;await checkProgress();loaded=true;if(location.hash==='#start')await render();else location.hash='start';return}
 if(!loaded||!uid)return;
 if(a==='complete'&&n===prog+1){dialog('Позначити прочитаним?','<p>Після цього відкриються відповідні матеріали та нові місця.</p><button class="btn block" data-act="confirmComplete" data-n="'+n+'">Так, прочитано</button>');return}
 if(a==='confirmComplete'&&n===prog+1){const r=await table('stage_progress').insert({user_id:uid,season_id:SEASON,stage_no:n});if(r.error&&r.error.code!=='23505')throw r.error;await checkProgress();await render();status('✿ Етап прочитано. Нова волошка у твоєму саду!');return}
 if(a==='motion'){motion=!motion;syncMotion();return}
 if(a==='scene-action'){const id=el.dataset.live,hot=el.dataset.hot;close();if(!motion){motion=true;syncMotion()}if(!window.MarsiyasActions?.play(id,hot))status('Ця дія ще завантажується. Спробуй трохи пізніше.');return}
 if(a==='live-hot'){liveHot(el);return}
 if(a==='pin'){mapChoice=el.dataset.id;await render({scroll:false});return}
 if(a==='mapview'){mapChoice=mapChoice==='list'?'':'list';await render({scroll:false});return}
 if(a==='openings'){$('stage-openings')?.scrollIntoView({behavior:motion?'smooth':'auto'});$('stage-openings')?.focus();return}
 if(a==='phoenix-pulse'){pulse(app.querySelector('.phoenix-portrait'),'phoenix-flare');const x=app.querySelector('.phoenix-status');if(x)x.textContent='Крила м’яко засяяли.';return}
 if(a==='typewriter-pulse'){pulse(app.querySelector('.typewriter-display'),'typewriter-typing');const x=app.querySelector('.typewriter-status');if(x)x.textContent='Клавіші ожили.';return}
 if(a==='treasure'){const t=conf.treasures?.find(t=>t.i===n);if(!t)return;dialog(t.name,img(t.art,t.name)+'<p>'+esc(t.text)+'</p>'+(t.gate===12?'<a class="btn block" href="#keepsake" data-act="close">Моя пам’ятка →</a>':t.gate===10?'<a class="btn block" href="#memory" data-act="close">До пам’ятки →</a>':t.art==='typewriter'?'<a class="btn block" href="#typewriter" data-act="close">До машинки →</a>':''));return}
 if(a==='prop'){dialog('Маленька деталь',img(el.dataset.art)+'<p>Відкрий відповідний матеріал, щоб дізнатися більше.</p>'+(el.dataset.target?'<a class="btn block" href="#'+esc(el.dataset.target)+'" data-act="close">Відкрити →</a>':''))}
}
async function submit(f){if(!uid||!loaded)return;const kind=f.dataset.form,n=Number(f.dataset.n),d=new FormData(f),base={user_id:uid,season_id:SEASON,stage_no:n};
 if(kind==='journal'&&n>=1&&n<=prog){const notes=String(d.get('note')||'').slice(0,12000),detail=String(d.get('detail')||'').slice(0,3000);err(await table('journal_entries').upsert({...base,notes:notes+(detail?'\n\nМісце або деталь:\n'+detail:''),favorite_quote:String(d.get('quote')||'').slice(0,600),emotion:emotions[Number(d.get('emotion'))]??null},{onConflict:'user_id,season_id,stage_no'}));if(f.isConnected)f.querySelector('.journal-save-status').textContent='Запис збережено в акаунті.';status('Щоденник збережено.')}
 else if(kind==='poll'&&n>=1&&n<=prog){const choice=f.querySelector('input[name="vote"]:checked')?.parentElement.textContent.trim();if(!choice||choice.length>120)return;err(await table('reader_votes').upsert({...base,choice},{onConflict:'user_id,season_id,stage_no'}));if(f.isConnected)f.parentElement.querySelector('.poll-save-status').textContent='✓ Твій голос збережено.';status('Голос збережено.')}
 else if(kind==='letter'&&!sealed&&prog<12){const body=String(d.get('letter')||'').trim().slice(0,12000);if(!body)return;err(await table('ms2_letter').insert({user_id:uid,body}));await checkProgress();await render();status('Лист запечатано до епілогу.')}
 else if(kind==='chat'&&n>=0&&n<=prog){const body=String(d.get('message')||'').trim().slice(0,2000);if(!body)return;err(await db.rpc('rc_club_discussion',{p_action:'post',p_data:{...chatScope(),body}}));f.elements.message.value='';await chatRefresh(revision)}
 else if(kind==='final'&&prog===12){err(await table('ms2_keepsake').upsert({user_id:uid,name:String(d.get('name')||'').slice(0,60),place:String(d.get('place')||'').slice(0,100),note:String(d.get('note')||'').slice(0,1200)},{onConflict:'user_id'}));await render();status('Пам’ятка збережена в акаунті.')}
}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-act]');if(!el)return;if(el.dataset.act==='close'){close();return}if(busy||(loaded&&app.getAttribute('aria-busy')==='true'&&el.dataset.act!=='retry'))return;busy=true;if(el.tagName==='BUTTON')el.disabled=true;try{await runAction(el)}catch(e){status('Не вдалося виконати дію. Спробуй ще раз.');console.warn('MS2 action',e?.code||'')}finally{busy=false;if(el.isConnected)el.disabled=false}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();if(busy||app.getAttribute('aria-busy')==='true')return;busy=true;const b=f.querySelector('button[type="submit"]');if(b)b.disabled=true;try{await submit(f)}catch(e){status('Не вдалося зберегти. Текст залишився у формі.');console.warn('MS2 submit',e?.code||'')}finally{busy=false;if(b?.isConnected)b.disabled=false}});
document.addEventListener('change',e=>{if(e.target.dataset.change==='chatroom')location.hash='chat/'+e.target.value});
window.addEventListener('hashchange',()=>{mapChoice='';if(loaded)void render()});
$('overlay').addEventListener('click',e=>{if(e.target===$('overlay'))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Tab'&&!$('overlay').hidden){const a=[...$('dialog').querySelectorAll('button,a[href],input,textarea,select')];if(a.length&&((e.shiftKey&&document.activeElement===a[0])||(!e.shiftKey&&document.activeElement===a.at(-1)))){e.preventDefault();(e.shiftKey?a.at(-1):a[0]).focus()}}});
window.addEventListener('pagehide',()=>{revision++;clearInterval(refreshTimer);window.MarsiyasActions?.clear();window.MarsiyasMotion?.clear()});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
bootstrap();
})();
