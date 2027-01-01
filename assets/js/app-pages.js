'use strict';
(() => {
 const page=document.body.dataset.seasonPage||'',isWinter=!!page,rootURL=new URL(isWinter?'../':'./',location.href),elementTags={"splash":"div","skip-intro":"button","site-header":"header","logout":"button","site-main":"main","notice":"div","view-home":"div","welcome":"section","login":"button","enter-club":"a","library-scene":"div","about-club":"section","view-seasons":"div","reader-welcome":"p","season-book":"a","library-status":"span","view-profile":"div","profile":"section","greeting":"h2","profile-form":"form","display-name":"input","view-christmas-flight":"div","season-menu":"details","season-menu-current":"strong","terminal-hero":"section","terminal-ticket":"section","season-status":"div","boarding":"div","ticket-state":"span","passenger":"strong","ticket-caption":"p","join":"button","ticket-continue":"button","terminal-board":"section","board-preview":"div","route":"div","meter":"progress","progress-text":"p","stages":"div","stage-detail":"section","stage-title":"h2","stage-range":"p","stage-content":"div","complete":"button","stage-feedback":"p","terminal-journey":"section","map-grid":"pattern","journey-progress":"div","journey-stops":"div","journey-detail":"div","story-coordinates":"svg","story-route-status":"p","story-route-stops":"div","story-route-detail":"div","terminal-characters":"section","character-dossiers":"div","family-tree":"div","character-notes":"div","terminal-memories":"section","memory-count":"span","memory-grid":"div","postcard-status":"p","postcard-gallery":"div","terminal-capsule":"section","capsule-content":"div","capsule-feedback":"p","terminal-emotions":"section","emotion-grid":"div","emotion-summary":"div","emotion-status":"p","terminal-album":"section","album-status":"p","review-content":"div","album-content":"article","terminal-music":"section","terminal-literary":"section","flight-archive":"div","archive-extras":"div","terminal-explore":"section","site-footer":"footer","replay-intro":"button","club-nav":"nav"},detached=new Map();
 const real=id=>document.getElementById(id);
 const $=id=>{const node=real(id);if(node)return node;if(!detached.has(id))detached.set(id,document.createElement(elementTags[id]||'div'));return detached.get(id);};
 const show=(id,on=true)=>{$(id).hidden=!on;};
 const SUPABASE_URL='https://ryiwxvvjwrutphhherhi.supabase.co';
 const KEY='sb_publishable_Da-mtVkijGC4mG27Tl0Whg_f9Vk2HOO';
 const REDIRECT='https://siren-se.github.io/reading-club/';
 const season='christmas-flight';
 let db,user=null,profile=null,joined=false,seasonRegistrationOpen=true,seasonPublished=false,communityRevision=0,stages=[],done=new Set(),selected=null,epoch=0,authReady=false,refreshPending=null,currentView=null,stageRevision=0,journeyRevision=0,journeyRows=[],personalRevision=0,journalRevision=0,personalJournal=[],personalReview=null,personalCapsule=null,capsuleSealed=false,capsuleStatusReady=false,personalReady=false,journalReady=false,profileStats=null,profileStatsReady=false,profileArchiveReady=false,profileSeasonAvailable=false,postcardDialog=null,postcardTrigger=null;
 function notice(message='',bad=false){$('notice').textContent=message;$('notice').classList.toggle('error',bad);show('notice',!!message);}
 function check(r){if(r.error)throw r.error;return r.data;}
 function fail(e){if(isWinter&&!returningToSeason)show('season-loading',false);if(profile&&!profileArchiveReady&&real('profile-books'))for(const id of ['profile-books','profile-tickets','profile-stats-empty'])$(id).replaceChildren(profileEmpty('Не вдалося завантажити читацький архів. Онови сторінку.',{action:false}));notice('Не вдалося виконати дію. Спробуй ще раз або звернися до адміністратора.',true);console.warn('Reading Club:',e?.code||e?.name||'request failed');}
 function run(fn){return async event=>{event?.preventDefault();try{await fn();}catch(e){fail(e);}};}
 const pagePaths={"terminal-ticket":"ticket","terminal-board":"route","terminal-explore":"discover","terminal-literary":"book","terminal-journey":"map","terminal-characters":"characters","terminal-memories":"memories","terminal-capsule":"capsule","terminal-emotions":"emotions","terminal-music":"music","terminal-album":"album","terminal-community":"community"};
 const pendingKey='rc-return-v21';let returningToSeason=false;
 const stageParam=new URLSearchParams(location.search).get('stage');
 const stageNumber=stageParam!==null&&/^(?:[0-9]|10)$/.test(stageParam)?Number(stageParam):null;
 function seasonURL(id,n){const file=id==='stage-detail'?'stage':pagePaths[id]||'ticket';const url=new URL('winter/'+file+'.html',rootURL);if(file==='stage'&&Number.isInteger(n)&&n>=0&&n<=10)url.searchParams.set('stage',String(n));return url.href;}
 function rememberSeason(){if(!isWinter)return;try{const id=page==='stage'&&stageNumber!==null?'stage-detail':Object.keys(pagePaths).find(k=>pagePaths[k]===page)||'terminal-board';sessionStorage.setItem(pendingKey,JSON.stringify({id,n:stageNumber}));}catch{}}
 function clearPending(){try{sessionStorage.removeItem(pendingKey);}catch{}}
 function restorePending(){if(isWinter||!user||!profile)return false;try{const value=JSON.parse(sessionStorage.getItem(pendingKey)||'null');clearPending();if(!value||!(Object.hasOwn(pagePaths,value.id)||(value.id==='stage-detail'&&Number.isInteger(value.n)&&value.n>=0&&value.n<=10)))return false;returningToSeason=true;location.replace(seasonURL(value.id,value.n));return true;}catch{return false;}}
 function revealSeason(){show('season-loading',false);show('view-christmas-flight',true);}
 function homeURL(name){const url=new URL(rootURL);url.hash=name;return url.href;}
 function navigateTerminal(id,n){if(!user||!profile)return;const url=seasonURL(id,n);if(url!==location.href)location.assign(url);}
 function setView(name,{scroll=true}={}){
 const allowed=['home','seasons','community','profile','season'];
 if(!allowed.includes(name)||(!user&&name==='profile'))name='home';
 if(user&&!profile&&name!=='home'&&name!=='profile')name='profile';
 if(isWinter){location.replace(homeURL(name));return;}
 const profileTab=name==='profile'&&profile&&location.hash.startsWith('#profile/')?location.hash.slice(9):'shelf';
 const activeTab=['passport','statistics'].includes(profileTab)?profileTab:'shelf';
 const sub=location.hash.slice(1).split('/')[1],subCommunity=['recommendations','polls','announcements'].includes(sub)?'/'+sub:'',hash=name==='season'&&location.hash.startsWith('#season/')?location.hash:'#'+name+(name==='profile'&&activeTab!=='shelf'?'/'+activeTab:name==='community'?subCommunity:'');
 if(authReady&&location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
 const changed=currentView!==name;currentView=name;
 for(const view of allowed){const el=$('view-'+view);show('view-'+view,view===name);if(view!==name)el.classList.remove('page-enter');}
 if(changed){const active=$('view-'+name);active.classList.remove('page-enter');void active.offsetWidth;active.classList.add('page-enter');}
 document.body.classList.toggle('home-visible',name==='home');
 document.body.classList.remove('winter-visible');
 for(const el of document.querySelectorAll('[data-nav]')){if(el.dataset.nav===name)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
 if(name==='profile')renderProfileNavigation(activeTab);
 if(name==='season')renderGenericSeason();
 if(name==='community')renderClubCommunity();else if(real('club-community')){++clubCommunityRevision;$('club-community').replaceChildren();}
 if(scroll&&changed)window.scrollTo(0,0);
 }
 function navigate(name){if(name==='christmas-flight'){navigateTerminal('terminal-ticket');return;}if(isWinter){location.assign(homeURL(name));return;}if(location.hash!=='#'+name)location.hash=name;setView(name);}
 function routeFromHash(){
 if(!authReady)return;
 if(isWinter){if(!user||!profile){rememberSeason();location.replace(homeURL(user?'profile':'home'));return;}currentView='christmas-flight';document.body.classList.remove('home-visible');document.body.classList.add('winter-visible');for(const el of document.querySelectorAll('[data-nav]'))if(el.dataset.nav==='seasons')el.setAttribute('aria-current','page');return;}
 if(restorePending())return;
 if(user&&profile){try{const target=sessionStorage.getItem('rc-return-view');if(typeof target==='string'&&/^(?:community(?:\/(?:recommendations|polls|announcements))?|seasons|season\/[a-z0-9-]+(?:\/\d+)?)$/.test(target)){sessionStorage.removeItem('rc-return-view');if(location.hash!=='#'+target)location.hash=target;setView(target.split('/')[0]);return;}}catch{}}
 const [name,sub]=location.hash.slice(1).split('/');
 if(name==='christmas-flight'&&user&&profile){const id=sub==='stage'?'terminal-board':Object.hasOwn(pagePaths,'terminal-'+sub)?'terminal-'+sub:'terminal-ticket';location.replace(seasonURL(id));return;}
 setView(['home','seasons','community','profile','season'].includes(name)?name:(user?(profile?'seasons':'profile'):'home'));
 }
 let clubCommunityRevision=0;
 function renderClubCommunity(){const root=real('club-community');if(!root)return;show('community-guest',!user);root.hidden=!user||!profile; if(!user||!profile){++clubCommunityRevision;root.replaceChildren();return;} const initial=location.hash.slice(1).split('/')[1]||'lounge';if(root.children.length&&root.dataset.channel===initial)return;const rev=++clubCommunityRevision,uid=user.id,token=epoch; if(!window.RCCommunity){root.textContent='Не вдалося завантажити спільноту. Онови сторінку.';return;} window.RCCommunity.mount(root,{db,user,profile,initial,active:()=>rev===clubCommunityRevision&&token===epoch&&uid===user?.id&&currentView==='community'});}
 function renderGenericSeason(){const root=real('cp-season');if(!root||!window.RCPlatform)return;const [_,id,stage]=location.hash.slice(1).split('/');if(!id||!/^[-a-z0-9]+$/.test(id)){root.replaceChildren(el('p','Обери сезон у бібліотеці.','fine'));return;}if(id===season){location.assign(seasonURL('terminal-ticket'));return;}const hash=location.hash,token=epoch,uid=user?.id;window.RCPlatform.openSeason(root,id,stage!=null&&/^\d+$/.test(stage)?Number(stage):null,{db,user,profile,active:()=>token===epoch&&uid===user?.id&&currentView==='season'&&location.hash===hash,login:()=>$('login').click()});}
 function startPlatform(){if(isWinter||!window.RCPlatform)return;const token=epoch,uid=user?.id;window.RCPlatform.start({db,user,profile,active:()=>token===epoch&&uid===user?.id});}
 function authChrome(){show('club-nav',!!user);show('enter-club',!!user);show('login',!user);document.body.classList.toggle('has-nav',!!user);}
 function intro(force=false){if(!$('splash').hidden)return;let seen=false;try{seen=sessionStorage.getItem('rc-intro-v5')==='1';}catch{}if(!force&&(isWinter||seen||new URLSearchParams(location.search).has('code')||new URLSearchParams(location.search).has('error')||matchMedia('(prefers-reduced-motion: reduce)').matches))return;$('splash').classList.remove('leaving');const prior=document.activeElement;const blocks=['site-header','site-main','site-footer','club-nav'].map($);blocks.forEach(e=>e.inert=true);show('splash');$('skip-intro').focus({preventScroll:true});let closed=false;const listeners=new AbortController();const close=()=>{if(closed)return;closed=true;listeners.abort();$('splash').classList.add('leaving');try{sessionStorage.setItem('rc-intro-v5','1');}catch{}setTimeout(()=>{show('splash',false);blocks.forEach(e=>e.inert=false);if(prior&&prior!==document.body&&prior.isConnected)prior.focus({preventScroll:true});else document.querySelector('.brand')?.focus({preventScroll:true});},350);};$('skip-intro').addEventListener('click',close,{once:true,signal:listeners.signal});$('splash').addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Tab'){e.preventDefault();$('skip-intro').focus();}},{signal:listeners.signal});setTimeout(close,2350);}
 window.addEventListener('hashchange',routeFromHash);
 const menu=real('season-menu');if(menu){document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary')?.focus();}});document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});}

 for(const button of document.querySelectorAll('[data-terminal]'))button.addEventListener('click',()=>navigateTerminal(button.dataset.terminal));
 function renderTicket(){const issued=joined&&!!profile;show('boarding',true);$('boarding').dataset.issued=String(issued);$('passenger').textContent=issued?profile.display_name:'Майбутній читач';$('ticket-state').textContent=issued?'КВИТОК ВИДАНО':'ЗРАЗОК · НЕ ВИДАНО';$('ticket-caption').textContent=issued?'Твій єдиний квиток на цей сезон. Він зберігається разом із профілем.':'Зразок. Персональний квиток буде видано один раз після відкриття сезону та приєднання.';show('board-preview',!issued);show('ticket-continue',issued);}

 $('replay-intro').addEventListener('click',()=>intro(true));
 document.addEventListener('visibilitychange',()=>document.body.classList.toggle('motion-paused',document.hidden));
 document.body.classList.add('home-visible');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=$('library-scene');
 if(real('library-scene')){scene.addEventListener('pointermove',e=>{if(motion.matches||e.pointerType==='touch')return;const b=scene.getBoundingClientRect();if(!b.width||!b.height)return;scene.style.setProperty('--rx',((.5-(e.clientY-b.top)/b.height)*7).toFixed(2)+'deg');scene.style.setProperty('--ry',(((e.clientX-b.left)/b.width-.5)*9).toFixed(2)+'deg');});scene.addEventListener('pointerleave',()=>{scene.style.setProperty('--rx','0deg');scene.style.setProperty('--ry','0deg');});}
 const seasonBook=$('season-book');
 if(real('season-book')){seasonBook.addEventListener('click',e=>{if(!user||!profile||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||motion.matches||e.detail===0)return;e.preventDefault();if(seasonBook.classList.contains('opening'))return;seasonBook.classList.add('opening');setTimeout(()=>{seasonBook.classList.remove('opening');if(location.hash==='#seasons'||!location.hash)navigate('christmas-flight');},360);});}

 document.querySelector('[data-home-anchor]')?.addEventListener('click',e=>{e.preventDefault();$('about-club').focus({preventScroll:true});$('about-club').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
 function resetJourney(){++journeyRevision;journeyRows=[];renderJourney();}
 const stampPaths=["M10 19h44v24H10z M16 19v24 M48 19v24 M24 31h16","M32 9v46 M12 27l20-12 20 12 M16 43h32 M22 43v10 M42 43v10","M10 32h44 M32 10v44 M16 16l32 32 M48 16L16 48","M12 42l14-20 9 12 8-10 10 18z M17 48h32 M15 17h8","M11 20h42v32H11z M20 20v-6h24v6 M32 27v18 M23 36h18","M10 49h44 M16 49V28h32v21 M25 28V15h14v13 M32 9v6","M9 40h46l-7 10H16z M20 40V22h24v18 M32 22V10 M11 54q7-5 14 0t14 0t14 0","M32 10l5 15 16 1-13 10 4 16-12-10-12 10 4-16-13-10 16-1z","M12 31l20-18 20 18 M18 27v24h28V27 M28 51V38h8v13","M10 31h44 M39 17l15 14-15 14 M18 18v26 M10 24v14","M32 50C24 43 9 35 9 24c0-12 15-15 23-4 8-11 23-8 23 4 0 11-15 19-23 26z"];
 function stampArt(n,unlocked){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('class','stamp-art');svg.setAttribute('aria-hidden','true');const ring=document.createElementNS(ns,'circle');ring.setAttribute('cx','32');ring.setAttribute('cy','32');ring.setAttribute('r','29');ring.setAttribute('fill','none');ring.setAttribute('stroke','currentColor');ring.setAttribute('stroke-dasharray','2 4');const path=document.createElementNS(ns,'path');path.setAttribute('d',unlocked?(stampPaths[n]||stampPaths[0]):'M23 29h18v19H23z M27 29v-6a5 5 0 0 1 10 0v6');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.7');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(ring,path);return svg;}
 function archiveLink(item){if(!item||typeof item.title!=='string'||typeof item.url!=='string')return null;let url;try{url=new URL(item.url);}catch{return null;}if(url.protocol!=='https:'||!['catwalshwriter.substack.com','www.supersummary.com','bookclubs.com','www.goodreads.com','www.youtube.com','www.iheart.com'].includes(url.hostname))return null;const a=el('a',item.title+' ↗');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';return a;}
 function renderArchive(){
 const root=real('flight-archive'),extras=real('archive-extras');if(!root&&!extras)return;
 const rows=joined?journeyRows.filter(r=>done.has(r.stage_no)).slice().sort((a,b)=>a.stage_no-b.stage_no):[];
 if(root){root.replaceChildren();const flights=new Map();for(const row of rows){const list=row.content?.flight_archive;if(Array.isArray(list))for(const item of list){if(item&&Number.isInteger(item.no)&&item.no>=1&&item.no<=10&&typeof item.title==='string')flights.set(item.no,item);}}
 for(const [i,item] of [...flights].sort((a,b)=>a[0]-b[0])){const entry=el('li',undefined,'chronology-entry'),number=el('span',String(i).padStart(2,'0'),'chronology-number'),body=el('div',undefined,'chronology-body');body.append(el('strong',item.title));if(typeof item.chapter==='string')body.append(el('small',formatReadingRange(item.chapter)));if(typeof item.note==='string')body.append(el('p',item.note));entry.append(number,body);root.append(entry);}
 $('flight-count').textContent=flights.size+' / 10';show('flight-empty',!flights.size);}
 if(extras){extras.replaceChildren();for(const row of rows){const data=row.content;if(!Array.isArray(data?.archive_links))continue;const section=el('section',undefined,'archive-source');section.append(el('h3',typeof data.archive_heading==='string'?data.archive_heading:'Додаткові матеріали'));if(typeof data.archive_note==='string')section.append(el('p',data.archive_note));for(const item of data.archive_links){const a=archiveLink(item);if(a)section.append(a);}extras.append(section);}}
 }
 function renderDossiers(){if(!real('character-dossiers'))return;
 const root=$('character-dossiers'),leads=$('character-leads'),tree=$('family-tree');
 const previousOpen=new Set([...leads.children,...root.children].filter(n=>n.open).map(n=>n.dataset.character));
 leads.replaceChildren();root.replaceChildren();tree.replaceChildren();
 const rows=joined?journeyRows.filter(r=>done.has(r.stage_no)).slice().sort((a,b)=>a.stage_no-b.stage_no):[];
 const cards=new Map(),updates=new Map(),groups=new Map(),nodes=new Map();
 for(const row of rows){
 const content=row.content||{};
 for(const card of Array.isArray(content.character_cards)?content.character_cards:[]){if(card&&typeof card.id==='string'&&typeof card.name==='string')cards.set(card.id,card);}
 for(const u of Array.isArray(content.character_updates)?content.character_updates:[]){if(u&&typeof u.id==='string'&&typeof u.note==='string'){if(!updates.has(u.id))updates.set(u.id,[]);updates.get(u.id).push({stage:row.stage_no,note:u.note});}}
 for(const r of Array.isArray(content.family_links)?content.family_links:[]){if(r&&typeof r.group==='string'&&typeof r.a==='string'&&typeof r.b==='string'&&typeof r.label==='string'){if(!groups.has(r.group))groups.set(r.group,[]);groups.get(r.group).push(r);}}
 }
 const introduction=rows.find(r=>r.stage_no===1),portrait=introduction&&stagePostcards(introduction.content,1).find(c=>c.id===1);
 const mainCharacters=[{id:'molly',name:'Моллі',role:'Головна героїня',hint:'Її погляд на історію та власні очікування.'},{id:'andrew',name:'Ендрю',role:'Головний герой',hint:'Його слова, вчинки й ставлення до Моллі.'}];
 const noteCount=[...updates].reduce((sum,[id,notes])=>sum+(cards.has(id)?notes.length:0),0);
 $('character-count').textContent='Відкрито досьє: '+cards.size+(noteCount?' · Нові відомості: '+noteCount:'');
 show('character-art-note',!!portrait);
 function createDossier(card,{main=false,locked=false}={}){
 const item=el('details',undefined,'dossier-card'+(main?' main-dossier':''));
 item.dataset.character=card.id;item.dataset.locked=String(locked);
 if(!locked&&previousOpen.has(card.id))item.open=true;
 const head=el('summary'),mark=el('span',card.name.split(/s+/).map(x=>x[0]).slice(0,2).join(''),'dossier-monogram'+(main?' character-portrait':''));
 if(main&&portrait&&!locked){
 mark.textContent='';mark.className+=' character-portrait-photo portrait-'+card.id;
 mark.style.backgroundImage='url("'+portrait.image+'")';mark.setAttribute('role','img');mark.setAttribute('aria-label','Художній образ: '+card.name);
 }else mark.setAttribute('aria-hidden','true');
 const titles=el('span',undefined,'dossier-title'),notes=locked?[]:(updates.get(card.id)||[]);
 titles.append(el('strong',card.name),el('small',card.role||''));
 if(main&&locked)titles.append(el('span',card.hint,'dossier-hint'));
 titles.append(el('span',locked?'🔒 Досьє ще закрите':notes.length?'Досьє · доповнень: '+notes.length:'Переглянути досьє','dossier-status'));
 head.append(mark,titles);item.append(head);
 const body=el('div',undefined,'dossier-body');
 if(locked)body.append(el('p','Досьє відкриється після завершення першого етапу читання.','fine'));
 else{
 if(typeof card.fact==='string')textSection(body,'Знайомство',card.fact);
 if(typeof card.question==='string')textSection(body,'Питання до образу',card.question);
 if(notes.length){
 const timeline=el('section',undefined,'dossier-timeline');timeline.append(el('h4','Що відкриваємо далі'));const list=el('ol',undefined,'dossier-updates');
 for(const note of notes){const li=el('li'),stage=stages.find(s=>s.stage_no===note.stage),title=el('a',stage?.title||'Етап '+String(note.stage).padStart(2,'0'));title.href='stage.html?stage='+encodeURIComponent(note.stage);title.setAttribute('aria-label','До етапу '+(stage?.title||String(note.stage)));li.append(el('small','Етап '+String(note.stage).padStart(2,'0')),title,el('p',note.note));list.append(li);}
 timeline.append(list);body.append(timeline);
 }
 }
 item.append(body);nodes.set(card.id,{item,head});return item;
 }
 for(const fallback of mainCharacters){const unlocked=cards.get(fallback.id);leads.append(createDossier(unlocked||fallback,{main:true,locked:!unlocked}));}
 const mainIds=new Set(mainCharacters.map(c=>c.id));
 for(const card of cards.values())if(!mainIds.has(card.id))root.append(createDossier(card));
 if(!root.childElementCount)root.append(el('p','Інші персонажі з’являться після відповідних етапів читання.','fine character-empty'));
 function familyNode(id){const card=cards.get(id),button=el('button',card.name,'family-node');button.type='button';button.setAttribute('aria-label','Відкрити досьє: '+card.name);
 button.addEventListener('click',()=>{const target=nodes.get(id);if(!target||!joined)return;target.item.open=true;target.head.focus({preventScroll:true});target.item.scrollIntoView({block:'start',behavior:'auto'});});return button;}
 for(const [group,relations] of groups){
 const valid=relations.filter(r=>cards.has(r.a)&&cards.has(r.b));if(!valid.length)continue;
 const box=el('section',undefined,'family-branch');box.append(el('h4',group));
 for(const r of valid){const line=el('div',undefined,'family-relation');line.append(familyNode(r.a),el('span',r.label,'family-connector'),familyNode(r.b));box.append(line);}
 tree.append(box);
 }
 if(!tree.childElementCount)tree.append(el('p','Родинні зв’язки з’являться разом із досьє.','fine character-empty'));
 }
 function formatReadingRange(raw){const value=typeof raw==='string'?raw.trim():String(raw??'').trim();if(!value)return '';const match=value.match(/^(?:розділ(?:и|ів)?\s*[:–—-]?\s*)?(\d+)(.*)$/iu);if(!match)return value.replace(/(\+\s*)(\d+\s*[–—-]\s*\d+)(?!\d)/u,(_,join,range)=>join+'розділи '+range.replace(/\s*[–—-]\s*/u,'–'));const suffix=match[2].trim();return (/^\d+$/.test(match[1])&&!suffix?'Розділ ':'Розділи ')+match[1]+match[2].replace(/^\s*[-–—]\s*/,'–');}

 // Numbered badges are laid out in a fixed reference width so they remain distinct at every geographic scale.
 function atlasFit(points,{minWidth=230,minHeight=120,padX=36,padY=30,ratio=1.2}={}){
 const xs=points.map(p=>p.xy[0]),ys=points.map(p=>p.xy[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
 let w=Math.max(minWidth,xmax-xmin+2*padX,(ymax-ymin+2*padY)*ratio,minHeight*ratio),h=w/ratio;
 if(w>720||h>360){const factor=Math.min(720/w,360/h);w*=factor;h*=factor;}
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 return [clamp((xmin+xmax-w)/2,0,720-w),clamp((ymin+ymax-h)/2,0,360-h),w,h];
 }
 function atlasBadgeLayout(points,view){
 const width=330,height=width*view[3]/view[2],radius=13,gap=6,margin=radius+4,scale=view[2]/width;
 const anchors=points.map(p=>[(p.xy[0]-view[0])/scale,(p.xy[1]-view[1])/scale]);
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),positions=[];
 for(let i=0;i<anchors.length;i++){
 const a=anchors[i],candidates=[],seen=new Set();
 const add=(x,y)=>{const p=[clamp(x,margin,width-margin),clamp(y,margin,height-margin)];const key=p.map(x=>x.toFixed(2)).join(',');if(!seen.has(key)){seen.add(key);candidates.push(p);}};
 add(...a);
 for(let step=18;step<=150;step+=6)for(let k=0;k<24;k++){const angle=k*Math.PI/12-Math.PI/2;add(a[0]+step*Math.cos(angle),a[1]+step*Math.sin(angle));}
 for(let y=margin;y<=height-margin;y+=16)for(let x=margin;x<=width-margin;x+=16)add(x,y);
 candidates.sort((p,q)=>distance(a,p)-distance(a,q));
 const spacious=p=>positions.every(q=>distance(p,q)>=2*radius+gap);
 const noAnchor=p=>anchors.every((q,k)=>k===i||distance(p,q)>=radius+3);
 const chosen=candidates.find(p=>spacious(p)&&noAnchor(p))||candidates.find(spacious)||candidates.reduce((best,p)=>Math.min(...positions.map(q=>distance(p,q)))>Math.min(...positions.map(q=>distance(best,q)))?p:best,candidates[0]);
 positions.push(chosen);
 }
 return {scale,radius,positions:positions.map(p=>[view[0]+p[0]*scale,view[1]+p[1]*scale])};
 }
 function renderStoryAtlas(){if(!real('story-coordinates'))return;
 const svg=$('story-coordinates'),layer=$('story-markers'),root=$('story-route-stops'),detail=$('story-route-detail'),world=real('atlas-world'),route=real('atlas-zoom'),chicago=real('atlas-chicago'),europe=real('atlas-europe'),caption=real('atlas-view-caption');
 layer.replaceChildren();root.replaceChildren();detail.replaceChildren();show('story-route-detail',false);
 const rows=joined?journeyRows.filter(r=>done.has(r.stage_no)).slice().sort((a,b)=>a.stage_no-b.stage_no):[],points=new Map();
 for(const row of rows)for(const p of Array.isArray(row.content?.route_stops)?row.content.route_stops:[]){if(p&&typeof p.id==='string'&&typeof p.name==='string'&&typeof p.lat==='number'&&Number.isFinite(p.lat)&&typeof p.lon==='number'&&Number.isFinite(p.lon)&&p.lat>=-90&&p.lat<=90&&p.lon>=-180&&p.lon<=180)points.set(p.id,{...p,stage:row.stage_no});}
 const list=[...points.values()].map((p,i)=>({...p,index:i,xy:[(p.lon+180)*2,(90-p.lat)*2]})),ns='http://www.w3.org/2000/svg';
 const chicagoPoints=list.filter(p=>p.lat>=40&&p.lat<=43.5&&p.lon>=-90&&p.lon<=-85),europePoints=list.filter(p=>p.lat>=35&&p.lat<=71&&p.lon>=-25&&p.lon<=35);
 const modes={world:{button:world,label:'Увесь світ',points:list},route:{button:route,label:'Відкритий маршрут',points:list,fit:{minWidth:220,minHeight:120,padX:34,padY:32,ratio:1.2}},chicago:{button:chicago,label:'Чикаго · схема аеропортів',points:chicagoPoints,fit:{minWidth:1.8,minHeight:1.3,padX:.52,padY:.45,ratio:1.2}},europe:{button:europe,label:'Європа · детальний маршрут',points:europePoints,fit:{minWidth:27,minHeight:19,padX:5.5,padY:5,ratio:1.2}}};
 let current=list.length-1,mode=list.length?'route':'world',marks=new Map(),firstAtlasRender=true;const buttons=[];
 const graphic=(tag,attrs,parent=layer)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e;};
 const updateSelection=()=>{buttons.forEach((button,k)=>button.setAttribute('aria-pressed',String(k===current)));for(const [i,g] of marks)g.classList.toggle('selected',i===current);};
 function select(p){current=p.index;if(!modes[mode].points.some(q=>q.index===p.index))renderMode('route');updateSelection();detail.replaceChildren(el('h4','📍 '+p.name),el('p',[p.country,p.mode].filter(Boolean).join(' · '),'fine'),el('p',p.note||''),el('p','Відкрито після етапу '+String(p.stage).padStart(2,'0'),'fine'));show('story-route-detail',true);}
 function renderMode(requested){
 mode=(modes[requested]?.points.length||requested==='world')?requested:'world';
 const config=modes[mode],visible=config.points,view=mode==='world'?[0,0,720,360]:atlasFit(visible,config.fit),layout=atlasBadgeLayout(visible,view),scale=layout.scale;
 svg.setAttribute('viewBox',view.join(' '));svg.setAttribute('aria-label',config.label+' · '+visible.length+' відкритих сюжетних зупинок');svg.classList.toggle('atlas-zoomed',mode!=='world');svg.classList.toggle('atlas-local',mode==='chicago'||mode==='europe');svg.style.setProperty('--atlas-label-size',String(11*scale)+'px');
 for(const [key,item] of Object.entries(modes))if(item.button){item.button.setAttribute('aria-pressed',String(key===mode));if(key==='chicago'||key==='europe')item.button.hidden=!item.points.length;else if(key==='route')item.button.disabled=!list.length;}
 if(caption)caption.textContent=config.label+' · '+visible.length+' із '+list.length+' відкритих точок';
 layer.replaceChildren();marks=new Map();
 const lineLayer=graphic('g',{'class':'atlas-route-lines','aria-hidden':'true'}),leaderLayer=graphic('g',{'class':'atlas-leaders','aria-hidden':'true'}),anchorLayer=graphic('g',{'class':'atlas-anchors','aria-hidden':'true'}),badgeLayer=graphic('g',{'class':'atlas-badges','aria-hidden':'true'});
 // Connect only consecutive opened points; do not invent an actual flight trajectory.
 const included=new Set(visible.map(p=>p.index));
 for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];if(!included.has(a.index)||!included.has(b.index))continue;graphic('line',{x1:a.xy[0],y1:a.xy[1],x2:b.xy[0],y2:b.xy[1],class:'atlas-route-segment','vector-effect':'non-scaling-stroke'},lineLayer);}
 visible.forEach((p,i)=>{const [ax,ay]=p.xy,[x,y]=layout.positions[i],distance=Math.hypot(x-ax,y-ay);
 if(distance>1.5*scale)graphic('line',{x1:ax,y1:ay,x2:x,y2:y,class:'atlas-leader','vector-effect':'non-scaling-stroke'},leaderLayer);
 graphic('circle',{cx:ax,cy:ay,r:2.8*scale,class:'atlas-anchor','vector-effect':'non-scaling-stroke'},anchorLayer);
 const group=graphic('g',{transform:'translate('+x+' '+y+')',class:'atlas-pin','data-stop':p.index+1,'aria-hidden':'true'},badgeLayer);
 graphic('circle',{r:15.3*scale,fill:'transparent'},group);graphic('circle',{r:layout.radius*scale,class:'atlas-pin-dot','vector-effect':'non-scaling-stroke'},group);
 const number=graphic('text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central',class:'atlas-pin-number','font-size':13.2*scale},group);number.textContent=String(p.index+1);
 if(mode==='chicago'){const labelY=y+26*scale<view[1]+view[3]?23*scale:-23*scale;const label=graphic('text',{x:0,y:labelY,'text-anchor':'middle','dominant-baseline':'central',class:'atlas-city-label','font-size':12.5*scale},group);label.textContent=p.name.split(' · ').pop();}
 marks.set(p.index,group);group.addEventListener('click',()=>select(p));});
 if(firstAtlasRender&&visible.length){badgeLayer.setAttribute('class','atlas-badges atlas-appear');firstAtlasRender=false;}
 updateSelection();
 }
 list.forEach(p=>{const button=el('button',undefined,'atlas-stop');button.type='button';button.setAttribute('aria-pressed','false');button.append(el('span',String(p.index+1),'atlas-stop-number'),el('span',p.name,'atlas-stop-name'));button.addEventListener('click',()=>select(p));buttons.push(button);root.append(button);});
 for(const [key,config] of Object.entries(modes))if(config.button)config.button.onclick=()=>{const active=config.points.find(p=>p.index===current);if(!active&&config.points.length){current=config.points[config.points.length-1].index;}renderMode(key);if(!active&&config.points.length)select(config.points[config.points.length-1]);};
 renderMode(mode);
 $('story-route-status').textContent=list.length?'Відкриті сюжетні точки: '+list.length:'Сюжетні точки з’являться після відповідних етапів читання.';
 if(list.length)select(list[list.length-1]);
 }
 const postcardStages=[1,2,3,4,5,6,7,8,8,9,10].map((stage,i)=>({id:i+1,stage}));
 function validPostcard(card){return !!card&&Number.isInteger(card.id)&&card.id>=1&&card.id<=11&&typeof card.title==='string'&&typeof card.alt==='string'&&typeof card.image==='string'&&card.image.length<180000&&/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(card.image);}
 function stagePostcards(content,stage){return (Array.isArray(content?.postcards)?content.postcards:[]).filter(card=>validPostcard(card)&&postcardStages.some(p=>p.id===card.id&&p.stage===stage)).filter((card,i,all)=>all.findIndex(x=>x.id===card.id)===i).sort((x,y)=>x.id-y.id);}
 function closePostcard({restore=true}={}){
 const dialog=postcardDialog,trigger=postcardTrigger;postcardDialog=null;postcardTrigger=null;
 if(dialog){if(dialog.open&&typeof dialog.close==='function')dialog.close();dialog.remove?.();}document.body.classList.remove('postcard-viewing');
 if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});
 }
 function openPostcard(card,trigger){
 if(!joined||!validPostcard(card)||!postcardStages.some(p=>p.id===card.id&&done.has(p.stage)))return;
 closePostcard({restore:false});
 const dialog=el('dialog',undefined,'postcard-viewer');dialog.setAttribute('aria-label',card.title);postcardDialog=dialog;postcardTrigger=trigger;
 const head=el('div',undefined,'postcard-viewer-head'),title=el('h2',card.title),close=el('button','Закрити ✕','postcard-close');close.type='button';head.append(title,close);
 const image=el('img');image.src=card.image;image.alt=card.alt;image.decoding='async';dialog.append(head,image,el('p','Художня інтерпретація за мотивами роману','postcard-viewer-note'));document.body.append(dialog);
 close.addEventListener('click',()=>closePostcard());dialog.addEventListener('cancel',event=>{event.preventDefault();closePostcard();});dialog.addEventListener('click',event=>{if(event.target===dialog)closePostcard();});
 try{if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}catch(e){dialog.setAttribute('open','');}
 document.body.classList.add('postcard-viewing');close.focus();
 }
 function postcardFigure(card,{album=false,collection=false}={}){
 if(!validPostcard(card))return null;const figure=el('figure',undefined,'postcard-frame'+(album?' album-postcard':''));
 const img=el('img');img.src=card.image;img.alt=card.alt;img.loading=album?'eager':'lazy';img.decoding='async';img.width=960;img.height=640;
 const caption=el('figcaption');caption.append(el('small',(collection?'Листівка ':'XMAS 001 · ')+String(card.id).padStart(2,'0')),el('strong',card.title));if(!collection)caption.append(el('span','Художня інтерпретація за мотивами роману'));
 if(card.id===8)caption.append(el('span','У книжці всередині снігової кулі зображено літак, а не будиночок.'));
 const zoom=el('button',undefined,'postcard-enlarge');zoom.type='button';zoom.setAttribute('aria-label','Відкрити листівку на весь екран: '+card.title);zoom.append(img,el('span','⤢','postcard-zoom-icon'));zoom.addEventListener('click',()=>openPostcard(card,zoom));figure.append(zoom,caption);return figure;
 }
 function renderPostcards(){if(!real('postcard-gallery'))return;
 const root=$('postcard-gallery');root.replaceChildren();const available=new Map();if(joined)for(const row of journeyRows.filter(r=>done.has(r.stage_no)))for(const card of stagePostcards(row.content,row.stage_no))available.set(card.id,card);
 let opened=0;for(const {id,stage} of postcardStages){const figure=postcardFigure(available.get(id),{collection:true});if(figure){opened++;root.append(figure);continue;}const card=el('article',undefined,'postcard-locked');card.append(el('span','✧','postcard-seal'),el('small','Листівка '+String(id).padStart(2,'0')),el('strong',joined&&done.has(stage)?'Ілюстрація готується':'Листівка закрита'));root.append(card);}
 $('memory-count').textContent=opened+' / '+postcardStages.length;$('memory-count').setAttribute('aria-label','Відкрито '+opened+' із '+postcardStages.length+' листівок');$('postcard-status').textContent=opened===postcardStages.length?'Колекцію зібрано!':opened?'Нові листівки відкриваються після прочитаних етапів.':'Перша листівка відкриється після відповідного етапу читання.';
 }
 function renderJourney(){if(!['map','memories','characters','book'].includes(page))return;
 const items=joined?stages:[],available=new Map(journeyRows.filter(r=>done.has(r.stage_no)).map(r=>[r.stage_no,r.content||{}])),total=items.length||11;
 const stops=real('journey-stops'),detail=real('journey-detail');
 if(stops&&detail){stops.replaceChildren();detail.replaceChildren();show('journey-detail',false);$('journey-progress').textContent=joined?done.size+' із '+total+' читацьких етапів завершено':'Отримай квиток, щоб розпочати подорож';
 for(let i=0;i<total;i++){const s=items[i],num=s?.stage_no??i,finished=!!s&&done.has(num);
 const button=el('button',String(num).padStart(2,'0'),'map-stop');button.type='button';button.disabled=!s;button.dataset.finished=String(finished);button.setAttribute('aria-label',s?String(num)+' '+s.title+(finished?' — завершено':' — не завершено'):'Етап '+num+' — очікує');button.addEventListener('click',()=>{if(!joined||!s)return;detail.replaceChildren(el('h3',s.title),el('p',formatReadingRange(s.reading_range)),el('p',finished?'Етап завершено.':'Етап ще не завершено.','fine'));const go=el('button','До матеріалів етапу','primary');go.type='button';go.addEventListener('click',run(()=>openStage(s)));detail.append(go);show('journey-detail',true);});stops.append(button);}}
 const notes=real('character-notes');if(notes){notes.replaceChildren();for(const s of items){const m=available.get(s.stage_no);if(!m||!Array.isArray(m.discussion))continue;const questions=m.discussion.filter(x=>typeof x==='string'&&/Моллі|Ендрю|геро[їяів]|герої|попутник/iu.test(x));if(!questions.length)continue;const card=el('details',undefined,'character-entry');card.append(el('summary',s.title));const ul=el('ul');for(const q of questions)ul.append(el('li',q));card.append(ul);notes.append(card);}
 if(!notes.childElementCount)notes.append(el('p',joined?'Нотатки з’являться після завершення відповідних етапів.':'Нотатки відкриються після приєднання до сезону та читання.','fine'));}
 renderArchive();renderDossiers();renderStoryAtlas();renderPostcards();
 }
 async function loadJourney(){
 const revision=++journeyRevision,token=epoch,uid=user?.id;
 if(!joined||!uid){journeyRows=[];renderJourney();return;}
 try{const data=done.size?check(await db.from('stage_materials').select('stage_no,content').eq('season_id',season).eq('phase','after').in('stage_no',Array.from(done)).order('stage_no')):[];if(revision!==journeyRevision||token!==epoch||uid!==user?.id||!joined)return;journeyRows=data.filter(r=>done.has(r.stage_no));renderJourney();}
 catch(e){if(revision!==journeyRevision||token!==epoch||uid!==user?.id)return;journeyRows=[];renderJourney();if(real('journey-progress'))$('journey-progress').textContent='Не вдалося завантажити спогади. Онови сторінку.';if(real('postcard-status'))$('postcard-status').textContent='Не вдалося завантажити листівки. Онови сторінку.';if(real('character-count'))$('character-count').textContent='Не вдалося завантажити досьє. Онови сторінку.';}
 }
 const emotionLabels={sad:'Сум',anxious:'Тривога',calm:'Спокій',tender:'Ніжність',happy:'Радість',delighted:'Захват',other:'Інша емоція'};
 const emotionIcons={sad:'😢',anxious:'😟',calm:'😌',tender:'🥰',happy:'😊',delighted:'🤩',other:'💭'};
 const capsuleFields=[['expectations','Чого я очікую від цієї книжки?'],['prediction','Яким уявляю завершення історії?'],['letter','Що хочу сказати собі після читання?']];
 function finalReached(){return joined&&stages.some(s=>s.is_final&&done.has(s.stage_no));}
 function personalActive(token,uid){return token===epoch&&uid===user?.id&&joined;}
 function personalFeedback(id,message,bad=false){$(id).textContent=message;$(id).classList.toggle('error',bad);}
 function resetPersonal(){++personalRevision;++journalRevision;personalJournal=[];personalReview=null;personalCapsule=null;capsuleSealed=false;capsuleStatusReady=false;personalReady=false;journalReady=false;renderCapsule();renderEmotions();renderReview();renderAlbum();}
 function renderCapsule(){if(!real('capsule-content'))return;
 const next=real('capsule-continue');if(next){const ready=capsuleSealed||finalReached();next.hidden=!joined;next.className=ready?'primary link-button':'secondary-next';next.textContent='До маршруту читання →';}
 const root=$('capsule-content');const draft=joined&&!finalReached()&&!capsuleSealed&&capsuleStatusReady?root.querySelector('form'):null;if(draft)return;root.replaceChildren();personalFeedback('capsule-feedback','');
 if(!joined){root.append(el('p','Спочатку отримай квиток до клубу.','fine'));return;}
 if(finalReached()){
 if(!personalReady){root.append(el('p','Завантажуємо капсулу…','fine'));return;}
 if(!personalCapsule){root.append(el('p','До завершення історії лист не було запечатано. Тепер створити капсулу вже не можна.','fine'));return;}
 const letter=el('div',undefined,'capsule-letter');if(oncePerSession('capsule-open'))letter.classList.add('capsule-open-reveal');letter.append(el('h3','Лист від тебе з минулого'));for(const [key,label] of capsuleFields){if(typeof personalCapsule.answers?.[key]==='string')textSection(letter,label,personalCapsule.answers[key]);}root.append(letter);return;
 }
 if(!capsuleStatusReady){const retry=el('button','Перевірити статус листа','plain');retry.type='button';retry.addEventListener('click',run(()=>loadCapsuleStatus()));root.append(el('p','Перевіряємо, чи лист уже запечатано.','fine'),retry);return;}
 if(capsuleSealed){root.append(el('p','✦ Твій лист запечатано. Він відкриється після фінального етапу.','capsule-sealed'));return;}
 const form=el('form',undefined,'reading-form');const inputs={};
 for(const [key,labelText] of capsuleFields){const label=el('label',labelText),area=el('textarea');area.id='capsule-'+key;label.htmlFor=area.id;area.rows=3;area.maxLength=2000;inputs[key]=area;form.append(label,area);}
 const confirm=el('label',undefined,'vote-option');const tick=el('input');tick.type='checkbox';tick.required=true;confirm.append(tick,el('span','Розумію: після запечатування лист не можна редагувати.'));const button=el('button','Запечатати лист','primary');button.type='submit';form.append(confirm,button,el('p','Якщо лист уже запечатано в іншому сеансі, повторне збереження не замінить його.','fine'));
 const token=epoch,uid=user?.id;
 form.addEventListener('submit',async e=>{e.preventDefault();if(!personalActive(token,uid)||finalReached()||button.disabled||!tick.checked)return;const answers=Object.fromEntries(Object.entries(inputs).map(([k,a])=>[k,a.value.trim()]));if(!Object.values(answers).some(Boolean)){personalFeedback('capsule-feedback','Напиши хоча б одну відповідь.',true);return;}if(new TextEncoder().encode(JSON.stringify(answers)).length>19000){personalFeedback('capsule-feedback','Лист завеликий. Скороти відповіді.',true);return;}button.disabled=true;try{const result=await db.from('time_capsules').insert({user_id:uid,season_id:season,answers});if(result.error&&result.error.code!=='23505')throw result.error;if(!personalActive(token,uid))return;capsuleSealed=true;capsuleStatusReady=true;renderCapsule();if(!result.error){const envelope=real('capsule-envelope-art');envelope?.classList.add('capsule-seal-pop');}personalFeedback('capsule-feedback',result.error?'Лист уже був запечатаний. Попередню версію збережено.':'Лист запечатано.');}catch(err){if(personalActive(token,uid))personalFeedback('capsule-feedback','Не вдалося запечатати лист. Перевір прогрес або онови сторінку.',true);}finally{button.disabled=false;}});root.append(form);
 }
 function renderEmotions(){if(!real('emotion-grid'))return;
 const grid=$('emotion-grid'),summary=$('emotion-summary');grid.replaceChildren();summary.replaceChildren();const items=joined?stages:[],total=items.length||11;
 const map=new Map(personalJournal.filter(x=>done.has(x.stage_no)).map(x=>[x.stage_no,x]));const counts={};
 for(let i=0;i<total;i++){const s=items[i],n=s?.stage_no??i,v=map.get(n)?.emotion,known=!!emotionLabels[v],tile=el('button',undefined,'emotion-tile');tile.type='button';tile.dataset.emotion=known?v:'none';tile.disabled=!s||!done.has(n);tile.dataset.finished=String(!!s&&done.has(n));tile.append(el('span',String(n).padStart(2,'0'),'emotion-number'),el('span',known?emotionIcons[v]:'◇','emotion-symbol'),el('small',known?emotionLabels[v]:'Не обрано'));if(known)counts[v]=(counts[v]||0)+1;if(s)tile.setAttribute('aria-label',s.title+': '+(known?emotionLabels[v]:'емоцію не обрано'));tile.addEventListener('click',run(()=>openStage(s)));grid.append(tile);}
 const n=Object.values(counts).reduce((a,b)=>a+b,0);
 for(const [v,label] of Object.entries(emotionLabels)){if(!counts[v])continue;const row=el('div',undefined,'emotion-row'),bar=el('progress');bar.max=n;bar.value=counts[v];bar.setAttribute('aria-label',label);row.append(el('span',emotionIcons[v]+' '+label),bar,el('strong',String(counts[v])));summary.append(row);}
 personalFeedback('emotion-status',!joined?'Емоції відкриються після приєднання до сезону.':!journalReady?'Завантажуємо емоції…':n?'Емоції збережено для '+n+' із '+total+' етапів.':'Поки немає збережених емоцій. Обери їх у щоденнику після читання.');
 }
 function renderReview(){if(!real('review-content'))return;
 const root=$('review-content');root.replaceChildren();show('review-content',false);if(!finalReached()||!personalReady)return;show('review-content',true);
 const form=el('form',undefined,'reading-block reading-form');form.append(el('h3','Мій підсумковий відгук'));
 const label=el('label','Оцінка книжки');label.htmlFor='review-rating';const select=el('select');select.id='review-rating';
 for(let i=0;i<=5;i++){const o=el('option',i?String(i)+' / 5':'Без оцінки');o.value=i?String(i):'';select.append(o);}select.value=personalReview?.rating==null?'':String(personalReview.rating);
 const bodyLabel=el('label','Мої враження');bodyLabel.htmlFor='review-body';const body=el('textarea');body.id='review-body';body.maxLength=20000;body.rows=5;body.value=personalReview?.body||'';const save=el('button','Зберегти відгук','primary');save.type='submit';const msg=el('p','','fine');msg.setAttribute('role','status');form.append(label,select,bodyLabel,body,save,msg);const token=epoch,uid=user?.id;
 form.addEventListener('submit',async e=>{e.preventDefault();if(!personalActive(token,uid)||!finalReached()||save.disabled)return;save.disabled=true;const payload={rating:select.value?Number(select.value):null,body:body.value};try{let r=await(personalReview?db.from('reviews').update(payload).eq('user_id',uid).eq('season_id',season):db.from('reviews').insert({user_id:uid,season_id:season,...payload}));if(r.error?.code==='23505')r=await db.from('reviews').update(payload).eq('user_id',uid).eq('season_id',season);check(r);if(personalActive(token,uid)){personalReview=payload;msg.textContent='Відгук збережено.';renderAlbum();}}catch(e){if(personalActive(token,uid))msg.textContent='Не вдалося зберегти відгук.';}finally{save.disabled=false;}});root.append(form);
 }
 function oncePerSession(name){
 if(!user?.id)return false;try{const key='rc-v29:'+user.id+':'+season+':'+name;if(sessionStorage.getItem(key))return false;sessionStorage.setItem(key,'1');return true;}catch{return false;}
 }
 function dominantEmotion(entries){
 const counts=new Map();for(const entry of entries){const value=entry?.emotion;if(Object.hasOwn(emotionLabels,value))counts.set(value,(counts.get(value)||0)+1);}
 if(!counts.size)return {label:'Ще не обрано',count:0};
 const max=Math.max(...counts.values()),top=[...counts].filter(([,n])=>n===max).map(([key])=>emotionIcons[key]+' '+emotionLabels[key]);
 return {label:top.join(' · '),count:max};
 }
 function statTile(value,label){const tile=el('div',undefined,'reader-stat');tile.append(el('strong',String(value)),el('span',label));return tile;}
 function renderHomeResume(){
 const root=real('home-reading'),enter=real('enter-club');if(!root||!enter)return;
 root.replaceChildren();root.hidden=true;enter.href=homeURL('seasons');enter.textContent='До сезонів клубу →';
 if(!joined||!stages.length||!profile)return;
 const result=seasonCompletion(),next=stages.find(s=>!done.has(s.stage_no));
 root.hidden=false;root.append(el('span','СЕЗОН 001 · РЕЙС ДО РІЗДВА','home-reading-season'),el('strong',next?next.title:'Подорож завершено','home-reading-title'));
 const meter=el('progress');meter.max=result.total;meter.value=result.completed;meter.setAttribute('aria-label','Прогрес сезону 001');root.append(meter,el('small',result.completed+' із '+result.total+' етапів завершено'));
 const resume=el('a',next?(result.completed?'Продовжити читання →':'Почати читання →'):'До читацького альбому →','secondary-next');resume.href=next?seasonURL('stage-detail',next.stage_no):seasonURL('terminal-album');root.append(resume);
 }
 function renderProfileNavigation(tab='shelf'){
 if(!real('profile-nav'))return;
 show('profile-nav',!!profile);
 for(const key of ['shelf','passport','statistics'])show('profile-'+key,!!profile&&tab===key);
 for(const link of document.querySelectorAll('[data-profile-tab]')){
 if(tab===link.dataset.profileTab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 }
 function renderProfileIdentity(){
 if(!real('profile-editor'))return;
 const name=profile?.display_name||'',initials=name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(v=>Array.from(v)[0]||'').join('').toLocaleUpperCase('uk');
 $('profile-initials').textContent=initials||'✦';
 $('profile-editor-title').textContent=profile?'Редагувати ім’я':'Створити профіль';
 $('profile-editor').open=!!user&&!profile;
 }
 function profileEmpty(message,{action=true}={}){
 const empty=el('div',undefined,'profile-empty');empty.append(el('p',message));
 if(action){const a=el('a','До сезонів клубу →','secondary-next');a.href=homeURL('seasons');empty.append(a);}return empty;
 }
 function profileLink(icon,title,description,url,{locked=false}={}){
 const item=el(locked?'div':'a',undefined,'profile-collection-item'+(locked?' profile-collection-locked':''));
 if(!locked)item.href=url;
 const mark=el('span',icon,'profile-collection-icon');mark.setAttribute('aria-hidden','true');
 const body=el('div');body.append(el('strong',title),el('small',description));item.append(mark,body);
 if(!locked)item.append(el('span','›','profile-collection-arrow'));
 return item;
 }
 function renderProfileArchive(){
 const books=real('profile-books'),collection=real('profile-collection'),tickets=real('profile-tickets'),statsEmpty=real('profile-stats-empty');
 if(!books||!collection||!tickets||!statsEmpty)return;
 for(const root of [books,collection,tickets,statsEmpty])root.replaceChildren();
 if(!profile||!user){renderProfileNavigation();return;}
 if(!profileArchiveReady){
 for(const root of [books,tickets,statsEmpty])root.append(profileEmpty('Завантажуємо твій читацький архів…',{action:false}));return;
 }
 if(!joined||!stages.length){
 const message=joined?'Матеріали сезону ще готуються.':profileSeasonAvailable?'Тут з’являться книжки, щойно ти приєднаєшся до сезону.':'Нові книжки з’являться після відкриття сезону.';
 books.append(profileEmpty(message));tickets.append(profileEmpty('Твої квитки й відзнаки з’являться після приєднання до сезону.'));statsEmpty.append(profileEmpty('Статистика з’явиться, коли розпочнеш читацьку подорож.'));
 return;
 }
 const result=seasonCompletion(),next=stages.find(s=>!done.has(s.stage_no)),postcards=postcardStages.filter(p=>done.has(p.stage)).length;
 const shelf=el('article',undefined,'profile-book-card');shelf.dataset.status=result.full?'completed':result.mainComplete?'read':'reading';
 const cover=el('div',undefined,'profile-book-cover');cover.setAttribute('aria-hidden','true');cover.append(el('small','XMAS 001'),el('span','✦'),el('strong','Святковий роман'),el('small','Кетрін Волш'));
 const content=el('div',undefined,'profile-book-content'),status=el('span',result.full?'✓ Сезон завершено':result.mainComplete?'✓ Книжку прочитано':result.completed?'Читаю':'Ще не розпочато','profile-book-status');
 content.append(status,el('h3','Святковий роман'),el('p','Кетрін Волш','profile-book-author'),el('p','Рейс до Різдва','fine'));
 const meter=el('progress');meter.max=result.total;meter.value=result.completed;meter.setAttribute('aria-label','Прогрес сезону');
 content.append(meter,el('small',result.completed+' із '+result.total+' етапів завершено','profile-book-progress'));
 shelf.append(cover,content);const action=el('div',undefined,'profile-book-actions');
 if(next){const continuation=el('a',result.mainComplete?'До бонусного етапу →':result.completed?'Продовжити читання →':'Почати читання →','primary link-button');continuation.href=seasonURL('stage-detail',next.stage_no);action.append(continuation);}
 if(finalReached()){const album=el('a','Переглянути альбом →',next?'secondary-next':'primary link-button');album.href=seasonURL('terminal-album');action.append(album);}
 const route=el('a','Увесь маршрут','secondary-next');route.href=seasonURL('terminal-board');action.append(route);
 shelf.append(action);books.append(shelf);
 const title=el('h3','Моя колекція');collection.append(title);
 const items=el('div',undefined,'profile-collection-grid');
 items.append(profileLink('🎫','Квитки','1 виданий квиток',homeURL('profile/passport')),
 profileLink('🏅','Відзнаки',result.mainComplete?(result.full?'1 повна відзнака':'1 відзнака за книжку'):'Ще не відкрито',homeURL('profile/passport')),
 profileLink('💌','Листівки',postcards+' / '+postcardStages.length+' відкрито',seasonURL('terminal-memories')),
 profileLink('📔','Читацький альбом',finalReached()?'Переглянути спогади':'Після основної історії',seasonURL('terminal-album'),{locked:!finalReached()}),
 profileLink('⌛','Капсула часу','Мій лист у майбутнє',seasonURL('terminal-capsule')),
 profileLink('💛','Емоції','Мої враження від читання',seasonURL('terminal-emotions')));
 collection.append(items);
 const ticketTitle=el('h3','Мої квитки');tickets.append(ticketTitle);
 const ticket=el('article',undefined,'profile-ticket'),head=el('div',undefined,'profile-ticket-head');head.append(el('span','CHRISTMAS AIRLINES'),el('span','✓ Видано'));
 const flight=el('div',undefined,'profile-ticket-flight');flight.append(el('strong','ORD'),el('span','··· ✈ ···'),el('strong','DUB'));
 const places=el('div',undefined,'profile-ticket-places');places.append(el('span','Чикаго'),el('span','Дублін'));
 const passenger=el('div',undefined,'profile-ticket-passenger'),own=el('div'),code=el('div');own.append(el('small','Пасажир'),el('strong',profile.display_name));code.append(el('small','Рейс'),el('strong','XMAS 001'));passenger.append(own,code);
 const ticketLink=el('a','Відкрити квиток →','secondary-next');ticketLink.href=seasonURL('terminal-ticket');
 ticket.append(head,flight,places,passenger,ticketLink);tickets.append(ticket);
 }
 function renderProfileStats(){
 const root=real('profile-stats');if(!root)return;root.replaceChildren();root.hidden=true;
 if(!joined||!stages.length||!profile)return;root.hidden=false;
 const result=seasonCompletion(),top=el('div',undefined,'reader-stats-heading');top.append(el('p','Рейс до Різдва · XMAS 001','fine'));root.append(top); const meter=el('progress');meter.max=result.total;meter.value=result.completed;meter.setAttribute('aria-label','Прогрес читання');root.append(meter);
 const grid=el('div',undefined,'reader-stats-grid');grid.append(statTile(result.completed+' / '+result.total,'Етапів пройдено'),statTile(result.mainComplete?'1':'0','Книжок завершено'),statTile(result.full?'1':'0','Сезонів завершено'),statTile(postcardStages.filter(p=>done.has(p.stage)).length,'Листівок відкрито'));
 if(profileStatsReady&&profileStats){grid.append(statTile(profileStats.entries.length,'Записів у щоденнику'),statTile(profileStats.rating==null?'—':profileStats.rating+' / 5','Моя оцінка'));}root.append(grid);
 if(profileStatsReady&&profileStats){const emotion=dominantEmotion(profileStats.entries);const mood=el('div',undefined,'reader-stat-mood');mood.append(el('small','Найчастіші емоції'),el('strong',emotion.label));root.append(mood);}
 else root.append(el('p',profileStatsReady?'Не вдалося завантажити додаткову статистику.':'Завантажуємо емоції й оцінку…','fine'));
 const emotions=el('a','Переглянути емоції по етапах →','secondary-next');emotions.href=seasonURL('terminal-emotions');root.append(emotions);
 }
 async function loadProfileStats(){
 const token=epoch,uid=user?.id;if(!uid||!joined||!real('profile-stats'))return;
 try{const [entries,review]=await Promise.all([db.from('journal_entries').select('stage_no,emotion').eq('user_id',uid).eq('season_id',season),finalReached()?db.from('reviews').select('rating').eq('user_id',uid).eq('season_id',season).maybeSingle():Promise.resolve({data:null,error:null})]);if(!personalActive(token,uid))return;profileStats={entries:check(entries).filter(x=>done.has(x.stage_no)),rating:check(review)?.rating??null};}
 catch(e){if(!personalActive(token,uid))return;profileStats=null;}
 profileStatsReady=true;renderProfileStats();
 }
 function seasonCompletion(){
 const final=stages.find(s=>s.is_final),total=stages.length,completed=stages.filter(s=>done.has(s.stage_no)).length;
 const mainComplete=joined&&!!final&&stages.filter(s=>s.stage_no<=final.stage_no).every(s=>done.has(s.stage_no));
 return {total,completed,mainComplete,full:mainComplete&&completed===total};
 }
 function renderMemento(id,mode){
 const root=real(id);if(!root)return;root.replaceChildren();root.hidden=true;
 if(!joined||!stages.length||!profile)return;
 const result=seasonCompletion();if(mode==='album'&&!finalReached())return;
 root.hidden=false;
 root.append(el('h3',mode==='profile'?'Мої відзнаки':'Мій читацький паспорт'));
 if(!result.mainComplete){
 const locked=el('div',undefined,'passport-locked');locked.append(el('span','✈','passport-lock-icon'),el('strong','Рейс до Різдва'),el('p','Відзнака відкриється після завершення всіх етапів основної історії.'),el('p',result.completed+' із '+result.total+' етапів завершено','fine'));
 const next=el('a','Продовжити читання →','secondary-next');next.href=seasonURL('terminal-board');locked.append(next);root.append(locked);return;
 }
 const card=el('div',undefined,'season-memento');card.setAttribute('aria-label','Цифрова відзнака зимового сезону');
 const top=el('div',undefined,'memento-head');top.append(el('span','READING CLUB'),el('span','XMAS 001'));
 const medal=el('div',undefined,'memento-medal');medal.append(stampArt(result.full?10:1,true),el('span','✓','memento-check'));
 const status=el('span',result.full?'РЕЙС ЗАВЕРШЕНО':'ОСНОВНУ ІСТОРІЮ ЗАВЕРШЕНО','memento-status');
 card.append(top,medal,status,el('h4','Рейс до Різдва'),el('p','«Святковий роман» · Кетрін Волш','memento-book'));
 const personal=el('div',undefined,'memento-personal');const name=el('div');name.append(el('small','ЧИТАЧ'),el('strong',profile.display_name));const progress=el('div');progress.append(el('small','МАРШРУТ'),el('strong',result.completed+' / '+result.total+' етапів'));personal.append(name,progress);card.append(personal,el('p','ORD ✈ DUB','memento-route'));if(mode==='album'&&personalReady&&journalReady&&oncePerSession(result.full?'passport-full':'passport-main'))card.classList.add('memento-celebrate');root.append(card);
 root.append(el('p',result.full?'Твоя відзнака за весь сезон. Вона залишається в профілі разом із читацьким альбомом.':'Твоя відзнака за основну історію. Заверши бонусний етап, щоб отримати повну відзнаку сезону.','fine'));
 if(mode==='profile'){const link=el('a','Переглянути читацький альбом →','secondary-next');link.href=seasonURL('terminal-album');root.append(link);}
 }
 function renderAlbumActions(){
 const root=real('album-actions');if(!root)return;root.replaceChildren();root.hidden=true;if(!joined||!stages.length)return;
 root.hidden=false;const result=seasonCompletion(),next=stages.find(s=>!done.has(s.stage_no));
 if(next){const link=el('a','Продовжити маршрут: '+next.title+' →','primary link-button');link.href=seasonURL('stage-detail',next.stage_no);root.append(link);}
 if(finalReached()){const discussion=el('a','💬 Підсумкове обговорення','secondary-next');discussion.href=communityURL('final');if(result.mainComplete)root.append(discussion);const profileLink=el('a','До мого профілю →',result.full?'primary link-button':'secondary-next');profileLink.href=homeURL('profile');root.append(profileLink);}
 const seasons=el('a','Усі сезони','secondary-next');seasons.href=homeURL('seasons');root.append(seasons);
 }
 function renderAlbum(){if(!real('album-content'))return;
 const root=$('album-content');root.replaceChildren();show('album-content',false);renderMemento('album-memento','album');renderAlbumActions();
 if(!finalReached()){$('album-status').textContent='Альбом відкриється після завершення основної історії.';return;}
 if(!personalReady||!journalReady){$('album-status').textContent='Завантажуємо твої записи для альбому…';return;}
 $('album-status').textContent='Твій особистий альбом оновлюється разом із читацькими записами. '+(done.has(10)?'Бонусний етап вже включено.':'Бонусний етап можна додати пізніше.');
 const entries=new Map(personalJournal.filter(x=>done.has(x.stage_no)).map(x=>[x.stage_no,x])),postcards=new Map(journeyRows.filter(x=>done.has(x.stage_no)).map(x=>[x.stage_no,stagePostcards(x.content,x.stage_no)])),postcardCount=new Set([...postcards.values()].flat().map(c=>c.id)).size,result=seasonCompletion();
 root.append(el('h3','Моя подорож у цифрах'));
 const stats=el('div',undefined,'reader-stats-grid album-stats');stats.append(statTile(result.completed+' / '+result.total,'Етапів пройдено'),statTile(postcardCount+' / 11','Листівок відкрито'),statTile(entries.size,'Записів у щоденнику'));if(personalReview?.rating!=null)stats.append(statTile(personalReview.rating+' / 5','Моя оцінка'));root.append(stats);
 const emotion=dominantEmotion([...entries.values()]);const mood=el('div',undefined,'reader-stat-mood');mood.append(el('small','Найчастіші емоції'),el('strong',emotion.label));root.append(mood);
 if(personalCapsule){const cap=el('details',undefined,'album-expand');cap.append(el('summary','✉️ Мій лист із капсули часу'));for(const [key,label] of capsuleFields){if(typeof personalCapsule.answers?.[key]==='string'&&personalCapsule.answers[key])textSection(cap,label,personalCapsule.answers[key]);}root.append(cap);}
 const record=el('details',undefined,'album-expand');record.append(el('summary','📖 Мої записи й листівки по етапах'));
 for(const s of stages.filter(x=>done.has(x.stage_no))){const recordPage=el('section',undefined,'album-section');const heading=el('div',undefined,'album-stage-heading');heading.append(stampArt(s.stage_no,true),el('h3',String(s.stage_no).padStart(2,'0')+' · '+s.title));recordPage.append(heading);const entry=entries.get(s.stage_no);for(const card of postcards.get(s.stage_no)||[]){const art=postcardFigure(card,{album:true});if(art)recordPage.append(art);}if(emotionLabels[entry?.emotion])recordPage.append(el('p','Емоція: '+emotionIcons[entry.emotion]+' '+emotionLabels[entry.emotion]));if(entry?.notes)textSection(recordPage,'Мої думки',entry.notes);if(entry?.favorite_quote)textSection(recordPage,'Улюблена цитата',entry.favorite_quote);record.append(recordPage);}root.append(record);
 show('album-content');
 }
 async function loadJournals(){
 const rev=++journalRevision,token=epoch,uid=user?.id;if(!joined||!uid)return;
 try{const rows=check(await db.from('journal_entries').select('stage_no,notes,favorite_quote,emotion').eq('user_id',uid).eq('season_id',season));if(rev!==journalRevision||!personalActive(token,uid))return;personalJournal=rows.filter(x=>done.has(x.stage_no));journalReady=true;renderEmotions();renderAlbum();}catch(e){if(rev===journalRevision&&personalActive(token,uid))personalFeedback('emotion-status','Не вдалося завантажити щоденник. Онови сторінку.',true);}
 }
 async function loadCapsuleStatus(){
 const token=epoch,uid=user?.id,rev=personalRevision;if(!joined||!uid||finalReached())return;
 try{const value=check(await db.rpc('my_capsule_status',{p_season:season}));if(rev!==personalRevision||!personalActive(token,uid)||finalReached())return;capsuleSealed=capsuleSealed||value===true;capsuleStatusReady=true;renderCapsule();}
 catch(e){if(rev===personalRevision&&personalActive(token,uid)&&!finalReached())personalFeedback('capsule-feedback','Не вдалося перевірити статус листа. Спробуй ще раз.',true);}
 }
 async function loadPersonal(){
 const rev=++personalRevision,token=epoch,uid=user?.id;if(!joined||!uid)return;
 renderEmotions();renderCapsule();if(!personalReady)renderReview();renderAlbum();
 const jobs=[loadJournals()];if(!finalReached()&&!capsuleStatusReady)jobs.push(loadCapsuleStatus());
 if(finalReached()&&!personalReady){jobs.push((async()=>{try{const [cap,review]=await Promise.all([db.from('time_capsules').select('answers,sealed_at').eq('user_id',uid).eq('season_id',season).maybeSingle(),db.from('reviews').select('rating,body').eq('user_id',uid).eq('season_id',season).maybeSingle()]);if(rev!==personalRevision||!personalActive(token,uid))return;personalCapsule=check(cap);personalReview=check(review);personalReady=true;renderCapsule();renderReview();renderAlbum();}catch(e){if(rev===personalRevision&&personalActive(token,uid)){$('album-status').textContent='Не вдалося завантажити альбом. Онови сторінку.';personalFeedback('capsule-feedback','Не вдалося відкрити капсулу.',true);}}})());}
 await Promise.all(jobs);
 }
 function reset(){if(!isWinter)window.RCPlatform?.reset();++clubCommunityRevision;if(real('club-community'))$('club-community').replaceChildren();if(real('admin-entry'))show('admin-entry',false);closePostcard({restore:false});++stageRevision;profileStats=null;profileStatsReady=false;profileArchiveReady=false;profileSeasonAvailable=false;profile=null;$('greeting').textContent='Вітаємо!';$('reader-welcome').textContent='';$('library-status').textContent='Відкрито для читачів';joined=false;seasonRegistrationOpen=true;seasonPublished=false;stages=[];done=new Set();selected=null;resetCommunity();resetJourney();resetPersonal();renderHomeResume();renderProfileStats();renderMemento('profile-memento','profile');renderProfileArchive();renderProfileIdentity();['profile','logout','join','route','stage-detail'].forEach(x=>show(x,false));$('display-name').value='';renderTicket();$('stage-content').replaceChildren();stageMessage('');$('stages').replaceChildren();$('season-status').textContent='Сезон готується до відкриття.';}
 async function refresh(){
 const token=++epoch;const u=check(await db.auth.getUser());if(token!==epoch)return;
 user=u?.user||null;reset();authChrome();$('login').disabled=false;
 if(!user){authReady=true;if(isWinter){rememberSeason();location.replace(homeURL('home'));}else{startPlatform();routeFromHash();}return;}
 show('profile');show('logout');
 let result=check(await db.from('profiles').select('display_name').eq('user_id',user.id).maybeSingle());
 if(token!==epoch)return;profile=result;if(!isWinter&&profile&&real('admin-entry')){const uid=user.id;void (async()=>{try{const status=await db.rpc('rc_admin_status');if(token===epoch&&uid===user?.id)show('admin-entry',!status.error&&status.data===true);}catch{}})();}authReady=true;authChrome();renderProfileIdentity();renderProfileArchive();if(!profile){if(isWinter)rememberSeason();navigate('profile');}else{startPlatform();routeFromHash();}if(returningToSeason)return;$('reader-welcome').textContent=profile?'Раді бачити тебе, '+profile.display_name+'!':'';
 $('display-name').value=profile?.display_name||(typeof user.user_metadata?.name==='string'?user.user_metadata.name.slice(0,80):'');
 $('greeting').textContent=profile?'Вітаємо, '+profile.display_name+'!':'Створи свій читацький профіль';
 const s=check(await db.from('seasons').select('id,published,registration_open').eq('id',season).maybeSingle());if(token!==epoch)return;
 profileSeasonAvailable=!!s;seasonRegistrationOpen=s?.registration_open!==false;seasonPublished=s?.published===true;if(!s){profileArchiveReady=true;renderProfileArchive();$('season-status').textContent='Сезон ще не відкрито. Профіль можна створити вже зараз.';if(isWinter){if(page!=='ticket')location.replace(seasonURL('terminal-ticket'));else revealSeason();}return;}
 $('season-status').textContent=s.published?'Сезон відкрито. Читай у своєму темпі.':'Твій приватний тестовий доступ активовано. Отримай квиток і читай у своєму темпі.';$('library-status').textContent=s.published?'Відкрито для читачів':'Приватний тестовий доступ';
 if(!profile){$('season-status').textContent='Спочатку збережи читацьке ім’я.';return;}
 const m=check(await db.from('memberships').select('season_id').eq('user_id',user.id).eq('season_id',season).maybeSingle());if(token!==epoch)return;
 joined=!!m;show('join',!joined&&seasonRegistrationOpen);renderTicket();if(!joined&&!seasonRegistrationOpen){$('season-status').textContent='Набір до цього сезону завершено. Учасники можуть продовжувати читання.';$('ticket-caption').textContent='Нові квитки наразі не видаються.';}show('route',joined);
 if(!joined){profileArchiveReady=true;renderProfileArchive();if(isWinter){if(page!=='ticket')location.replace(seasonURL('terminal-ticket'));else revealSeason();}return;}
 if(page==='ticket'){$('season-status').textContent=(s.published?'':'Приватний тестовий доступ активовано. ')+'Квиток видано. Наступна зупинка — капсула часу.';revealSeason();return;}
 $('passenger').textContent=profile.display_name;
 const [a,b]=await Promise.all([db.from('stages').select('stage_no,title,reading_range,is_final').eq('season_id',season).order('stage_no'),db.from('stage_progress').select('stage_no').eq('user_id',user.id).eq('season_id',season)]);
 if(token!==epoch)return;stages=check(a);done=new Set(check(b).map(x=>x.stage_no));if(!isWinter){profileArchiveReady=true;renderHomeResume();renderProfileArchive();renderProfileStats();renderMemento('profile-memento','profile');await loadProfileStats();return;}renderStages();revealSeason();if(page==='community')await loadCommunity();if(token!==epoch)return;if(['map','memories','characters','book','album'].includes(page))await loadJourney();if(token!==epoch)return;if(['emotions','capsule','album'].includes(page))await loadPersonal();if(token!==epoch)return;if(page==='stage'){const s=stages.find(x=>x.stage_no===stageNumber);if(s)await openStage(s);else location.replace(seasonURL('terminal-board'));}
 }
 function renderStages(){if(!real('stages'))return;
 const root=$('stages');root.replaceChildren();const next=stages.find(s=>!done.has(s.stage_no)),resume=real('resume-reading');if(resume){resume.hidden=!stages.length;if(next){resume.href=seasonURL('stage-detail',next.stage_no);resume.textContent=(done.size?'Продовжити: ':'Почати: ')+next.title+' →';}else if(stages.length){resume.href=seasonURL('terminal-album');resume.textContent='Переглянути мій читацький альбом →';}}$('meter').max=Math.max(stages.length,1);$('meter').value=done.size;$('progress-text').textContent=done.size+' із '+stages.length+' етапів завершено';
 for(const s of stages){const b=document.createElement('a');b.href=seasonURL('stage-detail',s.stage_no);b.className='stage';const isNext=next?.stage_no===s.stage_no;b.dataset.current=String(isNext);b.dataset.completed=String(done.has(s.stage_no));if(isNext)b.setAttribute('aria-label',s.title+' — наступний етап');const num=document.createElement('span');num.textContent=String(s.stage_no).padStart(2,'0');const title=document.createElement('span');title.textContent=s.title;const sub=document.createElement('small');sub.textContent=formatReadingRange(s.reading_range);title.append(sub);const status=document.createElement('span');status.textContent=done.has(s.stage_no)?'✓ ПРОЙДЕНО':isNext?'НАСТУПНИЙ':'ВІДКРИТИ';b.append(num,title,status);root.append(b);}
 }
 function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
 function stageMessage(text,bad=false){$('stage-feedback').textContent=text;$('stage-feedback').classList.toggle('error',bad);}
 function textSection(root,title,value){if(typeof value!=='string'&&!(Array.isArray(value)&&value.every(v=>typeof v==='string')))return;const block=el('section',undefined,'reading-block');block.append(el('h4',title));if(Array.isArray(value)){const ul=el('ul');for(const item of value)ul.append(el('li',item));block.append(ul);}else block.append(el('p',value));root.append(block);}
 // Shared reading: only completed stages, minimal material projection and existing protected RPC.
 function communityURL(selection){const url=new URL(seasonURL('terminal-community'));if(selection==='final'||Number.isInteger(selection))url.searchParams.set('stage',String(selection));return url.href;}
 function resetCommunity(){++communityRevision;const root=real('community-content');if(root)root.replaceChildren();const selector=real('community-stage');if(selector){selector.replaceChildren();selector.disabled=true;}$('community-progress').textContent='';}
 function discussionActions(parent,heading,questions,selection,active){
 const thread=el('section',undefined,'club-stage-thread');parent.append(thread);
 const stage=selection==='final'?stages.find(x=>x.is_final)?.stage_no:Number(selection);
 if(!Number.isInteger(stage)||!window.RCCommunity){thread.append(el('p','Не вдалося відкрити дискусію. Онови сторінку.','fine'));return;}
 queueMicrotask(()=>{if(active()&&thread.isConnected)window.RCCommunity.mountThread(thread,{db,profile,scope:{channel:'stage',season,stage},active,heading:'Обговорення етапу',hint:'Поділися враженнями без спойлерів наступних розділів. Розмову бачать лише учасники, які завершили цей етап.'});});
 }
 async function renderSharedPoll(root,s,opts,active){
 if(!active())return;
 if(!seasonPublished){root.replaceChildren(el('p','Спільні підсумки відкриються після публікації сезону та щонайменше п’яти дійсних відповідей.','fine'));return;}
 root.replaceChildren(el('p','Завантажуємо спільні результати…','fine'));
 try{const data=check(await db.rpc('reading_poll_summary',{p_season:season,p_stage:s.stage_no}));if(!active())return;root.replaceChildren();
 if(!data?.ready||!Array.isArray(data.options)||!Number.isInteger(data.total)||data.total<5){root.append(el('p','Спільні підсумки з’являться після щонайменше п’яти дійсних відповідей.','fine'));return;}
 // Accept only complete, consistent option totals; never use fabricated or partial counts.
 const valid=data.options.length===opts.length&&new Set(data.options.map(o=>o?.choice)).size===opts.length&&data.options.every(o=>o&&opts.includes(o.choice)&&Number.isInteger(o.count)&&o.count>=0&&o.count<=data.total)&&data.options.reduce((n,o)=>n+o.count,0)===data.total;
 if(!valid){root.append(el('p','Не вдалося підтвердити підсумки. Спробуй оновити.','fine'));return;}
 root.append(el('h4','Як відповіли читачі'),el('p','Усього відповідей: '+data.total,'fine'));for(const choice of opts){const option=data.options.find(o=>o.choice===choice),row=el('div',undefined,'poll-result'),meter=el('progress');meter.max=data.total;meter.value=option.count;meter.setAttribute('aria-label',choice);row.append(el('span',choice),meter,el('strong',Math.round(option.count/data.total*100)+'%'));root.append(row);}
 }catch(e){if(active())root.replaceChildren(el('p','Не вдалося завантажити спільні результати. Спробуй оновити.','fine'));}
 }
 async function loadCommunity(){
 if(page!=='community'||!joined||!user)return;const selector=real('community-stage'),root=real('community-content');if(!selector||!root)return;
 const completed=stages.filter(s=>done.has(s.stage_no)),fullMain=seasonCompletion().mainComplete;
 selector.replaceChildren();$('community-progress').textContent='Відкрито '+completed.length+' із '+stages.length+' обговорень';selector.disabled=!completed.length;
 if(!completed.length){root.replaceChildren(el('p','Заверши перший етап, щоб відкрити запитання та голосування.','stage-lock'));return;}
 for(const s of completed){const option=el('option',String(s.stage_no).padStart(2,'0')+' · '+s.title);option.value=String(s.stage_no);selector.append(option);}
 if(fullMain){const option=el('option','Підсумкове обговорення книжки');option.value='final';selector.append(option);}
 const requested=new URLSearchParams(location.search).get('stage'),valid=requested==='final'?fullMain:completed.some(s=>String(s.stage_no)===requested);
 selector.value=valid?requested:String(completed.at(-1).stage_no);
 if(requested!==null&&!valid)$('community-progress').textContent+=' · Цей етап ще не відкрито.';
 const token=epoch,uid=user.id;
 const choose=async()=>{const choice=selector.value;if(token!==epoch||uid!==user?.id||!joined)return;
 const s=completed.find(x=>String(x.stage_no)===choice),final=choice==='final'&&fullMain;
 if(!s&&!final)return;const revision=++communityRevision,active=()=>token===epoch&&revision===communityRevision&&uid===user?.id&&joined&&(final?seasonCompletion().mainComplete:done.has(s.stage_no));root.replaceChildren();
 if(final){const card=el('section',undefined,'community-card'),questions=['Яка мить цієї книжки залишиться з тобою?','Як змінилося твоє ставлення до героїв від початку до фіналу?','Яку тему роману хотілося б обговорити довше?','Кому ти порадила б цю книжку й чому?'];card.append(el('h3','Підсумкове обговорення'),el('p','Поділися враженнями від усієї основної історії. Бонусний етап обговорюй окремо.'));const list=el('ol');for(const q of questions)list.append(el('li',q));card.append(list);discussionActions(card,'Підсумкове обговорення',questions,'final',active);const link=el('a','До мого читацького альбому →','secondary-next');link.href=seasonURL('terminal-album');card.append(link);root.append(card);return;}
 root.append(el('p','Завантажуємо обговорення…','fine'));
 try{const [material,voteResult]=await Promise.all([db.from('stage_materials').select('discussion:content->discussion,poll_question:content->>poll_question,poll_options:content->poll_options').eq('season_id',season).eq('stage_no',s.stage_no).eq('phase','after').maybeSingle(),db.from('reader_votes').select('choice').eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no).maybeSingle()]);
 if(!active())return;const content=check(material);root.replaceChildren();if(!content){root.append(el('p','Матеріали цього етапу поки недоступні.','fine'));return;}
 const card=el('section',undefined,'community-card');card.append(el('small',formatReadingRange(s.reading_range),'community-range'),el('h3',s.title));const questions=Array.isArray(content.discussion)?content.discussion.filter(q=>typeof q==='string'&&q.trim()):typeof content.discussion==='string'?[content.discussion]:[];
 if(questions.length){card.append(el('h4','Поговорімо про прочитане'));const list=el('ol');for(const question of questions)list.append(el('li',question));card.append(list);discussionActions(card,'Етап '+String(s.stage_no).padStart(2,'0')+' · '+s.title+' · '+formatReadingRange(s.reading_range),questions,s.stage_no,active);}
 else{card.append(el('p','Запитання до цього етапу ще готуються.','fine'));discussionActions(card,s.title,[],s.stage_no,active);}
 root.append(card);
 if(typeof content.poll_question==='string'&&Array.isArray(content.poll_options)){
 const poll=el('section',undefined,'community-card community-poll'),opts=[...new Set(content.poll_options.filter(x=>typeof x==='string'))],summary=el('div',undefined,'poll-summary');summary.setAttribute('aria-live','polite');poll.append(el('h3','📊 Голосування'),el('p',content.poll_question,'community-question'));const link=el('a','Перейти до голосування →','secondary-next');link.href=seasonURL('stage-detail',s.stage_no)+'#stage-poll';
 if(voteResult.error){poll.append(el('p','Не вдалося перевірити твою відповідь.','fine'),link);}
 else if(!opts.includes(voteResult.data?.choice)){poll.append(el('p','Щоб побачити підсумки, спочатку проголосуй на сторінці етапу.','fine'),link);}
 else{poll.append(el('p','✓ Твоя відповідь зарахована','community-voted'),summary);link.textContent='Переглянути свою відповідь →';const refreshButton=el('button','Оновити результати','secondary-next');refreshButton.type='button';refreshButton.addEventListener('click',async()=>{if(!active()||refreshButton.disabled)return;refreshButton.disabled=true;try{await renderSharedPoll(summary,s,opts,active);}finally{refreshButton.disabled=false;}});if(seasonPublished)poll.append(refreshButton);poll.append(link);root.append(poll);await renderSharedPoll(summary,s,opts,active);return;}
 root.append(poll);}
 }catch(e){if(active())root.replaceChildren(el('p','Не вдалося завантажити обговорення. Спробуй оновити сторінку.','fine'));}
 };
 selector.onchange=()=>{if(token!==epoch||uid!==user?.id)return;const selection=selector.value,validSelection=selection==='final'?fullMain:completed.some(s=>String(s.stage_no)===selection);if(!validSelection)return;history.replaceState(null,'',communityURL(selection==='final'?'final':Number(selection)));$('community-progress').textContent='Відкрито '+completed.length+' із '+stages.length+' обговорень';void choose();};
 await choose();
 }
 async function readerTools(root,content,s,token,revision){
 const uid=user?.id;if(!uid||!joined)return;
 const base=t=>db.from(t).select('*').eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no).maybeSingle();
 const [vr,jr]=await Promise.all([base('reader_votes'),base('journal_entries')]);
 if(token!==epoch||revision!==stageRevision||selected!==s||user?.id!==uid)return;
 let vote=check(vr),entry=check(jr);
 const active=()=>token===epoch&&revision===stageRevision&&selected===s&&user?.id===uid&&joined;
 const keys={user_id:uid,season_id:season,stage_no:s.stage_no};
 const save=async(table,exists,payload)=>{let query=db.from(table);let result=await(exists?query.update(payload).eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no):query.insert({...keys,...payload}));if(!exists&&result.error?.code==='23505')result=await db.from(table).update(payload).eq('user_id',uid).eq('season_id',season).eq('stage_no',s.stage_no);check(result);};
 if(typeof content.poll_question==='string'&&Array.isArray(content.poll_options)){
 const form=el('form',undefined,'reading-block reading-form');form.id='stage-poll';const field=el('fieldset');field.append(el('legend',content.poll_question));const opts=content.poll_options.filter(v=>typeof v==='string');
 for(const option of opts){const label=el('label',undefined,'vote-option');const input=el('input');input.type='radio';input.name='vote';input.value=option;input.checked=vote?.choice===option;input.required=true;label.append(input,el('span',option));field.append(label);}
 const submit=el('button',vote?'Оновити відповідь':'Зберегти відповідь','primary');submit.type='submit';const summary=el('div',undefined,'poll-summary');summary.setAttribute('aria-live','polite');
 const renderPoll=async()=>{if(!active()||!vote)return;await renderSharedPoll(summary,s,opts,active);};
 form.append(el('h4','Голосування'),field,submit,el('p','Імена та індивідуальні відповіді інших учасників не відображаються. Після п’яти відповідей доступні загальні підсумки.','fine'),summary);
 form.addEventListener('submit',async e=>{e.preventDefault();if(!active()||submit.disabled)return;const choice=new FormData(form).get('vote');if(!opts.includes(choice))return;submit.disabled=true;try{await save('reader_votes',!!vote,{choice});vote={choice};if(active()){submit.textContent='Оновити відповідь';stageMessage('Відповідь збережено.');await renderPoll();}}catch(err){if(active())stageMessage('Не вдалося зберегти відповідь. Спробуй ще раз.',true);}finally{submit.disabled=false;}});
 root.append(form);if(vote)void renderPoll();
 }
 const form=el('form',undefined,'reading-block reading-form');form.append(el('h4','Мій щоденник'),el('p',typeof content.journal_prompt==='string'?content.journal_prompt:'Запиши власні враження.'));
 const field=(labelText,id,limit,value)=>{const label=el('label',labelText);label.htmlFor=id;const area=el('textarea');area.id=id;area.maxLength=limit;area.rows=4;area.value=value||'';form.append(label,area);return area;};
 const notes=field('Мої думки','reader-notes',20000,entry?.notes);
 const quote=field('Улюблена коротка цитата','reader-quote',2000,entry?.favorite_quote);
 const emotions=el('fieldset',undefined,'emotion-picker');emotions.append(el('legend','Моя емоція'));const grid=el('div',undefined,'emotion-options');
 const chosen=Object.hasOwn(emotionLabels,entry?.emotion)?entry.emotion:'';
 for(const [value,title] of [['','Не обрано'],...Object.entries(emotionLabels)]){const option=el('label',undefined,'emotion-choice');const input=el('input');input.type='radio';input.name='emotion';input.value=value;input.checked=value===chosen;const surface=el('span',undefined,'emotion-choice-surface'),icon=el('span',value?emotionIcons[value]:'➖','emotion-choice-icon');icon.setAttribute('aria-hidden','true');surface.append(icon,el('span',title,'emotion-choice-label'));option.append(input,surface);grid.append(option);}
 emotions.append(grid);
 const submit=el('button','Зберегти щоденник','primary');submit.type='submit';form.append(emotions,submit,el('p','Записи доступні лише тобі серед учасників клубу.','fine'));
 form.addEventListener('submit',async e=>{e.preventDefault();if(!active()||submit.disabled)return;const payload={notes:notes.value,favorite_quote:quote.value,emotion:new FormData(form).get('emotion')||null};submit.disabled=true;try{await save('journal_entries',!!entry,payload);entry=payload;if(active()){stageMessage('Щоденник збережено.');await loadJournals();}}catch(err){if(active())stageMessage('Не вдалося зберегти щоденник. Спробуй ще раз.',true);}finally{submit.disabled=false;}});root.append(form);
 }
 function renderStageNavigation(s){const nav=real('stage-navigation');if(!nav)return;nav.replaceChildren();const index=stages.findIndex(x=>x.stage_no===s.stage_no);if(index<0)return;const prev=stages[index-1],next=stages[index+1];for(const [item,label,align] of [[prev,'← Попередній','prev'],[next,'Наступний →','next']]){if(!item)continue;const link=el('a',undefined,'stage-nav-link '+align);link.href=seasonURL('stage-detail',item.stage_no);link.append(el('small',label),el('strong',item.title));nav.append(link);}
 if(!next){const finished=done.has(s.stage_no),canOpenAlbum=finished&&finalReached(),full=canOpenAlbum&&seasonCompletion().full;const onward=el('a',canOpenAlbum?(full?'Завершити подорож · до моєї відзнаки →':'До читацького альбому та підсумків →'):'До маршруту читання →',canOpenAlbum?'primary link-button stage-finish':'secondary-next stage-finish');onward.href=seasonURL(canOpenAlbum?'terminal-album':'terminal-board');nav.append(onward);}
 nav.hidden=!nav.childElementCount;}
 function renderStageDestinations(section,content,s){
 const links=[],hasArray=key=>Array.isArray(content?.[key])&&content[key].length>0;
 if(hasArray('discussion')||typeof content?.poll_question==='string')links.push(['terminal-community','💬 Обговорити цей етап',false]);
 const albumReady=finalReached()&&s.is_final;
 if(albumReady)links.push(['terminal-album','📔 Відкрити мій читацький альбом →',true]);
 if(s.is_final&&finalReached())links.push(['terminal-capsule','✉️ Відкрити капсулу часу',false]);
 if(stagePostcards(content,s.stage_no).length||hasArray('flight_archive'))links.push(['terminal-memories','💌 Колекція спогадів',false]);
 if(hasArray('route_stops'))links.push(['terminal-journey','🌍 Сюжетні зупинки на карті',false]);
 if(hasArray('character_cards')||hasArray('character_updates'))links.push(['terminal-characters','👥 Оновлені досьє героїв',false]);
 if(!links.length)return;
 const nav=el('nav',undefined,'stage-destinations');nav.setAttribute('aria-label','Матеріали клубу після цього етапу');nav.append(el('h4','Далі у клубі'));
 const actions=el('div',undefined,'stage-destination-links');for(const [id,label,primary] of links){const link=el('a',label,primary?'primary link-button':'secondary-next');link.href=id==='terminal-community'?communityURL(s.stage_no):seasonURL(id);actions.append(link);}nav.append(actions);section.append(nav);
 }
 async function openStage(s){
 if(!joined||!s||currentView!=='christmas-flight')return;if(page!=='stage'||stageNumber!==s.stage_no){navigateTerminal('stage-detail',s.stage_no);return;}const token=epoch,revision=++stageRevision;selected=s;show('stage-detail');renderStageNavigation(s);$('season-menu-current').textContent=s.title;$('stage-title').textContent=s.title;$('stage-range').textContent=formatReadingRange(s.reading_range);$('stage-content').replaceChildren();stageMessage('');show('complete',false);
 const rows=check(await db.from('stage_materials').select('phase,content').eq('season_id',season).eq('stage_no',s.stage_no).order('phase',{ascending:false}));
 if(token!==epoch||revision!==stageRevision||selected!==s)return;
 if(!rows.length){$('stage-content').textContent='Матеріали цього етапу ще готуються.';return;}
 const before=rows.find(r=>r.phase==='before'),after=rows.find(r=>r.phase==='after');
 if(before){const section=el('div',undefined,'material before-material');section.append(el('h3','Перед читанням'));textSection(section,'Вступ',before.content.intro);textSection(section,'На що звернути увагу',before.content.focus);$('stage-content').append(section);}
 if(after&&done.has(s.stage_no)){const section=el('div',undefined,'material after-material');section.append(el('h3','Після читання'));textSection(section,'Між рядками',after.content.analysis);textSection(section,'Обговорімо',after.content.discussion);for(const card of stagePostcards(after.content,s.stage_no)){const postcard=postcardFigure(card);if(postcard)section.append(postcard);}textSection(section,'Літературна майстерня',after.content.editorial);if(Array.isArray(after.content.archive_links)){const refs=el('div',undefined,'reading-block archive-source');refs.append(el('h4','Додаткове читання · можливі спойлери'));for(const item of after.content.archive_links){const a=archiveLink(item);if(a)refs.append(a);}section.append(refs);}$('stage-content').append(section);await readerTools(section,after.content,s,token,revision);if(token===epoch&&revision===stageRevision&&selected===s)renderStageDestinations(section,after.content,s);}
 else if(before){$('stage-content').append(el('p','Літературний розбір, голосування та щоденник відкриються після позначення етапу завершеним.','stage-lock'));show('complete',!done.has(s.stage_no));}
 if(token!==epoch||revision!==stageRevision||selected!==s)return;
 $('complete').textContent=s.stage_no===0?'Завершити знайомство':'Позначити прочитаним';
 if(location.hash==='#stage-poll'&&done.has(s.stage_no))real('stage-poll')?.scrollIntoView({block:'start'});

 }
 function loadAccount(){if(!refreshPending)refreshPending=refresh().finally(()=>{refreshPending=null;});return refreshPending;}
 async function boot(){
 renderJourney();resetPersonal();intro();if(!isWinter)window.RCPlatform?.initMotion();
 window.addEventListener('pagehide',()=>{closePostcard({restore:false});if(isWinter){show('view-christmas-flight',false);show('season-loading',true);}});window.addEventListener('pageshow',e=>{if(e.persisted){returningToSeason=false;loadAccount().catch(fail);}});
 if(!window.supabase){show('season-loading',false);notice('Не вдалося завантажити сервіс входу. Онови сторінку.',true);return;}
 db=window.supabase.createClient(SUPABASE_URL,KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
 $('community-login').addEventListener('click',()=>{if(authReady)$('login').click();});
 $('login').addEventListener('click',run(async()=>{const b=$('login');b.disabled=true;try{try{if(['community','seasons','season'].includes(currentView))sessionStorage.setItem('rc-return-view',location.hash.slice(1));else sessionStorage.removeItem('rc-return-view');}catch{}check(await db.auth.signInWithOAuth({provider:'custom:telegram',options:{redirectTo:REDIRECT}}));}finally{b.disabled=false;}}));
 $('logout').addEventListener('click',run(async()=>{clearPending();try{sessionStorage.removeItem('rc-return-view');}catch{}check(await db.auth.signOut());++epoch;user=null;reset();authChrome();navigate('home');startPlatform();notice('Ти вийшла з акаунта.');}));
 $('profile-form').addEventListener('submit',run(async()=>{if(!user)return;const name=$('display-name').value.trim();if(!name||name.length>80)return;const first=!profile,uid=user.id,token=epoch,button=$('profile-form').querySelector('button[type=submit]')||$('profile-form').querySelector('button');if(button?.disabled)return;if(button)button.disabled=true;try{const table=db.from('profiles');check(await(profile?table.update({display_name:name}).eq('user_id',uid):table.insert({user_id:uid,display_name:name})));if(token!==epoch||uid!==user?.id)return;await refresh();if(uid!==user?.id)return;if(first&&!returningToSeason&&!['community','season'].includes(currentView))navigate('seasons');notice('Профіль збережено.');}finally{if(button)button.disabled=false;}}));
 $('join').addEventListener('click',run(async()=>{if(!user||!profile||joined||!seasonRegistrationOpen||$('join').disabled)return;$('join').disabled=true;try{const result=await db.from('memberships').insert({user_id:user.id,season_id:season});if(result.error&&result.error.code!=='23505')throw result.error;await refresh();if(joined)notice('Посадковий талон готовий.');}finally{$('join').disabled=false;}}));
 $('complete').addEventListener('click',run(async()=>{if(!user||!joined||!selected||$('complete').disabled)return;const s=selected,token=epoch,revision=stageRevision;$('complete').disabled=true;try{const r=await db.from('stage_progress').insert({user_id:user.id,season_id:season,stage_no:s.stage_no});if(r.error&&r.error.code!=='23505')throw r.error;if(token!==epoch)return;done.add(s.stage_no);renderStages();if(token!==epoch)return;if(selected===s&&revision===stageRevision){await openStage(s);if(selected===s&&currentView==='christmas-flight')stageMessage('Етап завершено.');}}finally{$('complete').disabled=false;}}));
 const params=new URLSearchParams(location.search);if(params.has('error')||params.has('error_description')){notice('Вхід не завершено. Перевір налаштування Telegram або спробуй ще раз.',true);history.replaceState(null,'',location.pathname);}
 db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){clearPending();++epoch;user=null;reset();authChrome();navigate('home');startPlatform();}else if(event==='SIGNED_IN'&&session?.user?.id!==user?.id){setTimeout(()=>loadAccount().catch(fail),0);}});
 const session=check(await db.auth.getSession());if(session?.session)await loadAccount();else{authReady=true;$('login').disabled=false;authChrome();startPlatform();routeFromHash();}
 }
 boot().catch(fail);
})();



