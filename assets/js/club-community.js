'use strict';
(() => {
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,cls='secondary-next')=>{const b=node('button',text,cls);b.type='button';return b;};
 const link=(text,href,cls='secondary-next')=>{const a=node('a',text,cls);a.href=href;return a;};
 const fmt=value=>{try{return new Intl.DateTimeFormat('uk-UA',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}catch{return '';}};
 const call=async(db,kind,action,data={})=>{const {data:result,error}=await db.rpc('rc_club_'+kind,{p_action:action,p_data:data});if(error)throw error;return result;};
 const isActive=(root,active)=>root.isConnected&&active();
 const errorText=e=>e?.code==='42501'?'Ця розмова недоступна для твого профілю або етапу.':e?.code==='23505'?'Спочатку закрий активне голосування.':e?.code==='22023'?'Перевір текст або вибір. Якщо ти щойно надсилала кілька повідомлень, зачекай трохи.':'Не вдалося виконати дію. Спробуй ще раз.';
 function mountThread(root,{db,profile,scope,active=()=>true,heading='Розмова читачів',hint='Пиши свої враження й відповідай іншим учасникам.'}){
  root.replaceChildren();root.classList.remove('club-polls');root.classList.add('club-thread');
  const top=node('div',undefined,'club-chat-head'),titles=node('div',undefined,'club-chat-titles'),symbol=node('span',scope.channel==='recommendations'?'📚':'💬','club-chat-symbol');
  symbol.setAttribute('aria-hidden','true');
  const connection=node('span','Завантажуємо…','club-chat-connection');
  titles.append(node('h3',heading),connection);
  const refresh=button('↻','club-chat-icon-button');refresh.setAttribute('aria-label','Оновити повідомлення');refresh.title='Оновити повідомлення';
  top.append(symbol,titles,refresh);
  const description=node('p',hint,'club-chat-description');
  const area=node('div',undefined,'club-chat-area'),viewport=node('div',undefined,'club-chat-scroll'),older=button('↑ Попередні повідомлення','club-chat-history'),feed=node('div',undefined,'club-chat-feed');
  viewport.tabIndex=0;viewport.setAttribute('aria-label','Історія повідомлень');older.hidden=true;
  feed.setAttribute('role','log');feed.setAttribute('aria-label','Повідомлення розмови');feed.setAttribute('aria-live','off');
  const jump=button('↓ До останніх повідомлень','club-chat-jump');jump.hidden=true;
  viewport.append(older,feed);area.append(viewport,jump);
  const form=node('form',undefined,'club-chat-composer'),inputRow=node('div',undefined,'club-chat-input-row'),body=node('textarea'),send=button('➤','club-chat-send'),emoji=button('☺','club-chat-icon-button club-chat-emoji-button'),picker=node('div',undefined,'club-chat-emoji-picker'),feedback=node('p','','club-chat-feedback');
  body.rows=1;body.maxLength=2000;body.required=true;body.placeholder='Напиши повідомлення…';body.setAttribute('aria-label','Твоє повідомлення');
  send.type='submit';send.disabled=true;send.setAttribute('aria-label','Надіслати повідомлення');send.title='Надіслати повідомлення';
  emoji.setAttribute('aria-label','Додати смайлик');emoji.setAttribute('aria-expanded','false');picker.hidden=true;picker.setAttribute('aria-label','Смайлики');
  for(const smile of ['😊','❤️','📚','😍','😂','🥹','🤔','🙌','✨','☕','🔥','💬']){
   const b=button(smile,'club-chat-emoji');b.setAttribute('aria-label','Додати '+smile);
   b.onclick=()=>{const start=body.selectionStart??body.value.length,end=body.selectionEnd??start;if(body.value.length-(end-start)+smile.length<=body.maxLength){body.setRangeText(smile,start,end,'end');resize();body.focus();}picker.hidden=true;emoji.setAttribute('aria-expanded','false');};picker.append(b);
  }
  emoji.onclick=()=>{picker.hidden=!picker.hidden;emoji.setAttribute('aria-expanded',String(!picker.hidden));};
  feedback.setAttribute('role','status');inputRow.append(emoji,body,send);form.append(picker,inputRow,feedback,node('p','Лише для учасників цієї розмови. Приватні нотатки не публікуються.','club-chat-privacy'));
  const pinnedBar=node('div',undefined,'club-chat-pinned');pinnedBar.hidden=true;
  const contextBar=node('div',undefined,'club-chat-context');contextBar.hidden=true;
  const contextText=node('div'),cancelContext=button('×','club-chat-icon-button');cancelContext.setAttribute('aria-label','Скасувати відповідь або редагування');contextBar.append(contextText,cancelContext);form.prepend(contextBar);
  root.append(top,description,pinnedBar,area,form);
  let rows=[],admin=false,oldest=null,hasOlder=false,busy=false,posting=false,pending=false,pendingBottom=false,signature='',loaded=false,newBelow=false,replyTo=null,editing=null,savedDraft='',lastMarked=0,readBusy=false;
  const ready=()=>isActive(root,active);
  const status=(text,bad=false)=>{if(ready()){feedback.textContent=text;feedback.classList.toggle('error',bad);}};
  const nearBottom=()=>viewport.scrollHeight-viewport.scrollTop-viewport.clientHeight<70;
  const changed=()=>window.dispatchEvent(new CustomEvent('rc-hub-changed'));
  async function markRead(){const id=rows.at(-1)?.id||0;const bounds=viewport.getBoundingClientRect();if(!ready()||document.hidden||bounds.bottom<=0||bounds.top>=window.innerHeight||!nearBottom()||readBusy||id<=lastMarked)return;readBusy=true;try{await call(db,'discussion','mark_read',{...scope,id});lastMarked=id;changed();}catch{}finally{readBusy=false;}}
  function toBottom(){viewport.scrollTop=viewport.scrollHeight;newBelow=false;jump.hidden=true;void markRead();}
  function clearContext(restore=true){if(editing&&restore)body.value=savedDraft;editing=null;replyTo=null;contextBar.hidden=true;send.setAttribute('aria-label','Надіслати повідомлення');resize();}
  cancelContext.onclick=()=>clearContext();
  function setContext(m,edit){if(editing)clearContext();if(edit){savedDraft=body.value;editing=m.id;body.value=m.body;send.setAttribute('aria-label','Зберегти редагування');}else{replyTo=m.id;}contextText.replaceChildren(node('strong',edit?'Редагування':'Відповідь: '+m.author),node('small',m.body.slice(0,140)));contextBar.hidden=false;resize();body.focus();}
  async function mutate(action,data){if(!ready())return;try{await call(db,'discussion',action,{...scope,...data});if(ready()){void load(false);changed();}}catch(e){status(errorText(e),true);}}
  
  viewport.addEventListener('scroll',()=>{if(nearBottom()){newBelow=false;jump.hidden=true;void markRead();}else jump.hidden=false;});
  jump.onclick=toBottom;
  function resize(){body.style.height='auto';body.style.height=Math.min(body.scrollHeight,120)+'px';send.disabled=posting||!body.value.trim();}body.addEventListener('input',resize);
  body.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();if(!send.disabled)form.requestSubmit();}});
  const timeFormat=new Intl.DateTimeFormat('uk-UA',{hour:'2-digit',minute:'2-digit'}),dateFormat=new Intl.DateTimeFormat('uk-UA',{day:'numeric',month:'long',year:'numeric'}),dayKey=d=>new Date(d).toDateString();
  const card=m=>{
   const item=node('article',undefined,'club-chat-message'+(m.mine?' is-mine':''));item.dataset.messageId=String(m.id);
   const avatar=node('span',Array.from(m.author||'?')[0]?.toLocaleUpperCase('uk')||'✦','club-chat-avatar');avatar.setAttribute('aria-hidden','true');
   const bubble=node('div',undefined,'club-chat-bubble'),name=node('strong',m.mine?'Ти':m.author||'Читач','club-chat-author');
   const msg=node('p',m.body,'club-chat-body'),meta=node('div',undefined,'club-chat-meta'),time=node('time',timeFormat.format(new Date(m.created_at)));
   time.dateTime=m.created_at;time.title=fmt(m.created_at);meta.append(time);
   if(m.mine){const check=node('span','✓','club-chat-check');check.setAttribute('aria-label','Надіслано');meta.append(check);}
   if(m.edited_at)meta.prepend(node('span','змінено','club-chat-edited'));
   const tools=node('details',undefined,'club-chat-actions'),summary=node('summary','⋯');summary.setAttribute('aria-label','Дії з повідомленням');tools.append(summary);
   const actions=node('div',undefined,'club-chat-action-list'),replyButton=button('↩ Відповісти','club-chat-action');
   replyButton.onclick=()=>{tools.open=false;setContext(m,false);};actions.append(replyButton);
   if(m.mine){const edit=button('✎ Редагувати','club-chat-action');edit.onclick=()=>{tools.open=false;setContext(m,true);};actions.append(edit);}
   if(admin){const pin=button(m.pinned?'Відкріпити':'📌 Закріпити','club-chat-action');pin.onclick=()=>{tools.open=false;void mutate('pin',{id:m.id,pinned:!m.pinned});};actions.append(pin);}
   if(m.mine||admin){const remove=button('Видалити','club-chat-action club-chat-delete');remove.setAttribute('aria-label','Видалити повідомлення');remove.onclick=async()=>{if(!ready()||!confirm('Видалити це повідомлення з розмови?'))return;tools.open=false;remove.disabled=true;try{await call(db,'discussion','delete',{...scope,id:m.id});if(ready()){rows=rows.filter(r=>r.id!==m.id);render(false,false);void load(false);changed();}}catch(e){status(errorText(e),true);remove.disabled=false;}};actions.append(remove);}
   tools.append(actions);meta.append(tools);
   if(m.reply){const quote=node('div',undefined,'club-reply-quote');quote.append(node('strong',m.reply.author||'Читач'),node('span',m.reply.body||''));bubble.append(name,quote,msg);}
   else bubble.append(name,msg);
   const reacts=node('div',undefined,'club-chat-reactions');
   for(const r of m.reactions||[]){const b=button(r.emoji+' '+r.count,'club-reaction');b.setAttribute('aria-pressed',String(r.mine));b.onclick=()=>void mutate('react',{id:m.id,reaction:r.emoji});reacts.append(b);}
   const reactMenu=node('details',undefined,'club-reaction-menu'),reactSummary=node('summary','♡');reactSummary.setAttribute('aria-label','Додати реакцію');const choices=node('div',undefined,'club-reaction-choices');
   for(const r of ['❤️','😂','🔥','👍','🥹']){const b=button(r,'club-reaction');b.setAttribute('aria-label','Реакція '+r);b.onclick=()=>{reactMenu.open=false;void mutate('react',{id:m.id,reaction:r});};choices.append(b);}reactMenu.append(reactSummary,choices);reacts.append(reactMenu);bubble.append(reacts,meta);
   if(!m.mine)item.append(avatar);item.append(bubble);return item;
  };
  function render(forceBottom=false,prepend=false){
   const nextSignature=JSON.stringify([rows,admin,hasOlder]);if(signature===nextSignature){if(forceBottom)toBottom();return;}
   const atBottom=nearBottom(),previousTop=viewport.scrollTop,initial=!loaded,previousLast=feed.querySelector('.club-chat-message:last-of-type')?.dataset.messageId;
   const topY=viewport.getBoundingClientRect().top;
   const anchor=[...feed.querySelectorAll('.club-chat-message')].find(x=>x.getBoundingClientRect().bottom>topY);
   const anchorId=anchor?.dataset.messageId,anchorOffset=anchor?anchor.getBoundingClientRect().top-topY:0;
   const frag=document.createDocumentFragment();let day='';
   if(!rows.length){const empty=node('div',undefined,'club-chat-empty');empty.append(node('span',scope.channel==='recommendations'?'📚':'💬'),node('strong','Почнімо розмову!'),node('p',scope.channel==='recommendations'?'Порадь книжку, яку варто прочитати.':'Тут поки немає повідомлень. Напиши перше.'));frag.append(empty);}
   for(const m of rows){const key=dayKey(m.created_at);if(key!==day){day=key;const date=new Date(m.created_at),yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);frag.append(node('div',key===dayKey(new Date())?'Сьогодні':key===dayKey(yesterday)?'Вчора':dateFormat.format(date),'club-chat-date'));}frag.append(card(m));}
   feed.replaceChildren(frag);older.hidden=!hasOlder;signature=nextSignature;loaded=true;
   if(forceBottom||initial||(!prepend&&atBottom)){toBottom();return;}
   const target=anchorId?[...feed.querySelectorAll('.club-chat-message')].find(x=>x.dataset.messageId===anchorId):null;
   viewport.scrollTop=target?viewport.scrollTop+target.getBoundingClientRect().top-topY-anchorOffset:previousTop;
   if(!prepend&&previousLast&&String(rows.at(-1)?.id)!==previousLast)newBelow=true;
   jump.textContent=newBelow?'↓ Нові повідомлення':'↓ До останніх повідомлень';jump.hidden=nearBottom();
  }
  async function load(previous=false,forceBottom=false){
   if(!ready())return;if(busy){if(!previous){pending=true;pendingBottom||=forceBottom;}return;}
   busy=true;refresh.disabled=older.disabled=true;
   try{
    const result=await call(db,'discussion','list',{...scope,...(previous&&oldest!=null?{before:oldest}:{})});if(!ready())return;
    const incoming=Array.isArray(result?.messages)?[...result.messages].reverse():[];
    admin=result.admin===true;
    lastMarked=Math.max(lastMarked,Number(result.read_id)||0);
    if(result.pinned){pinnedBar.replaceChildren(node('strong','📌 '+(result.pinned.author||'Читач')),node('span',result.pinned.body||''));pinnedBar.hidden=false;}else pinnedBar.hidden=true;
    if(previous){const merged=new Map(rows.map(m=>[m.id,m]));for(const m of incoming)merged.set(m.id,m);rows=[...merged.values()].sort((a,b)=>a.id-b.id);hasOlder=incoming.length===40;}
    else if(incoming.length===40&&rows.length&&rows.some(m=>m.id>=incoming[0].id&&m.id<=incoming.at(-1).id)){
     // Keep loaded history and replace the server's latest slice (including deletions).
     const previousOldest=oldest,history=rows.filter(m=>m.id<incoming[0].id);rows=[...history,...incoming];if(!history.length&&previousOldest!==incoming[0].id)hasOlder=true;
    }else{rows=incoming;hasOlder=incoming.length===40;}
    oldest=rows[0]?.id??null;render(forceBottom,previous);if(nearBottom())void markRead();
    connection.textContent='Автоматичне оновлення';connection.classList.remove('is-offline');
    if(!posting&&feedback.classList.contains('error')&&feedback.dataset.sync==='true'){status('');delete feedback.dataset.sync;}
   }catch(e){if(ready()){connection.textContent='Не вдалося оновити';connection.classList.add('is-offline');if(!loaded){feed.replaceChildren(node('p',errorText(e),'club-chat-empty'));}if(!posting&&!feedback.textContent){status(errorText(e),true);feedback.dataset.sync='true';}}}
   finally{busy=false;refresh.disabled=older.disabled=false;if(pending&&ready()){const bottom=pendingBottom;pending=false;pendingBottom=false;void load(false,bottom);}}
  }
  refresh.onclick=()=>void load(false);older.onclick=()=>void load(true);
  form.onsubmit=async e=>{
   e.preventDefault();const message=body.value.trim();if(!ready()||!message||posting)return;
   posting=true;send.disabled=emoji.disabled=true;picker.hidden=true;emoji.setAttribute('aria-expanded','false');delete feedback.dataset.sync;status('Надсилаємо…');
   try{const edit=editing;await call(db,'discussion',edit?'edit':'post',{...scope,body:message,...(edit?{id:edit}:replyTo?{reply_to:replyTo}:{})});if(ready()){if(edit){clearContext(true);}else{if(body.value.trim()===message)body.value='';clearContext(false);}status('');void load(false,!edit);changed();}}
   catch(e){status(errorText(e),true);}
   finally{posting=false;if(ready()){emoji.disabled=false;resize();}}
  };
  // Keep existing authenticated RPC / access checks; poll only the displayed chat, never hidden tabs.
  function schedule(){if(!ready())return;setTimeout(()=>{if(!ready())return;if(!document.hidden&&!posting)void load(false);schedule();},8000);}
  void load(false,true);schedule();
 }
 function mountPolls(root,{db,active=()=>true}){
  root.replaceChildren();root.classList.remove('club-thread');root.classList.add('club-polls');
  const top=node('div',undefined,'club-thread-head'),heading=node('div');heading.append(node('h3','Яку книжку читаємо далі?'),node('p','Голосуй за наступний сезон. Один голос можна змінити до завершення опитування.','fine'));
  const refresh=button('↻ Оновити'),status=node('p','','fine club-feedback'),feed=node('div',undefined,'club-feed');status.setAttribute('role','status');top.append(heading,refresh);root.append(top,status,feed);
  let busy=false,rev=0;
  const ready=()=>isActive(root,active),message=(s,bad=false)=>{if(ready()){status.textContent=s;status.classList.toggle('error',bad);}};
  async function act(action,data){if(!ready()||busy)return;busy=true;message('Зберігаємо…');try{await call(db,'ballot',action,data);busy=false;if(ready())await load();message(action==='vote'?'Твій голос зараховано.':action==='create'?'Голосування відкрито.':'Голосування завершено.');window.dispatchEvent(new CustomEvent('rc-hub-changed'));}catch(e){busy=false;message(errorText(e),true);}}
  function pollCard(p,admin){
   const c=node('article',undefined,'club-poll-card'),open=!p.closed_at,top=node('div',undefined,'club-poll-top');
   top.append(node('span',open?'Голосування відкрите':'Завершено','club-pill'),node('small',fmt(p.created_at),'fine'));
   c.append(top,node('h3',p.question));
   const counts=Array.isArray(p.counts)&&Number.isInteger(p.total)&&p.counts.length===p.options.length?p.counts:null;
   p.options.forEach((opt,i)=>{
    const row=node('div',undefined,'club-vote-row'),chosen=p.my_vote===i,b=button((chosen?'✓ ':'')+opt,'club-vote');b.setAttribute('aria-pressed',String(chosen));b.disabled=!open;b.onclick=()=>void act('vote',{id:p.id,choice:i});row.append(b);
    if(counts){const n=counts[i],meter=node('progress');meter.max=Math.max(p.total,1);meter.value=n;meter.setAttribute('aria-label',opt);row.append(meter,node('small',n+' · '+(p.total?Math.round(n/p.total*100):0)+'%','fine'));}
    c.append(row);
   });
   c.append(node('p',counts?'Усього голосів: '+p.total:p.my_vote!=null?'Твій голос збережено. Спільні підсумки відкриються після щонайменше 5 голосів.':'Результати доступні після голосування та щонайменше 5 голосів.','fine'));
   if(admin&&open){const close=button('Завершити голосування');close.onclick=()=>{if(confirm('Завершити голосування? Змінювати відповіді більше не можна.'))void act('close',{id:p.id});};c.append(close);}
   return c;
  }
  function createForm(){
   const f=node('form',undefined,'club-poll-create'),title=node('h3','Нове голосування'),ql=node('label','Запитання'),q=node('input'),ol=node('label','Книжки / варіанти — кожен з нового рядка'),opts=node('textarea'),b=node('button','Відкрити голосування','primary');
   q.required=true;q.maxLength=180;q.value='Яку книжку читаємо наступною?';ql.append(q);opts.required=true;opts.rows=4;opts.placeholder='Назва — авторка або автор';ol.append(opts);b.type='submit';f.append(title,ql,ol,b);
   f.onsubmit=e=>{e.preventDefault();const choices=opts.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(choices.length<2||choices.length>8||choices.some(x=>x.length>120)||new Set(choices.map(x=>x.toLowerCase())).size!==choices.length){message('Додай від 2 до 8 різних варіантів (до 120 символів).',true);return;}void act('create',{question:q.value.trim(),options:choices});};
   return f;
  }
  async function load(){
   if(!ready()||busy)return;let n=++rev;busy=true;refresh.disabled=true;
   if(!feed.children.length)feed.append(node('p','Завантажуємо голосування…','fine'));
   try{const result=await call(db,'ballot','list');if(!ready()||n!==rev)return;feed.replaceChildren();const polls=Array.isArray(result?.polls)?result.polls:[];
    if(!polls.length)feed.append(node('div','Наразі немає відкритого голосування. Наступну книжку оберемо тут разом.','club-empty'));
    else if(!polls.some(p=>!p.closed_at))feed.append(node('div','Нового голосування поки немає. Попередні результати — нижче.','club-empty'));
    for(const p of polls)feed.append(pollCard(p,result.admin===true));
    if(result.admin===true&&!polls.some(p=>!p.closed_at))feed.append(createForm());
    message('');
   }catch(e){if(ready()&&n===rev){feed.replaceChildren(node('p',errorText(e),'fine error'));message(errorText(e),true);}}
   finally{if(n===rev){busy=false;refresh.disabled=false;}}
  }
  refresh.onclick=()=>void load();void load();
 }
 function mountAnnouncements(root,{db,active=()=>true}){
  root.replaceChildren();root.classList.remove('club-thread','club-polls');root.classList.add('club-announcements');
  const top=node('div',undefined,'club-thread-head'),titles=node('div');titles.append(node('h3','Оголошення клубу'),node('p','Новини сезонів та важливі повідомлення від адміністрації.','fine'));const refresh=button('↻ Оновити');top.append(titles,refresh);
  const notice=node('p','','fine club-feedback'),feed=node('div',undefined,'club-feed');notice.setAttribute('role','status');root.append(top,notice,feed);
  let busy=false;const ready=()=>isActive(root,active);const report=(s,bad=false)=>{if(ready()){notice.textContent=s;notice.classList.toggle('error',bad);}};
  async function act(action,data){if(!ready()||busy)return;busy=true;try{await call(db,'hub',action,data);busy=false;await load();window.dispatchEvent(new CustomEvent('rc-hub-changed'));report(action==='create_announcement'?'Оголошення опубліковано.':'Оголошення перенесено в архів.');}catch(e){busy=false;report(errorText(e),true);}}
  async function load(){if(!ready()||busy)return;busy=true;refresh.disabled=true;try{const data=await call(db,'hub','list');if(!ready())return;feed.replaceChildren();const announcements=data?.announcements||[];
   if(!announcements.length)feed.append(node('div','Нових оголошень поки немає.','club-empty'));
   for(const a of announcements){const c=node('article',undefined,'club-poll-card');c.append(node('small',fmt(a.created_at),'fine'),node('h3',a.title),node('p',a.body,'club-announcement-body'));if(data.admin){const b=button('Архівувати');b.onclick=()=>{if(confirm('Прибрати це оголошення з активної стрічки?'))void act('archive_announcement',{id:a.id});};c.append(b);}feed.append(c);}
   if(data.admin){const metrics=data.moderation;if(metrics)feed.append(node('p','У спільноті: '+metrics.messages+' повідомлень · '+metrics.last7+' за 7 днів · '+metrics.active_authors+' активних авторів','fine'));const f=node('form',undefined,'club-poll-create'),t=node('input'),b=node('textarea'),tl=node('label','Заголовок'),bl=node('label','Повідомлення'),submit=node('button','Опублікувати оголошення','primary');t.maxLength=160;t.required=true;b.maxLength=3000;b.required=true;b.rows=4;tl.append(t);bl.append(b);submit.type='submit';f.append(node('h3','Нове оголошення'),tl,bl,submit);f.onsubmit=e=>{e.preventDefault();if(confirm('Опублікувати оголошення для учасників клубу?'))void act('create_announcement',{title:t.value,body:b.value});};feed.append(f);}
   if(announcements.length&&Number(data.unread?.announcements)>0&&!document.hidden){await call(db,'hub','read_announcements',{id:announcements[0].id});if(ready())window.dispatchEvent(new CustomEvent('rc-hub-changed'));}
   }catch(e){report(errorText(e),true);}finally{busy=false;refresh.disabled=false;}}
  refresh.onclick=()=>void load();void load();
 }
 function mount(root,{db,user,profile,active=()=>true,initial='lounge'}){
  root.replaceChildren();
  const tabs=node('nav',undefined,'club-community-tabs');tabs.setAttribute('aria-label','Розділи спільноти');
  const content=node('section',undefined,'panel club-community-content');
  const items=[['lounge','💬','Вітальня'],['recommendations','📚','Рекомендації'],['polls','🗳️','Голосування'],['announcements','📢','Оголошення']];let rev=0;
  function choose(key){root.dataset.channel=key;const version=++rev;for(const b of tabs.children)b.setAttribute('aria-current',b.dataset.channel===key?'page':'false');content.replaceChildren();content.classList.remove('club-thread','club-polls','club-announcements');const url=new URL(location.href);if(url.hash.startsWith('#community')){url.hash='community'+(key==='lounge'?'':'/'+key);history.replaceState(null,'',url.href);}const scoped=()=>active()&&version===rev;
   if(key==='polls')mountPolls(content,{db,active:scoped});else if(key==='announcements')mountAnnouncements(content,{db,active:scoped});
   else mountThread(content,{db,profile,scope:{channel:key},active:scoped,heading:key==='lounge'?'Книжкова вітальня':'Книжкові рекомендації',hint:key==='lounge'?'Знайомства, читацькі плани та розмови без спойлерів.':'Радь книжки для наступних читань: назва, автор і чому варто прочитати.'});
  }
  for(const [key,emoji,label] of items){const b=button(emoji+' '+label,'club-tab');b.dataset.channel=key;b.onclick=()=>choose(key);tabs.append(b);}
  root.append(tabs,content);choose(items.some(x=>x[0]===initial)?initial:'lounge');
 }
 window.RCCommunity=Object.freeze({mount,mountThread,mountPolls,mountAnnouncements});
})();
