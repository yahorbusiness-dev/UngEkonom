// Gemensamt skript för de tre landningssidorna. Temat läses från <body data-theme>.
(() => {
  const theme = document.body.dataset.theme;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  document.documentElement.classList.remove('no-js');

  // UE-märket (spårat från originalet), viewBox 170 280 690 460
  const VB = { x: 170, y: 280, w: 690, h: 460 };
  const U = 'M187,297H320V545A62,64 0 0 0 444,545V462A158,165 0 0 1 602,297H838L773,408H622A67,67 0 0 0 555,475V545A184,176 0 0 1 187,545Z';
  const E = 'M458,720A207,207 0 0 0 578,545V523A65,65 0 0 1 643,458H815L752,560H632A25,25 0 0 0 632,610H837L772,720Z';
  const maskCtx = document.createElement('canvas').getContext('2d');
  const PU = new Path2D(U), PE = new Path2D(E);
  const inLogo = (x, y) => maskCtx.isPointInPath(PU, x, y) || maskCtx.isPointInPath(PE, x, y);

  // ---------- Mjuk scroll ----------
  let lenis = null;
  if (!reduce && typeof window.Lenis === 'function') {
    lenis = window.lenis = new window.Lenis({ lerp: .085, wheelMultiplier: .9, autoRaf: true, anchors: { offset: -84 } });
  }

  // ---------- Sidhuvud och förloppslinje ----------
  const hdr = $('.hdr'), bar = $('.progress');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    hdr.classList.toggle('scrolled', y > 20);
    hdr.classList.toggle('hide', y > lastY && y > innerHeight * .9);
    lastY = y;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    heroParallax(y);
  };
  addEventListener('scroll', onScroll, { passive: true });

  // ---------- Rubriker som glider upp ord för ord ----------
  $$('.split').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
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
    };
    walk(el);
    $$('.w > span', el).forEach((s, i) => s.style.setProperty('--i', i));
  });

  // ---------- Visa element när de kommer in i bild ----------
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in'); io.unobserve(en.target);
    en.target.dispatchEvent(new CustomEvent('reveal'));
  }), { rootMargin: '0px 0px -12% 0px', threshold: .12 });
  $$('[data-reveal], .split').forEach(el => io.observe(el));
  $$('[data-stagger]').forEach(g => [...g.children].forEach((c, i) => { c.setAttribute('data-reveal', ''); c.style.setProperty('--i', i); io.observe(c); }));

  // ---------- Hero ----------
  const hero = $('.hero'), heroCv = $('.hero-bg'), slot = $('.logo-slot'), visual = $('.hero-visual');
  const hctx = heroCv.getContext('2d');
  const ptr = { x: -1e4, y: -1e4, inside: false, down: 0 };
  let hw = 0, hh = 0, heroVisible = true;
  function heroParallax(y) {
    if (reduce || !visual) return;
    const p = clamp(y / (hero.offsetHeight || 1));
    visual.style.transform = `translate3d(0,${p * 90}px,0) scale(${1 - p * .12})`;
    visual.style.opacity = 1 - p * .9;
  }
  const box = () => { // logons ruta i heroens koordinater
    const r = hero.getBoundingClientRect(), s = slot.getBoundingClientRect();
    return { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height };
  };
  const sizeHero = () => {
    const r = hero.getBoundingClientRect(); hw = r.width; hh = r.height;
    heroCv.width = hw * DPR; heroCv.height = hh * DPR; hctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    renderer.resize && renderer.resize();
  };
  const heroPos = e => { const r = hero.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.inside = true; };
  hero.addEventListener('pointermove', heroPos);
  hero.addEventListener('pointerleave', () => { ptr.inside = false; ptr.x = ptr.y = -1e4; });
  slot.addEventListener('pointerdown', e => { heroPos(e); renderer.burst && renderer.burst(ptr.x, ptr.y); });
  slot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const b = box(); renderer.burst && renderer.burst(b.x + b.w / 2, b.y + b.h / 2); } });

  const EMBER_PAL = {
    op: 'lighter', size: 1, glow: 'rgba(255,90,20,.11)', glow0: 'rgba(255,90,20,0)',
    clear() { hctx.fillStyle = '#050302'; hctx.fillRect(0, 0, hw, hh); },
    fade() { hctx.fillStyle = reduce ? '#050302' : 'rgba(5,3,2,.28)'; hctx.fillRect(0, 0, hw, hh); },
    color(k, sp, fl) {
      const gg = Math.max(60, 235 - k * 150 - sp * 60) | 0, bb = Math.max(10, 200 - k * 190) | 0;
      return `rgba(255,${gg},${bb},${(.55 + sp * .4) * fl})`;
    }
  };
  // Ljus botten: blått från #60A5FA till #1E40AF längs märket, grönt (#10B981) när partiklarna rör sig
  const UE_PAL = {
    op: 'source-over', size: 1.25, glow: 'rgba(37,99,235,.10)', glow0: 'rgba(37,99,235,0)',
    clear() { hctx.fillStyle = '#F9FAFB'; hctx.fillRect(0, 0, hw, hh); },
    fade() { hctx.fillStyle = reduce ? '#F9FAFB' : 'rgba(249,250,251,.34)'; hctx.fillRect(0, 0, hw, hh); },
    color(k, sp, fl) {
      const r = lerp(lerp(96, 30, k), 16, sp), g = lerp(lerp(165, 64, k), 185, sp), b = lerp(lerp(250, 175, k), 129, sp);
      return `rgba(${r | 0},${g | 0},${b | 0},${(.62 + sp * .35) * (.85 + .15 * fl)})`;
    }
  };
  const renderers = {
    // Glödande partiklar som bygger märket
    ember() { return particles(EMBER_PAL); },
    // Samma partikelanimation som Ember, i UngEkonoms färger på ljus botten
    ungekonom() { return particles(UE_PAL); },
    _particles(pal) {
      const P = [];
      const build = () => {
        const n = hw < 640 ? 2600 : 5200; P.length = 0;
        const first = !build.done; build.done = true;
        while (P.length < n) {
          const x = VB.x + Math.random() * VB.w, y = VB.y + Math.random() * VB.h;
          if (!inLogo(x, y)) continue;
          const u = (x - VB.x) / VB.w, v = (y - VB.y) / VB.h, a = Math.random() * 6.283, rr = .6 + Math.random();
          P.push({ u, v, x: first && !reduce ? hw / 2 + Math.cos(a) * hw * rr : null, y: first && !reduce ? hh / 2 + Math.sin(a) * hh * rr : null,
            vx: 0, vy: 0, s: Math.random() < .12 ? 2.2 : 1.35, ph: Math.random() * 6.283, k: clamp(u * .7 + v * .5 + (Math.random() - .5) * .15) });
        }
      };
      return {
        resize() { if (!P.length) build(); pal.clear(); },
        burst(x, y) { for (const p of P) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1, f = 26 * Math.exp(-d / 260) + 4; p.vx += dx / d * f + (Math.random() - .5) * 6; p.vy += dy / d * f + (Math.random() - .5) * 6; } },
        draw(t) {
          const b = box();
          hctx.globalCompositeOperation = 'source-over';
          pal.fade();
          const g = hctx.createRadialGradient(b.x + b.w / 2, b.y + b.h * 1.1, 0, b.x + b.w / 2, b.y + b.h * 1.1, b.w * 1.1);
          g.addColorStop(0, pal.glow); g.addColorStop(1, pal.glow0);
          hctx.fillStyle = g; hctx.fillRect(0, 0, hw, hh);
          hctx.globalCompositeOperation = pal.op;
          for (const p of P) {
            const hx = b.x + p.u * b.w, hy = b.y + p.v * b.h;
            if (p.x === null) { p.x = hx; p.y = hy; }
            if (reduce) { p.x = hx; p.y = hy; } else {
              const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy, R = 95;
              if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 3.2; p.vx += dx / d * f; p.vy += dy / d * f; }
              p.vx += (hx - p.x) * .018 + (Math.random() - .5) * .25; p.vy += (hy - p.y) * .018 + (Math.random() - .5) * .25;
              p.vx *= .88; p.vy *= .88; p.x += p.vx; p.y += p.vy;
            }
            const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 6), fl = .75 + .25 * Math.sin(t * 3 + p.ph);
            hctx.fillStyle = pal.color(p.k, sp, fl);
            hctx.fillRect(p.x, p.y, p.s * pal.size + sp * 1.2, p.s * pal.size + sp * 1.2);
          }
        }
      };
    },
    // Prickfält, märke med glans och 3D-lutning, våg vid klick (Obsidian)
    obsidian() {
      return sheenField({
        mix: .45,
        dot: (blue, f, wv, wave) => {
          const r0 = blue ? 180 : 240, g0 = blue ? 197 : 244, k = Math.max(f, wv);
          return `rgba(${r0 + (147 - r0) * k * .6 | 0},${g0 + (180 - g0) * k * .6 | 0},255,${.11 + wave * .07 + k * .8})`;
        }
      });
    }
  };
  function particles(pal) { return renderers._particles(pal); }
  function sheenField(pal) {
    const sheen = $('[data-sheen]'), svg = $('.logo-slot svg');
    let sx = -300; const waves = [];
    return {
      burst(x, y) { waves.push({ x, y, t0: performance.now() / 1000 }); },
      draw(t) {
        hctx.clearRect(0, 0, hw, hh);
        const gap = hw < 640 ? 18 : 22, lb = box();
        const cx = ptr.inside ? ptr.x : lb.x + lb.w / 2 + Math.cos(t * .4) * lb.w * .55, cy = ptr.inside ? ptr.y : lb.y + lb.h / 2 + Math.sin(t * .55) * lb.h * .6;
        for (let i = waves.length - 1; i >= 0; i--) if (t - waves[i].t0 > 2.2) waves.splice(i, 1);
        for (let y = gap / 2; y < hh; y += gap) for (let x = gap / 2; x < hw; x += gap) {
          const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
          const f = reduce ? 0 : Math.max(0, 1 - d / 230);
          let wv = 0;
          for (const w of waves) { const k = Math.hypot(x - w.x, y - w.y) - (t - w.t0) * 520; if (k > -50 && k < 50) wv = Math.max(wv, Math.cos(k / 50 * 1.571) * (1 - (t - w.t0) / 2.2)); }
          const m = Math.max(f, wv), wave = .5 + .5 * Math.sin(x * .015 + y * .01 - t * 1.2), push = m * m * 10;
          const blue = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1 < pal.mix;
          hctx.fillStyle = pal.dot(blue, f, wv, wave);
          hctx.beginPath(); hctx.arc(x + (d ? dx / d * push : 0), y + (d ? dy / d * push : 0), .9 + m * 1.6, 0, 6.283); hctx.fill();
        }
        if (!reduce) {
          const b = box(), nx = ptr.inside ? clamp((ptr.x - b.x) / b.w, -.5, 1.5) : .5 + Math.sin(t * .5) * .3;
          const target = ptr.inside ? VB.x + nx * VB.w * 1.2 - 240 : -130 + ((t * 180) % 1390);
          sx += (target - sx) * .12; sheen.setAttribute('x', sx.toFixed(1));
          const ny = ptr.inside ? clamp((ptr.y - b.y) / b.h, -.5, 1.5) - .5 : 0;
          svg.style.transform = `perspective(1000px) rotateY(${(nx - .5) * 14}deg) rotateX(${-ny * 10}deg)`;
        }
      }
    };
  }
  const renderer = renderers[theme]();
  new ResizeObserver(sizeHero).observe(hero); sizeHero();
  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(hero);
  const heroLoop = now => { if (heroVisible && !document.hidden) renderer.draw(now / 1000); if (!reduce) requestAnimationFrame(heroLoop); };
  requestAnimationFrame(heroLoop);
  if (document.fonts) document.fonts.ready.then(sizeHero);

  // ---------- Problemet: kortet visar problemet, reglaget dras åt höger och öppnar UngEkonoms lösning ----------
  $$('[data-ba]').forEach(ba => {
    const r = $('.ba-range', ba), stage = $('.ba-stage', ba), cols = $$('.ba-col', ba), knob = $('.ba-knob', ba);
    const set = v => {
      ba.style.setProperty('--pos', v + '%');
      // Knappen följer linjen men stannar innanför kortets kanter, utan hopp
      const w = stage.offsetWidth, px = v / 100 * w, r0 = (knob.offsetWidth || 48) / 2 + 10;
      ba.style.setProperty('--kx', (Math.min(Math.max(px, r0), w - r0) - px).toFixed(1) + 'px');
      r.setAttribute('aria-valuetext', v <= 2 ? 'Problemet visas' : v >= 98 ? 'Hela lösningen visas' : `${Math.round(v)} procent av lösningen visas`);
      ba.classList.toggle('start', v <= 2); ba.classList.toggle('full', v >= 98);
    };
    r.addEventListener('input', () => set(+r.value)); set(+r.value);
    // Kortets höjd = den högsta av de två sidorna (texten radbryts inte om när man drar)
    const fitH = () => { stage.style.height = 'auto'; let h = 0;
      h = Math.max(...cols.map(c => c.offsetHeight));
      stage.style.height = h + 'px'; set(+r.value); };
    new ResizeObserver(fitH).observe(stage.parentElement); if (document.fonts) document.fonts.ready.then(fitH);
    // En liten knuff när kortet kommer i bild visar att reglaget går att dra
    if (!reduce) ba.addEventListener('reveal', () => {
      let t0; const run = now => { t0 = t0 || now; const k = Math.min(1, (now - t0) / 1600), v = (1 - Math.cos(k * Math.PI * 2)) / 2 * 14;
        if (!ba.dataset.touched) { r.value = Math.round(v); set(v); } if (k < 1 && !ba.dataset.touched) requestAnimationFrame(run); };
      setTimeout(() => requestAnimationFrame(run), 700);
    }, { once: true });
    ['pointerdown', 'keydown'].forEach(ev => r.addEventListener(ev, () => { ba.dataset.touched = '1'; }));
    // Släpper man på första halvan stängs kortet, på andra halvan öppnas det helt
    let anim = 0;
    const glide = to => {
      cancelAnimationFrame(anim); const from = +r.value;
      if (reduce || from === to) { r.value = to; set(to); return; }
      let t0; const step = now => { t0 = t0 || now; const k = Math.min(1, (now - t0) / 420), e = 1 - (1 - k) ** 3, v = from + (to - from) * e;
        r.value = Math.round(v); set(v); if (k < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    };
    let dragging = false;
    r.addEventListener('pointerdown', () => { dragging = true; cancelAnimationFrame(anim); });
    const release = () => { if (!dragging) return; dragging = false; glide(+r.value < 50 ? 0 : 100); };
    ['pointerup', 'pointercancel', 'touchend', 'change'].forEach(ev => r.addEventListener(ev, release));
  });

  // ---------- Plattformen: elev / lärare ----------
  const tabs = $$('[role="tab"]'), pill = $('.switch .pill'), panelsWrap = $('.panels');
  const place = btn => { pill.style.width = btn.offsetWidth + 'px'; pill.style.transform = `translateX(${btn.offsetLeft - 5}px)`; };
  const fit = () => { const p = $('.panel:not([hidden])'); if (p) panelsWrap.style.height = p.offsetHeight + 'px'; };
  const select = btn => {
    tabs.forEach(b => { const on = b === btn; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; });
    place(btn); fit();
    if (btn.dataset.tab === 'larare') startTeacher();
  };
  tabs.forEach(b => b.addEventListener('click', () => select(b)));
  $('.switch').addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement); if (i < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); select(n); }
  });
  const replace = () => { place($('[role="tab"][aria-selected="true"]')); fit(); };
  new ResizeObserver(replace).observe(panelsWrap.parentElement); new ResizeObserver(replace).observe($('.switch'));
  if (document.fonts) document.fonts.ready.then(replace);
  // "Jag är lärare" i heron: byt flik och glid lugnt ner till rubriken, förbi linjen ovanför
  $$('[data-tab-go]').forEach(a => a.addEventListener('click', e => {
    select($(`[data-tab="${a.dataset.tabGo}"]`));
    const target = $('#plat-title'); if (!target) return;
    e.preventDefault(); e.stopPropagation();
    const top = target.getBoundingClientRect().top + window.scrollY - 28;
    if (lenis) lenis.scrollTo(top, { duration: 2.2, easing: t => 1 - Math.pow(1 - t, 3) });
    else window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  }));

  $$('.panel').forEach(p => new ResizeObserver(fit).observe(p));

  // Byter vy med en mjuk glidning (används av quizet)
  const swap = (from, to, mid) => {
    if (reduce) { mid && mid(); if (from !== to) { from.hidden = true; to.hidden = false; } return; }
    from.classList.add('out');
    setTimeout(() => {
      mid && mid();
      if (from !== to) { from.hidden = true; to.hidden = false; }
      from.classList.remove('out'); to.classList.add('enter');
      requestAnimationFrame(() => requestAnimationFrame(() => to.classList.remove('enter')));
    }, 320);
  };

  // ---------- Elev: två quiz, sedan topplistan ----------
  const QUIZ = [
    { t: 'Lektion 3: Ränta på ränta', q: 'Du sparar 1 000 kr i månaden. Vad betyder ränta på ränta?',
      o: ['Räntan räknas bara på det du själv har satt in', 'Du får ränta även på räntan du redan har fått', 'Räntan blir lägre ju längre du sparar'], r: 1,
      ok: 'Du får ränta även på tidigare ränta, så pengarna växer snabbare ju längre de ligger.', no: 'Tänk på vad som händer med räntan du redan har fått.' },
    { t: 'Lektion 1: Budget', q: 'Vad är en budget?',
      o: ['Ett sparkonto med extra hög ränta', 'En avgift som banken tar varje månad', 'En plan för dina inkomster och utgifter'], r: 2,
      ok: 'En budget visar vad som kommer in och vad som går ut, så att du styr pengarna och inte tvärtom.', no: 'Tänk på vad du planerar när du gör en budget.' }
  ];
  const XP_PER = 45;
  const quiz = $('[data-quiz]'), vQuiz = $('[data-view="quiz"]', quiz), vLb = $('[data-view="lb"]', quiz);
  const qTitle = $('[data-qtitle]', quiz), qOpts = $('[data-qopts]', quiz), fb = $('[data-fb]', quiz), qStep = $('[data-qstep]', quiz);
  const qXp = $('[data-qxp]', quiz), qScore = $('.q-score', quiz), qBar = $('.q-bar i', quiz), xpFloat = $('.xp', quiz);
  const qNext = $('[data-qnext]', quiz), qNextLbl = $('[data-qnext-label]', quiz), barTitle = $('[data-qbar-title]', quiz);
  let qi = 0, xpTotal = 0;
  const renderQ = () => {
    const Q = QUIZ[qi];
    barTitle.textContent = Q.t; qStep.textContent = `Quiz ${qi + 1} av ${QUIZ.length}`;
    qTitle.textContent = Q.q; fb.textContent = 'Välj ett svar.'; qNext.hidden = true;
    qBar.style.width = (qi / QUIZ.length * 100 + 6) + '%';
    qOpts.innerHTML = '';
    Q.o.forEach((txt, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'q-opt';
      b.innerHTML = `<span class="k">${'ABC'[i]}</span>`; b.append(txt);
      b.addEventListener('click', () => answer(b, i));
      qOpts.append(b);
    });
  };
  const answer = (b, i) => {
    const Q = QUIZ[qi];
    if (i === Q.r) {
      b.classList.add('right'); $$('.q-opt', qOpts).forEach(x => x.disabled = true);
      fb.innerHTML = `<b>Rätt. +${XP_PER} XP.</b> ${Q.ok}`;
      xpTotal += XP_PER; qXp.textContent = xpTotal;
      qScore.classList.remove('bump'); void qScore.offsetWidth; qScore.classList.add('bump');
      xpFloat.classList.remove('show'); void xpFloat.offsetWidth; xpFloat.classList.add('show');
      qBar.style.width = ((qi + 1) / QUIZ.length * 100) + '%';
      qNextLbl.textContent = qi < QUIZ.length - 1 ? 'Nästa quiz' : 'Se din placering';
      qNext.hidden = false;
    } else {
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); b.disabled = true;
      fb.textContent = 'Inte riktigt. ' + Q.no;
    }
  };
  qNext.addEventListener('click', () => {
    if (qi < QUIZ.length - 1) { qi++; swap(vQuiz, vQuiz, renderQ); }
    else swap(vQuiz, vLb, () => { barTitle.textContent = 'Topplistan i din klass'; renderLb(); });
  });

  // Topplistan: du klättrar när dina nya XP räknas in
  const LB = [['Alva L.', 'AL', 1420], ['Noah K.', 'NK', 1310], ['Elsa M.', 'EM', 1240], ['Liam S.', 'LS', 1200], ['Du', 'DU', 1170, true], ['Maja H.', 'MH', 980]];
  const lbEl = $('[data-lb]', quiz), lbGain = $('[data-lb-gain]', quiz);
  const fmt = n => n.toLocaleString('sv-SE');
  function renderLb() {
    lbGain.textContent = `+${xpTotal} XP`;
    lbEl.innerHTML = '';
    const rows = LB.map(([n, av, x, me]) => ({ n, av, x, me }));
    rows.forEach((r, i) => {
      const li = document.createElement('li'); if (r.me) li.className = 'me';
      li.innerHTML = `<span class="rank">${i + 1}</span><span class="t-av">${r.av}</span><span>${r.n}${r.me ? '<span class="up"><span class="icon" aria-hidden="true">arrow_upward</span><span data-up></span></span>' : ''}</span><span class="xpv"><span data-x>${fmt(r.x)}</span> XP</span>`;
      li._x = r.x; li._me = r.me; lbEl.append(li);
    });
    const me = $('li.me', lbEl), meX = $('[data-x]', me), start = me._x, end = start + xpTotal;
    const startRank = [...lbEl.children].indexOf(me);
    setTimeout(() => {
      // XP counts up slowly; each time it passes the row above, you climb one place
      const t0 = performance.now(), dur = reduce ? 0 : 3200;
      if (!reduce) me.classList.add('lift');
      const step = now => {
        const p = dur ? clamp((now - t0) / dur) : 1;
        const e = 1 - (1 - p) ** 2; // gentle ease-out, so the climbs come one after another
        const v = Math.round(start + (end - start) * e);
        meX.textContent = fmt(v);
        me._x = v;
        climbStep();
        if (p < 1) requestAnimationFrame(step);
        else {
          me._x = end; climbStep();
          setTimeout(() => me.classList.remove('lift'), reduce ? 0 : 700);
          const moved = startRank - [...lbEl.children].indexOf(me);
          if (moved > 0) { $('[data-up]', me).textContent = `${moved} ${moved === 1 ? 'plats' : 'platser'}`; setTimeout(() => $('.up', me).classList.add('show'), reduce ? 0 : 450); }
        }
      };
      requestAnimationFrame(step);
    }, reduce ? 0 : 700);
  }
  // Swap places with the row above while your XP is higher (FLIP, one place at a time)
  function climbStep() {
    const me = $('li.me', lbEl);
    let prev = me.previousElementSibling;
    while (prev && me._x > prev._x) {
      const items = [...lbEl.children];
      const first = new Map(items.map(li => [li, li.getBoundingClientRect().top]));
      lbEl.insertBefore(me, prev);
      [...lbEl.children].forEach((li, i) => { $('.rank', li).textContent = i + 1; });
      if (!reduce) [me, prev].forEach(li => {
        const dy = first.get(li) - li.getBoundingClientRect().top; if (!dy) return;
        li.style.transition = 'none'; li.style.transform = `translateY(${dy}px)`;
        li.getBoundingClientRect();
        li.style.transition = 'transform .9s cubic-bezier(.45,0,.2,1)'; li.style.transform = '';
      });
      prev = me.previousElementSibling;
    }
  }
  $('[data-qrestart]', quiz).addEventListener('click', () => {
    qi = 0; xpTotal = 0; qXp.textContent = 0;
    swap(vLb, vQuiz, renderQ);
  });
  renderQ();

  // ---------- Lärare: ladda ner, push och betyg ----------
  const teacher = $('[data-teacher]');
  const rows = $$('.t-row', teacher); let teacherOn = false;
  function startTeacher() {
    if (teacherOn) return; teacherOn = true; setTimeout(() => { if (!onLesson) tNext.classList.add('hint'); }, reduce ? 0 : 1600);
    rows.forEach((r, i) => setTimeout(() => { r.classList.add('in'); const bar = $('.t-prog i', r); bar.style.width = bar.dataset.w; }, reduce ? 0 : 250 + i * 140));
  }
  const toastEl = $('.toast', teacher), toastTxt = $('[data-toast]', teacher); let toastT = 0;
  const toast = msg => {
    toastTxt.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2800);
  };
  const codeEl = $('[data-code]', teacher); let typing = 0;
  $('[data-newcode]', teacher).addEventListener('click', () => {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'EK2B-'; for (let i = 0; i < 6; i++) code += abc[Math.random() * abc.length | 0];
    clearInterval(typing); let n = 0; codeEl.innerHTML = '<span class="caret"></span>';
    typing = setInterval(() => { n++; codeEl.innerHTML = code.slice(0, n) + (n < code.length ? '<span class="caret"></span>' : ''); if (n >= code.length) clearInterval(typing); }, reduce ? 0 : 55);
    toast('Ny klasskod skapad. Den gamla slutar gälla.');
  });

  // Pilen: växla mellan klassen och den färdiga lektionen
  const tNext = $('[data-tnext]', teacher.parentElement), tBar = $('[data-tbar-title]', teacher);
  const vClass = $('[data-tview="class"]', teacher), vLesson = $('[data-tview="lesson"]', teacher);
  let onLesson = false;
  tNext.addEventListener('click', () => {
    onLesson = !onLesson; tNext.classList.remove('hint');
    swap(onLesson ? vClass : vLesson, onLesson ? vLesson : vClass, () => {
      tBar.textContent = onLesson ? 'Lektionsmaterial för Ek 2b' : 'Lärarvy för Ek 2b';
    });
    tNext.classList.toggle('back', onLesson);
    $('.icon', tNext).textContent = onLesson ? 'arrow_back' : 'arrow_forward';
    $('.demo-next-lbl', tNext).textContent = onLesson ? 'Tillbaka till klassen' : 'Färdig lektion';
    tNext.setAttribute('aria-label', onLesson ? 'Tillbaka till klassen' : 'Visa färdig lektion att ladda ner');
  });

  // PowerPoint och Word: läraren skickas till inloggningen för att ladda ner
  $$('[data-file]', teacher).forEach(a => {
    const fill = $('.tool-fill', a), ic = $('.ls-dl', a);
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (a.classList.contains('busy')) return;
      a.classList.add('busy'); fill.style.width = '100%'; ic.textContent = 'login';
      toast(`Logga in som lärare för att ladda ner ${a.dataset.file}`);
      setTimeout(() => { location.href = a.href; }, reduce ? 0 : 1100);
    });
  });
  // Tillbaka från inloggningen (bfcache): återställ knapparna
  addEventListener('pageshow', () => $$('[data-file]', teacher).forEach(a => {
    const fill = $('.tool-fill', a); fill.style.transition = 'none'; fill.style.width = '0'; void fill.offsetWidth; fill.style.transition = '';
    a.classList.remove('busy'); $('.ls-dl', a).textContent = 'download';
  }));

  // Påminn elever som behöver komma ikapp
  const pushAll = $('[data-pushall]', teacher), pushAllLbl = $('[data-pushall-label]', teacher);
  const helpRows = rows.filter(r => r.classList.contains('help'));
  const updatePushAll = () => {
    const left = helpRows.filter(r => !r.classList.contains('pushed')).length;
    pushAllLbl.textContent = left ? `Påminn ${left} ${left === 1 ? 'elev' : 'elever'} som behöver komma ikapp` : 'Alla har fått en påminnelse';
    pushAll.disabled = !left; pushAll.classList.toggle('done', !left);
  };
  const pushRow = r => {
    const b = $('.push', r); if (!b || b.disabled) return null;
    b.disabled = true; b.classList.add('sent', 'ring'); $('.icon', b).textContent = 'done';
    r.classList.add('pushed'); $('.flag', r).textContent = 'Påmind just nu';
    return r.dataset.name;
  };
  helpRows.forEach(r => $('.push', r).addEventListener('click', () => {
    const n = pushRow(r); updatePushAll();
    if (n) toast(`Påminnelse skickad till ${n}: ”Du har lektioner kvar – fem minuter räcker för nästa.”`);
  }));
  pushAll.addEventListener('click', () => {
    const left = helpRows.filter(r => !r.classList.contains('pushed'));
    left.forEach((r, i) => setTimeout(() => { pushRow(r); updatePushAll(); }, reduce ? 0 : i * 180));
    toast(`Påminnelse skickad till ${left.length} ${left.length === 1 ? 'elev' : 'elever'} som behöver komma ikapp.`);
  });

  // Betyg
  const graded = $('[data-graded]', teacher), grades = $$('.t-grade', teacher);
  grades.forEach(s => s.addEventListener('change', () => {
    s.classList.toggle('set', !!s.value);
    graded.textContent = `${grades.filter(x => x.value).length} av ${grades.length}`;
    const n = s.closest('.t-row').dataset.name;
    toast(s.value ? `Betyg ${s.value} sparat för ${n}` : `Betyget för ${n} är borttaget`);
  }));

  // ---------- Partnerkort: ljus som följer pekaren ----------
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  // ---------- Siffror som räknas upp ----------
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

  // ---------- CTA-bakgrund ----------
  const ctaCv = $('.cta canvas');
  if (ctaCv) {
    const c = ctaCv.getContext('2d'), cta = ctaCv.parentElement; let w = 0, h = 0, on = false; const sp = [];
    const size = () => { const r = cta.getBoundingClientRect(); w = r.width; h = r.height; ctaCv.width = w * DPR; ctaCv.height = h * DPR; c.setTransform(DPR, 0, 0, DPR, 0, 0); };
    new ResizeObserver(size).observe(cta); size();
    new IntersectionObserver(([en]) => { on = en.isIntersecting; }).observe(cta);
    for (let i = 0; i < 140; i++) sp.push({ x: Math.random(), y: Math.random(), s: .3 + Math.random() * .9, r: .6 + Math.random() * 1.6, ph: Math.random() * 6.283 });
    const draw = now => {
      const t = now / 1000; c.clearRect(0, 0, w, h);
      if (theme === 'ember') {
        const g = c.createRadialGradient(w / 2, h * 1.2, 0, w / 2, h * 1.2, h * 1.3); g.addColorStop(0, 'rgba(255,90,20,.35)'); g.addColorStop(1, 'rgba(255,90,20,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (const p of sp) { const y = ((p.y - t * .05 * p.s) % 1 + 1) % 1; const x = p.x + Math.sin(t * p.s + p.ph) * .015;
          c.fillStyle = `rgba(255,${150 + p.s * 80 | 0},${60 * p.s | 0},${.25 + .5 * (1 - y) * (.6 + .4 * Math.sin(t * 3 + p.ph))})`; c.fillRect(x * w, y * h, p.r, p.r); }
      } else if (theme === 'obsidian') {
        const g = 20;
        for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) {
          const a = .5 + .5 * Math.sin(x * .02 - t * 1.1 + Math.cos(y * .02 + t * .6));
          const blue = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1 < .45;
          c.fillStyle = blue ? `rgba(180,197,255,${.05 + a * .22})` : `rgba(240,244,250,${.04 + a * .16})`;
          c.beginPath(); c.arc(x, y, .9 + a * .6, 0, 6.283); c.fill();
        }
      } else {
        for (const p of sp.slice(0, 6)) { const x = (p.x + Math.sin(t * .2 * p.s + p.ph) * .06) * w, y = (p.y + Math.cos(t * .17 * p.s + p.ph) * .06) * h, r = 80 + p.s * 120;
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, p.r > 1.4 ? 'rgba(16,185,129,.22)' : 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      }
    };
    const loop = now => { if (on && !document.hidden) draw(now); if (!reduce) requestAnimationFrame(loop); };
    reduce ? draw(0) : requestAnimationFrame(loop);
  }

  // ---------- Nyhetsbrev (statiskt i utkastet) ----------
  const news = $('.news');
  if (news) news.addEventListener('submit', e => { e.preventDefault(); news.innerHTML = '<p class="small" role="status">Tack! Nyhetsbrevet startar snart.</p>'; });

  onScroll();
})();
