(() => {
  'use strict';
  const marker = document.querySelector('.winter-magic[data-charm]');
  if (!marker || marker.dataset.ready) return;
  const winter = document.getElementById('view-christmas-flight');
  const home = document.getElementById('view-home');
  if (!winter && !home) return;
  if (winter && !marker.closest('#view-christmas-flight')) return;
  const designs = {
    snow: { title: 'Сніжинка', hint: 'Торкнися, щоб закружляв сніг', done: 'Нехай сніжить! ❄️', bits: [], particles: ['❄\uFE0E','✧','·'], color: '#688b7a' },
    cookie: { title: 'Імбирний пряник', hint: 'Торкнися, щоб він затанцював', done: 'Пряниковий танець! 🍪', bits: ['wm-cookie-head','wm-cookie-body','wm-cookie-arm','wm-cookie-arm','wm-cookie-leg','wm-cookie-leg'], particles: ['✦','·','•'], color: '#ae7041' },
    mistletoe: { title: 'Гілочка омели', hint: 'Торкнися, щоб ожила', done: 'Трішки різдвяного тепла ♡', bits: ['wm-mistle-stem','wm-mistle-leaf','wm-mistle-leaf l2','wm-mistle-leaf l3','wm-mistle-leaf l4','wm-mistle-berry','wm-mistle-ribbon'], particles: ['♡','✧','·'], color: '#964b55' },
    gift: { title: 'Різдвяний подарунок', hint: 'Торкнися, щоб підняти кришку', done: 'Святкові іскри для тебе! ✨', bits: ['wm-gift-box','wm-gift-lid','wm-gift-bow'], particles: ['✦','✧','·'], color: '#a67c37' },
    bell: { title: 'Святковий дзвіночок', hint: 'Торкнися, щоб розгойдати', done: 'Різдвяні нотки ♫', bits: ['wm-bell-loop','wm-bell-body','wm-bell-clapper','wm-bell-bottom'], particles: ['♫','♪','✧'], color: '#947238' },
    candle: { title: 'Різдвяна свічка', hint: 'Торкнися, щоб яскравіше засвітилась', done: 'Затишку й тепла 🔥', bits: ['wm-candle-plate','wm-candle-wax','wm-candle-wick','wm-candle-flame'], particles: ['✧','·','✦'], color: '#bc8234' },
    ornament: { title: 'Ялинкова прикраса', hint: 'Торкнися, щоб вона засяяла', done: 'Різдво стає ближчим ✨', bits: ['wm-ornament-string','wm-ornament-cap','wm-ornament-ball'], particles: ['✧','✦','·'], color: '#ae7740' },
    star: { title: 'Різдвяна зірка', hint: 'Торкнися, щоб вона засяяла', done: 'За яскраві книжкові пригоди! ✦', bits: ['wm-star-shape'], particles: ['✦','✧','·'], color: '#9e7736' },
    cane: { title: 'Різдвяний льодяник', done: 'Солодкого Різдва!', bits: ['wm-cane-hook','wm-cane-stem'], particles: ['✦','·','♡'], color: '#a84945' },
    tree: { title: 'Різдвяна ялинка', done: 'Святкові вогники!', bits: ['wm-tree-trunk','wm-tree-tier','wm-tree-tier t2','wm-tree-tier t3','wm-tree-lights','wm-tree-star'], particles: ['✦','✧','·'], color: '#a98443' },
    stocking: { title: 'Різдвяна панчішка', done: 'Святковий сюрприз!', bits: ['wm-stocking-toe','wm-stocking-body','wm-stocking-top'], particles: ['✧','♡','·'], color: '#a84945' }
  };
  // Six independently drifting holiday objects per page, plus clickable snowflakes.
  const mixes = {
    ticket:['snow','star','gift','tree','bell','ornament'],
    route:['star','snow','cane','gift','tree','bell'],
    discover:['gift','star','stocking','tree','ornament','snow'],
    book:['cookie','candle','mistletoe','cane','star','ornament'],
    map:['snow','star','bell','tree','gift','cane'],
    characters:['mistletoe','cookie','star','candle','gift','ornament'],
    memories:['ornament','mistletoe','gift','stocking','star','snow'],
    capsule:['candle','gift','star','mistletoe','stocking','tree'],
    emotions:['cookie','mistletoe','cane','star','candle','snow'],
    music:['bell','star','ornament','tree','cane','snow'],
    album:['ornament','gift','candle','star','stocking','mistletoe'],
    stage:['candle','cookie','star','mistletoe','cane','snow'],
    community:['bell','cookie','gift','tree','cane','stocking'],
    home:['tree','ornament','star','gift','bell','snow'],
    seasons:['star','cane','tree','gift','ornament','snow'],
    profile:['cookie','candle','stocking','mistletoe','gift','star']
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const getPage = () => {
    const name = document.body.dataset.seasonPage || (location.hash.slice(1).split(/[?&]/)[0] || 'home');
    return Object.hasOwn(mixes,name) ? name : 'home';
  };
  const el = (tag,cls,value) => {
    const node=document.createElement(tag);
    node.className=cls;
    if (value) node.textContent=value;
    return node;
  };
  const set=(node,name,value)=>node.style.setProperty(name,String(value));
  const scene=el('div','wm-scene');
  const ambient=el('div','wm-ambient');
  const bursts=el('div','wm-bursts');
  const status=el('span','wm-screen-reader');
  ambient.setAttribute('aria-hidden','true');
  bursts.setAttribute('aria-hidden','true');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  scene.hidden=true;
  scene.append(ambient,bursts);
  document.body.append(scene,status);
  marker.dataset.ready='true';

  let enabled = !reduced.matches;
  try {
    const pref=sessionStorage.getItem('rc-winter-motion-v2');
    if (pref !== null) enabled=pref==='on';
  } catch {}
  const toggle=el('button','wm-pause-toggle');
  toggle.type='button';
  const footer=document.getElementById('site-footer');
  if (footer) footer.append(toggle);
  function updateToggle() {
    toggle.textContent=enabled?'Вимкнути святкові анімації':'Увімкнути святкові анімації';
  }
  updateToggle();

  let flyers=[], active=null, burstTimer, scrollTimer, currentPage;
  function clearEffect() {
    clearTimeout(burstTimer);
    if(active)active.classList.remove('is-active');
    active=null;
    bursts.replaceChildren();
  }
  function activate(button,kind) {
    if(scene.hidden || button.classList.contains('wm-blocked'))return;
    const design=designs[kind];
    clearEffect();
    active=button;
    // Force only this local element to restart on a repeated tap.
    void button.offsetWidth;
    button.classList.add('is-active');
    status.textContent=design.done;
    if (!reduced.matches) {
      const r=button.getBoundingClientRect(), bounds=scene.getBoundingClientRect();
      const cx=(r.left+r.width/2-bounds.left)/Math.max(bounds.width,1)*100;
      const cy=(r.top+r.height/2-bounds.top)/Math.max(bounds.height,1)*100;
      const snow=kind==='snow';
      const count=snow?26:18;
      for(let i=0;i<count;i++) {
        const part=el('span','wm-particle'+(snow?' wm-shower':''),design.particles[i%design.particles.length]);
        const angle=i/count*Math.PI*2;
        const reach=.22+(i%5)*.055;
        set(part,'--x',(snow?((i*37)%98):cx)+'%');
        set(part,'--y',cy+'%');
        set(part,'--dx',(snow?((i%2?1:-1)*(12+i%4*18)):Math.cos(angle)*reach*bounds.width)+'px');
        set(part,'--dy',Math.sin(angle)*reach*bounds.height+'px');
        set(part,'--size',(11+i%4*3)+'px');
        set(part,'--delay',(i*.025)+'s');
        set(part,'--rot',(i*47)+'deg');
        set(part,'--tone',design.color);
        bursts.append(part);
      }
    }
    burstTimer=setTimeout(clearEffect,kind==='snow'?3300:2300);
  }
  const paths=[
    [.03,.18,.78,.25,.91,.71,.12,.67],
    [.83,.12,.11,.39,.22,.76,.89,.59],
    [.12,.64,.65,.15,.93,.40,.46,.80],
    [.92,.46,.19,.16,.04,.67,.61,.81],
    [.37,.09,.89,.36,.70,.81,.03,.40],
    [.07,.80,.83,.71,.72,.11,.14,.36],
    [.48,.28,.06,.52,.74,.75,.92,.18]
  ];
  function fillScene(page) {
    clearEffect();
    flyers.forEach(node=>node.remove());
    flyers=[];
    ambient.replaceChildren();
    currentPage=page;
    const wide=window.innerWidth>=720;
    const snowCount=wide?36:26;
    for(let i=0;i<snowCount;i++){
      const flake=el('span','wm-flake',i%7===0?'✧':i%3===0?'❄\uFE0E':'•');
      const duration=12+i%7*2.5;
      set(flake,'--x',((i*37+13)%100)+'%');
      set(flake,'--size',(i%3===0?9+i%4:5+i%4*2)+'px');
      set(flake,'--duration',duration+'s');
      set(flake,'--delay',(-duration*(i/snowCount))+'s');
      set(flake,'--drift',((i%2?1:-1)*(15+i%4*9))+'px');
      set(flake,'--alpha',.35+i%4*.09);
      ambient.append(flake);
    }
    const kinds=[...mixes[page],'snow','snow','snow','snow'];
    if(wide) kinds.push('tree','snow');
    const shift=Object.keys(mixes).indexOf(page);
    kinds.forEach((kind,i)=>{
      const design=designs[kind], button=el('button','wm-flyer');
      button.type='button';
      button.dataset.charm=kind;
      button.setAttribute('aria-label',design.title+'. Натисни для святкового ефекту');
      const art=el('span','wm-flyer-art');
      art.setAttribute('aria-hidden','true');
      const figure=el('span','winter-magic-figure');
      design.bits.forEach(bit=>figure.append(el('i',bit)));
      art.append(figure);
      button.append(art);
      const path=paths[(i+shift)%paths.length];
      const snow=kind==='snow';
      // Seeded starting lanes and differing speeds spread objects over the whole viewport.
      const duration=snow?16+(i%5)*3:32+(i%5)*5;
      const snowLane=((i*17+shift*11)%84)/100+.06;
      const safe=(n)=>Math.max(.025,Math.min(.95,n));
      for(let j=0;j<4;j++){
        set(button,'--x'+j,snow?safe(snowLane+((j%2)? .17:-.09)):path[j*2]);
        set(button,'--y'+j,snow?.10+((i*19)%75)/100:path[j*2+1]);
      }
      set(button,'--duration',duration+'s');
      set(button,'--delay',(-duration*((i*.187+shift*.061)%1))+'s');
      button.addEventListener('click',()=>activate(button,kind));
      flyers.push(button);
      scene.append(button);
    });
  }

  const overlap=(a,b,pad=0)=>a.right>b.left-pad&&a.left<b.right+pad&&a.bottom>b.top-pad&&a.top<b.bottom+pad;
  const protectedSelector='a[href],button,input,textarea,select,summary,label,[role="button"],[role="link"],[contenteditable="true"],iframe,[onclick],[data-action],.season-menu,.club-nav,#story-coordinates,.atlas-map,.postcard-viewer';
  const textSelector='p,h1,h2,h3,h4,li,blockquote,dt,dd';
  function protectControls() {
    if(scene.hidden)return;
    const maxW=window.innerWidth,maxH=window.innerHeight;
    const visible=r=>r.width>0&&r.height>0&&r.bottom>0&&r.top<maxH&&r.right>0&&r.left<maxW;
    const protect=[...document.querySelectorAll(protectedSelector)]
      .filter(node=>!scene.contains(node))
      .map(node=>node.getBoundingClientRect()).filter(visible);
    const writing=[...document.querySelectorAll(textSelector)]
      .filter(node=>!scene.contains(node))
      .map(node=>node.getBoundingClientRect()).filter(visible);
    for(const button of flyers){
      const rect=button.getBoundingClientRect();
      const focused=document.activeElement===button&&button.matches(':focus-visible');
      const blocked=!focused && protect.some(p=>overlap(rect,p,20));
      // Moving targets never cover ordinary links, form fields or the map.
      button.classList.toggle('wm-blocked',blocked);
      button.tabIndex=blocked?-1:0;
      button.classList.toggle('wm-muted',!focused&&writing.some(p=>overlap(rect,p)));
    }
  }
  function sync() {
    const splash=document.getElementById('splash');
    const modal=document.querySelector('.postcard-viewer:not([hidden])');
    const visible=enabled&&!document.hidden&&(!winter||!winter.hidden)&&(!splash||splash.hidden)&&!modal;
    if(!visible){
      if(!scene.hidden)clearEffect();
      scene.hidden=true;
      return;
    }
    const page=getPage();
    if(currentPage!==page)fillScene(page);
    scene.hidden=false;
    protectControls();
  }
  // Pointer input is delegated from the document; the scene itself never
  // intercepts a touch. Native keyboard clicks on each ornament still work.
  document.addEventListener('click', event=>{
    if(scene.hidden||scene.classList.contains('wm-scrolling')||event.detail===0||
       event.target?.closest?.(protectedSelector)||
       !Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return;
    const hit=[...flyers].reverse().find(button=>{
      if(button.classList.contains('wm-blocked'))return false;
      const r=button.getBoundingClientRect();
      return event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom;
    });
    if(hit)activate(hit,hit.dataset.charm);
  },true);
  toggle.addEventListener('click',()=>{
    enabled=!enabled;
    try{sessionStorage.setItem('rc-winter-motion-v2',enabled?'on':'off')}catch{}
    updateToggle();
    sync();
  });
  const observer=new MutationObserver(sync);
  if(winter)observer.observe(winter,{attributes:true,attributeFilter:['hidden']});
  const splash=document.getElementById('splash');
  if(splash)observer.observe(splash,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('hashchange',sync);
  window.addEventListener('resize',sync,{passive:true});
  window.addEventListener('scroll',()=>{
    if(scene.hidden)return;
    scene.classList.add('wm-scrolling');
    clearTimeout(scrollTimer);
    scrollTimer=setTimeout(()=>{
      protectControls();
      scene.classList.remove('wm-scrolling');
    },170);
  },{passive:true});
  // Reconcile moving hit targets with up-to-date content rectangles.
  // Only computes geometry when visible; no network or persistent progress writes.
  setInterval(sync,200);
  sync();
})();
