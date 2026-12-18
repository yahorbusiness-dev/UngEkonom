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
  const link = document.querySelector('.sb-link');
  const svgNS = 'http://www.w3.org/2000/svg';
  sb.classList.add('sb-js');

  let io = null, raf = 0, geo = null;

  // Smal skärm: tänd stegen när de kommer in i bild
  const narrow = () => {
    sb.classList.remove('sb-on');
    sb.style.height = ''; track.style.transform = ''; track.style.width = '';
    steps.forEach(s => { s.style.left = s.style.top = s.style.bottom = ''; s.classList.remove('up', 'down'); });
    sb.querySelectorAll('.sb-wave').forEach(e => e.remove());
    if (reduce) { steps.forEach(s => s.classList.add('is-on')); return; }
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    steps.forEach(s => io.observe(s));
  };

  // Bred skärm: räkna ut banan, vågen och stegens platser
  const layout = () => {
    const vw = document.documentElement.clientWidth, h = stage.clientHeight, mid = Math.round(h * .5);
    const gap = Math.max(360, Math.min(520, vw * .3));
    const xs = []; let x = vw * .5;
    steps.forEach((s, i) => { if (i) x += gap; xs.push(x); });
    // Efter sista steget svänger linjen nedåt och lämnar banan mitt i bild, där den
    // fortsätter ner till nästa sektion (.sb-link)
    const lastStep = steps[steps.length - 1], last = xs[xs.length - 1];
    // xEnd: där linjen lämnar banan (mitt i bild när banan är slut). Heltal så att den lodräta
    // linjen hamnar på hela pixlar och blir skarp
    const sway = 90, xEnd = Math.round(last - 60 + lastStep.offsetWidth + 70), W = xEnd + sway + Math.ceil(vw * .5);
    track.style.width = W + 'px';
    // Vågen: noderna ligger på mittlinjen, pucklarna växlar upp och ner mellan dem
    const A = Math.min(90, h * .14);
    let d = `M 0 ${mid} L ${xs[0]} ${mid}`;
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], k = (b - a) * .5, sgn = i % 2 ? -1 : 1;
      d += ` C ${a + k} ${mid + A * sgn}, ${b - k} ${mid + A * sgn}, ${b} ${mid}`;
    }
    // Sista bågen går över eller under kortet och svänger ner först när den har passerat
    // kortets högra kant, så att den aldrig skär kortet
    const side = lastStep.classList.contains('down') || (steps.length - 1) % 2 ? -1 : 1;
    // En mjuk S-kurva: över kortet, ut till höger om det och sedan tillbaka in mot mitten,
    // där den går lodrätt ner till nästa sektion
    const xo = xEnd + sway, yTurn = mid + (h - mid) * .3;
    const tail = (side < 0
      ? ` C ${last + (xo - last) * .42} ${mid - A * 1.15}, ${xo} ${mid - A * 1.15}, ${xo} ${yTurn}`
      : ` C ${last + (xo - last) * .42} ${mid + A * .6}, ${xo} ${mid + A * .3}, ${xo} ${yTurn}`)
      + ` C ${xo} ${yTurn + (h - yTurn) * .5}, ${xEnd} ${yTurn + (h - yTurn) * .5}, ${xEnd} ${h}`;
    // Vågen fram till sista steget ritas från vänster (klipps i sidled). Sista svängen ritas
    // längs linjen, uppifrån och ner, ovanpå korten i en egen svg
    const dMain = d;
    const d2 = `M ${last} ${mid}${tail} L ${xEnd} ${h + 40}`;
    d += tail + ` L ${xEnd} ${h + 40}`;
    sb.querySelectorAll('.sb-wave').forEach(e => e.remove());
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'sb-wave'); svg.setAttribute('width', W); svg.setAttribute('height', h); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><clipPath id="sb-clip"><rect x="0" y="0" width="0" height="${h}"/></clipPath></defs><path class="base" d="${d}"/><path class="ink" d="${dMain}" clip-path="url(#sb-clip)"/>`;
    track.prepend(svg);
    const top = document.createElementNS(svgNS, 'svg');
    top.setAttribute('class', 'sb-wave sb-wave-top'); top.setAttribute('width', W); top.setAttribute('height', h); top.setAttribute('aria-hidden', 'true');
    top.innerHTML = `<path class="ink" d="${d2}"/>`;
    track.append(top);
    const tailPath = top.querySelector('path'), tailLen = Math.ceil(tailPath.getTotalLength()) + 2;
    tailPath.style.strokeDasharray = `${tailLen} ${tailLen}`;
    tailPath.style.strokeDashoffset = tailLen;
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
    const cx = Math.round(vw / 2), travel = Math.max(0, xEnd - cx);
    if (link) { link.style.left = cx + 'px'; link.style.marginLeft = '-9px'; }
    sb.style.height = (travel + innerHeight) + 'px';
    geo = { xs, travel, vw, xEnd, last, clip: svg.querySelector('rect'), tailPath, tailLen, penEnd: travel + vw * .62 };
    tick();
  };

  const tick = () => {
    raf = 0;
    if (!geo) return;
    const top = sb.getBoundingClientRect().top;
    const p = geo.travel ? Math.min(1, Math.max(0, -top / geo.travel)) : 0;
    const tx = -Math.round(p * geo.travel);
    track.style.transform = `translate3d(${tx}px,0,0)`;
    const pen = -tx + geo.vw * .62;
    geo.clip.setAttribute('width', Math.max(0, Math.min(pen, geo.last)));
    // Sista svängen: andelen följer scrollen från sista steget till slutet av banan
    const tp = Math.min(1, Math.max(0, (pen - geo.last) / Math.max(1, geo.penEnd - geo.last)));
    geo.tailPath.style.strokeDashoffset = (geo.tailLen * (1 - tp)).toFixed(1);
    // Linjen ner till nästa sektion ritas när man scrollar vidare
    if (link) {
      const r = link.getBoundingClientRect();
      const f = p < 1 ? 0 : Math.min(1, Math.max(0, (innerHeight - r.top) / Math.max(1, r.height)));
      link.style.setProperty('--f', f.toFixed(3));
      link.classList.toggle('is-done', f >= 1);
    }
    steps.forEach((s, i) => s.classList.toggle('is-on', geo.xs[i] <= pen));
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const apply = () => {
    if (io) { io.disconnect(); io = null; }
    if (wide.matches && !reduce) {
      sb.classList.add('sb-on'); document.documentElement.classList.add('sb-pinned');
      layout();
      addEventListener('scroll', onScroll, { passive: true });
    } else {
      removeEventListener('scroll', onScroll); document.documentElement.classList.remove('sb-pinned');
      geo = null;
      narrow();
    }
  };
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(apply, 150); });
  wide.addEventListener?.('change', apply);
  if (document.fonts?.ready) document.fonts.ready.then(apply); else apply();
})();
