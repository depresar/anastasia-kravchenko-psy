/* Анастасия Кравченко — скрипты сайта (без библиотек) */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TG = 'https://t.me/anasteysha_kravchenko';

  /* ---------- прелоадер: ~3 секунды при каждом заходе ---------- */
  const pre = $('#pre');
  const PRE_MS = reduce ? 300 : 3000;
  const started = performance.now();
  const finishPreloader = () => {
    const wait = Math.max(0, PRE_MS - (performance.now() - started));
    setTimeout(() => {
      pre.classList.add('is-done');
      body.classList.remove('is-loading');
      body.classList.add('is-ready');
      revealCheck();
      setTimeout(() => pre.remove(), 900);
    }, wait);
  };
  if (document.readyState === 'complete') finishPreloader();
  else addEventListener('load', finishPreloader, { once: true });
  // страховка, если какой-то ресурс грузится слишком долго
  setTimeout(() => { if (body.classList.contains('is-loading')) finishPreloader(); }, 6000);

  /* ---------- год в подвале ---------- */
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- шапка, прогресс, кнопка наверх ---------- */
  const header = $('#header');
  const bar = $('#progressBar');
  const toTop = $('#toTop');
  const hero = $('.hero');
  let lastY = scrollY;
  const onScroll = () => {
    const sy = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, sy / max) : 0;
    bar.style.transform = `scaleX(${p})`;
    toTop.style.setProperty('--p', 1 - p);
    toTop.classList.toggle('is-on', sy > innerHeight * 0.8);
    const heroEnd = hero.offsetHeight - 80;
    header.classList.toggle('is-solid', sy > heroEnd);
    if (!body.classList.contains('menu-open')) {
      header.classList.toggle('is-hidden', sy > lastY && sy > heroEnd + 200);
    }
    lastY = sy;
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  /* ---------- плавный скролл (компьютер: колесо и тачпад; на телефоне — родной скролл) ---------- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const inEditor = location.protocol === 'about:'; // сайт открыт внутри редактора /admin/
  const lenis = (window.Lenis && fine && !reduce && !inEditor)
    ? new Lenis({ lerp: 0.14, wheelMultiplier: 1, smoothWheel: true, prevent: n => !!(n.closest && n.closest('.modal__box, .pop, .mmenu')) })
    : null;
  if (lenis) {
    const tick = t => { lenis.raf(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    // пока открыт прелоадер, меню или модалка — страница стоит на месте
    const sync = () => (body.classList.contains('is-loading') || body.classList.contains('is-locked')) ? lenis.stop() : lenis.start();
    new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
    sync();
    // ссылки на разделы (#about и т.п.) — тем же плавным движением
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      setTimeout(() => lenis.scrollTo(el, { duration: 1.1, force: true }), 0);
      history.replaceState(null, '', id);
    });
  }
  const scrollToTop = () => lenis ? lenis.scrollTo(0, { duration: 1.2, force: true }) : scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  toTop.addEventListener('click', scrollToTop);

  /* активный пункт меню */
  const navLinks = $$('.header__nav a');
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['about', 'formats', 'reviews', 'education', 'contacts'].forEach(id => { const el = document.getElementById(id); if (el) secObs.observe(el); });

  /* ---------- мобильное меню ---------- */
  const burger = $('#burger'), mmenu = $('#mobileMenu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    body.classList.toggle('menu-open', open);
    body.classList.toggle('is-locked', open);
    if (open) { mmenu.hidden = false; requestAnimationFrame(() => mmenu.classList.add('is-open')); }
    else { mmenu.classList.remove('is-open'); setTimeout(() => { if (!body.classList.contains('menu-open')) mmenu.hidden = true; }, 350); }
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  $$('a', mmenu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- появление блоков ---------- */
  const revEls = $$('.reveal');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  function revealCheck() { revEls.forEach(el => io.observe(el)); }

  /* ---------- принципы: плавная анимация по скроллу ---------- */
  const principles = $('#principles');
  const orbit = $('#orbit');
  const photo = $('#orbitPhoto');
  const items = $$('#orbitItems li');
  let cur = 0, target = 0, raf = 0;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const readTarget = () => {
    const r = principles.getBoundingClientRect();
    const total = principles.offsetHeight - innerHeight;
    target = clamp(-r.top / (total || 1));
  };
  const paint = p => {
    // 0..0.25 — фото вырастает и поворачивается; 0.1..0.85 — рисуется кольцо и появляются пункты
    const a = ease(clamp(p / 0.3));
    photo.style.setProperty('--ps', (0.72 + 0.28 * a).toFixed(4));
    photo.style.setProperty('--pr', ((1 - a) * -14).toFixed(2) + 'deg');
    photo.style.setProperty('--pi', (1.22 - 0.22 * a).toFixed(4));
    const ring = ease(clamp((p - 0.08) / 0.72));
    orbit.style.setProperty('--ring', (1 - ring).toFixed(4));
    const ks = items.map((li, i) => ease(clamp((p - (0.1 + i * 0.13)) / 0.1)));
    items.forEach((li, i) => {
      const k = ks[i];
      li.style.setProperty('--s', k.toFixed(3));
      li.style.setProperty('--o', k.toFixed(3));
      // для мобильной версии: виден только текущий пункт (плавная смена)
      const m = clamp(k * 2 - 1) * (i < items.length - 1 ? clamp(1 - ks[i + 1] * 2) : 1);
      li.style.setProperty('--m', m.toFixed(3));
    });
  };
  const loop = () => {
    cur += (target - cur) * (lenis ? 0.22 : 0.12);
    if (Math.abs(target - cur) < 0.0005) cur = target;
    paint(cur);
    raf = cur !== target ? requestAnimationFrame(loop) : 0;
  };
  const onOrbitScroll = () => {
    readTarget();
    if (reduce) { paint(1); return; }
    if (!raf) raf = requestAnimationFrame(loop);
  };
  addEventListener('scroll', onOrbitScroll, { passive: true });
  addEventListener('resize', onOrbitScroll);
  onOrbitScroll();

  /* ---------- параллакс текстуры ---------- */
  const tex = $('#texture'), reqSec = $('#requests');
  if (tex && !reduce) {
    const par = () => {
      const r = reqSec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      tex.style.setProperty('--ty', (k * -60).toFixed(1) + 'px');
    };
    addEventListener('scroll', par, { passive: true }); par();
  }

  /* ---------- модалка ---------- */
  const modal = $('#modal'), modalBody = $('#modalBody');
  let lastFocus = null;
  const openModal = (htmlStr, cls = '') => {
    hidePop();
    lastFocus = document.activeElement;
    modalBody.innerHTML = htmlStr;
    modal.className = 'modal ' + cls;
    modal.hidden = false;
    body.classList.add('is-locked');
    requestAnimationFrame(() => { modal.classList.add('is-open'); $('.modal__close', modal).focus({ preventScroll: true }); });
  };
  const closeModal = () => {
    modal.classList.remove('is-open');
    body.classList.remove('is-locked');
    setTimeout(() => { modal.hidden = true; modalBody.innerHTML = ''; }, 350);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!modal.hidden) closeModal(); hidePop(); if (body.classList.contains('menu-open')) setMenu(false); } });

  /* запись на услугу */
  const fmt = n => Number(n).toLocaleString('ru-RU') + ' ₽';
  // оплата через Продамус: ссылка собирается из названия и цены услуги
  const PAY = 'https://anastasiyakravchenko.payform.ru/';
  const payUrl = (name, price) => PAY + '?' + new URLSearchParams({
    'products[0][name]': name, 'products[0][price]': String(price), 'products[0][quantity]': '1', do: 'pay',
  }).toString();
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]');
    if (!b) return;
    e.preventDefault();
    const name = b.dataset.book, price = b.dataset.price;
    const msg = `Здравствуйте, Анастасия! Хочу записаться: «${name}»${price ? ` (${fmt(price)})` : ''}.`;
    openModal(`
      <span class="modal__tag">Запись</span>
      <h3 id="modalTitle">${name}</h3>
      ${price ? `<div class="book__price">${fmt(price)}</div>` : ''}
      <ol class="book__steps">
        <li>Нажмите «Написать в Telegram» — текст заявки скопируется автоматически, просто вставьте его в сообщение.</li>
        <li>Я отвечу, расскажу детали и предложу удобное время.</li>
        <li>Оплатить можно сразу онлайн или после согласования — по договору оферты.</li>
      </ol>
      ${price ? `<div class="book__pay">
        <a class="btn btn--plum btn--wide" href="${payUrl(name, price)}" target="_blank" rel="noopener">Оплатить онлайн · ${fmt(price)}</a>
        <p>Безопасная оплата картой или СБП через Продамус. Нажимая «Оплатить», вы принимаете условия <a href="docs/offer.html" target="_blank">договора оферты</a>.</p>
      </div>` : ''}
      <div class="modal__actions">
        <a class="btn btn--blue" href="${TG}" target="_blank" rel="noopener" data-copy="${msg.replace(/"/g, '&quot;')}">Написать в Telegram</a>
        <button class="btn btn--ghost" data-copy="${msg.replace(/"/g, '&quot;')}" data-copy-only>Скопировать текст</button>
      </div>
      <div class="copied" aria-live="polite"></div>
      <div class="book__alt">
        <a href="tel:+79785689007">+7 (978) 568-90-07</a>
        <a href="mailto:gorelik.a99@mail.ru?subject=${encodeURIComponent('Запись: ' + name)}&body=${encodeURIComponent(msg)}">gorelik.a99@mail.ru</a>
      </div>`);
  });
  document.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]');
    if (!c) return;
    try { await navigator.clipboard.writeText(c.dataset.copy); const out = $('.copied', modal); if (out) out.textContent = 'Текст заявки скопирован ✓'; } catch (_) {}
    if (c.hasAttribute('data-copy-only')) e.preventDefault();
  });

  /* ---------- «подробнее»: только по нажатию ----------
     компьютер — карточка рядом с кнопкой (i), телефон — модальное окно */
  const pop = document.createElement('div');
  pop.className = 'pop'; pop.setAttribute('role', 'dialog');
  document.body.appendChild(pop);
  let popFor = null;
  const desk = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  const tpl = id => { const t = document.getElementById('info-' + id); return t ? t.innerHTML : ''; };
  function showPop(btn) {
    popFor && popFor.setAttribute('aria-expanded', 'false');
    popFor = btn; btn.setAttribute('aria-expanded', 'true');
    pop.innerHTML = tpl(btn.dataset.info);
    pop.style.left = '0px'; pop.style.top = '0px';
    const r = btn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, gap = 12;
    let left = r.left + r.width / 2 - pw / 2;
    left = Math.max(16, Math.min(left, innerWidth - pw - 16));
    let top = r.bottom + gap;
    if (top + ph > innerHeight - 16) top = Math.max(16, r.top - ph - gap);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    pop.classList.add('is-on');
  }
  function hidePop() {
    pop.classList.remove('is-on');
    popFor && popFor.setAttribute('aria-expanded', 'false');
    popFor = null;
  }
  $$('.info-btn').forEach(btn => btn.setAttribute('aria-expanded', 'false'));
  addEventListener('scroll', () => popFor && hidePop(), { passive: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-info]');
    if (!b) { if (popFor && !e.target.closest('.pop')) hidePop(); return; }
    e.preventDefault();
    if (b.classList.contains('info-btn') && desk.matches) {
      if (popFor === b) hidePop(); else showPop(b);
      return;
    }
    const row = b.closest('.svc, .mini');
    const book = row && row.querySelector('[data-book]');
    const extra = book ? `<div class="modal__actions"><a href="#" class="btn btn--plum" data-book="${book.dataset.book.replace(/"/g, '&quot;')}" data-price="${book.dataset.price}">Записаться</a></div>` : '';
    openModal(tpl(b.dataset.info).replace('<h3>', '<h3 id="modalTitle">') + extra);
  });

  /* ---------- отзывы: слайдер ---------- */
  const track = $('#revTrack'), viewport = $('#revViewport'), dotsWrap = $('#revDots');
  const slides = $$('.review', track);
  let idx = 0;
  const perView = () => innerWidth <= 767 ? 1 : 2;
  const maxIdx = () => Math.max(0, slides.length - perView());
  const renderDots = () => {
    dotsWrap.innerHTML = '';
    for (let i = 0; i <= maxIdx(); i++) {
      const d = document.createElement('button');
      d.setAttribute('aria-label', 'Отзыв ' + (i + 1));
      d.addEventListener('click', () => go(i));
      dotsWrap.appendChild(d);
    }
    dotsWrap.hidden = maxIdx() === 0;
  };
  const go = i => {
    idx = Math.max(0, Math.min(i, maxIdx()));
    const step = slides[0].offsetWidth + parseFloat(getComputedStyle(track).gap);
    track.style.transform = `translateX(${-idx * step}px)`;
    $$('button', dotsWrap).forEach((d, k) => d.classList.toggle('is-active', k === idx));
    $('#revPrev').disabled = idx === 0;
    $('#revNext').disabled = idx === maxIdx();
  };
  $('#revPrev').addEventListener('click', () => go(idx - 1));
  $('#revNext').addEventListener('click', () => go(idx + 1));
  // свайп
  let sx = 0, sy0 = 0, drag = false;
  viewport.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy0 = e.touches[0].clientY; drag = true; }, { passive: true });
  viewport.addEventListener('touchend', e => {
    if (!drag) return; drag = false;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
  });
  // «читать полностью»
  const clampReviews = () => slides.forEach(s => {
    const t = $('.review__text', s), more = $('.review__more', s);
    if (s.classList.contains('is-open')) return;
    const over = t.scrollHeight > t.clientHeight + 4;
    t.classList.toggle('is-clamped', over);
    more.hidden = !over;
  });
  slides.forEach(s => $('.review__more', s).addEventListener('click', e => {
    const open = s.classList.toggle('is-open');
    e.currentTarget.textContent = open ? 'Свернуть' : 'Читать полностью';
    $('.review__text', s).classList.toggle('is-clamped', !open);
  }));
  const relayout = () => { renderDots(); go(idx); clampReviews(); };
  addEventListener('resize', relayout);
  relayout();
  document.fonts && document.fonts.ready.then(relayout);

  /* ---------- дипломы ---------- */
  const edu = $('#eduTrack');
  const eduStep = () => (edu.firstElementChild ? edu.firstElementChild.offsetWidth + 20 : 300);
  $('#eduPrev').addEventListener('click', () => edu.scrollBy({ left: -eduStep(), behavior: 'smooth' }));
  $('#eduNext').addEventListener('click', () => edu.scrollBy({ left: eduStep(), behavior: 'smooth' }));
  const eduBtns = () => {
    $('#eduPrev').disabled = edu.scrollLeft < 5;
    $('#eduNext').disabled = edu.scrollLeft > edu.scrollWidth - edu.clientWidth - 5;
  };
  edu.addEventListener('scroll', eduBtns, { passive: true }); eduBtns();
  edu.addEventListener('click', e => {
    const b = e.target.closest('[data-diploma]');
    if (!b) return;
    openModal(`<figure style="margin:0"><img src="${b.dataset.diploma}" alt="${b.dataset.caption}"><figcaption id="modalTitle">${b.dataset.caption}</figcaption></figure>`, 'modal--img');
  });

  /* ---------- cookie ---------- */
  const cookie = $('#cookie');
  let seen = false;
  try { seen = localStorage.getItem('ak-cookie') === '1'; } catch (_) {}
  if (!seen) {
    setTimeout(() => { cookie.hidden = false; requestAnimationFrame(() => cookie.classList.add('is-on')); }, PRE_MS + 1500);
    $('#cookieOk').addEventListener('click', () => {
      try { localStorage.setItem('ak-cookie', '1'); } catch (_) {}
      cookie.classList.remove('is-on'); setTimeout(() => cookie.hidden = true, 500);
    });
  }
})();
