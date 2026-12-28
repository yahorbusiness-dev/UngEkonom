// Undersidor i startsidans design: mjuk scroll, sidhuvud, förloppslinje,
// rubriker som glider upp, inglidning, uppräknade siffror, CTA-bakgrund,
// mjuka frågor och svar och kopiera e-post. Inga beroenden utöver Lenis.
(() => {
  document.documentElement.classList.remove('no-js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Undersidorna (html.anim-v2, satt i sidhuvudet; inte startsidan): rubriker maskas fram, underrubriker tonar in ur
  // oskärpa, brödtext tonar in, bilder skalar mjukt och knappar tonar in lite senare (stilar i pages.css)
  const V2SEL = 'main :is(h1, h2, h3, .lead, .advisor-role, .card-role, p, li, img, .btn, .card-cta, .tlink):not(form *)';
  const V2 = document.documentElement.classList.contains('anim-v2');
  if (V2) {
    window.__ueAnim = true;
    if (reduce) document.documentElement.classList.remove('anim-v2');
    $$('main [data-reveal]').forEach(el => el.removeAttribute('data-reveal'));
    $$('main [data-stagger]').forEach(el => el.removeAttribute('data-stagger'));
    $$('main h1.split, main h2.split').forEach(el => el.classList.remove('split'));
  }

  if (!reduce && typeof window.Lenis === 'function') {
    window.lenis = new window.Lenis({ lerp: .085, wheelMultiplier: .9, autoRaf: true, anchors: { offset: -84 } });
  }

  // Formulär (demo, gymnasiedemo, intresseanmälan): knappen visar "Skickar…" med
  // en snurra, blir grön med en bock som ritas fram ("Skickat"), sedan glider
  // formuläret ihop och tackrutan kommer fram med en animerad bock och en puls.
  const SENT_CHECK = '<svg class="sent-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  window.ueFormSending = (form, on) => {
    const btn = $('[data-submit]', form);
    btn.disabled = on;
    btn.classList.toggle('is-sending', on);
  };
  // Rubriken ovanför formuläret (bara där den står direkt före, som på Engagera dig)
  // På demosidorna (texten bredvid formuläret) centreras tackrutan när texten är borta
  const sentHead = form => { const h = form.previousElementSibling; return h && h.classList.contains('sec-head') ? h : null; };
  const markSent = form => { form.parentElement.classList.add('sent'); form.closest('section')?.classList.add('sent'); };
  // Tackrutan står kvar om sidan laddas om, så länge fliken är öppen (sessionStorage)
  const sentKey = form => 'ue-sent:' + location.pathname + ':' + [...form.attributes].map(a => a.name).find(n => /^data-.*form$/.test(n));
  const remember = form => { try { sessionStorage.setItem(sentKey(form), $('[data-done-email]', form)?.textContent || ''); } catch (e) { /* ingen lagring */ } };
  $$('form [data-form-done]').forEach(done => {
    const form = done.closest('form');
    let email = null;
    try { email = sessionStorage.getItem(sentKey(form)); } catch (e) { /* ingen lagring */ }
    if (email === null) return;
    const em = $('[data-done-email]', form); if (em) em.textContent = email;
    $('[data-form-body]', form).hidden = true;
    done.hidden = false;
    const head = sentHead(form); if (head) { head.hidden = true; markSent(form); }
  });
  window.ueFormSent = async form => {
    const btn = $('[data-submit]', form), body = $('[data-form-body]', form), done = $('[data-form-done]', form);
    const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    btn.classList.remove('is-sending');
    btn.classList.add('is-sent');
    btn.disabled = true;
    btn.innerHTML = SENT_CHECK + '<span>Skickat</span>';
    await wait(1250);
    const head = sentHead(form);
    body.classList.add('is-leaving');
    if (head) head.classList.add('is-leaving');
    remember(form);
    await wait(260);
    const r0 = form.getBoundingClientRect();
    if (head) { head.hidden = true; markSent(form); }
    body.hidden = true;
    done.hidden = false;
    const r1 = form.getBoundingClientRect();
    if (!reduce && form.animate) {
      form.style.overflow = 'hidden';
      const moved = Math.abs(r1.left - r0.left) > 8;
      const kf = moved
        ? [{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }]
        : [{ height: r0.height + 'px' }, { height: r1.height + 'px' }];
      form.animate(kf, { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' })
        .finished.then(() => { form.style.overflow = ''; }, () => { form.style.overflow = ''; });
      const ic = $('.done-ic', done);
      if (ic && !ic.querySelector('.done-dot')) {
        for (let i = 0; i < 10; i++) {
          const d = document.createElement('i');
          d.className = 'done-dot';
          d.style.setProperty('--a', (i * 36 + 18) + 'deg');
          ic.appendChild(d);
        }
      }
      done.classList.add('play');
    }
    done.focus({ preventScroll: true });
    const top = form.getBoundingClientRect().top, inHero = form.closest('.page-hero.sent');
    if (inHero || top < 90) {
      const y = inHero ? 0 : scrollY + top - 110;
      if (window.lenis) window.lenis.scrollTo(y, { duration: 1 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  // Sidhuvud och förloppslinje
  const hdr = $('.hdr'), bar = $('.progress');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    hdr.classList.toggle('scrolled', y > 20);
    hdr.classList.toggle('hide', y > lastY && y > innerHeight * .9);
    lastY = y;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });

  // Rubriker ord för ord
  $$('.split').forEach(el => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.textContent = part; w.append(s); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    $$('.w > span', el).forEach((s, i) => s.style.setProperty('--i', i));
  });

  // Inglidning
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in'); io.unobserve(en.target);
    en.target.dispatchEvent(new CustomEvent('reveal'));
  }), { rootMargin: '0px 0px -10% 0px', threshold: .1 });
  $$('[data-reveal], .split').forEach(el => io.observe(el));
  if (V2 && !reduce) {
    // Rubrikerna är helt bortklippta innan de visas, och ett bortklippt element räknas aldrig som synligt.
    // Därför bevakas rubrikens förälder i stället.
    const heads = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.__heads.forEach(h => h.classList.add('in')); heads.unobserve(en.target);
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    $$(V2SEL).forEach(el => {
      if (!/^H[12]$/.test(el.tagName)) { io.observe(el); return; }
      const box = el.parentElement;
      (box.__heads = box.__heads || []).push(el);
      heads.observe(box);
    });
  }
  $$('[data-stagger]').forEach(g => [...g.children].forEach((c, i) => { c.setAttribute('data-reveal', ''); c.style.setProperty('--i', i); io.observe(c); }));

  // Kort: ljus som följer pekaren
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  // Siffror som räknas upp
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '';
    el.textContent = (reduce ? end : 0) + suf;
    io.observe(el);
    el.addEventListener('reveal', () => {
      if (reduce) return; const t0 = performance.now(), dur = 1400;
      const step = now => { const p = clamp((now - t0) / dur), e = 1 - (1 - p) ** 4; el.textContent = Math.round(end * e) + suf; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  });

  // CTA-bakgrund: mjuka ljusfläckar
  const ctaCv = $('.cta canvas');
  if (ctaCv) {
    const c = ctaCv.getContext('2d'), cta = ctaCv.parentElement; let w = 0, h = 0, on = false; const sp = [];
    const size = () => { const r = cta.getBoundingClientRect(); w = r.width; h = r.height; ctaCv.width = w * DPR; ctaCv.height = h * DPR; c.setTransform(DPR, 0, 0, DPR, 0, 0); };
    new ResizeObserver(size).observe(cta); size();
    new IntersectionObserver(([en]) => { on = en.isIntersecting; }).observe(cta);
    for (let i = 0; i < 6; i++) sp.push({ x: Math.random(), y: Math.random(), s: .3 + Math.random() * .9, r: .6 + Math.random() * 1.6, ph: Math.random() * 6.283 });
    const draw = now => {
      const t = now / 1000; c.clearRect(0, 0, w, h);
      for (const p of sp) {
        const x = (p.x + Math.sin(t * .2 * p.s + p.ph) * .06) * w, y = (p.y + Math.cos(t * .17 * p.s + p.ph) * .06) * h, r = 80 + p.s * 120;
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, p.r > 1.4 ? 'rgba(16,185,129,.22)' : 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    };
    const loop = now => { if (on && !document.hidden) draw(now); if (!reduce) requestAnimationFrame(loop); };
    reduce ? draw(0) : requestAnimationFrame(loop);
  }

  // Frågor och svar: mjuk öppning och stängning
  $$('.faq details').forEach(d => {
    const sum = $('summary', d), ans = $('.ans', d);
    sum.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (d.dataset.busy) return;
      d.dataset.busy = '1';
      const opening = !d.open;
      if (opening) d.open = true;
      const full = ans.scrollHeight;
      const anim = ans.animate(opening
        ? [{ height: '0px', opacity: 0 }, { height: full + 'px', opacity: 1 }]
        : [{ height: full + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: opening ? 520 : 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
      anim.onfinish = () => { if (!opening) d.open = false; delete d.dataset.busy; };
    });
  });
  // Öppna frågan som länken pekar på (#fraga-...)
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') t.open = true; }

  // Toast och kopiera e-post
  let toastEl = null, toastT = 0;
  const toast = msg => {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'page-toast'; toastEl.setAttribute('role', 'status'); toastEl.innerHTML = '<span class="icon" aria-hidden="true">check_circle</span><span></span>'; document.body.append(toastEl); }
    toastEl.lastChild.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  };
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const v = b.dataset.copy, lbl = $('[data-copy-label]', b), ic = $('.icon', b);
    try { await navigator.clipboard.writeText(v); } catch (e) {
      const t = document.createElement('textarea'); t.value = v; document.body.append(t); t.select();
      try { document.execCommand('copy'); } catch (e2) { /* inget urklipp */ } t.remove();
    }
    // Texten och ikonen blurras bort, byts och blurras fram igen. Knappen
    // står kvar som Kopierad tills sidan laddas om.
    const swap = async (done, text, icon) => {
      const parts = [ic, lbl].filter(Boolean);
      if (!reduce) await Promise.all(parts.map(el => el.animate([{ filter: 'blur(0)', opacity: 1, transform: 'none' }, { filter: 'blur(6px)', opacity: 0, transform: 'scale(.96)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished));
      b.classList.toggle('done', done);
      if (lbl) lbl.textContent = text; if (ic) ic.textContent = icon;
      if (!reduce) parts.forEach(el => el.animate([{ filter: 'blur(6px)', opacity: 0, transform: 'scale(1.04)' }, { filter: 'blur(0)', opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
    };
    if (!b.classList.contains('done')) swap(true, 'Kopierad', 'check');
    toast(`${v} är kopierad`);
  }));

  onScroll();
})();

// Integritetspolicy: markera avsnittet du läser i innehållslistan
(() => {
  const links = [...document.querySelectorAll('.pol-toc a')];
  if (!links.length) return;
  const secs = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const mark = () => {
    const line = innerHeight * .3;
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= line) cur = s;
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
})();
