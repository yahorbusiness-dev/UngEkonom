// Dagens utmaning som storyboard (utkast). På bred skärm fästs sektionen och scrollen
// flyttar en bana i sidled medan en vågig linje ritas fram och stegen tänds ett i taget.
// På smal skärm och med minskad rörelse visas stegen under varandra.
(() => {
  const sb = document.querySelector('[data-storyboard]');
  if (!sb) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 900px) and (min-height: 620px)');
  const stage = sb.querySelector('.sb-stage'), track = sb.querySelector('.sb-track');
  const steps = [...sb.querySelectorAll('.sb-step')];
  const dots = sb.querySelector('.sb-dots');
  const svgNS = 'http://www.w3.org/2000/svg';
  sb.classList.add('sb-js');

  let io = null, raf = 0, geo = null;

  // Smal skärm: tänd stegen när de kommer in i bild
  const narrow = () => {
    sb.classList.remove('sb-on');
    sb.style.height = ''; track.style.transform = ''; track.style.width = '';
    steps.forEach(s => { s.style.left = s.style.top = s.style.bottom = ''; s.classList.remove('up', 'down'); });
    sb.querySelector('.sb-wave')?.remove();
    if (reduce) { steps.forEach(s => s.classList.add('is-on')); return; }
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    steps.forEach(s => io.observe(s));
  };

  // Bred skärm: räkna ut banan, vågen och stegens platser
  const layout = () => {
    const vw = innerWidth, h = stage.clientHeight, mid = Math.round(h * .5);
    const gap = Math.max(360, Math.min(520, vw * .3));
    const xs = []; let x = vw * .5;
    steps.forEach((s, i) => {
      if (i) x += s.classList.contains('is-arrow') || steps[i - 1].classList.contains('is-arrow') ? gap * .62 : gap;
      xs.push(x);
    });
    const last = xs[xs.length - 1], W = last + vw * .5;
    track.style.width = W + 'px';
    // Vågen: noderna ligger på mittlinjen, pucklarna växlar upp och ner mellan dem
    const A = Math.min(90, h * .14);
    let d = `M 0 ${mid} L ${xs[0]} ${mid}`;
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], k = (b - a) * .5, sgn = i % 2 ? -1 : 1;
      d += ` C ${a + k} ${mid + A * sgn}, ${b - k} ${mid + A * sgn}, ${b} ${mid}`;
    }
    d += ` L ${W} ${mid}`;
    sb.querySelector('.sb-wave')?.remove();
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'sb-wave'); svg.setAttribute('width', W); svg.setAttribute('height', h); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><clipPath id="sb-clip"><rect x="0" y="0" width="0" height="${h}"/></clipPath></defs><path class="base" d="${d}"/><path class="ink" d="${d}" clip-path="url(#sb-clip)"/>`;
    track.prepend(svg);
    steps.forEach((s, i) => {
      s.style.left = xs[i] + 'px';
      s.classList.remove('up', 'down');
      if (s.classList.contains('is-arrow')) { s.style.top = mid + 'px'; s.style.bottom = ''; return; }
      const up = i % 2 === 0; s.classList.add(up ? 'up' : 'down');
      // Får kortet inte plats på sin sida av linjen läggs det mot kanten i stället
      const ch = s.offsetHeight;
      if (up) { if (ch > mid - 30) { s.style.top = '0px'; s.style.bottom = ''; } else { s.style.bottom = (h - mid + 30) + 'px'; s.style.top = ''; } }
      else if (mid + 30 + ch > h) { s.style.bottom = '0px'; s.style.top = ''; } else { s.style.top = (mid + 30) + 'px'; s.style.bottom = ''; }
    });
    const travel = Math.max(0, W - vw);
    sb.style.height = (travel + innerHeight) + 'px';
    geo = { xs, travel, vw, clip: svg.querySelector('rect') };
    tick();
  };

  const tick = () => {
    raf = 0;
    if (!geo) return;
    const top = sb.getBoundingClientRect().top;
    const p = geo.travel ? Math.min(1, Math.max(0, -top / geo.travel)) : 0;
    const tx = -p * geo.travel;
    track.style.transform = `translate3d(${tx}px,0,0)`;
    const pen = -tx + geo.vw * .62;
    geo.clip.setAttribute('width', Math.max(0, pen));
    let on = 0;
    steps.forEach((s, i) => { const lit = geo.xs[i] <= pen; s.classList.toggle('is-on', lit); if (lit) on = i; });
    if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === dots.__map[on]));
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // Prickarna under banan: en per steg som inte är pilen
  if (dots) {
    const real = steps.map((s, i) => s.classList.contains('is-arrow') ? null : i).filter(i => i !== null);
    dots.innerHTML = real.map(() => '<i></i>').join('');
    dots.__map = steps.map((s, i) => { let n = 0; for (let j = 0; j <= i; j++) if (!steps[j].classList.contains('is-arrow')) n++; return Math.max(0, n - 1); });
  }

  const apply = () => {
    if (io) { io.disconnect(); io = null; }
    if (wide.matches && !reduce) {
      sb.classList.add('sb-on');
      layout();
      addEventListener('scroll', onScroll, { passive: true });
    } else {
      removeEventListener('scroll', onScroll);
      geo = null;
      narrow();
    }
  };
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(apply, 150); });
  wide.addEventListener?.('change', apply);
  if (document.fonts?.ready) document.fonts.ready.then(apply); else apply();
})();
