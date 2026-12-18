// Dagens utmaning som en vertikal resa i 4 kapitel (utkast). Linjen till vänster fylls
// när man scrollar och markerar kapitlet, siffrorna räknas upp, lärarcitaten fälls ut
// vid klick, elevens citat tänds ord för ord och i sista kapitlet blir sektionen blå.
(() => {
  const sec = document.querySelector('[data-journey]');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chs = [...sec.querySelectorAll('.jr-ch')];
  const links = [...sec.querySelectorAll('.jr-rail a')];
  const fill = sec.querySelector('.jr-fill');
  const list = sec.querySelector('.jr-rail ol');

  // Kapitlet mitt i bild är aktivt
  let active = -1;
  const setActive = i => {
    if (i === active) return; active = i;
    links.forEach((a, k) => { a.classList.toggle('is-on', k === i); a.classList.toggle('is-past', k < i); if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    sec.classList.toggle('is-change', chs[i]?.classList.contains('jr-change'));
  };
  const onScroll = () => {
    const mid = innerHeight * .5;
    let i = 0;
    chs.forEach((c, k) => { if (c.getBoundingClientRect().top <= mid) i = k; });
    const first = chs[0].getBoundingClientRect(), last = chs[chs.length - 1].getBoundingClientRect();
    if (last.bottom < innerHeight * .2 || first.top > innerHeight) { setActive(-1); sec.classList.remove('is-change'); }
    else setActive(first.top > mid ? -1 : i);
    // Linjen fylls fram till kapitlet man är i, och en bit in i det
    if (fill && list && links.length) {
      const a = links[Math.max(0, i)], next = links[i + 1];
      const c = chs[Math.max(0, i)].getBoundingClientRect();
      const within = Math.min(1, Math.max(0, (mid - c.top) / Math.max(1, c.height)));
      const y0 = a.offsetTop + 8, y1 = next ? next.offsetTop + 8 : list.offsetHeight - 8;
      fill.style.height = (first.top > mid ? 0 : y0 + (y1 - y0) * within - 8) + 'px';
    }
  };
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); }); }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Klick på ett kapitel i linjen scrollar dit
  links.forEach((a, k) => a.addEventListener('click', e => {
    e.preventDefault();
    const y = chs[k].getBoundingClientRect().top + scrollY - 110;
    if (window.lenis) window.lenis.scrollTo(y); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }));

  // Saker som startar när de kommer in i bild
  const once = (els, fn, margin = '0px 0px -18% 0px') => {
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(fn); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), { rootMargin: margin });
    els.forEach(el => io.observe(el));
  };

  // Siffror som räknas upp, med svensk formatering (24 000)
  sec.querySelectorAll('[data-jcount]').forEach(el => { if (!reduce) el.textContent = '0'; });
  once([...sec.querySelectorAll('.jr-stat')], card => {
    card.classList.add('in');
    const el = card.querySelector('[data-jcount]');
    if (el) {
      const end = +el.dataset.jcount, fmt = n => n.toLocaleString('sv-SE');
      if (reduce) el.textContent = fmt(end);
      else { const t0 = performance.now(), dur = 1600; const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - (1 - p) ** 4; el.textContent = fmt(Math.round(end * e)); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    }
    card.querySelectorAll('.jr-people .icon[data-on]').forEach((ic, k) => setTimeout(() => ic.classList.add('is-on'), reduce ? 0 : 250 + k * 260));
  });

  // Lärarcitat: fälls ut vid klick
  sec.querySelectorAll('.jr-q button').forEach(b => b.addEventListener('click', () => {
    const q = b.closest('.jr-q'), open = !q.classList.contains('open');
    q.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
  }));

  // Elevens citat tänds ord för ord
  const big = sec.querySelector('.jr-big blockquote');
  if (big && !reduce) {
    const words = big.textContent.trim().split(/\s+/);
    big.innerHTML = words.map(w => `<span class="w">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
    once([big], el => el.querySelectorAll('.w').forEach((w, k) => setTimeout(() => w.classList.add('in'), k * 55)), '0px 0px -25% 0px');
  }
})();
