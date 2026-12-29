// Formulären som korta frågor steg för steg: demo.html, demo-gymnasiet.html och intresseanmälan på engagera-dig.html.
// Lärare sparas via RPC request_demo, skolor via request_school_demo (kind = 'skola'), anmälningar via apply_volunteer.
// Tabellerna kan inte läsas eller skrivas direkt.
(() => {
  const form = document.querySelector('[data-quiz]');
  if (!form || !window.supabase) return;
  const kind = form.dataset.quiz;
  const sb = window.supabase.createClient('https://psvjlxqdqcuhmafqorlv.supabase.co', 'sb_publishable_yuBvIFJ1sU3sfLpC0P3rmA_lNdgxITd', { auth: { persistSession: false } });
  const $ = s => form.querySelector(s);
  const f = form.elements;
  const steps = [...form.querySelectorAll('[data-step]')];
  const back = $('[data-qz-back]'), next = $('[data-qz-next]'), count = $('[data-qz-count]'), bar = $('[data-qz-bar]');
  const btn = $('[data-submit]'), lbl = $('[data-submit-label]'), formErr = $('[data-form-error]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const picked = n => (form.querySelector(`input[name="${n}"]:checked`) || {}).value || '';
  const pickedAll = n => [...form.querySelectorAll(`input[name="${n}"]:checked`)].map(i => i.value);
  const sending = on => window.ueFormSending ? window.ueFormSending(form, on) : (btn.disabled = on);

  const rules = {
    subject: () => !!picked('subject') || 'Välj ett ämne.',
    role: () => !!picked('role') || 'Välj din roll.',
    teachers: () => !!picked('teachers') || 'Välj ungefär hur många lärare som vill vara med.',
    format: () => !!picked('format') || 'Välj hur ni vill ha demon.',
    areas: () => pickedAll('areas').length > 0 || 'Välj minst ett område du vill arbeta med.',
    time: () => !!picked('time') || 'Välj hur mycket tid du vill lägga.',
    events: () => !!picked('events') || 'Svara på frågan om events.',
    age: () => { const v = f.age.value, n = Number(v); return (v && Number.isInteger(n) && n >= 13 && n <= 99) || (v && n < 13 ? 'Du behöver vara minst 13 år för att anmäla dig.' : 'Skriv hur gammal du är.'); },
    school: () => f.school.value.trim().length >= 2 || 'Skriv vilken skola det gäller.',
    name: () => f.name.value.trim().length >= 2 || 'Skriv ditt namn.',
    email: () => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.email.value.trim()) || `Skriv en giltig e-postadress, till exempel namn@${kind === 'engagera' ? 'exempel' : 'skola'}.se.`,
    consent: () => f.consent.checked || `Kryssa i rutan för att vi ska få spara dina ${kind === 'engagera' ? 'svar' : 'uppgifter'}.`,
  };
  const isGroup = n => !!form.querySelector(`input[type="radio"][name="${n}"], input[type="checkbox"][name="${n}"]:not([name="consent"])`);
  const target = n => isGroup(n) ? form.querySelector(`input[name="${n}"]`).closest('fieldset') : f[n];
  const check = n => {
    const res = rules[n](), msg = res === true ? '' : res;
    const err = $(`#${n}-err`); if (err) err.textContent = msg;
    target(n).setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };
  // Vilka svar som hör till varje steg
  const namesIn = step => [...new Set([...step.querySelectorAll('input[name]')].map(i => i.name))].filter(n => rules[n]);

  let cur = 0;
  const show = (i, dir = 1) => {
    const from = steps[cur];
    cur = i;
    steps.forEach((s, k) => { s.hidden = k !== i; s.classList.remove('qz-in', 'qz-in-back'); });
    const to = steps[i];
    if (!reduce && from !== to) { void to.offsetWidth; to.classList.add(dir > 0 ? 'qz-in' : 'qz-in-back'); }
    const last = i === steps.length - 1;
    back.hidden = i === 0;
    next.hidden = last;
    count.textContent = `Fråga ${i + 1} av ${steps.length}`;
    bar.style.width = `${((i + 1) / steps.length) * 100}%`;
    const first = to.querySelector('input:checked') || to.querySelector('input:not([type="radio"]), input[type="radio"]');
    if (first && from !== to) setTimeout(() => first.focus({ preventScroll: true }), reduce ? 0 : 60);
  };
  const stepOk = i => {
    const bad = namesIn(steps[i]).filter(n => n !== 'consent' && !check(n));
    if (bad.length) { const t = target(bad[0]); (t.tagName === 'FIELDSET' ? t.querySelector('input') : t).focus(); return false; }
    return true;
  };
  const goNext = () => { if (stepOk(cur) && cur < steps.length - 1) show(cur + 1, 1); };

  next.addEventListener('click', goNext);
  back.addEventListener('click', () => { if (cur > 0) show(cur - 1, -1); });
  // Ett val i en fråga med alternativ går vidare av sig självt
  form.querySelectorAll('input[type="radio"]').forEach(r => r.addEventListener('change', () => {
    check(r.name);
    const at = cur;
    setTimeout(() => { if (cur === at && cur < steps.length - 1) show(cur + 1, 1); }, reduce ? 0 : 280);
  }));
  ['school', 'name', 'age', 'email'].forEach(n => {
    if (!f[n]) return;
    f[n].addEventListener('input', () => { if (f[n].getAttribute('aria-invalid') === 'true') check(n); });
  });
  form.querySelectorAll('input[type="checkbox"][name="areas"]').forEach(c => c.addEventListener('change', () => check('areas')));
  f.consent.addEventListener('change', () => check('consent'));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    // Enter i ett fält före sista frågan går till nästa fråga
    if (cur < steps.length - 1) { goNext(); return; }
    formErr.hidden = true;
    const bad = steps.map(namesIn).flat().filter(n => !check(n));
    if (bad.length) {
      const at = steps.findIndex(s => namesIn(s).includes(bad[0]));
      if (at !== cur) show(at, -1);
      const t = target(bad[0]); (t.tagName === 'FIELDSET' ? t.querySelector('input') : t).focus();
      return;
    }
    lbl.textContent = 'Skickar…'; sending(true);
    const { error } = kind === 'engagera'
      ? await sb.rpc('apply_volunteer', {
          p_areas: pickedAll('areas'), p_time: picked('time'), p_events: picked('events'),
          p_name: f.name.value, p_age: Number(f.age.value), p_email: f.email.value,
          p_experience: null, p_message: null,
        })
      : kind === 'skola'
      ? await sb.rpc('request_school_demo', {
          p_name: f.name.value, p_role: picked('role'), p_school: f.school.value, p_email: f.email.value,
          p_teachers: picked('teachers'), p_format: picked('format'),
          p_city: null, p_phone: null, p_timing: null, p_message: null,
        })
      : await sb.rpc('request_demo', {
          p_name: f.name.value, p_school: f.school.value, p_email: f.email.value,
          p_phone: null, p_role: picked('subject') || null, p_message: null,
        });
    sending(false); lbl.textContent = kind === 'engagera' ? 'Skicka anmälan' : 'Skicka förfrågan';
    if (error) {
      formErr.textContent = error.code === 'P0001' && error.message ? error.message : 'Det gick inte att skicka just nu. Försök igen eller mejla hej@ungekonom.se.';
      formErr.hidden = false;
      return;
    }
    $('[data-done-email]').textContent = f.email.value.trim();
    $('.qz-nav').hidden = true;
    if (window.ueFormSent) window.ueFormSent(form);
    else { $('[data-form-body]').hidden = true; const done = $('[data-form-done]'); done.hidden = false; done.focus(); }
  });

  show(0);
})();
