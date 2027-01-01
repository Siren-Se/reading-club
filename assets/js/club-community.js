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
  root.replaceChildren();root.classList.add('club-thread');
  const top=node('div',undefined,'club-thread-head'),titles=node('div');titles.append(node('h3',heading),node('p',hint,'fine'));
  const refresh=button('↻ Оновити');top.append(titles,refresh);
  const form=node('form',undefined,'club-composer'),label=node('label','Твоє повідомлення'),body=node('textarea'),submit=node('button','Опублікувати','primary'),feedback=node('p','','fine club-feedback');
  body.rows=3;body.maxLength=2000;body.required=true;body.placeholder='Поділися думкою…';label.append(body);submit.type='submit';
  const note=node('p','Повідомлення та твоє читацьке ім’я бачитимуть учасники цієї розмови. Приватні нотатки не публікуються.','fine');
  feedback.setAttribute('role','status');form.append(label,note,submit,feedback);
  const feed=node('div',undefined,'club-feed'),older=button('Показати попередні повідомлення');older.hidden=true;
  root.append(top,form,feed,older);
  let seq=0,oldest=null,currentBusy=false,posting=false;
  const ready=()=>isActive(root,active);
  const status=(text,bad=false)=>{if(ready()){feedback.textContent=text;feedback.classList.toggle('error',bad);}};
  const card=(m,admin)=>{
   const item=node('article',undefined,'club-message'),head=node('div',undefined,'club-message-head'),avatar=node('span',Array.from(m.author||'?')[0]?.toLocaleUpperCase('uk')||'✦','club-avatar'),name=node('div'),time=node('time',fmt(m.created_at));time.dateTime=m.created_at;
   name.append(node('strong',m.author||'Читач'),time);head.append(avatar,name);
   if(m.mine)head.append(node('small','Ти','club-mine'));
   if(m.mine||admin){
    const remove=button('Видалити','club-text-button');remove.setAttribute('aria-label','Видалити повідомлення');
    remove.onclick=async()=>{if(!ready()||!confirm('Видалити це повідомлення з розмови?'))return;remove.disabled=true;try{await call(db,'discussion','delete',{...scope,id:m.id});if(ready())await load(false);}catch(e){status(errorText(e),true);remove.disabled=false;}};
    head.append(remove);
   }
   item.append(head,node('p',m.body,'club-message-body'));return item;
  };
  async function load(append){
   if(!ready()||currentBusy)return;const version=++seq;currentBusy=true;refresh.disabled=older.disabled=true;const cursor=append?oldest:null;
   if(!append&&!feed.children.length)feed.append(node('p','Завантажуємо розмову…','fine'));
   try{const result=await call(db,'discussion','list',{...scope,...(cursor?{before:cursor}:{})});if(!ready()||version!==seq)return;
    const messages=Array.isArray(result?.messages)?result.messages:[];
    if(!append)feed.replaceChildren();
    if(!messages.length&&!append)feed.append(node('div','Поки тихо. Почни розмову першою або першим!','club-empty'));
    for(const m of messages)feed.append(card(m,result.admin===true));
    oldest=messages.at(-1)?.id??cursor;older.hidden=messages.length<40;status('');
   }catch(e){if(ready()&&version===seq){if(!append)feed.replaceChildren(node('p',errorText(e),'fine error'));status(errorText(e),true);}}
   finally{if(version===seq){currentBusy=false;refresh.disabled=older.disabled=false;}}
  }
  refresh.onclick=()=>void load(false);older.onclick=()=>void load(true);
  form.onsubmit=async e=>{e.preventDefault();const message=body.value.trim();if(!ready()||!message||posting)return;posting=true;submit.disabled=body.disabled=true;status('Надсилаємо…');
   try{await call(db,'discussion','post',{...scope,body:message});if(ready()){body.value='';if(currentBusy){seq++;currentBusy=false;}await load(false);status('Повідомлення опубліковано.');}}
   catch(e){status(errorText(e),true);}
   finally{if(ready()){posting=false;submit.disabled=body.disabled=false;}}
  };
  void load(false);
 }
 function mountPolls(root,{db,active=()=>true}){
  root.replaceChildren();root.classList.add('club-polls');
  const top=node('div',undefined,'club-thread-head'),heading=node('div');heading.append(node('h3','Яку книжку читаємо далі?'),node('p','Голосуй за наступний сезон. Один голос можна змінити до завершення опитування.','fine'));
  const refresh=button('↻ Оновити'),status=node('p','','fine club-feedback'),feed=node('div',undefined,'club-feed');status.setAttribute('role','status');top.append(heading,refresh);root.append(top,status,feed);
  let busy=false,rev=0;
  const ready=()=>isActive(root,active),message=(s,bad=false)=>{if(ready()){status.textContent=s;status.classList.toggle('error',bad);}};
  async function act(action,data){if(!ready()||busy)return;busy=true;message('Зберігаємо…');try{await call(db,'ballot',action,data);busy=false;if(ready())await load();message(action==='vote'?'Твій голос зараховано.':action==='create'?'Голосування відкрито.':'Голосування завершено.');}catch(e){busy=false;message(errorText(e),true);}}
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
 function mount(root,{db,user,profile,active=()=>true}){
  root.replaceChildren();
  const tabs=node('nav',undefined,'club-community-tabs');tabs.setAttribute('aria-label','Розділи спільноти');
  const content=node('section',undefined,'panel club-community-content');
  const items=[['lounge','💬','Вітальня'],['recommendations','📚','Рекомендації'],['polls','🗳️','Голосування']];let rev=0;
  function choose(key){const version=++rev;for(const b of tabs.children)b.setAttribute('aria-current',b.dataset.channel===key?'page':'false');content.replaceChildren();const scoped=()=>active()&&version===rev;
   if(key==='polls')mountPolls(content,{db,active:scoped});
   else mountThread(content,{db,profile,scope:{channel:key},active:scoped,heading:key==='lounge'?'Книжкова вітальня':'Книжкові рекомендації',hint:key==='lounge'?'Знайомства, читацькі плани та розмови без спойлерів.':'Радь книжки для наступних читань: назва, автор і чому варто прочитати.'});
  }
  for(const [key,emoji,label] of items){const b=button(emoji+' '+label,'club-tab');b.dataset.channel=key;b.onclick=()=>choose(key);tabs.append(b);}
  root.append(tabs,content);choose('lounge');
 }
 window.RCCommunity=Object.freeze({mount,mountThread,mountPolls});
})();
