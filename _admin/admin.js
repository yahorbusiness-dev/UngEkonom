// Adminpanel. Not published on GitHub Pages (folders starting with "_" are
// skipped); it is opened from a Claude session, see CLAUDE.md. Every action goes
// through the "admin" Edge Function, which checks server-side that the caller is
// an admin; this page only renders.
const SUPABASE_URL = 'https://psvjlxqdqcuhmafqorlv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_yuBvIFJ1sU3sfLpC0P3rmA_lNdgxITd';
// Captcha is OFF in Supabase for now; put the public site key back here to turn it on
const HCAPTCHA_SITE_KEY = '';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ROLE_LABEL = { student: 'Elev', teacher: 'Lärare', admin: 'Admin', pending: 'Vill bli lärare', rejected: 'Nekad lärare' };
const ROLE_CHIP = {
  student: 'bg-primary-tint text-primary-deep',
  teacher: 'bg-positive-wash text-secondary',
  admin: 'bg-text-primary text-on-primary',
  pending: 'bg-[#FEF3C7] text-[#B45309]',
  rejected: 'bg-surface-subdued text-text-tertiary',
};
const LOG_LABEL = {
  reset_account: 'Nollställde', delete_user: 'Tog bort',
  send_password_reset: 'Skickade återställningslänk till',
  create_school: 'Skapade skolan', delete_school: 'Tog bort skolan',
  set_teacher_school: 'Kopplade till skola:', remove_teacher_school: 'Kopplade bort från skola:',
  approve_teacher: 'Godkände läraren', reject_teacher: 'Nekade läraren', revoke_teacher: 'Tog bort lärarbehörighet för',
  upload_teacher_file: 'Laddade upp lärarfil för', remove_teacher_file: 'Tog bort lärarfilen för',
  set_demo_status: 'Ändrade status på demoförfrågan från', delete_demo_request: 'Tog bort demoförfrågan från',
  set_volunteer_status: 'Ändrade status på intresseanmälan från', delete_volunteer_application: 'Tog bort intresseanmälan från',
};
const TEACHERISH = new Set(['teacher', 'pending', 'rejected']);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = d => d ? new Date(d).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const fmtDateTime = d => d ? new Date(d).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';
function ago(d) {
  if (!d) return 'Aldrig';
  const days = Math.floor((Date.now() - new Date(d)) / 86400000);
  return days <= 0 ? 'Idag' : days === 1 ? 'Igår' : days < 30 ? `${days} dagar sedan` : fmtDate(d);
}
function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '–';
}
const roleChip = r => `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full ${ROLE_CHIP[r] || ROLE_CHIP.student} font-caption-micro text-caption-micro">${ROLE_LABEL[r] || r}</span>`;

async function api(action, id) {
  const { data, error } = await sb.functions.invoke('admin', { body: { action, id } });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch (e) { /* not JSON */ }
    throw new Error(msg);
  }
  return data;
}

function toast(message, kind = 'info') {
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.className = `fixed left-1/2 -translate-x-1/2 bottom-6 z-[90] px-4 py-3 rounded-xl shadow-lg font-label-md text-label-md ${kind === 'error' ? 'bg-critical-danger text-on-primary' : 'bg-text-primary text-on-primary'}`;
  el.style.maxWidth = 'calc(100% - 32px)';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function modal(html, { wide = false } = {}) {
  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  overlay.innerHTML = `<div class="bg-surface-card rounded-2xl shadow-lg w-full p-space-lg md:p-space-xl" style="max-width:${wide ? 720 : 440}px;max-height:calc(100vh - 32px);overflow:auto">${html}</div>`;
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onEsc); };
  const onEsc = e => { if (e.key === 'Escape') close(); };
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  overlay.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  document.addEventListener('keydown', onEsc);
  document.body.appendChild(overlay);
  return { el: overlay, close };
}

// Confirm dialog; with `typeToConfirm` the button stays disabled until the word is typed
function confirmDialog({ title, text, confirmLabel, danger, typeToConfirm }) {
  return new Promise(resolve => {
    const m = modal(`
      <h2 class="font-headline-2 text-headline-2 text-text-primary">${title}</h2>
      <p class="font-body-regular text-body-regular text-text-secondary mt-2">${text}</p>
      ${typeToConfirm ? `<label class="block mt-space-md font-label-md text-label-md text-text-secondary">Skriv <strong class="text-text-primary">${typeToConfirm}</strong> för att bekräfta
        <input data-confirm-input type="text" autocomplete="off" class="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-border-subtle bg-surface-subdued/50 font-body-regular text-body-regular focus:outline-none focus:ring-2 focus:ring-primary-container"/></label>` : ''}
      <div class="flex flex-wrap justify-end gap-2 mt-space-lg">
        <button type="button" data-close class="px-5 py-2.5 rounded-xl bg-surface-subdued hover:bg-surface-container text-text-primary font-label-md text-label-md">Avbryt</button>
        <button type="button" data-ok ${typeToConfirm ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl ${danger ? 'bg-critical-danger hover:opacity-90' : 'bg-primary-container hover:bg-primary-deep'} text-on-primary font-label-md text-label-md disabled:opacity-40 disabled:cursor-not-allowed">${confirmLabel}</button>
      </div>`);
    let done = false;
    const finish = v => { if (!done) { done = true; resolve(v); } };
    const ok = m.el.querySelector('[data-ok]');
    const input = m.el.querySelector('[data-confirm-input]');
    if (input) {
      input.addEventListener('input', () => { ok.disabled = input.value.trim().toUpperCase() !== typeToConfirm; });
      input.focus();
    }
    ok.addEventListener('click', () => { finish(true); m.close(); });
    new MutationObserver((_, obs) => { if (!m.el.isConnected) { obs.disconnect(); finish(false); } }).observe(document.body, { childList: true });
  });
}

function renderAccountMenu(user) {
  const avatar = document.getElementById('hdr-avatar');
  avatar.textContent = initials(user.user_metadata?.display_name || user.email);
  const wrap = document.createElement('div');
  wrap.className = 'relative';
  avatar.parentNode.insertBefore(wrap, avatar);
  wrap.appendChild(avatar);
  const menu = document.createElement('div');
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.className = 'absolute right-0 top-full mt-2 w-64 bg-surface-card rounded-2xl shadow-lg border border-border-subtle p-2 z-[60]';
  menu.innerHTML = `
    <div class="px-3 py-2.5 border-b border-border-subtle mb-1">
      <p class="font-label-md text-label-md text-text-primary truncate">${esc(user.user_metadata?.display_name || 'Admin')}</p>
      <p class="font-caption-micro text-caption-micro text-text-tertiary truncate">${esc(user.email)}</p>
    </div>
    <button type="button" role="menuitem" data-signout class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left font-label-md text-label-md text-critical-danger hover:bg-[#FEF2F2] transition-colors">
      <span class="material-symbols-outlined text-[20px]">logout</span>Logga ut
    </button>`;
  wrap.appendChild(menu);
  const setOpen = open => { menu.hidden = !open; avatar.setAttribute('aria-expanded', String(open)); };
  avatar.addEventListener('click', e => { e.stopPropagation(); setOpen(menu.hidden); });
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  menu.querySelector('[data-signout]').addEventListener('click', async e => {
    e.currentTarget.disabled = true;
    await forceSignOut();
    location.reload();
  });
}

// Signs out this browser only. supabase-js keeps the stored session when the
// sign-out request fails (network error, already revoked session it can't
// refresh), so the stored token is cleared by hand as well.
async function forceSignOut() {
  try { await sb.auth.signOut({ scope: 'local' }); } catch (err) { /* cleared below */ }
  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith('sb-') && k.includes('-auth-token'))
      .forEach(k => localStorage.removeItem(k));
  } catch (err) { /* storage unavailable */ }
}

