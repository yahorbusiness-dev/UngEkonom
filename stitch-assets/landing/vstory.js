// Dagens utmaning som lodrät storyboard. En mjukt vågig linje genom punkterna vid korten
// ritas nedåt i takt med scrollen och tänder korten. Sist svänger linjen in mot mitten och
// fortsätter som .vs-link ner till rubriken i nästa sektion.
(() => {
  const root = document.querySelector('[data-vstory]');
  if (!root) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = [...root.querySelectorAll('.vs-step')];
  const link = document.querySelector('.vs-link');
  const NS = 'http://www.w3.org/2000/svg';
  root.classList.add('vs-js');
  document.documentElement.classList.add('vs-on');
  let geo = null, raf = 0, dots = [];

  const layout = () => {
    root.querySelector('.vs-line')?.remove();
    const box = root.getBoundingClientRect(), W = root.clientWidth, H = root.offsetHeight;
    // Mitten räknas så att den hamnar på en hel pixel på skärmen, även när innehållet ligger
    // en halv pixel snett (centrerat med udda bredd). Då möter linjen .vs-link exakt.
    const cx = Math.round(box.left + W / 2) - box.left;
    const pts = steps.map(s => { const r = s.querySelector('.vs-dot').getBoundingClientRect(); return [Math.round(r.left + r.width / 2) - box.left, Math.round(r.top + r.height / 2 - box.top)]; });
    const wide = innerWidth >= 900, A = wide ? 46 : 0;
    // Start ovanför första punkten, vågor mellan punkterna, sist en båge in mot mitten och ner
    let d = `M ${pts[0][0]} 0 L ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], k = (y1 - y0) * .5, s = i % 2 ? -1 : 1;
      d += ` C ${x0 + A * s} ${y0 + k}, ${x1 + A * s} ${y1 - k}, ${x1} ${y1}`;
    }
    // Sist: rakt ner förbi det sista kortet och sedan en mjuk båge in till mitten
    // Ligger sista punkten i mitten (bred skärm) går linjen rakt ner utan knyck
    const xl = Math.abs(pts[pts.length - 1][0] - cx) < 2 ? cx : pts[pts.length - 1][0];
    const lb = Math.round(steps[steps.length - 1].getBoundingClientRect().bottom - box.top) + 16;
    const k = (H - lb) * .5;
    d += ` L ${xl} ${lb} C ${xl} ${lb + k}, ${cx} ${H - k}, ${cx} ${H}`;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'vs-line'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('aria-hidden', 'true');
    // Själva svg-ytan läggs på en hel pixel så att linjen inte ritas suddigt eller förskjuten
    const sx = Math.round(box.left) - box.left;
    svg.style.left = sx + 'px';
    svg.innerHTML = `<g transform="translate(${-sx} 0)"><path class="base" d="${d}"/><path class="ink" d="${d}"/></g>`;
    root.prepend(svg);
    const ink = svg.querySelector('.ink'), L = ink.getTotalLength();
    ink.style.strokeDasharray = `${L} ${L}`;
    // Tabell från höjd till längd längs linjen (linjen går hela tiden nedåt)
    const n = 240, table = [];
    for (let i = 0; i <= n; i++) { const l = L * i / n, p = ink.getPointAtLength(l); table.push([p.y, l]); }
    const lenAt = y => { if (y <= 0) return 0; for (let i = 1; i < table.length; i++) if (table[i][0] >= y) { const [ya, la] = table[i - 1], [yb, lb] = table[i]; return la + (lb - la) * ((y - ya) / Math.max(1e-6, yb - ya)); } return L; };
    if (link) { const sec = link.offsetParent?.getBoundingClientRect(); link.style.left = Math.round(box.left + cx - (sec ? sec.left : 0)) + 'px'; }
    dots = steps.map(s => s.querySelector('.vs-dot'));
    geo = { ink, L, lenAt, ys: pts.map(p => p[1]) };
    tick();
  };

  const tick = () => {
    raf = 0;
    if (!geo) return;
    const top = root.getBoundingClientRect().top;
    const pen = reduce ? 1e9 : innerHeight * .62 - top;
    geo.ink.style.strokeDashoffset = (geo.L - geo.lenAt(pen)).toFixed(1);
    steps.forEach((s, i) => { if (geo.ys[i] <= pen + 40 && !s.classList.contains('is-on')) light(s); });
    // Punkterna fylls uppifrån och ner i takt med att linjen passerar dem
    dots.forEach((d, i) => d.style.setProperty('--fill', Math.min(1, Math.max(0, (pen - (geo.ys[i] - 9)) / 18)).toFixed(3)));
    if (link) {
      const r = link.getBoundingClientRect();
      const f = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * .62 - r.top) / Math.max(1, r.height - 18)));
      link.style.setProperty('--f', f.toFixed(3));
      const dotTop = r.top + r.height - 18;
      link.style.setProperty('--fill', (reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * .62 - dotTop) / 18))).toFixed(3));
      link.classList.toggle('is-done', f >= 1);
    }
  };

  // Ett kort tänds: siffror räknas upp, figurer fylls, citat tänds ord för ord
  const light = s => {
    s.classList.add('is-on');
    const c = s.querySelector('[data-vcount]');
    if (c) {
      const end = +c.dataset.vcount, fmt = v => v.toLocaleString('sv-SE');
      if (reduce) c.textContent = fmt(end);
      else { const t0 = performance.now(); const step = now => { const p = Math.min(1, (now - t0) / 1600), e = 1 - (1 - p) ** 4; c.textContent = fmt(Math.round(end * e)); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    }
    s.querySelectorAll('.vs-people .icon[data-on]').forEach((ic, k) => setTimeout(() => ic.classList.add('is-on'), reduce ? 0 : 300 + k * 260));
    s.querySelectorAll('.vs-q .w').forEach((w, k) => setTimeout(() => w.classList.add('in'), reduce ? 0 : 250 + k * 50));
  };

  // Dela citaten i ord (texten läses fortfarande som vanlig text)
  if (!reduce) root.querySelectorAll('.vs-q blockquote').forEach(b => {
    b.innerHTML = b.textContent.trim().split(/\s+/).map(w => `<span class="w">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
  });
  root.querySelectorAll('[data-vcount]').forEach(c => { if (!reduce) c.textContent = '0'; });

  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 150); });
  if (document.fonts?.ready) document.fonts.ready.then(layout); else layout();
  // Bilder och typsnitt kan ändra höjden efter start
  addEventListener('load', layout);
})();
