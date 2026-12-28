// Intresseanmälan på engagera-dig.html: kontrollerar svaren och sparar dem via
// RPC apply_volunteer (tabellen kan inte läsas eller skrivas direkt).
(() => {
  const form = document.querySelector('[data-vol-form]');
  if (!form || !window.supabase) return;
  const sb = window.supabase.createClient('https://psvjlxqdqcuhmafqorlv.supabase.co', 'sb_publishable_yuBvIFJ1sU3sfLpC0P3rmA_lNdgxITd', { auth: { persistSession: false } });
  const $ = s => form.querySelector(s);
  const sending = on => window.ueFormSending ? window.ueFormSending(form, on) : (btn.disabled = on);
  const btn = $('[data-submit]'), lbl = $('[data-submit-label]'), formErr = $('[data-form-error]');
  const f = form.elements;
  const picked = name => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);

  const rules = {
    areas: () => picked('areas').length > 0 || 'Välj minst ett område du vill arbeta med.',
    time: () => picked('time').length > 0 || 'Välj hur mycket tid du vill lägga.',
    events: () => picked('events').length > 0 || 'Svara på frågan om events.',
    name: () => f.name.value.trim().length >= 2 || 'Skriv ditt namn.',
    age: () => { const n = Number(f.age.value); return (f.age.value && Number.isInteger(n) && n >= 13 && n <= 99) || (f.age.value && n < 13 ? 'Du behöver vara minst 13 år för att anmäla dig.' : 'Skriv hur gammal du är.'); },
    email: () => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.email.value.trim()) || 'Skriv en giltig e-postadress, till exempel namn@exempel.se.',
    consent: () => f.consent.checked || 'Kryssa i rutan för att vi ska få spara dina svar.',
  };
  const groups = ['areas', 'time', 'events'];
  const target = n => groups.includes(n) ? $(`input[name="${n}"]`).closest('fieldset') : f[n];
  const check = n => {
    const res = rules[n](), msg = res === true ? '' : res;
    $(`#${n}-err`).textContent = msg;
    target(n).setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };
  ['name', 'age', 'email'].forEach(n => {
    f[n].addEventListener('blur', () => { if (f[n].value) check(n); });
    f[n].addEventListener('input', () => { if (f[n].getAttribute('aria-invalid') === 'true') check(n); });
  });
  [...groups, 'consent'].forEach(n => form.querySelectorAll(`input[name="${n}"]`).forEach(i => i.addEventListener('change', () => check(n))));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    formErr.hidden = true;
    const bad = Object.keys(rules).filter(n => !check(n));
    if (bad.length) { const t = target(bad[0]); (t.tagName === 'FIELDSET' ? t.querySelector('input') : t).focus(); return; }
    lbl.textContent = 'Skickar…'; sending(true);
    const { error } = await sb.rpc('apply_volunteer', {
      p_areas: picked('areas'), p_time: picked('time')[0], p_events: picked('events')[0],
      p_name: f.name.value, p_age: Number(f.age.value), p_email: f.email.value,
      p_experience: f.experience.value || null, p_message: f.message.value || null,
    });
    sending(false); lbl.textContent = 'Skicka anmälan';
    if (error) {
      formErr.textContent = error.code === 'P0001' && error.message ? error.message : 'Det gick inte att skicka just nu. Försök igen eller mejla hej@ungekonom.se.';
      formErr.hidden = false;
      return;
    }
    $('[data-done-email]').textContent = f.email.value.trim();
    if (window.ueFormSent) window.ueFormSent(form);
    else { $('[data-form-body]').hidden = true; const done = $('[data-form-done]'); done.hidden = false; done.focus(); }
  });
})();