function initAccounts(me, root) {
  const state = { users: [], log: [], filter: 'all', query: '', loading: true, error: null };

  async function load() {
    state.loading = true;
    render();
    try {
      const data = await api('list');
      state.users = (data.users || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      state.log = data.log || [];
      state.error = null;
    } catch (err) {
      state.error = err.message;
    }
    state.loading = false;
    render();
  }

  function render() {
    const { users } = state;
    const count = r => users.filter(u => u.role === r).length;
    const active7 = users.filter(u => u.last_sign_in_at && Date.now() - new Date(u.last_sign_in_at) < 7 * 86400000).length;
    const q = state.query.trim().toLowerCase();
    const visible = users
      .filter(u => state.filter === 'all' || u.role === state.filter)
      .filter(u => !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));

    const stat = (icon, value, label) => `
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col gap-1">
        <span class="material-symbols-outlined text-[22px] text-primary-container">${icon}</span>
        <span class="font-headline-1 text-headline-1 text-text-primary mt-1">${state.loading ? '…' : value}</span>
        <span class="font-label-md text-label-md text-text-secondary">${label}</span>
      </div>`;
    const filterBtn = (key, label, n) => `<button type="button" data-filter="${key}" class="px-3 py-1.5 rounded-full font-label-md text-[12px] transition-colors ${state.filter === key ? 'bg-text-primary text-on-primary' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${label} <span class="opacity-60">${n}</span></button>`;

    let tableBody;
    if (state.loading) tableBody = `<tr><td colspan="7" class="py-8 text-center font-body-regular text-[14px] text-text-tertiary">Hämtar konton…</td></tr>`;
    else if (state.error) tableBody = `<tr><td colspan="7" class="py-8 text-center font-body-regular text-[14px] text-critical-danger">Kunde inte hämta konton: ${esc(state.error)}</td></tr>`;
    else if (!visible.length) tableBody = `<tr><td colspan="7" class="py-8 text-center font-body-regular text-[14px] text-text-tertiary">Inga konton matchar.</td></tr>`;
    else tableBody = visible.map(u => `
      <tr class="border-t border-border-subtle hover:bg-bg-root cursor-pointer" data-user="${u.id}">
        <td class="py-3 pr-4">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-8 h-8 shrink-0 rounded-full bg-surface-subdued flex items-center justify-center font-label-md text-[12px] text-text-primary">${initials(u.name || u.email)}</div>
            <div class="min-w-0"><p class="font-label-md text-[14px] text-text-primary truncate">${esc(u.name || '–')}${u.id === me.id ? ' <span class="text-text-tertiary font-normal">(du)</span>' : ''}</p><p class="font-caption-micro text-caption-micro text-text-tertiary truncate">${esc(u.email)}</p></div>
          </div>
        </td>
        <td class="py-3 pr-4">${roleChip(u.role)}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${fmtDate(u.created_at)}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${ago(u.last_sign_in_at)}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-primary">${TEACHERISH.has(u.role) ? '–' : `${u.xp} XP`}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-primary">${TEACHERISH.has(u.role) ? '–' : `${u.completed} klara${u.quiz !== null ? `, ${u.quiz} %` : ''}`}</td>
        <td class="py-3 text-right"><span class="inline-flex items-center gap-0.5 font-label-md text-[13px] text-primary-container">Visa<span class="material-symbols-outlined text-[18px]">chevron_right</span></span></td>
      </tr>`).join('');

    const pending = users.filter(u => u.role === 'pending').sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const requestsHtml = state.loading || state.error ? '' : `
      <div class="mb-space-xl">
        <div class="flex items-center gap-2 mb-space-md">
          <h2 class="font-headline-2 text-headline-2 text-text-primary">Lärarförfrågningar</h2>
          ${pending.length ? `<span class="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-label-md text-[12px]">${pending.length}</span>` : ''}
        </div>
        ${pending.length ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">${pending.map(u => `
          <div class="bg-surface-card rounded-2xl shadow-sm border border-[#FDE68A] p-space-lg flex flex-col gap-space-md">
            <div class="flex items-start gap-3 min-w-0">
              <div class="w-10 h-10 shrink-0 rounded-full bg-[#FEF3C7] text-[#B45309] flex items-center justify-center font-label-md text-[13px]">${initials(u.name || u.email)}</div>
              <div class="min-w-0">
                <p class="font-label-md text-[15px] text-text-primary truncate">${esc(u.name || '–')}</p>
                <p class="font-body-regular text-[14px] text-text-secondary truncate">${esc(u.email)}</p>
                <p class="font-caption-micro text-caption-micro text-text-tertiary mt-1"><span class="material-symbols-outlined text-[14px] align-[-3px]">domain</span> ${esc(u.school || 'Ingen skola angiven')}, ansökte ${fmtDate(u.created_at)}</p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" data-approve="${u.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-colors"><span class="material-symbols-outlined text-[18px]">check</span>Godkänn</button>
              <button type="button" data-reject="${u.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-label-md transition-colors"><span class="material-symbols-outlined text-[18px]">close</span>Neka</button>
              <button type="button" data-user-open="${u.id}" class="inline-flex items-center px-3 py-2 rounded-xl text-primary-container  font-label-md text-label-md">Visa konto</button>
            </div>
          </div>`).join('')}</div>`
        : '<div class="bg-surface-card rounded-2xl shadow-sm px-space-lg py-space-md flex items-center gap-2 font-body-regular text-[14px] text-text-tertiary"><span class="material-symbols-outlined text-[18px] text-positive-spruce">check_circle</span>Inga lärare väntar på granskning.</div>'}
      </div>`;

    const logHtml = state.log.length
      ? state.log.map(l => `<li class="flex items-center justify-between gap-4 py-2.5 border-t border-border-subtle first:border-0"><span class="font-body-regular text-[14px] text-text-primary">${LOG_LABEL[l.action] || esc(l.action)} <strong>${esc(l.target_email || '–')}</strong></span><span class="font-caption-micro text-caption-micro text-text-tertiary whitespace-nowrap">${fmtDateTime(l.created_at)}</span></li>`).join('')
      : '<li class="py-2.5 font-body-regular text-[14px] text-text-tertiary">Inga händelser än.</li>';

    root.innerHTML = `
      ${requestsHtml}
      <div class="flex justify-end -mt-2 mb-space-md">
        <button type="button" data-refresh class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-card border border-border-subtle hover:bg-surface-subdued font-label-md text-label-md text-text-secondary transition-colors"><span class="material-symbols-outlined text-[18px]">refresh</span>Uppdatera</button>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        ${stat('group', users.length, 'Konton totalt')}
        ${stat('school', count('student'), 'Elever')}
        ${stat('co_present', count('teacher'), 'Lärare')}
        ${stat('login', active7, 'Inloggade senaste 7 dagarna')}
      </div>
      <div class="mt-12">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md mb-space-md">
          <h2 class="font-headline-2 text-headline-2 text-text-primary">Konton</h2>
          <div class="flex flex-wrap items-center gap-2">
            ${filterBtn('all', 'Alla', users.length)}
            ${filterBtn('student', 'Elever', count('student'))}
            ${filterBtn('teacher', 'Lärare', count('teacher'))}
            ${filterBtn('pending', 'Väntar', count('pending'))}
            ${filterBtn('admin', 'Admin', count('admin'))}
            <label class="relative"><span class="material-symbols-outlined text-[18px] text-text-tertiary absolute left-2.5 top-1/2 -translate-y-1/2">search</span><input data-search type="search" placeholder="Sök namn eller e-post" value="${esc(state.query)}" class="pl-8 pr-3 py-1.5 w-52 rounded-full border border-border-subtle bg-surface-card font-body-regular text-[13px] focus:outline-none focus:border-primary-container"/></label>
          </div>
        </div>
        <div class="bg-surface-card rounded-2xl shadow-sm px-space-lg py-2 overflow-x-auto">
          <table class="w-full text-left min-w-[760px]">
            <thead><tr class="font-caption-micro text-caption-micro text-text-tertiary uppercase tracking-wide">
              <th class="py-3 pr-4 font-semibold">Konto</th><th class="py-3 pr-4 font-semibold">Roll</th><th class="py-3 pr-4 font-semibold">Skapat</th><th class="py-3 pr-4 font-semibold">Senast inloggad</th><th class="py-3 pr-4 font-semibold">XP</th><th class="py-3 pr-4 font-semibold">Lektioner</th><th></th>
            </tr></thead>
            <tbody>${tableBody}</tbody>
          </table>
        </div>
      </div>
      <div class="mt-12">
        <h2 class="font-headline-2 text-headline-2 text-text-primary mb-space-md">Senaste admin-händelser</h2>
        <ul class="bg-surface-card rounded-2xl shadow-sm px-space-lg py-2">${logHtml}</ul>
      </div>`;

    root.querySelector('[data-refresh]').addEventListener('click', load);
    root.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.filter; render(); }));
    root.querySelectorAll('[data-user]').forEach(tr => tr.addEventListener('click', () => openUser(tr.dataset.user)));
    root.querySelectorAll('[data-user-open]').forEach(b => b.addEventListener('click', () => openUser(b.dataset.userOpen)));
    root.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', () => reviewTeacher(b.dataset.approve, true)));
    root.querySelectorAll('[data-reject]').forEach(b => b.addEventListener('click', () => reviewTeacher(b.dataset.reject, false)));
    const search = root.querySelector('[data-search]');
    search.addEventListener('input', () => {
      state.query = search.value;
      const pos = search.selectionStart;
      render();
      const again = root.querySelector('[data-search]');
      again.focus();
      again.setSelectionRange(pos, pos);
    });
  }

  // Approve or reject a teacher request (also used to revoke an approved teacher)
  async function reviewTeacher(id, approve, after) {
    const u = state.users.find(x => x.id === id) || {};
    const revoking = !approve && u.role === 'teacher';
    const ok = await confirmDialog(approve
      ? { title: 'Godkänn lärare?', text: `<strong>${esc(u.email)}</strong>${u.school ? ` (${esc(u.school)})` : ''} får tillgång till lärarvyn nästa gång hen loggar in.`, confirmLabel: 'Godkänn' }
      : revoking
        ? { title: 'Ta bort lärarbehörighet?', text: `<strong>${esc(u.email)}</strong> förlorar tillgången till lärarvyn. Kontot finns kvar.`, confirmLabel: 'Ta bort behörighet', danger: true }
        : { title: 'Neka lärare?', text: `<strong>${esc(u.email)}</strong> får inte tillgång till lärarvyn. Kontot finns kvar och du kan godkänna det senare.`, confirmLabel: 'Neka', danger: true });
    if (!ok) return;
    try {
      await api(approve ? 'approve_teacher' : 'reject_teacher', id);
      toast(approve ? 'Läraren är godkänd.' : revoking ? 'Lärarbehörigheten är borttagen.' : 'Förfrågan är nekad.');
      await load();
      if (after) after();
    } catch (err) { toast(`Det gick inte: ${err.message}`, 'error'); }
  }

  async function openUser(id) {
    const listed = state.users.find(u => u.id === id) || {};
    const m = modal(`<p class="font-body-regular text-body-regular text-text-secondary">Hämtar ${esc(listed.email || 'kontot')}…</p>`, { wide: true });
    let data;
    try { data = await api('detail', id); } catch (err) {
      m.el.firstElementChild.innerHTML = `<p class="font-body-regular text-body-regular text-critical-danger">Kunde inte hämta kontot: ${esc(err.message)}</p><div class="flex justify-end mt-space-lg"><button type="button" class="px-5 py-2.5 rounded-xl bg-surface-subdued font-label-md text-label-md" data-x>Stäng</button></div>`;
      m.el.querySelector('[data-x]').addEventListener('click', m.close);
      return;
    }
    const { user, profile = {}, progress = [] } = data;
    const p = profile || {};
    const isTeacher = TEACHERISH.has(user.role);
    const canDelete = user.role !== 'admin' && user.id !== me.id;
    const reviewButtons = user.role === 'pending' || user.role === 'rejected'
      ? `<button type="button" data-act="approve" class="${'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-label-md text-label-md transition-colors'} bg-primary-container hover:bg-primary-deep text-on-primary"><span class="material-symbols-outlined text-[18px]">check</span>Godkänn som lärare</button>
         ${user.role === 'pending' ? `<button type="button" data-act="reject" class="${'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-label-md text-label-md transition-colors'} border border-border-subtle hover:bg-surface-subdued text-text-secondary"><span class="material-symbols-outlined text-[18px]">close</span>Neka</button>` : ''}`
      : user.role === 'teacher'
        ? `<button type="button" data-act="reject" class="${'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-label-md text-label-md transition-colors'} border border-border-subtle hover:bg-surface-subdued text-text-secondary"><span class="material-symbols-outlined text-[18px]">person_remove</span>Ta bort lärarbehörighet</button>`
        : '';
    const statusChip = s => s === 'completed'
      ? '<span class="px-2 py-0.5 rounded-full bg-positive-wash text-secondary font-caption-micro text-caption-micro">Klar</span>'
      : s === 'in_progress'
        ? '<span class="px-2 py-0.5 rounded-full bg-primary-tint text-primary-deep font-caption-micro text-caption-micro">Pågår</span>'
        : '<span class="px-2 py-0.5 rounded-full bg-surface-subdued text-text-tertiary font-caption-micro text-caption-micro">Ej startad</span>';
    const tile = (v, l) => `<div class="bg-bg-root rounded-xl p-3"><p class="font-headline-3 text-headline-3 text-text-primary">${v}</p><p class="font-caption-micro text-caption-micro text-text-tertiary">${l}</p></div>`;
    const row = (l, v) => `<div class="flex justify-between gap-4 py-2 border-b border-border-subtle last:border-0"><span class="font-body-regular text-[14px] text-text-secondary">${l}</span><span class="font-label-md text-[14px] text-text-primary text-right">${v}</span></div>`;
    const btn = 'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-label-md text-label-md transition-colors';

    m.el.firstElementChild.innerHTML = `
      <div class="flex items-start justify-between gap-space-md">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-12 h-12 shrink-0 rounded-full bg-primary-tint text-primary-deep flex items-center justify-center font-headline-3 text-headline-3">${initials(p.display_name || user.email)}</div>
          <div class="min-w-0">
            <h2 class="font-headline-2 text-headline-2 text-text-primary truncate">${esc(p.display_name || '–')}</h2>
            <p class="font-body-regular text-[14px] text-text-secondary truncate">${esc(user.email)} ${roleChip(user.role)}</p>
          </div>
        </div>
        <button type="button" data-close aria-label="Stäng" class="w-9 h-9 shrink-0 rounded-full hover:bg-surface-subdued flex items-center justify-center text-text-secondary"><span class="material-symbols-outlined text-[20px]">close</span></button>
      </div>
      <div class="bg-bg-root rounded-xl px-space-md mt-space-lg">
        ${row('Skapat', fmtDate(user.created_at))}
        ${row('Senast inloggad', ago(user.last_sign_in_at))}
        ${isTeacher ? row('Skola', esc(user.school || '–')) : row('Senast aktiv i en lektion', p.last_active_date ? fmtDate(p.last_active_date) : '–')}
      </div>
      ${isTeacher ? '' : `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-space-md">
        ${tile(`${p.xp ?? 0}`, 'XP')}
        ${tile(`${p.streak_days ?? 0}`, 'Streak (dagar)')}
        ${tile(`${p.best_streak_days ?? 0}`, 'Bästa streak')}
        ${tile(`${progress.filter(x => x.status === 'completed').length}`, 'Klara lektioner')}
      </div>
      <h3 class="font-headline-3 text-headline-3 text-text-primary mt-space-lg mb-2">Lektioner</h3>
      ${progress.length ? `<div class="border border-border-subtle rounded-xl divide-y divide-border-subtle">${progress.map(x => `
        <div class="flex items-center justify-between gap-3 px-space-md py-2.5">
          <div class="min-w-0"><p class="font-label-md text-[14px] text-text-primary truncate">${esc(x.title)}</p><p class="font-caption-micro text-caption-micro text-text-tertiary">${x.completed_at ? 'Klar ' + fmtDate(x.completed_at) : 'Uppdaterad ' + fmtDate(x.updated_at)}</p></div>
          <div class="flex items-center gap-3 shrink-0"><span class="font-body-regular text-[14px] ${x.quiz_score !== null && x.quiz_score < 70 ? 'text-[#B45309] font-semibold' : 'text-text-secondary'}">${x.quiz_score !== null ? x.quiz_score + '%' : '–'}</span>${statusChip(x.status)}</div>
        </div>`).join('')}</div>` : '<p class="font-body-regular text-[14px] text-text-tertiary">Har inte påbörjat någon lektion än.</p>'}`}
      <h3 class="font-headline-3 text-headline-3 text-text-primary mt-space-lg mb-2">Åtgärder</h3>
      <div class="flex flex-wrap gap-2">
        ${reviewButtons}
        <button type="button" data-act="reset-password" class="${btn} bg-surface-subdued hover:bg-surface-container text-text-primary"><span class="material-symbols-outlined text-[18px]">lock_reset</span>Skicka återställningslänk</button>
        ${isTeacher ? '' : `<button type="button" data-act="reset-account" class="${btn} bg-surface-subdued hover:bg-surface-container text-text-primary"><span class="material-symbols-outlined text-[18px]">restart_alt</span>Nollställ konto</button>`}
        ${canDelete ? `<button type="button" data-act="delete" class="${btn} border border-border-subtle hover:bg-[#FEF2F2] hover:border-[#FCA5A5] text-critical-danger"><span class="material-symbols-outlined text-[18px]">delete</span>Ta bort konto</button>` : ''}
      </div>`;
    m.el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', m.close));

    m.el.querySelector('[data-act="approve"]')?.addEventListener('click', () => reviewTeacher(user.id, true, () => { m.close(); openUser(user.id); }));
    m.el.querySelector('[data-act="reject"]')?.addEventListener('click', () => reviewTeacher(user.id, false, () => { m.close(); openUser(user.id); }));
    m.el.querySelector('[data-act="reset-password"]').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Skicka återställningslänk?',
        text: `Vi mejlar en länk till <strong>${esc(user.email)}</strong> där personen väljer ett nytt lösenord. Det nuvarande lösenordet fungerar tills dess.`,
        confirmLabel: 'Skicka länk',
      });
      if (!ok) return;
      try {
        await api('send_password_reset', user.id);
        toast(`Länken är skickad till ${user.email}.`);
        load();
      } catch (err) { toast(`Kunde inte skicka: ${err.message}`, 'error'); }
    });
    m.el.querySelector('[data-act="reset-account"]')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Nollställ konto?',
        text: `All XP, streak och lektionsframsteg för <strong>${esc(user.email)}</strong> raderas. Själva kontot och lösenordet finns kvar.`,
        confirmLabel: 'Nollställ',
        danger: true,
      });
      if (!ok) return;
      try {
        await api('reset_account', user.id);
        toast('Kontot är nollställt.');
        m.close();
        await load();
        openUser(user.id);
      } catch (err) { toast(`Kunde inte nollställa: ${err.message}`, 'error'); }
    });
    m.el.querySelector('[data-act="delete"]')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Ta bort konto?',
        text: `Kontot <strong>${esc(user.email)}</strong> och all dess data tas bort för gott. Det går inte att ångra.`,
        confirmLabel: 'Ta bort för gott',
        danger: true,
        typeToConfirm: 'TA BORT',
      });
      if (!ok) return;
      try {
        await api('delete_user', user.id);
        toast('Kontot är borttaget.');
        m.close();
        load();
      } catch (err) { toast(`Kunde inte ta bort: ${err.message}`, 'error'); }
    });
  }

  load();
}

// Page shell: title and tabs. Each tab renders into a fresh view element, so a
// late render from a tab you already left lands on a detached node.
function initShell(me) {
  const root = document.getElementById('admin-root');
  const tabs = [
    { key: 'konton', label: 'Konton', icon: 'group' },
    { key: 'skolor', label: 'Skolor', icon: 'domain' },
    { key: 'paket', label: 'Lektionspaket', icon: 'menu_book' },
    { key: 'mejl', label: 'Mejl', icon: 'mail' },
    { key: 'demo', label: 'Demoförfrågningar', icon: 'co_present' },
    { key: 'anmalan', label: 'Intresseanmälningar', icon: 'volunteer_activism' },
  ];
  let current = tabs.some(t => '#' + t.key === location.hash) ? location.hash.slice(1) : 'konton';
  root.innerHTML = `
    <div class="mb-space-lg">
      <h1 class="font-display-xl text-display-xl text-text-primary tracking-tight">Adminpanel</h1>
      <p class="font-body-regular text-body-regular text-text-secondary mt-1">Hantera konton, skolor, klasser, lektionspaket, mejl och anmälningar.</p>
    </div>
    <div class="flex gap-1 border-b border-border-subtle mb-space-xl overflow-x-auto" role="tablist" data-tabs></div>
    <div data-view-host></div>`;
  const tabBar = root.querySelector('[data-tabs]');
  const host = root.querySelector('[data-view-host]');
  function show(key) {
    current = key;
    history.replaceState(null, '', key === 'konton' ? location.pathname : '#' + key);
    tabBar.innerHTML = tabs.map(t => `
      <button type="button" role="tab" aria-selected="${t.key === current}" data-tab="${t.key}" class="inline-flex items-center gap-1.5 px-4 py-2.5 shrink-0 whitespace-nowrap border-b-2 font-label-md text-label-md transition-colors ${t.key === current ? 'border-primary-container text-primary-deep' : 'border-transparent text-text-secondary hover:text-text-primary'}">
        <span class="material-symbols-outlined text-[18px]">${t.icon}</span>${t.label}${t.demo ? '<span class="ml-1 px-1.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-semibold uppercase tracking-wide">Demo</span>' : ''}
      </button>`).join('');
    tabBar.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { if (b.dataset.tab !== current) show(b.dataset.tab); }));
    const view = document.createElement('div');
    host.replaceChildren(view);
    if (key === 'skolor') initSchools(view);
    else if (key === 'paket') initPackages(view);
    else if (key === 'mejl') initMail(view);
    else if (key === 'demo') initDemoRequests(view);
    else if (key === 'anmalan') initVolunteerApplications(view);
    else initAccounts(me, view);
  }
  show(current);
}

// ---------------------------------------------------------------------
// Skolor: real schools from the database. Admins create schools and attach
// approved teachers; teachers create their own classes (with a join code) in
// the teacher view, and students join with that code.
// ---------------------------------------------------------------------
async function schoolApi(action, extra = {}) {
  const { data, error } = await sb.functions.invoke('admin', { body: { action, ...extra } });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch (e) { /* not JSON */ }
    throw new Error(msg);
  }
  return data;
}

function initSchools(root) {
  const state = { schoolId: null, classId: null, data: null, error: null };
  const card = 'bg-surface-card rounded-2xl shadow-sm';
  const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-colors';
  const btnQuiet = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-label-md transition-colors';
  const tile = (icon, v, l) => `
    <div class="${card} p-space-lg flex flex-col gap-1">
      <span class="material-symbols-outlined text-[22px] text-primary-container">${icon}</span>
      <span class="font-headline-1 text-headline-1 text-text-primary mt-1">${v}</span>
      <span class="font-label-md text-label-md text-text-secondary">${l}</span>
    </div>`;
  const bar = pct => `<div class="h-1.5 bg-border-subtle rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${pct}%"></div></div>`;
  const crumbs = parts => `<nav class="flex flex-wrap items-center gap-1 font-label-md text-label-md text-text-secondary mb-space-md">${parts.map((p, i) => i < parts.length - 1
    ? `<button type="button" data-crumb="${i}" class="hover:text-primary-deep ">${esc(p)}</button><span class="material-symbols-outlined text-[16px] text-text-tertiary">chevron_right</span>`
    : `<span class="text-text-primary">${esc(p)}</span>`).join('')}</nav>`;
  const who = p => esc(p?.name || p?.email || '–');

  async function load() {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Hämtar skolor…</p>';
    try { state.data = await schoolApi('schools'); state.error = null; } catch (err) { state.error = err.message; }
    render();
  }
  const go = (schoolId = null, classId = null) => { state.schoolId = schoolId; state.classId = classId; render(); window.scrollTo({ top: 0 }); };

  function newSchoolDialog() {
    const m = modal(`
      <h2 class="font-headline-2 text-headline-2 text-text-primary">Ny skola</h2>
      <form data-new-school class="flex flex-col gap-space-md mt-space-md">
        <label class="flex flex-col gap-1.5 font-label-md text-label-md text-text-secondary">Namn
          <input name="name" required class="w-full px-4 py-2.5 rounded-xl border border-border-subtle bg-surface-subdued/50 font-body-regular text-body-regular text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container" placeholder="t.ex. Norra gymnasiet"/></label>
        <label class="flex flex-col gap-1.5 font-label-md text-label-md text-text-secondary">Ort (valfritt)
          <input name="city" class="w-full px-4 py-2.5 rounded-xl border border-border-subtle bg-surface-subdued/50 font-body-regular text-body-regular text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container" placeholder="t.ex. Stockholm"/></label>
        <div class="flex justify-end gap-2 mt-1">
          <button type="button" data-close class="${btnQuiet}">Avbryt</button>
          <button type="submit" class="${btnPrimary}">Skapa skola</button>
        </div>
      </form>`);
    const form = m.el.querySelector('[data-new-school]');
    form.name.focus();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      form.querySelector('[type=submit]').disabled = true;
      try {
        const { school } = await schoolApi('create_school', { name: form.name.value, city: form.city.value });
        m.close();
        toast(`Skolan ${school.name} är skapad.`);
        await load();
        go(school.id);
      } catch (err) { toast(err.message, 'error'); form.querySelector('[type=submit]').disabled = false; }
    });
  }

  async function setTeacherSchool(teacherId, schoolId, msg) {
    try {
      await schoolApi('set_teacher_school', { id: teacherId, school_id: schoolId });
      toast(msg);
      await load();
    } catch (err) { toast(err.message, 'error'); }
  }

  function renderList() {
    const { schools, teachers } = state.data;
    const classes = schools.flatMap(s => s.classes);
    const students = classes.reduce((a, c) => a + c.students, 0);
    const loose = teachers.filter(t => !t.school_id);
    root.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md mb-space-lg">
        <p class="font-body-regular text-body-regular text-text-secondary">Skapa skolan, koppla dess godkända lärare – lärarna skapar sedan sina klasser själva.</p>
        <button type="button" data-new class="${btnPrimary} self-start md:self-auto"><span class="material-symbols-outlined text-[18px]">add</span>Ny skola</button>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        ${tile('domain', schools.length, 'Skolor')}
        ${tile('groups', classes.length, 'Klasser')}
        ${tile('school', students, 'Elever i klasser')}
        ${tile('co_present', teachers.length - loose.length, 'Lärare kopplade')}
      </div>
      ${loose.length ? `
      <div class="mt-space-xl ${card} border border-[#FDE68A] p-space-lg">
        <h2 class="font-headline-3 text-headline-3 text-text-primary">Lärare utan skola</h2>
        <p class="font-body-regular text-[14px] text-text-secondary mt-1 mb-space-md">De kan inte skapa klasser förrän de är kopplade till en skola.</p>
        <div class="flex flex-col gap-2">${loose.map(t => `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-border-subtle first:border-0 pt-2 first:pt-0">
            <div class="min-w-0"><p class="font-label-md text-[14px] text-text-primary truncate">${who(t)}</p><p class="font-caption-micro text-caption-micro text-text-tertiary truncate">${esc(t.email)}${t.school ? `, angav ${esc(t.school)}` : ''}</p></div>
            <div class="flex gap-2 shrink-0">
              <select data-assign-select="${t.id}" class="px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px]" ${schools.length ? '' : 'disabled'}>
                ${schools.length ? schools.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('') : '<option>Skapa en skola först</option>'}
              </select>
              <button type="button" data-assign="${t.id}" class="${btnPrimary}" ${schools.length ? '' : 'disabled'}>Koppla</button>
            </div>
          </div>`).join('')}</div>
      </div>` : ''}
      <h2 class="font-headline-2 text-headline-2 text-text-primary mt-12 mb-space-md">Skolor</h2>
      ${schools.length ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${schools.map(s => {
        const n = s.classes.reduce((a, c) => a + c.students, 0);
        const prog = n ? Math.round(s.classes.reduce((a, c) => a + c.progress * c.students, 0) / n) : 0;
        return `<button type="button" data-school="${s.id}" class="text-left ${card} p-space-lg hover:shadow-md hover:ring-2 hover:ring-primary-fixed transition-all flex flex-col gap-space-md">
          <div class="w-11 h-11 rounded-xl bg-primary-tint text-primary-deep flex items-center justify-center"><span class="material-symbols-outlined text-[24px]">domain</span></div>
          <div><h3 class="font-headline-3 text-headline-3 text-text-primary">${esc(s.name)}</h3><p class="font-body-regular text-[14px] text-text-secondary">${esc(s.city || '–')}</p></div>
          <div class="flex flex-wrap gap-x-4 gap-y-1 font-caption-micro text-caption-micro text-text-secondary"><span>${s.classes.length} klasser</span><span>${n} elever</span><span>${s.teachers.length} lärare</span></div>
          <div class="flex flex-col gap-1.5"><div class="flex justify-between font-caption-micro text-caption-micro text-text-tertiary"><span>Snittprogress</span><span>${prog}%</span></div>${bar(prog)}</div>
        </button>`;
      }).join('')}</div>` : `<div class="${card} p-space-xl text-center"><p class="font-body-regular text-body-regular text-text-secondary">Inga skolor än. Skapa den första med <strong>Ny skola</strong>.</p></div>`}`;
    root.querySelector('[data-new]').addEventListener('click', newSchoolDialog);
    root.querySelectorAll('[data-school]').forEach(b => b.addEventListener('click', () => go(b.dataset.school)));
    root.querySelectorAll('[data-assign]').forEach(b => b.addEventListener('click', () => {
      const sel = root.querySelector(`[data-assign-select="${b.dataset.assign}"]`);
      setTeacherSchool(b.dataset.assign, sel.value, 'Läraren är kopplad till skolan.');
    }));
  }

  function renderSchool() {
    const s = state.data.schools.find(x => x.id === state.schoolId);
    if (!s) return go();
    const n = s.classes.reduce((a, c) => a + c.students, 0);
    const prog = n ? Math.round(s.classes.reduce((a, c) => a + c.progress * c.students, 0) / n) : 0;
    const free = state.data.teachers.filter(t => !t.school_id);
    root.innerHTML = `
      ${crumbs(['Skolor', s.name])}
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-lg">
        <div>
          <h2 class="font-headline-1 text-headline-1 text-text-primary">${esc(s.name)}</h2>
          <p class="font-body-regular text-body-regular text-text-secondary mt-1">${esc(s.city || 'Ingen ort angiven')}, skapad ${fmtDate(s.created_at)}</p>
        </div>
        <button type="button" data-delete-school class="${btnQuiet} self-start md:self-auto hover:!bg-[#FEF2F2] hover:border-[#FCA5A5] !text-critical-danger"><span class="material-symbols-outlined text-[18px]">delete</span>Ta bort skolan</button>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        ${tile('groups', s.classes.length, 'Klasser')}
        ${tile('school', n, 'Elever')}
        ${tile('co_present', s.teachers.length, 'Lärare')}
        ${tile('donut_large', `${prog}%`, 'Snittprogress')}
      </div>
      <h2 class="font-headline-2 text-headline-2 text-text-primary mt-12 mb-space-md">Lärare</h2>
      <div class="${card} px-space-lg py-2">
        ${s.teachers.length ? s.teachers.map(t => `
          <div class="flex items-center justify-between gap-3 py-3 border-t border-border-subtle first:border-0">
            <div class="flex items-center gap-3 min-w-0"><div class="w-8 h-8 shrink-0 rounded-full bg-positive-wash text-secondary flex items-center justify-center font-label-md text-[12px]">${initials(t.name || t.email)}</div>
              <div class="min-w-0"><p class="font-label-md text-[14px] text-text-primary truncate">${who(t)}</p><p class="font-caption-micro text-caption-micro text-text-tertiary truncate">${esc(t.email)}: ${s.classes.filter(c => c.teacher_id === t.id).map(c => esc(c.name)).join(', ') || 'inga klasser än'}</p></div></div>
            <button type="button" data-unlink="${t.id}" class="font-label-md text-[13px] text-text-secondary hover:text-critical-danger">Koppla bort</button>
          </div>`).join('') : '<p class="py-3 font-body-regular text-[14px] text-text-tertiary">Inga lärare kopplade än.</p>'}
        ${free.length ? `<div class="flex flex-col sm:flex-row gap-2 py-3 border-t border-border-subtle">
          <select data-link-select class="flex-1 px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px]">${free.map(t => `<option value="${t.id}">${who(t)} (${esc(t.email)})</option>`).join('')}</select>
          <button type="button" data-link class="${btnPrimary}"><span class="material-symbols-outlined text-[18px]">person_add</span>Koppla lärare</button>
        </div>` : '<p class="py-3 border-t border-border-subtle font-caption-micro text-caption-micro text-text-tertiary">Alla godkända lärare är redan kopplade. Godkänn nya lärare under Konton.</p>'}
      </div>
      <h2 class="font-headline-2 text-headline-2 text-text-primary mt-12 mb-space-md">Klasser</h2>
      ${s.classes.length ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${s.classes.map(c => `
        <button type="button" data-class="${c.id}" class="text-left ${card} p-space-lg hover:shadow-md hover:ring-2 hover:ring-primary-fixed transition-all flex flex-col gap-space-sm">
          <div class="flex items-center justify-between gap-2"><h3 class="font-headline-3 text-headline-3 text-text-primary">${esc(c.name)}</h3><span class="px-2 py-0.5 rounded-lg bg-surface-subdued font-label-md text-[12px] text-text-secondary tracking-wider">${esc(c.join_code)}</span></div>
          <p class="font-body-regular text-[14px] text-text-secondary">${who(c.teacher)}, ${c.students} elever</p>
          <div class="flex flex-col gap-1.5 mt-1"><div class="flex justify-between font-caption-micro text-caption-micro text-text-tertiary"><span>Progress</span><span>${c.progress}%</span></div>${bar(c.progress)}</div>
        </button>`).join('')}</div>` : `<div class="${card} p-space-lg"><p class="font-body-regular text-[14px] text-text-tertiary">Inga klasser än. Lärarna skapar sina klasser själva i lärarvyn.</p></div>`}`;
    root.querySelector('[data-crumb="0"]').addEventListener('click', () => go());
    root.querySelectorAll('[data-class]').forEach(b => b.addEventListener('click', () => go(s.id, b.dataset.class)));
    root.querySelector('[data-link]')?.addEventListener('click', () => setTeacherSchool(root.querySelector('[data-link-select]').value, s.id, 'Läraren är kopplad till skolan.'));
    root.querySelectorAll('[data-unlink]').forEach(b => b.addEventListener('click', async () => {
      const t = s.teachers.find(x => x.id === b.dataset.unlink);
      const ok = await confirmDialog({ title: 'Koppla bort läraren?', text: `<strong>${who(t)}</strong> kopplas bort från ${esc(s.name)}. Lärarens klasser och elever finns kvar.`, confirmLabel: 'Koppla bort', danger: true });
      if (ok) setTeacherSchool(t.id, null, 'Läraren är bortkopplad.');
    }));
    root.querySelector('[data-delete-school]').addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Ta bort skolan?', text: `<strong>${esc(s.name)}</strong> och alla dess klasser tas bort. Elevernas och lärarnas konton finns kvar.`, confirmLabel: 'Ta bort för gott', danger: true, typeToConfirm: 'TA BORT' });
      if (!ok) return;
      try { await schoolApi('delete_school', { school_id: s.id }); toast('Skolan är borttagen.'); await load(); go(); } catch (err) { toast(err.message, 'error'); }
    });
  }

  async function renderClass() {
    const s = state.data.schools.find(x => x.id === state.schoolId);
    const c = s?.classes.find(x => x.id === state.classId);
    if (!c) return go(state.schoolId);
    root.innerHTML = `${crumbs(['Skolor', s.name, c.name])}<p class="font-body-regular text-body-regular text-text-secondary">Hämtar klassen…</p>`;
    let d;
    try { d = await schoolApi('class_detail', { class_id: c.id }); } catch (err) { root.innerHTML = `<p class="text-critical-danger">${esc(err.message)}</p>`; return; }
    if (state.classId !== c.id) return;
    const ls = d.lessons;
    const rows = d.students.map(st => {
      const byLesson = new Map(st.progress.map(p => [p.lesson_id, p]));
      const doneN = ls.filter(l => byLesson.get(l.id)?.status === 'completed').length;
      return { st, byLesson, doneN };
    }).sort((a, b) => b.doneN - a.doneN);
    const total = rows.length * ls.length;
    const pct = total ? Math.round(rows.reduce((a, r) => a + r.doneN, 0) / total * 100) : 0;
    root.innerHTML = `
      ${crumbs(['Skolor', s.name, c.name])}
      <div class="mb-space-lg">
        <h2 class="font-headline-1 text-headline-1 text-text-primary">${esc(c.name)}</h2>
        <p class="font-body-regular text-body-regular text-text-secondary mt-1">${esc(s.name)}, lärare: ${who(c.teacher)}, klasskod <strong class="tracking-wider">${esc(c.join_code)}</strong></p>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        ${tile('school', rows.length, 'Elever')}
        ${tile('menu_book', ls.length, 'Lektioner i paketet')}
        ${tile('donut_large', `${pct}%`, 'Snittprogress')}
        ${tile('task_alt', rows.filter(r => ls.length && r.doneN === ls.length).length, 'Klara med allt')}
      </div>
      <h2 class="font-headline-2 text-headline-2 text-text-primary mt-12 mb-space-md">Elever</h2>
      ${rows.length ? `<div class="${card} px-space-lg py-2 overflow-x-auto">
        <table class="w-full text-left min-w-[640px]">
          <thead><tr class="font-caption-micro text-caption-micro text-text-tertiary uppercase tracking-wide"><th class="py-3 pr-4 font-semibold">Elev</th><th class="py-3 pr-4 font-semibold">Lektioner</th><th class="py-3 pr-4 font-semibold">Gick med</th><th class="py-3 font-semibold">Senast inloggad</th></tr></thead>
          <tbody>${rows.map(({ st, byLesson, doneN }) => `<tr class="border-t border-border-subtle">
            <td class="py-3 pr-4"><p class="font-label-md text-[14px] text-text-primary">${who(st)}</p><p class="font-caption-micro text-caption-micro text-text-tertiary">${esc(st.email)}</p></td>
            <td class="py-3 pr-4"><div class="flex items-center gap-1">${ls.map(l => { const p = byLesson.get(l.id); return `<span title="${esc(l.title)}" class="w-4 h-1.5 rounded-full ${p?.status === 'completed' ? 'bg-primary-container' : p ? 'bg-primary-fixed-dim' : 'bg-border-subtle'}"></span>`; }).join('')}<span class="ml-2 font-caption-micro text-caption-micro text-text-secondary">${doneN}/${ls.length}</span></div></td>
            <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${fmtDate(st.joined_at)}</td>
            <td class="py-3 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${ago(st.last_sign_in_at)}</td>
          </tr>`).join('')}</tbody>
        </table></div>` : `<div class="${card} p-space-lg"><p class="font-body-regular text-[14px] text-text-tertiary">Inga elever än. Eleverna går med genom att skriva in klasskoden <strong>${esc(c.join_code)}</strong> på sin översikt.</p></div>`}`;
    root.querySelector('[data-crumb="0"]').addEventListener('click', () => go());
    root.querySelector('[data-crumb="1"]').addEventListener('click', () => go(s.id));
  }

  function render() {
    if (!root.isConnected) return;
    if (state.error) { root.innerHTML = `<p class="font-body-regular text-body-regular text-critical-danger">Kunde inte hämta skolor: ${esc(state.error)}</p>`; return; }
    if (!state.data) return;
    if (state.classId) renderClass();
    else if (state.schoolId) renderSchool();
    else renderList();
  }
  load();
}

