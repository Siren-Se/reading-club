(() => {
  'use strict';
  const charm = document.querySelector('.winter-magic[data-charm]');
  if (!charm || charm.dataset.ready || !charm.closest('#view-christmas-flight')) return;
  const designs = {
    snow: { title: 'Сніжинка', hint: 'Торкнися, щоб закружляв сніг', done: 'Нехай сніжить! ❄️', bits: [], particles: ['❄','✧','·'], color: '#688b7a' },
    cookie: { title: 'Імбирний пряник', hint: 'Торкнися, щоб він затанцював', done: 'Пряниковий танець! 🍪', bits: ['wm-cookie-head','wm-cookie-body','wm-cookie-arm','wm-cookie-arm','wm-cookie-leg','wm-cookie-leg'], particles: ['✦','·','•'], color: '#ae7041' },
    mistletoe: { title: 'Гілочка омели', hint: 'Торкнися, щоб ожила', done: 'Трішки різдвяного тепла ♡', bits: ['wm-mistle-stem','wm-mistle-leaf','wm-mistle-leaf l2','wm-mistle-leaf l3','wm-mistle-leaf l4','wm-mistle-berry','wm-mistle-ribbon'], particles: ['♡','✧','·'], color: '#964b55' },
    gift: { title: 'Різдвяний подарунок', hint: 'Торкнися, щоб підняти кришку', done: 'Святкові іскри для тебе! ✨', bits: ['wm-gift-box','wm-gift-lid','wm-gift-bow'], particles: ['✦','✧','·'], color: '#a67c37' },
    bell: { title: 'Святковий дзвіночок', hint: 'Торкнися, щоб розгойдати', done: 'Різдвяні нотки ♫', bits: ['wm-bell-loop','wm-bell-body','wm-bell-clapper','wm-bell-bottom'], particles: ['♫','♪','✧'], color: '#947238' },
    candle: { title: 'Різдвяна свічка', hint: 'Торкнися, щоб яскравіше засвітилась', done: 'Затишку й тепла 🔥', bits: ['wm-candle-plate','wm-candle-wax','wm-candle-wick','wm-candle-flame'], particles: ['✧','·','✦'], color: '#bc8234' },
    ornament: { title: 'Ялинкова прикраса', hint: 'Торкнися, щоб вона засяяла', done: 'Різдво стає ближчим ✨', bits: ['wm-ornament-string','wm-ornament-cap','wm-ornament-ball'], particles: ['✧','✦','·'], color: '#ae7740' },
    star: { title: 'Різдвяна зірка', hint: 'Торкнися, щоб вона засяяла', done: 'За яскраві книжкові пригоди! ✦', bits: ['wm-star-shape'], particles: ['✦','✧','·'], color: '#9e7736' }
  };
  const kind = charm.dataset.charm;
  const design = designs[kind];
  if (!design) return;
  function element(tag, className, value) {
    const node = document.createElement(tag);
    node.className = className;
    if (value) node.textContent = value;
    return node;
  }
  const button = element('button','winter-magic-button');
  button.type = 'button';
  button.setAttribute('aria-label', design.title + '. ' + design.hint);
  const art = element('span','winter-magic-art');
  art.setAttribute('aria-hidden','true');
  const figure = element('span','winter-magic-figure');
  design.bits.forEach(bit => figure.append(element('i',bit)));
  art.append(figure);
  const copy = element('span','winter-magic-copy');
  const title = element('span','winter-magic-title',design.title);
  const status = element('span','winter-magic-status',design.hint);
  status.setAttribute('aria-live','polite');
  status.setAttribute('aria-atomic','true');
  copy.append(title,status);
  const sparkle = element('span','winter-magic-spark','✧');
  sparkle.setAttribute('aria-hidden','true');
  const ambient = element('span','wm-particles wm-ambient');
  ambient.setAttribute('aria-hidden','true');
  const bursts = element('span','wm-particles wm-bursts');
  bursts.setAttribute('aria-hidden','true');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (kind === 'snow') {
    for (let i=0;i<7;i++) {
      const flake = element('span','wm-flake',i%3===0?'❄':'·');
      flake.style.setProperty('--x',(8+i*13)+'%');
      flake.style.setProperty('--size',(9+i%3*4)+'px');
      flake.style.setProperty('--delay',(-i*.81)+'s');
      ambient.append(flake);
    }
  }
  button.append(ambient,bursts,art,copy,sparkle);
  charm.append(button);
  charm.dataset.ready = 'true';
  charm.hidden = false;
  let timer;
  function clearEffect() {
    clearTimeout(timer);
    charm.classList.remove('is-active');
    bursts.replaceChildren();
  }
  button.addEventListener('click', () => {
    clearEffect();
    status.textContent = design.done;
    if (reducedMotion.matches) return;
    void figure.offsetWidth;
    charm.classList.add('is-active');
    const count = kind === 'snow' ? 14 : 9;
    for (let i=0;i<count;i++) {
      const part = element('span','wm-particle',design.particles[i%design.particles.length]);
      part.style.setProperty('--x',(i%2===0?11+i*2:62+i*2)+'%');
      part.style.setProperty('--y',(18+i%4*15)+'%');
      part.style.setProperty('--size',(11+i%3*4)+'px');
      part.style.setProperty('--dx',((i%2===0?-1:1)*(12+i*3))+'px');
      part.style.setProperty('--dy',(i%3===0?34:-28-i%3*9)+'px');
      part.style.setProperty('--delay',(i*.025)+'s');
      part.style.setProperty('--rot',(i*27)+'deg');
      part.style.setProperty('--tone',design.color);
      bursts.append(part);
    }
    timer = setTimeout(clearEffect,1800);
  });
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) clearEffect();
  });
})();