// The admin panel has its own login and only lets admin accounts in
// ---------------------------------------------------------------------
// Lektionspaket: upload the teacher file (PDF) that approved teachers download
// on larare.html. Without an upload the teacher-file function serves a
// generated placeholder PDF.
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
// Demoförfrågningar: från formuläret på demo.html (RPC request_demo). Admins
// ser dem här, markerar dem som kontaktade/klara och kan ta bort dem.
// ---------------------------------------------------------------------
function initDemoRequests(root) {
  const card = 'bg-surface-card rounded-2xl shadow-sm';
  const STATUS = { ny: ['Ny', 'bg-[#FEF3C7] text-[#92400E]'], kontaktad: ['Kontaktad', 'bg-primary-tint text-primary-deep'], klar: ['Klar', 'bg-positive-wash text-secondary'] };
  const state = { rows: null, error: null, filter: 'alla', kind: 'alla' };
  const KIND = { larare: ['Lärare', 'person'], skola: ['Gymnasiet', 'domain'] };

  async function load() {
    try { state.rows = (await schoolApi('demo_requests')).requests || []; state.error = null; }
    catch (err) { state.error = err.message; }
    render();
  }

  function render() {
    if (state.error) { root.innerHTML = `<div class="${card} p-space-xl"><p class="font-body-regular text-body-regular text-critical-danger">${esc(state.error)}</p></div>`; return; }
    if (!state.rows) { root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Hämtar demoförfrågningar…</p>'; return; }
    const kindOf = r => r.kind || 'larare';
    const byKind = state.rows.filter(r => state.kind === 'alla' || kindOf(r) === state.kind);
    const rows = byKind.filter(r => state.filter === 'alla' || r.status === state.filter);
    const n = k => byKind.filter(r => k === 'alla' || r.status === k).length;
    const nk = k => state.rows.filter(r => k === 'alla' || kindOf(r) === k).length;
    const kchip = (k, label) => `<button type="button" data-k="${k}" class="px-3 py-1.5 rounded-xl font-label-md text-[12px] transition-colors ${state.kind === k ? 'bg-primary-container text-on-primary' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${label} <span class="opacity-70">${nk(k)}</span></button>`;
    const chip = (k, label) => `<button type="button" data-f="${k}" class="px-3 py-1.5 rounded-full font-label-md text-[12px] transition-colors ${state.filter === k ? 'bg-text-primary text-on-primary' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${label} <span class="opacity-60">${n(k)}</span></button>`;
    root.innerHTML = `
      <p class="font-body-regular text-body-regular text-text-secondary mb-space-md">Lärare som har fyllt i formuläret på <a class="text-primary-container font-semibold " href="demo.html" target="_blank" rel="noopener">Begär demo</a> och skolor som har fyllt i <a class="text-primary-container font-semibold " href="demo-gymnasiet.html" target="_blank" rel="noopener">Demo för gymnasiet</a>. Förfrågningarna tas bort automatiskt efter 12 månader.</p>
      <div class="flex flex-wrap gap-2 mb-3">${kchip('alla', 'Alla')}${kchip('larare', 'Lärare')}${kchip('skola', 'Gymnasiet')}</div>
      <div class="flex flex-wrap gap-2 mb-space-lg">${chip('alla', 'Alla')}${chip('ny', 'Nya')}${chip('kontaktad', 'Kontaktade')}${chip('klar', 'Klara')}</div>
      ${rows.length ? `<div class="flex flex-col gap-3">${rows.map(r => {
        const [sl, sc] = STATUS[r.status] || STATUS.ny;
        const subject = encodeURIComponent('Demo av UngEkonom');
        const bodyTxt = encodeURIComponent(`Hej ${(r.name || '').split(' ')[0]}!\n\nTack för att du vill se en demo av UngEkonom. `);
        return `<article class="${card} p-space-lg flex flex-col gap-3" data-id="${esc(r.id)}">
          <div class="flex flex-col md:flex-row md:items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-headline-3 text-headline-3 text-text-primary">${esc(r.name)}</h3>
                <span class="px-2.5 py-0.5 rounded-full font-caption-micro text-caption-micro font-semibold ${sc}">${sl}</span>
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-caption-micro text-caption-micro font-semibold bg-bg-root text-text-secondary border border-border-subtle"><span class="material-symbols-outlined text-[14px]">${KIND[kindOf(r)][1]}</span>${KIND[kindOf(r)][0]}</span>
              </div>
              <p class="font-body-regular text-[14px] text-text-secondary mt-1"><span class="material-symbols-outlined text-[16px]" style="vertical-align:-3px">school</span> ${esc(r.school)}${r.city ? `, ${esc(r.city)}` : ''}${r.role ? `, ${esc(r.role)}` : ''}</p>
              <p class="font-body-regular text-[14px] mt-1"><a class="text-primary-container font-semibold " href="mailto:${esc(r.email)}?subject=${subject}&body=${bodyTxt}">${esc(r.email)}</a>${r.phone ? `, <a class="text-text-primary " href="tel:${esc(r.phone.replace(/[^0-9+]/g, ''))}">${esc(r.phone)}</a>` : ''}</p>
            </div>
            <p class="font-caption-micro text-caption-micro text-text-tertiary shrink-0">${fmtDateTime(r.created_at)}</p>
          </div>
          ${kindOf(r) === 'skola' ? `<div class="grid sm:grid-cols-3 gap-3">${[['groups', 'Lärare', r.teacher_count], ['location_on', 'Upplägg', r.format], ['calendar_month', 'När', r.timing]].filter(x => x[2]).map(([ic, l, v]) => `<div class="flex items-start gap-2 min-w-0"><span class="material-symbols-outlined text-[18px] text-text-tertiary" style="margin-top:1px">${ic}</span><div class="min-w-0"><p class="font-caption-micro text-caption-micro text-text-tertiary">${l}</p><p class="font-body-regular text-[14px] text-text-primary">${esc(v)}</p></div></div>`).join('')}</div>` : ''}
          ${r.message ? `<p class="font-body-regular text-[14px] text-text-primary bg-bg-root rounded-xl px-space-md py-3" style="white-space:pre-wrap">${esc(r.message)}</p>` : ''}
          <div class="flex flex-wrap items-center gap-2">
            <label class="font-label-md text-[13px] text-text-secondary" for="st-${esc(r.id)}">Status</label>
            <select id="st-${esc(r.id)}" data-status class="px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px]">
              ${Object.entries(STATUS).map(([k, [l]]) => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
            <button type="button" data-del style="margin-left:auto" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-[13px]"><span class="material-symbols-outlined text-[18px]">delete</span>Ta bort</button>
          </div>
        </article>`;
      }).join('')}</div>` : `<div class="${card} p-space-xl text-center"><p class="font-body-regular text-body-regular text-text-secondary">${state.rows.length ? 'Inga förfrågningar med den statusen.' : 'Inga demoförfrågningar än.'}</p></div>`}`;
    root.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.f; render(); }));
    root.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { state.kind = b.dataset.k; render(); }));
    root.querySelectorAll('[data-status]').forEach(sel => sel.addEventListener('change', async () => {
      const id = sel.closest('[data-id]').dataset.id;
      try { await schoolApi('set_demo_status', { request_id: id, status: sel.value }); const r = state.rows.find(x => x.id === id); if (r) r.status = sel.value; toast('Statusen är ändrad.'); render(); }
      catch (err) { toast(err.message, 'error'); render(); }
    }));
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
      const id = b.closest('[data-id]').dataset.id, r = state.rows.find(x => x.id === id);
      const ok = await confirmDialog({ title: 'Ta bort förfrågan?', text: `Förfrågan från ${esc(r?.name || '')} tas bort för gott.`, confirmLabel: 'Ta bort', danger: true });
      if (!ok) return;
      try { await schoolApi('delete_demo_request', { request_id: id }); state.rows = state.rows.filter(x => x.id !== id); toast('Förfrågan är borttagen.'); render(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }

  render();
  load();
}

function initPackages(root) {
  const card = 'bg-surface-card rounded-2xl shadow-sm';
  const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-colors cursor-pointer';
  const btnQuiet = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-label-md transition-colors';
  const MAX = 15 * 1024 * 1024;
  const size = b => b == null ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} kB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;

  async function load() {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Hämtar lektionspaket…</p>';
    let data;
    try { data = await schoolApi('packages'); } catch (err) {
      root.innerHTML = `<div class="${card} p-space-xl"><p class="font-body-regular text-body-regular text-critical-danger">${esc(err.message)}</p></div>`;
      return;
    }
    render(data.packages || []);
  }

  function render(packages) {
    root.innerHTML = `
      <p class="font-body-regular text-body-regular text-text-secondary mb-space-lg">Lärarfilen är PDF:en som godkända lärare laddar ner under <strong>Ditt lektionspaket</strong>. Innan du har laddat upp en får de en platshållare.</p>
      ${packages.length ? `<div class="flex flex-col gap-4">${packages.map(p => `
        <div class="${card} p-space-lg md:p-space-xl flex flex-col gap-space-md">
          <div class="flex flex-col md:flex-row md:items-start justify-between gap-space-md">
            <div class="min-w-0">
              <h2 class="font-headline-2 text-headline-2 text-text-primary">${esc(p.title)}</h2>
              <p class="font-caption-micro text-caption-micro text-text-tertiary mt-1">${p.lessons.length} elevlektioner, id ${esc(p.id)}</p>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <label class="${btnPrimary}"><span class="material-symbols-outlined text-[18px]">upload_file</span>${p.file ? 'Byt PDF' : 'Ladda upp PDF'}
                <input type="file" accept="application/pdf,.pdf" data-upload="${esc(p.id)}" class="sr-only"/></label>
              ${p.file ? `<button type="button" data-remove="${esc(p.id)}" class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">delete</span>Ta bort</button>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-3 rounded-xl px-space-md py-3 ${p.file ? 'bg-positive-wash' : 'bg-[#FEF3C7]'}">
            <span class="material-symbols-outlined text-[22px] ${p.file ? 'text-secondary' : 'text-[#B45309]'}">${p.file ? 'picture_as_pdf' : 'hourglass_empty'}</span>
            <p class="font-body-regular text-[14px] text-text-primary">${p.file
              ? `<strong>${esc(p.teacher_file)}</strong>, ${size(p.file.size)}, uppladdad ${fmtDateTime(p.file.updated_at)}`
              : 'Ingen fil uppladdad – lärarna får platshållar-PDF:en (”Här kommer det att komma en lektion …”).'}</p>
          </div>
          ${p.lessons.length ? `<div class="flex flex-wrap gap-2">${p.lessons.map(l => `<span class="px-3 py-1 rounded-full bg-surface-subdued font-caption-micro text-caption-micro text-text-secondary">${esc(l.title)}</span>`).join('')}</div>` : ''}
        </div>`).join('')}</div>` : `<div class="${card} p-space-xl text-center"><p class="font-body-regular text-body-regular text-text-secondary">Inga lektionspaket finns.</p></div>`}`;

    root.querySelectorAll('[data-upload]').forEach(input => input.addEventListener('change', async () => {
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      if (file.size > MAX) { toast('Filen är för stor (max 15 MB).', 'error'); return; }
      if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { toast('Välj en PDF-fil.', 'error'); return; }
      const label = input.closest('label');
      label.classList.add('opacity-60', 'pointer-events-none');
      try {
        const buf = new Uint8Array(await file.arrayBuffer());
        let bin = '';
        for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        await schoolApi('upload_teacher_file', { package_id: input.dataset.upload, file_base64: btoa(bin) });
        toast('Lärarfilen är uppladdad. Lärarna får den nya filen direkt.');
        await load();
      } catch (err) { toast(err.message, 'error'); label.classList.remove('opacity-60', 'pointer-events-none'); }
    }));
    root.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Ta bort lärarfilen?', text: 'Lärarna får platshållar-PDF:en tills du laddar upp en ny fil.', confirmLabel: 'Ta bort', danger: true });
      if (!ok) return;
      try { await schoolApi('remove_teacher_file', { package_id: b.dataset.remove }); toast('Lärarfilen är borttagen.'); await load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }

  load();
}

// ---------------------------------------------------------------------
// Mejl: reminder e-mails for students and teachers who haven't signed in for
// 7 days. Static for now: the drafts are edited and previewed here and saved in
// this browser (localStorage); sending is wired up once an e-mail service
// (Resend/Brevo) is connected in Supabase.
// ---------------------------------------------------------------------
const MAIL_INACTIVE_DAYS = 7;
const MAIL_TEMPLATES = {
  student: {
    label: 'Elev',
    icon: 'school',
    subject: 'Din ekonomi väntar på dig, {förnamn}',
    preheader: 'Fem minuter i dag räcker för att komma igång igen.',
    body: 'Hej {förnamn}!\n\nDet har gått en vecka sedan du var inne på UngEkonom. Din plats står kvar – precis där du slutade.\n\nFem minuter räcker för en lektion. Lite i taget blir till kunskap du har nytta av hela livet: när du får din första lön, gör en budget eller börjar spara.',
    button: 'Fortsätt där du slutade',
    link: 'oversikt.html',
    after: 'Vi hörs!\nUngEkonom',
    footer: 'Du får det här mejlet för att du har ett konto på UngEkonom. Vill du inte få påminnelser? Svara på mejlet så slutar vi skicka dem.',
  },
  teacher: {
    label: 'Lärare',
    icon: 'co_present',
    subject: 'Se hur det går för {klass}',
    preheader: 'Dina elever har jobbat vidare – här är läget.',
    body: 'Hej {förnamn}!\n\nDet har gått en vecka sedan du var inne på UngEkonom. Under tiden kan dina elever ha jobbat vidare med lektionerna.\n\nI lärarvyn ser du vilka lektioner varje elev har klarat. Du ser också vem som har kommit långt och vem som kan behöva en knuff.',
    button: 'Se klassens framsteg',
    link: 'larare.html',
    after: 'Behöver du lektionsmaterialet igen? Det finns under ”Ladda ner lektionen” i lärarvyn.\n\nHälsningar\nUngEkonom',
    footer: 'Du får det här mejlet för att du har ett lärarkonto på UngEkonom. Vill du inte få påminnelser? Svara på mejlet så slutar vi skicka dem.',
  },
};
const MAIL_FIELDS = [
  { key: 'subject', label: 'Ämnesrad' },
  { key: 'preheader', label: 'Förhandsrad', hint: 'Syns efter ämnesraden i inkorgen.' },
  { key: 'body', label: 'Text före knappen', rows: 9 },
  { key: 'button', label: 'Knapptext' },
  { key: 'after', label: 'Text efter knappen', rows: 4 },
  { key: 'footer', label: 'Sidfot', rows: 3 },
];
const MAIL_STORE = 'ue-admin-mail-drafts-v1';

function loadMailDrafts() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(MAIL_STORE) || '{}') || {}; } catch (e) { saved = {}; }
  const out = {};
  for (const k of Object.keys(MAIL_TEMPLATES)) {
    out[k] = {};
    for (const f of MAIL_FIELDS) out[k][f.key] = typeof saved[k]?.[f.key] === 'string' ? saved[k][f.key] : MAIL_TEMPLATES[k][f.key];
  }
  return out;
}
function saveMailDrafts(drafts) {
  try { localStorage.setItem(MAIL_STORE, JSON.stringify(drafts)); return true; } catch (e) { return false; }
}

// Fill {förnamn} and {klass}. Without a first name, "Hej {förnamn}!" becomes "Hej!"
// and ", {förnamn}" disappears, so no line ends with a dangling comma.
function fillMail(text, vars) {
  const first = (vars.name || '').trim().split(/\s+/)[0] || '';
  let out = String(text ?? '');
  out = first ? out.replace(/\{förnamn\}/g, first) : out.replace(/,?[ \t]*\{förnamn\}/g, '');
  return out.replace(/\{klass\}/g, vars.klass || 'dina elever');
}

// The mail templates you can pick per audience (step 2). Each maps to a draft
// key in MAIL_TEMPLATES; more reminders can be added here later.
const MAIL_LIBRARY = {
  student: [{ id: 'student', title: 'Påminnelse efter 7 dagar', text: 'Till elever som inte har loggat in på en vecka. Lockar tillbaka till nästa lektion.' }],
  teacher: [{ id: 'teacher', title: 'Påminnelse efter 7 dagar', text: 'Till lärare som inte har loggat in på en vecka. Visar vägen till elevernas framsteg.' }],
};

// Mejl, step by step: 1 choose audience, 2 choose and edit the e-mail, 3 choose
// recipients and send. The previous one-page view is kept as initMailV1
// ("Gamla vyn") while we test.
function initMail(root) {
  const card = 'bg-surface-card rounded-2xl shadow-sm';
  const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-colors';
  const btnQuiet = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-label-md transition-colors';
  const input = 'w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px] text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container';
  const AUD = {
    student: { label: 'Elever', one: 'elev', icon: 'school', lead: 'Elever som har loggat in tidigare men inte de senaste 7 dagarna.' },
    teacher: { label: 'Lärare', one: 'lärare', icon: 'co_present', lead: 'Lärare som har loggat in tidigare men inte de senaste 7 dagarna.' },
  };
  const state = { step: 1, aud: null, tpl: null, drafts: loadMailDrafts(), users: null, classesByTeacher: new Map(), error: null, previewId: null, selected: new Set() };

  const recipients = aud => !state.users ? [] : state.users
    .filter(u => u.role === aud && u.last_sign_in_at && new Date(u.last_sign_in_at) < Date.now() - MAIL_INACTIVE_DAYS * 86400000)
    .sort((a, b) => new Date(a.last_sign_in_at) - new Date(b.last_sign_in_at));
  const varsFor = u => {
    if (!u) return { name: state.aud === 'student' ? 'Alva' : 'Karin', klass: state.aud === 'teacher' ? 'Ek 1a' : '' };
    const cls = state.classesByTeacher.get(u.id) || [];
    return { name: u.name || '', klass: cls.length === 1 ? cls[0] : '' };
  };

  async function loadRecipients() {
    try {
      const [list, schools] = await Promise.all([api('list'), schoolApi('schools').catch(() => ({ schools: [] }))]);
      for (const s of schools.schools || []) for (const c of s.classes || []) {
        const arr = state.classesByTeacher.get(c.teacher_id) || [];
        arr.push(c.name);
        state.classesByTeacher.set(c.teacher_id, arr);
      }
      state.users = list.users || [];
      if (state.step === 3 && !state.selected.size) state.selected = new Set(recipients(state.aud).map(u => u.id));
    } catch (err) { state.error = err.message; }
    render();
  }

  function go(step) {
    state.step = step;
    if (step === 3) state.selected = new Set(recipients(state.aud).map(u => u.id));
    render();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function stepper() {
    const steps = ['Målgrupp', 'Mejl', 'Mottagare och skicka'];
    return `<ol class="flex flex-wrap items-center gap-2 mb-space-lg">${steps.map((label, i) => {
      const n = i + 1, done = n < state.step, active = n === state.step;
      const clickable = done;
      return `<li class="flex items-center gap-2">
        ${i ? '<span class="material-symbols-outlined text-[18px] text-text-tertiary">chevron_right</span>' : ''}
        <${clickable ? `button type="button" data-goto="${n}"` : 'span'} class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-label-md text-label-md ${active ? 'bg-text-primary text-on-primary' : done ? 'bg-primary-tint text-primary-deep ' : 'bg-surface-card border border-border-subtle text-text-tertiary'}">
          <span style="width:20px;height:20px" class="rounded-full flex items-center justify-center text-[12px] ${active ? 'bg-surface-card text-text-primary' : done ? 'bg-primary-container text-on-primary' : 'bg-surface-subdued'}">${done ? '<span class="material-symbols-outlined text-[14px]">check</span>' : n}</span>${label}
        </${clickable ? 'button' : 'span'}>
      </li>`;
    }).join('')}</ol>`;
  }

  const notice = `
    <div class="flex items-start gap-3 rounded-xl px-space-md py-3 bg-[#FEF3C7] mb-space-lg">
      <span class="material-symbols-outlined text-[22px] text-[#B45309]">construction</span>
      <p class="font-body-regular text-[14px] text-[#92400E]">Utskicket är inte kopplat än. Du kan gå igenom alla steg, men Skicka fungerar först när en e-posttjänst (till exempel Resend eller Brevo) är kopplad i Supabase.</p>
    </div>`;

  function previewHtml() {
    const d = state.drafts[state.tpl];
    const u = recipients(state.aud).find(r => r.id === state.previewId) || null;
    const vars = varsFor(u);
    const paras = t => fillMail(t, vars).split(/\n{2,}/).filter(p => p.trim())
      .map(p => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, '<br/>')}</p>`).join('');
    return `
      <div class="${card} overflow-hidden">
        <div class="px-space-lg py-3 bg-surface-subdued border-b border-border-subtle">
          <p class="font-caption-micro text-caption-micro text-text-tertiary">${u ? `Till: ${esc(u.name || '')} &lt;${esc(u.email)}&gt;` : 'Exempel med påhittat namn'}</p>
          <p class="font-label-md text-[15px] text-text-primary mt-1" data-preview-subject>${esc(fillMail(d.subject, vars))}</p>
          <p class="font-caption-micro text-caption-micro text-text-secondary mt-0.5 truncate">${esc(fillMail(d.preheader, vars))}</p>
        </div>
        <div class="p-space-lg md:p-space-xl font-body-regular text-text-primary" style="font-size:15px;line-height:23px">
          <img src="stitch-assets/logo.svg" alt="UngEkonom" class="h-8 w-auto mb-space-lg"/>
          ${paras(d.body)}
          ${d.button.trim() ? `<p style="margin:8px 0 22px"><span class="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-primary-container text-on-primary font-label-md text-label-md">${esc(fillMail(d.button, vars))}<span class="material-symbols-outlined text-[18px]">arrow_forward</span></span></p>` : ''}
          ${paras(d.after)}
          <div class="border-t border-border-subtle pt-space-md mt-space-md font-caption-micro text-caption-micro text-text-tertiary">${paras(d.footer)}</div>
        </div>
      </div>`;
  }

  // Step 1: two big choices
  function step1() {
    const count = k => state.error ? '' : state.users ? `${recipients(k).length} har inte varit inne på ${MAIL_INACTIVE_DAYS} dagar` : 'Räknar mottagare…';
    return `
      <h2 class="font-headline-2 text-headline-2 text-text-primary">Vem ska få mejlet?</h2>
      <p class="font-body-regular text-body-regular text-text-secondary mt-1 mb-space-lg">Välj målgrupp. Du väljer mejl och mottagare i nästa steg.</p>
      ${state.error ? `<p class="font-body-regular text-[14px] text-critical-danger mb-space-md">Kunde inte hämta mottagare: ${esc(state.error)}</p>` : ''}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-space-lg">
        ${Object.entries(AUD).map(([k, a]) => `
          <button type="button" data-aud="${k}" class="${card} p-space-lg md:p-space-xl text-left flex flex-col gap-space-sm hover:shadow-lg hover:-translate-y-1 transition-all focus:outline-none focus:ring-2 focus:ring-primary-container">
            <span class="w-12 h-12 rounded-xl bg-primary-tint flex items-center justify-center"><span class="material-symbols-outlined text-[28px] text-primary-deep">${a.icon}</span></span>
            <span class="font-headline-2 text-headline-2 text-text-primary mt-1">${a.label}</span>
            <span class="font-body-regular text-[14px] text-text-secondary">${a.lead}</span>
            <span class="inline-flex items-center gap-1 font-label-md text-label-md text-primary-container mt-1">${count(k)}<span class="material-symbols-outlined text-[18px]">arrow_forward</span></span>
          </button>`).join('')}
      </div>`;
  }

  // Step 2: pick the e-mail, then edit + preview it
  function step2() {
    const a = AUD[state.aud];
    const lib = MAIL_LIBRARY[state.aud];
    if (!state.tpl) return `
      <h2 class="font-headline-2 text-headline-2 text-text-primary">Välj mejl till ${a.label.toLowerCase()}</h2>
      <p class="font-body-regular text-body-regular text-text-secondary mt-1 mb-space-lg">Välj ett utkast. Du kan ändra texten innan du skickar.</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-space-lg">
        ${lib.map(t => `
          <button type="button" data-tpl="${t.id}" class="${card} p-space-lg text-left flex flex-col gap-2 hover:shadow-lg hover:-translate-y-1 transition-all focus:outline-none focus:ring-2 focus:ring-primary-container">
            <span class="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary-deep"><span class="material-symbols-outlined text-[18px]">mail</span>${esc(t.title)}</span>
            <span class="font-label-md text-[15px] text-text-primary">${esc(state.drafts[t.id].subject)}</span>
            <span class="font-body-regular text-[14px] text-text-secondary">${esc(t.text)}</span>
            <span class="inline-flex items-center gap-1 font-label-md text-label-md text-primary-container mt-1">Välj<span class="material-symbols-outlined text-[18px]">arrow_forward</span></span>
          </button>`).join('')}
        <div class="rounded-2xl border-2 border-border-subtle p-space-lg flex flex-col gap-2 justify-center" style="border-style:dashed">
          <span class="inline-flex items-center gap-1.5 font-label-md text-label-md text-text-tertiary"><span class="material-symbols-outlined text-[18px]">add</span>Fler mejl kommer senare</span>
          <span class="font-body-regular text-[14px] text-text-tertiary">Till exempel välkomstmejl eller påminnelse efter 30 dagar.</span>
        </div>
      </div>
      <div class="mt-space-lg"><button type="button" data-goto="1" class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">arrow_back</span>Tillbaka</button></div>`;
    const d = state.drafts[state.tpl];
    return `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-lg items-start">
        <form class="${card} p-space-lg md:p-space-xl flex flex-col gap-space-md" data-editor novalidate>
          <div>
            <p class="font-label-md text-label-md text-primary-deep">${esc(lib.find(t => t.id === state.tpl).title)}: ${a.label}</p>
            <h2 class="font-headline-2 text-headline-2 text-text-primary mt-1">Ändra mejlet</h2>
            <p class="font-body-regular text-[14px] text-text-secondary mt-1"><strong>{förnamn}</strong>${state.aud === 'teacher' ? ' och <strong>{klass}</strong>' : ''} fylls i för varje mottagare. Ändringarna syns direkt i förhandsvisningen.</p>
          </div>
          ${MAIL_FIELDS.map(f => `
            <label class="flex flex-col gap-1.5">
              <span class="font-label-md text-label-md text-text-primary">${f.label}</span>
              ${f.rows ? `<textarea name="${f.key}" rows="${f.rows}" class="${input}">${esc(d[f.key])}</textarea>` : `<input name="${f.key}" type="text" value="${esc(d[f.key])}" class="${input}"/>`}
              ${f.hint ? `<span class="font-caption-micro text-caption-micro text-text-tertiary">${f.hint}</span>` : ''}
            </label>`).join('')}
          <p class="font-caption-micro text-caption-micro text-text-tertiary">Knappen leder till ${esc(MAIL_TEMPLATES[state.tpl].link)}.${state.aud === 'teacher' ? ' Har läraren flera klasser, eller ingen, blir {klass} ”dina elever”.' : ''}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-save class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">save</span>Spara utkast</button>
            <button type="button" data-reset class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">restart_alt</span>Återställ</button>
          </div>
        </form>
        <div class="flex flex-col gap-2 min-w-0">
          <span class="font-label-md text-label-md text-text-secondary">Förhandsvisning</span>
          <div data-preview>${previewHtml()}</div>
        </div>
      </div>
      <div class="flex flex-wrap justify-between gap-2 mt-space-lg">
        <button type="button" data-back-tpl class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">arrow_back</span>Byt mejl</button>
        <button type="button" data-goto="3" class="${btnPrimary}">Välj mottagare<span class="material-symbols-outlined text-[18px]">arrow_forward</span></button>
      </div>`;
  }

  // Step 3: recipients (all ticked by default), preview per person, send
  function step3() {
    const a = AUD[state.aud];
    const list = recipients(state.aud);
    const n = list.filter(u => state.selected.has(u.id)).length;
    const subject = state.drafts[state.tpl].subject;
    let table;
    if (state.error) table = `<p class="font-body-regular text-[14px] text-critical-danger">Kunde inte hämta mottagare: ${esc(state.error)}</p>`;
    else if (!state.users) table = `<p class="font-body-regular text-[14px] text-text-tertiary">Hämtar mottagare…</p>`;
    else if (!list.length) table = `<p class="font-body-regular text-[14px] text-text-secondary">Inga ${a.label.toLowerCase()} har varit borta i ${MAIL_INACTIVE_DAYS} dagar just nu.</p>`;
    else table = `
      <div class="overflow-x-auto"><table class="w-full text-left">
        <thead><tr class="font-label-md text-[12px] text-text-tertiary uppercase tracking-wider">
          <th class="pb-2 pr-3 w-8"><input type="checkbox" data-all aria-label="Välj alla" class="w-4 h-4 accent-primary" ${n === list.length ? 'checked' : ''}/></th>
          <th class="pb-2 pr-4 font-semibold">Mottagare</th>
          ${state.aud === 'teacher' ? '<th class="pb-2 pr-4 font-semibold">Klasser</th>' : ''}
          <th class="pb-2 pr-4 font-semibold">Senast inloggad</th>
          <th class="pb-2"><span class="sr-only">Förhandsvisa</span></th>
        </tr></thead>
        <tbody>${list.map(u => `
          <tr class="border-t border-border-subtle">
            <td class="py-3 pr-3"><input type="checkbox" data-pick="${u.id}" aria-label="Skicka till ${esc(u.name || u.email)}" class="w-4 h-4 accent-primary" ${state.selected.has(u.id) ? 'checked' : ''}/></td>
            <td class="py-3 pr-4"><p class="font-label-md text-[14px] text-text-primary">${esc(u.name || '–')}</p><p class="font-caption-micro text-caption-micro text-text-tertiary">${esc(u.email)}</p></td>
            ${state.aud === 'teacher' ? `<td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary">${esc((state.classesByTeacher.get(u.id) || []).join(', ') || '–')}</td>` : ''}
            <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${ago(u.last_sign_in_at)}</td>
            <td class="py-3 text-right"><button type="button" data-preview-user="${u.id}" class="inline-flex items-center gap-1 font-label-md text-[13px] ${state.previewId === u.id ? 'text-text-primary' : 'text-primary-container '}"><span class="material-symbols-outlined text-[18px]">visibility</span>${state.previewId === u.id ? 'Visas' : 'Förhandsvisa'}</button></td>
          </tr>`).join('')}</tbody>
      </table></div>`;
    return `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-lg items-start">
        <section class="${card} p-space-lg md:p-space-xl min-w-0">
          <h2 class="font-headline-2 text-headline-2 text-text-primary">Välj mottagare</h2>
          <p class="font-body-regular text-[14px] text-text-secondary mt-1 mb-space-md">${a.lead} Alla är valda från början.</p>
          ${table}
        </section>
        <div class="flex flex-col gap-2 min-w-0">
          <span class="font-label-md text-label-md text-text-secondary">Förhandsvisning</span>
          <div data-preview>${previewHtml()}</div>
        </div>
      </div>
      <div class="${card} p-space-lg mt-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div class="min-w-0">
          <p class="font-label-md text-label-md text-text-primary">Redo att skicka</p>
          <p class="font-body-regular text-[14px] text-text-secondary mt-0.5">”${esc(subject)}” till <strong>${n}</strong> ${n === 1 ? a.one : a.label.toLowerCase()}.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-goto="2" class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">arrow_back</span>Tillbaka</button>
          <button type="button" data-send class="${btnPrimary}" ${n ? '' : 'disabled style="opacity:.5;cursor:not-allowed"'}><span class="material-symbols-outlined text-[18px]">send</span>Skicka till ${n}</button>
        </div>
      </div>`;
  }

  function render() {
    const body = state.step === 1 ? step1() : state.step === 2 ? step2() : step3();
    root.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">${stepper()}
        <button type="button" data-old class="font-label-md text-[13px] text-text-tertiary hover:text-text-primary  mb-space-lg">Gamla vyn</button>
      </div>
      ${notice}${body}`;
  }

  function updatePreview() {
    const el = root.querySelector('[data-preview]');
    if (el) el.innerHTML = previewHtml();
  }

  root.addEventListener('input', e => {
    if (!e.target.closest('[data-editor]') || !e.target.name) return;
    state.drafts[state.tpl][e.target.name] = e.target.value;
    updatePreview();
  });
  root.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-all]')) {
      state.selected = t.checked ? new Set(recipients(state.aud).map(u => u.id)) : new Set();
      render();
    } else if (t.matches('[data-pick]')) {
      t.checked ? state.selected.add(t.dataset.pick) : state.selected.delete(t.dataset.pick);
      render();
    }
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.old !== undefined) {
      root.replaceChildren();
      const fresh = document.createElement('div');
      root.parentNode.replaceChild(fresh, root);
      initMailV1(fresh);
      const back = document.createElement('div');
      back.className = 'flex justify-end mb-space-md';
      back.innerHTML = '<button type="button" class="font-label-md text-[13px] text-primary-container ">Till nya vyn</button>';
      back.firstChild.addEventListener('click', () => {
        const again = document.createElement('div');
        fresh.parentNode.replaceChild(again, fresh);
        initMail(again);
      });
      fresh.prepend(back);
      return;
    }
    if (b.dataset.aud) { state.aud = b.dataset.aud; state.tpl = null; state.previewId = null; go(2); return; }
    if (b.dataset.tpl) { state.tpl = b.dataset.tpl; render(); return; }
    if (b.dataset.backTpl !== undefined) { state.tpl = null; render(); return; }
    if (b.dataset.goto) { const n = +b.dataset.goto; if (n === 1) { state.aud = null; state.tpl = null; } go(n); return; }
    if (b.dataset.save !== undefined) {
      const ok = saveMailDrafts(state.drafts);
      toast(ok ? 'Utkastet är sparat i den här webbläsaren.' : 'Kunde inte spara i den här webbläsaren.', ok ? 'info' : 'error');
      return;
    }
    if (b.dataset.reset !== undefined) {
      const ok = await confirmDialog({ title: 'Återställ utkastet?', text: 'Texten går tillbaka till originalutkastet. Dina ändringar för det här mejlet försvinner.', confirmLabel: 'Återställ' });
      if (!ok) return;
      for (const f of MAIL_FIELDS) state.drafts[state.tpl][f.key] = MAIL_TEMPLATES[state.tpl][f.key];
      saveMailDrafts(state.drafts);
      render();
      return;
    }
    if (b.dataset.previewUser) {
      state.previewId = state.previewId === b.dataset.previewUser ? null : b.dataset.previewUser;
      render();
      return;
    }
    if (b.dataset.send !== undefined) {
      saveMailDrafts(state.drafts);
      modal(`
        <h2 class="font-headline-2 text-headline-2 text-text-primary">Utskicket är inte kopplat än</h2>
        <p class="font-body-regular text-body-regular text-text-secondary mt-2">Inget mejl har skickats. När en e-posttjänst är kopplad i Supabase skickas mejlet härifrån till de ${state.selected.size} mottagare du valt. Utkastet är sparat.</p>
        <div class="flex justify-end mt-space-lg"><button type="button" data-close class="${btnPrimary}">Okej</button></div>`);
    }
  });

  render();
  loadRecipients();
}

// Previous one-page version of the Mejl tab, kept as "Gamla vyn" while testing.
function initMailV1(root) {
  const card = 'bg-surface-card rounded-2xl shadow-sm';
  const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-colors';
  const btnQuiet = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-label-md transition-colors';
  const input = 'w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px] text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container';
  const state = { kind: 'student', drafts: loadMailDrafts(), users: null, classesByTeacher: new Map(), error: null, previewId: null };

  async function loadRecipients() {
    try {
      const [list, schools] = await Promise.all([api('list'), schoolApi('schools').catch(() => ({ schools: [] }))]);
      for (const s of schools.schools || []) for (const c of s.classes || []) {
        const arr = state.classesByTeacher.get(c.teacher_id) || [];
        arr.push(c.name);
        state.classesByTeacher.set(c.teacher_id, arr);
      }
      state.users = list.users || [];
    } catch (err) { state.error = err.message; }
    renderRecipients();
    renderPreview();
  }

  const cutoff = () => Date.now() - MAIL_INACTIVE_DAYS * 86400000;
  // Inactive = has signed in at some point, but not in the last 7 days.
  // Accounts that never signed in (unconfirmed e-mail) are left out.
  function recipients(kind) {
    if (!state.users) return [];
    return state.users
      .filter(u => u.role === kind && u.last_sign_in_at && new Date(u.last_sign_in_at) < cutoff())
      .sort((a, b) => new Date(a.last_sign_in_at) - new Date(b.last_sign_in_at));
  }
  function varsFor(u) {
    if (!u) return { name: state.kind === 'student' ? 'Alva' : 'Karin', klass: state.kind === 'teacher' ? 'Ek 1a' : '' };
    const cls = state.classesByTeacher.get(u.id) || [];
    return { name: u.name || '', klass: cls.length === 1 ? cls[0] : '' };
  }

  root.innerHTML = `
    <div class="flex items-start gap-3 rounded-xl px-space-md py-3 bg-[#FEF3C7] mb-space-lg">
      <span class="material-symbols-outlined text-[22px] text-[#B45309]">construction</span>
      <p class="font-body-regular text-[14px] text-[#92400E]">Utskicket är inte kopplat än. Här förbereder du texterna och ser vilka som skulle få mejlet. Knappen Skicka fungerar när en e-posttjänst (till exempel Resend eller Brevo) är kopplad i Supabase.</p>
    </div>
    <div class="flex gap-2 mb-space-lg" data-kinds></div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-lg items-start">
      <form class="${card} p-space-lg md:p-space-xl flex flex-col gap-space-md" data-editor novalidate></form>
      <div class="flex flex-col gap-space-lg min-w-0">
        <div class="flex flex-col gap-2">
          <span class="font-label-md text-label-md text-text-secondary">Förhandsvisning</span>
          <div data-preview></div>
        </div>
      </div>
    </div>
    <section class="${card} p-space-lg md:p-space-xl mt-space-lg" data-recipients></section>`;

  const kindsEl = root.querySelector('[data-kinds]');
  const editor = root.querySelector('[data-editor]');
  const previewEl = root.querySelector('[data-preview]');
  const recEl = root.querySelector('[data-recipients]');

  function renderKinds() {
    kindsEl.innerHTML = Object.entries(MAIL_TEMPLATES).map(([k, t]) => `
      <button type="button" data-kind="${k}" aria-pressed="${k === state.kind}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label-md text-label-md transition-colors ${k === state.kind ? 'bg-text-primary text-on-primary' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">
        <span class="material-symbols-outlined text-[18px]">${t.icon}</span>${t.label}${state.users ? ` <span class="opacity-60">${recipients(k).length}</span>` : ''}
      </button>`).join('');
    kindsEl.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => {
      state.kind = b.dataset.kind;
      state.previewId = null;
      renderAll();
    }));
  }

  function renderEditor() {
    const d = state.drafts[state.kind];
    editor.innerHTML = `
      <div>
        <h2 class="font-headline-2 text-headline-2 text-text-primary">Påminnelse till ${MAIL_TEMPLATES[state.kind].label.toLowerCase()}</h2>
        <p class="font-body-regular text-[14px] text-text-secondary mt-1">Går till ${state.kind === 'student' ? 'elever' : 'lärare'} som inte har loggat in på ${MAIL_INACTIVE_DAYS} dagar. <strong>{förnamn}</strong>${state.kind === 'teacher' ? ' och <strong>{klass}</strong>' : ''} fylls i för varje mottagare.</p>
      </div>
      ${MAIL_FIELDS.map(f => `
        <label class="flex flex-col gap-1.5">
          <span class="font-label-md text-label-md text-text-primary">${f.label}</span>
          ${f.rows
            ? `<textarea name="${f.key}" rows="${f.rows}" class="${input}">${esc(d[f.key])}</textarea>`
            : `<input name="${f.key}" type="text" value="${esc(d[f.key])}" class="${input}"/>`}
          ${f.hint ? `<span class="font-caption-micro text-caption-micro text-text-tertiary">${f.hint}</span>` : ''}
        </label>`).join('')}
      <p class="font-caption-micro text-caption-micro text-text-tertiary">Knappen leder till ${esc(MAIL_TEMPLATES[state.kind].link)}. ${state.kind === 'teacher' ? 'Har läraren flera klasser, eller ingen, blir {klass} ”dina elever”.' : ''}</p>
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="${btnPrimary}"><span class="material-symbols-outlined text-[18px]">save</span>Spara utkast</button>
        <button type="button" data-reset class="${btnQuiet}"><span class="material-symbols-outlined text-[18px]">restart_alt</span>Återställ</button>
      </div>`;
  }
  editor.addEventListener('input', e => {
    if (!e.target.name) return;
    state.drafts[state.kind][e.target.name] = e.target.value;
    renderPreview();
  });
  editor.addEventListener('submit', e => {
    e.preventDefault();
    const ok = saveMailDrafts(state.drafts);
    toast(ok ? 'Utkastet är sparat i den här webbläsaren.' : 'Kunde inte spara i den här webbläsaren.', ok ? 'info' : 'error');
  });
  editor.addEventListener('click', async e => {
    if (!e.target.closest('[data-reset]')) return;
    const ok = await confirmDialog({ title: 'Återställ utkastet?', text: 'Texten går tillbaka till originalutkastet. Dina ändringar för den här mejltypen försvinner.', confirmLabel: 'Återställ' });
    if (!ok) return;
    for (const f of MAIL_FIELDS) state.drafts[state.kind][f.key] = MAIL_TEMPLATES[state.kind][f.key];
    saveMailDrafts(state.drafts);
    renderEditor();
    renderPreview();
  });

  function renderPreview() {
    const d = state.drafts[state.kind];
    const list = recipients(state.kind);
    const u = list.find(r => r.id === state.previewId) || null;
    const vars = varsFor(u);
    const paras = t => fillMail(t, vars).split(/\n{2,}/).filter(p => p.trim())
      .map(p => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, '<br/>')}</p>`).join('');
    previewEl.innerHTML = `
      <div class="${card} overflow-hidden">
        <div class="px-space-lg py-3 bg-surface-subdued border-b border-border-subtle">
          <p class="font-caption-micro text-caption-micro text-text-tertiary">${u ? `Till: ${esc(u.name || '')} &lt;${esc(u.email)}&gt;` : `Exempel med påhittat namn${state.users ? ' – välj en mottagare nedan för att se deras version' : ''}`}</p>
          <p class="font-label-md text-[15px] text-text-primary mt-1">${esc(fillMail(d.subject, vars))}</p>
          <p class="font-caption-micro text-caption-micro text-text-secondary mt-0.5 truncate">${esc(fillMail(d.preheader, vars))}</p>
        </div>
        <div class="p-space-lg md:p-space-xl font-body-regular text-text-primary" style="font-size:15px;line-height:23px">
          <img src="stitch-assets/logo.svg" alt="UngEkonom" class="h-8 w-auto mb-space-lg"/>
          ${paras(d.body)}
          ${d.button.trim() ? `<p style="margin:8px 0 22px"><span class="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-primary-container text-on-primary font-label-md text-label-md">${esc(fillMail(d.button, vars))}<span class="material-symbols-outlined text-[18px]">arrow_forward</span></span></p>` : ''}
          ${paras(d.after)}
          <div class="border-t border-border-subtle pt-space-md mt-space-md font-caption-micro text-caption-micro text-text-tertiary">${paras(d.footer)}</div>
        </div>
      </div>`;
  }

  function renderRecipients() {
    const kindLabel = state.kind === 'student' ? 'Elever' : 'Lärare';
    let body;
    if (state.error) body = `<p class="font-body-regular text-[14px] text-critical-danger">Kunde inte hämta mottagare: ${esc(state.error)}</p>`;
    else if (!state.users) body = `<p class="font-body-regular text-[14px] text-text-tertiary">Hämtar mottagare…</p>`;
    else {
      const list = recipients(state.kind);
      body = list.length ? `
        <div class="overflow-x-auto"><table class="w-full text-left">
          <thead><tr class="font-label-md text-[12px] text-text-tertiary uppercase tracking-wider">
            <th class="pb-2 pr-4 font-semibold">Mottagare</th>
            ${state.kind === 'teacher' ? '<th class="pb-2 pr-4 font-semibold">Klasser</th>' : ''}
            <th class="pb-2 pr-4 font-semibold">Senast inloggad</th>
            <th class="pb-2"><span class="sr-only">Förhandsvisa</span></th>
          </tr></thead>
          <tbody>${list.map(u => `
            <tr class="border-t border-border-subtle">
              <td class="py-3 pr-4"><p class="font-label-md text-[14px] text-text-primary">${esc(u.name || '–')}</p><p class="font-caption-micro text-caption-micro text-text-tertiary">${esc(u.email)}</p></td>
              ${state.kind === 'teacher' ? `<td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary">${esc((state.classesByTeacher.get(u.id) || []).join(', ') || '–')}</td>` : ''}
              <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${ago(u.last_sign_in_at)}</td>
              <td class="py-3 text-right"><button type="button" data-preview-user="${u.id}" class="inline-flex items-center gap-1 font-label-md text-[13px] ${state.previewId === u.id ? 'text-text-primary' : 'text-primary-container '}"><span class="material-symbols-outlined text-[18px]">visibility</span>${state.previewId === u.id ? 'Visas' : 'Förhandsvisa'}</button></td>
            </tr>`).join('')}</tbody>
        </table></div>`
        : `<p class="font-body-regular text-[14px] text-text-secondary">Inga ${kindLabel.toLowerCase()} har varit borta i ${MAIL_INACTIVE_DAYS} dagar just nu.</p>`;
    }
    const n = recipients(state.kind).length;
    recEl.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md mb-space-md">
        <div>
          <h2 class="font-headline-2 text-headline-2 text-text-primary">Mottagare</h2>
          <p class="font-body-regular text-[14px] text-text-secondary mt-1">${kindLabel} som har loggat in tidigare men inte de senaste ${MAIL_INACTIVE_DAYS} dagarna.</p>
        </div>
        <button type="button" disabled title="Kopplas när e-posttjänsten är klar" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-subdued text-text-tertiary font-label-md text-label-md" style="cursor:not-allowed"><span class="material-symbols-outlined text-[18px]">send</span>Skicka till ${n} mottagare</button>
      </div>
      ${body}`;
    recEl.querySelectorAll('[data-preview-user]').forEach(b => b.addEventListener('click', () => {
      state.previewId = state.previewId === b.dataset.previewUser ? null : b.dataset.previewUser;
      renderRecipients();
      renderPreview();
      previewEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }));
  }

  function renderAll() { renderKinds(); renderEditor(); renderPreview(); renderRecipients(); }
  renderAll();
  loadRecipients().then(renderKinds);
}

function renderLogin(message) {
  document.getElementById('hdr-avatar').style.display = 'none';
  const root = document.getElementById('admin-root');
  root.innerHTML = `
    <div class="max-w-md mx-auto bg-surface-card rounded-2xl shadow-lg p-space-xl">
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-text-primary text-on-primary text-[11px] font-semibold uppercase tracking-wide"><span class="material-symbols-outlined text-[14px]">shield_person</span>Admin</span>
      <h1 class="font-headline-2 text-headline-2 text-text-primary mt-3">Logga in som admin</h1>
      <p class="font-body-regular text-[14px] text-text-secondary mt-1">Endast för UngEkonoms administratörer.</p>
      <form data-login class="flex flex-col gap-space-md mt-space-lg">
        <label class="flex flex-col gap-1.5 font-label-md text-label-md text-text-secondary">E-post
          <input name="email" type="email" required autocomplete="email" class="w-full px-4 py-3 rounded-xl border border-border-subtle bg-surface-subdued/50 font-body-regular text-body-regular text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container"/></label>
        <label class="flex flex-col gap-1.5 font-label-md text-label-md text-text-secondary">Lösenord
          <input name="password" type="password" required autocomplete="current-password" class="w-full px-4 py-3 rounded-xl border border-border-subtle bg-surface-subdued/50 font-body-regular text-body-regular text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container"/></label>
        <div class="flex justify-center min-h-[78px]" data-captcha></div>
        <p data-login-error class="${message ? '' : 'hidden'} text-[13px] text-critical-danger font-body-medium">${esc(message || '')}</p>
        <button type="submit" class="w-full mt-1 px-6 py-3.5 rounded-xl bg-text-primary hover:opacity-90 text-on-primary font-label-md text-label-md transition-all disabled:opacity-60">Logga in</button>
      </form>
    </div>`;
  const form = root.querySelector('[data-login]');
  const errorEl = root.querySelector('[data-login-error]');
  // hCaptcha: Supabase requires a token for every password sign-in
  let captchaId;
  if (!HCAPTCHA_SITE_KEY) root.querySelector('[data-captcha]').remove();
  window.onHcaptchaLoad = () => { captchaId = hcaptcha.render(root.querySelector('[data-captcha]'), { sitekey: HCAPTCHA_SITE_KEY }); };
  if (!HCAPTCHA_SITE_KEY) { /* captcha off */ }
  else if (window.hcaptcha) window.onHcaptchaLoad();
  else {
    const sc = document.createElement('script');
    sc.src = 'https://js.hcaptcha.com/1/api.js?hl=sv&render=explicit&onload=onHcaptchaLoad';
    sc.async = true;
    document.head.appendChild(sc);
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    errorEl.classList.add('hidden');
    let captchaToken = '';
    try { captchaToken = captchaId !== undefined ? hcaptcha.getResponse(captchaId) : ''; } catch (err) { /* not loaded */ }
    if (HCAPTCHA_SITE_KEY && !captchaToken) {
      errorEl.textContent = 'Bekräfta att du inte är en robot genom att klicka i rutan ovan.';
      errorEl.classList.remove('hidden');
      return;
    }
    btn.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value, options: HCAPTCHA_SITE_KEY ? { captchaToken } : undefined });
    try { hcaptcha.reset(captchaId); } catch (err) { /* ignore */ }
    if (!error && data.user?.app_metadata?.role === 'admin') { location.reload(); return; }
    if (!error) await forceSignOut(); // signed in, but not an admin
    errorEl.textContent = error
      ? (error.message === 'Invalid login credentials' ? 'Fel e-post eller lösenord.' : /captcha/i.test(error.message) ? 'Captcha-kontrollen gick inte igenom. Klicka i rutan och försök igen.' : error.message)
      : 'Det här kontot har inte admin-behörighet.';
    errorEl.classList.remove('hidden');
    btn.disabled = false;
  });
}

// ---------------------------------------------------------------------
// Tvåstegsverifiering: first time, enrol an authenticator app (QR code);
// after that, a 6-digit code is asked for after every password sign-in.
// Returns true when this session is verified (aal2).
// ---------------------------------------------------------------------
async function ensureMfa(user) {
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === 'aal2') return true;
  const { data: factors, error } = await sb.auth.mfa.listFactors();
  if (error) { renderLogin('Kunde inte kontrollera tvåstegsverifieringen. Logga in igen.'); await forceSignOut(); return false; }
  const verified = (factors?.totp || []).find(f => f.status === 'verified');
  if (verified) renderMfaCode(user, verified.id);
  else await renderMfaEnroll(user, factors?.all || []);
  return false;
}

function mfaShell(title, lead, inner) {
  document.getElementById('hdr-avatar').style.display = 'none';
  const root = document.getElementById('admin-root');
  root.innerHTML = `
    <div class="max-w-md mx-auto bg-surface-card rounded-2xl shadow-lg p-space-xl">
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-text-primary text-on-primary text-[11px] font-semibold uppercase tracking-wide"><span class="material-symbols-outlined text-[14px]">verified_user</span>Tvåstegsverifiering</span>
      <h1 class="font-headline-2 text-headline-2 text-text-primary mt-3">${title}</h1>
      <p class="font-body-regular text-[14px] text-text-secondary mt-1">${lead}</p>
      ${inner}
      <button type="button" data-mfa-cancel class="mt-space-md w-full font-label-md text-label-md text-text-secondary hover:text-text-primary">Avbryt och logga ut</button>
    </div>`;
  root.querySelector('[data-mfa-cancel]').addEventListener('click', async () => { await forceSignOut(); location.reload(); });
  return root;
}

const mfaCodeForm = `
  <form data-mfa-form class="flex flex-col gap-space-md mt-space-lg" novalidate>
    <label class="flex flex-col gap-1.5 font-label-md text-label-md text-text-secondary">Kod från appen
      <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="123456" class="w-full px-4 py-3 rounded-xl border border-border-subtle bg-surface-subdued/50 font-headline-3 text-headline-3 tracking-[0.3em] text-center text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-container"/></label>
    <p data-mfa-error class="hidden text-[13px] text-critical-danger font-body-medium" role="status"></p>
    <button type="submit" class="w-full px-6 py-3.5 rounded-xl bg-text-primary hover:opacity-90 text-on-primary font-label-md text-label-md transition-all disabled:opacity-60">Verifiera</button>
  </form>`;

function bindMfaForm(root, factorId) {
  const form = root.querySelector('[data-mfa-form]');
  const err = root.querySelector('[data-mfa-error]');
  form.code.focus();
  form.code.addEventListener('input', () => { form.code.value = form.code.value.replace(/\D/g, '').slice(0, 6); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const code = form.code.value.trim();
    if (!/^\d{6}$/.test(code)) { err.textContent = 'Skriv de 6 siffrorna från appen.'; err.classList.remove('hidden'); return; }
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      btn.disabled = false;
      err.textContent = /invalid|expired/i.test(error.message) ? 'Fel kod eller för gammal kod. Försök med den som visas nu.' : error.message;
      err.classList.remove('hidden');
      form.code.select();
      return;
    }
    location.reload();
  });
}

function renderMfaCode(user, factorId) {
  const root = mfaShell('Skriv in koden', `Öppna din kodapp och skriv in den 6-siffriga koden för UngEkonom (${esc(user.email)}).`, mfaCodeForm);
  bindMfaForm(root, factorId);
}

async function renderMfaEnroll(user, allFactors) {
  // Remove half-finished enrolments so a new one can start
  for (const f of allFactors.filter(f => f.status !== 'verified')) {
    try { await sb.auth.mfa.unenroll({ factorId: f.id }); } catch (err) { /* ignore */ }
  }
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `UngEkonom admin ${new Date().toISOString().slice(0, 10)}` });
  if (error) {
    mfaShell('Tvåstegsverifiering', `Det gick inte att starta: ${esc(error.message)}`, '');
    return;
  }
  const qr = String(data.totp.qr_code || '');
  const root = mfaShell('Slå på tvåstegsverifiering',
    'Adminkonton måste ha tvåstegsverifiering. Skanna QR-koden med en kodapp (t.ex. Google Authenticator, Microsoft Authenticator eller 1Password) och skriv in koden som visas.',
    `<div class="mt-space-lg flex flex-col items-center gap-space-sm">
      <img data-mfa-qr alt="QR-kod för kodappen" width="200" height="200" class="w-[200px] h-[200px] rounded-xl border border-border-subtle bg-white p-2"/>
      <details class="w-full">
        <summary class="cursor-pointer font-label-md text-[13px] text-text-secondary hover:text-text-primary text-center">Kan du inte skanna? Visa koden</summary>
        <p class="mt-2 font-body-regular text-[13px] text-text-secondary text-center">Lägg till manuellt med den här nyckeln:</p>
        <p class="mt-1 font-label-md text-[14px] text-text-primary text-center break-all select-all tracking-wider">${esc(data.totp.secret)}</p>
      </details>
    </div>
    ${mfaCodeForm}`);
  // qr_code is an SVG, either raw markup or a data URL with unescaped markup
  // (characters like # break it), so re-encode it unless it is base64
  let qrSrc = qr;
  if (!/;base64,/.test(qr)) {
    const svg = qr.startsWith('data:') ? qr.slice(qr.indexOf(',') + 1) : qr;
    qrSrc = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  root.querySelector('[data-mfa-qr]').src = qrSrc;
  bindMfaForm(root, data.id);
}

document.addEventListener('DOMContentLoaded', async () => {
  const { data: { session } } = await sb.auth.getSession();
  let user = session?.user;
  if (!user) { renderLogin(); return; }
  // The stored session may have been revoked on the server (e.g. signed out
  // elsewhere); ask the server instead of trusting the browser's copy.
  const { data: fresh, error: userError } = await sb.auth.getUser();
  if (fresh?.user) user = fresh.user;
  else if (userError && userError.status && userError.status < 500) {
    await forceSignOut();
    renderLogin('Du har loggats ut. Logga in igen.');
    return;
  }
  if (user.app_metadata?.role !== 'admin') {
    await forceSignOut();
    renderLogin('Det här kontot har inte admin-behörighet.');
    return;
  }
  // Two-factor authentication (TOTP) is required: the admin Edge Function
  // refuses sessions that haven't reached aal2.
  if (!(await ensureMfa(user))) return;
  renderAccountMenu(user);
  initShell(user);
});

// ---------------------------------------------------------------------
// Intresseanmälningar: från formuläret på engagera-dig.html (RPC apply_volunteer).
// Admins ser dem här, filtrerar på status och område, markerar dem och tar bort dem.
// ---------------------------------------------------------------------
function initVolunteerApplications(root) {
  const card = 'bg-surface-card rounded-2xl shadow-sm';
  const STATUS = { ny: ['Ny', 'bg-[#FEF3C7] text-[#92400E]'], kontaktad: ['Kontaktad', 'bg-primary-tint text-primary-deep'], klar: ['Klar', 'bg-positive-wash text-secondary'] };
  const state = { rows: null, error: null, filter: 'alla', area: '' };

  async function load() {
    try { state.rows = (await schoolApi('volunteer_applications')).requests || []; state.error = null; }
    catch (err) { state.error = err.message; }
    render();
  }

  const fact = (icon, label, value) => `<div class="flex items-start gap-2 min-w-0"><span class="material-symbols-outlined text-[18px] text-text-tertiary" style="margin-top:1px">${icon}</span><div class="min-w-0"><p class="font-caption-micro text-caption-micro text-text-tertiary">${label}</p><p class="font-body-regular text-[14px] text-text-primary">${esc(value)}</p></div></div>`;
  const textBlock = (label, value) => value ? `<div><p class="font-caption-micro text-caption-micro text-text-tertiary mb-1">${label}</p><p class="font-body-regular text-[14px] text-text-primary bg-bg-root rounded-xl px-space-md py-3" style="white-space:pre-wrap">${esc(value)}</p></div>` : '';

  function render() {
    if (state.error) { root.innerHTML = `<div class="${card} p-space-xl"><p class="font-body-regular text-body-regular text-critical-danger">${esc(state.error)}</p></div>`; return; }
    if (!state.rows) { root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Hämtar intresseanmälningar…</p>'; return; }
    const areas = [...new Set(state.rows.flatMap(r => r.areas || []))].sort((a, b) => a.localeCompare(b, 'sv'));
    const rows = state.rows.filter(r => (state.filter === 'alla' || r.status === state.filter) && (!state.area || (r.areas || []).includes(state.area)));
    const n = k => state.rows.filter(r => k === 'alla' || r.status === k).length;
    const chip = (k, label) => `<button type="button" data-f="${k}" class="px-3 py-1.5 rounded-full font-label-md text-[12px] transition-colors ${state.filter === k ? 'bg-text-primary text-on-primary' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${label} <span class="opacity-60">${n(k)}</span></button>`;
    root.innerHTML = `
      <p class="font-body-regular text-body-regular text-text-secondary mb-space-md">Unga som har fyllt i intresseanmälan på <a class="text-primary-container font-semibold " href="engagera-dig.html#anmalan" target="_blank" rel="noopener">Engagera dig</a>. Anmälningarna tas bort automatiskt efter 12 månader.</p>
      <div class="flex flex-wrap items-center gap-2 mb-space-lg">${chip('alla', 'Alla')}${chip('ny', 'Nya')}${chip('kontaktad', 'Kontaktade')}${chip('klar', 'Klara')}
        <label class="sr-only" for="vol-area">Område</label>
        <select id="vol-area" data-area style="margin-left:auto" class="px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px]">
          <option value="">Alla områden</option>${areas.map(a => `<option value="${esc(a)}" ${state.area === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
        </select>
      </div>
      ${rows.length ? `<div class="flex flex-col gap-3">${rows.map(r => {
        const [sl, sc] = STATUS[r.status] || STATUS.ny;
        const subject = encodeURIComponent('Din intresseanmälan till UngEkonom');
        const bodyTxt = encodeURIComponent(`Hej ${(r.name || '').split(' ')[0]}!\n\nTack för att du vill engagera dig i UngEkonom. `);
        return `<article class="${card} p-space-lg flex flex-col gap-4" data-id="${esc(r.id)}">
          <div class="flex flex-col md:flex-row md:items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-headline-3 text-headline-3 text-text-primary">${esc(r.name)}</h3>
                <span class="font-body-regular text-[14px] text-text-secondary">${esc(String(r.age))} år</span>
                <span class="px-2.5 py-0.5 rounded-full font-caption-micro text-caption-micro font-semibold ${sc}">${sl}</span>
              </div>
              <p class="font-body-regular text-[14px] mt-1"><a class="text-primary-container font-semibold " href="mailto:${esc(r.email)}?subject=${subject}&body=${bodyTxt}">${esc(r.email)}</a></p>
            </div>
            <p class="font-caption-micro text-caption-micro text-text-tertiary shrink-0">${fmtDateTime(r.created_at)}</p>
          </div>
          <div class="flex flex-wrap gap-1.5">${(r.areas || []).map(a => `<span class="px-2.5 py-1 rounded-full bg-primary-tint text-primary-deep font-label-md text-[12px]">${esc(a)}</span>`).join('')}</div>
          <div class="grid sm:grid-cols-2 gap-3">${fact('schedule', 'Tid', r.time_commitment)}${fact('event', 'Events och aktiviteter', r.events)}</div>
          ${textBlock('Erfarenhet', r.experience)}
          ${textBlock('Övrigt', r.message)}
          <div class="flex flex-wrap items-center gap-2">
            <label class="font-label-md text-[13px] text-text-secondary" for="vst-${esc(r.id)}">Status</label>
            <select id="vst-${esc(r.id)}" data-status class="px-3 py-2 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-[14px]">
              ${Object.entries(STATUS).map(([k, [l]]) => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
            <button type="button" data-del style="margin-left:auto" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-border-subtle hover:bg-surface-subdued text-text-secondary font-label-md text-[13px]"><span class="material-symbols-outlined text-[18px]">delete</span>Ta bort</button>
          </div>
        </article>`;
      }).join('')}</div>` : `<div class="${card} p-space-xl text-center"><p class="font-body-regular text-body-regular text-text-secondary">${state.rows.length ? 'Inga anmälningar matchar filtret.' : 'Inga intresseanmälningar än.'}</p></div>`}`;
    root.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.f; render(); }));
    root.querySelector('[data-area]').addEventListener('change', e => { state.area = e.target.value; render(); });
    root.querySelectorAll('[data-status]').forEach(sel => sel.addEventListener('change', async () => {
      const id = sel.closest('[data-id]').dataset.id;
      try { await schoolApi('set_volunteer_status', { request_id: id, status: sel.value }); const r = state.rows.find(x => x.id === id); if (r) r.status = sel.value; toast('Statusen är ändrad.'); render(); }
      catch (err) { toast(err.message, 'error'); render(); }
    }));
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
      const id = b.closest('[data-id]').dataset.id, r = state.rows.find(x => x.id === id);
      const ok = await confirmDialog({ title: 'Ta bort anmälan?', text: `Anmälan från ${esc(r?.name || '')} tas bort för gott.`, confirmLabel: 'Ta bort', danger: true });
      if (!ok) return;
      try { await schoolApi('delete_volunteer_application', { request_id: id }); state.rows = state.rows.filter(x => x.id !== id); toast('Anmälan är borttagen.'); render(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }

  render();
  load();
}
