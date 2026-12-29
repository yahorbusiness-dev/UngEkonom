// Shared Supabase client + auth/data helpers for the UngEkonom platform pages.

// Hälsningsfraser under "Hej, namn" på Översikt (elev) och Lärarvyn. En slumpas per sidvisning.
const GREETING_LINES = {
  elev: ['Kör hårt idag', 'Lycka till med dagens plugg', 'En lektion idag gör skillnad imorgon', 'Små steg ger stora resultat', 'Dags att ta koll på pengarna', 'Fortsätt där du slutade', 'Bra att se dig igen', 'Varje quiz gör dig lite vassare', 'Ditt framtida jag tackar dig'],
  larare: ['Hoppas klassen har en bra dag', 'Här ser du hur klassen ligger till', 'Bra att se dig igen', 'Lycka till med dagens lektion', 'Dags att se vem som behöver stöd', 'Små steg varje vecka ger resultat', 'Tack för att du undervisar i privatekonomi', 'Kör hårt idag', 'En lektion i taget', 'Klassen är redo när du är'],
};
function greetingLine(kind, streak) {
  const list = GREETING_LINES[kind].slice();
  if (kind === 'elev' && streak > 0) list.push(`Du är inne på ${streak} dagars streak`);
  return list[Math.floor(Math.random() * list.length)];
}

const SUPABASE_URL = 'https://psvjlxqdqcuhmafqorlv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_yuBvIFJ1sU3sfLpC0P3rmA_lNdgxITd';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CATEGORY_META = {
  aktier: { label: 'Aktier', icon: 'show_chart', iconBg: 'bg-primary-tint', iconColor: 'text-primary-deep', desc: 'Från nybörjare till trygg investerare på börsen med rätt riskhantering.' },
  fonder: { label: 'Fonder', icon: 'pie_chart', iconBg: 'bg-positive-wash', iconColor: 'text-secondary', desc: 'Bred riskspridning för långsiktigt sparande och indexföljande portföljer.' },
  privatekonomi: { label: 'Privatekonomi', icon: 'account_balance_wallet', iconBg: 'bg-surface-subdued', iconColor: 'text-text-primary', desc: 'Budget, buffert och smart studentekonomi som skapar lugn i vardagen.' },
  vardering: { label: 'Värdering', icon: 'calculate', iconBg: 'bg-surface-container-low', iconColor: 'text-primary-deep', desc: 'P/E-tal, kassaflöde och multiplar för att avgöra om ett bolag är prisvärt.' },
  krypto: { label: 'Krypto & Web3', icon: 'currency_bitcoin', iconBg: 'bg-surface-subdued', iconColor: 'text-text-secondary', desc: 'Blockkedjor, volatilitet och riskhantering i digitala tillgångar.' },
  ranta: { label: 'Ränta på ränta', icon: 'auto_graph', iconBg: 'bg-positive-wash', iconColor: 'text-secondary', desc: 'Matematiken bakom exponentiell förmögenhetstillväxt över tid.' },
};

// MVP scope: only the first lesson in each category is open; paused
// categories are fully locked. Everything else shows "Under utveckling".
const PAUSED_CATEGORIES = new Set(['krypto']);
const OPEN_LESSONS_PER_CATEGORY = 1;
// Minimum quiz score (%) to complete a lesson and earn XP. 0 = always pass.
const PASS_THRESHOLD = 90;

// Lesson packages (first one: "Test lektion"). Lessons with a package_id are
// open only to students in a class that has the package, and to teachers
// (as a preview). They never show up in Kurser or the subject lists.
let CLASS_PACKAGES = new Set();
// Five class logos the teacher picks from. Same family as the UngEkonom symbol
// (rounded square, 3-unit strokes with round caps, the green growth dot) and only
// colours from the brand palette.
const CLASS_LOGOS = [
  { key: 'tillvaxt', label: 'Tillväxt', svg: '<rect width="36" height="36" rx="10" fill="#2563EB"/><rect x="8.5" y="21" width="4.5" height="7" rx="1.5" fill="#fff"/><rect x="15.75" y="16" width="4.5" height="12" rx="1.5" fill="#fff"/><rect x="23" y="12.5" width="4.5" height="15.5" rx="1.5" fill="#fff"/><circle cx="25.25" cy="7.5" r="2.6" fill="#10B981" stroke="#fff" stroke-width="1.5"/>' },
  { key: 'spara', label: 'Sparande', svg: '<rect width="36" height="36" rx="10" fill="#1E40AF"/><circle cx="17" cy="19.5" r="9.5" fill="#fff"/><circle cx="17" cy="19.5" r="6.75" fill="none" stroke="#1E40AF" stroke-width="1.5" opacity=".35"/><text x="17" y="22.6" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="8.5" fill="#1E40AF">kr</text><circle cx="27.5" cy="8.5" r="2.8" fill="#10B981" stroke="#fff" stroke-width="1.5"/>' },
  { key: 'mal', label: 'Mål', svg: '<rect width="36" height="36" rx="10" fill="#EFF6FF"/><path d="M13.5 28V9" fill="none" stroke="#1E40AF" stroke-width="3" stroke-linecap="round"/><path d="M15 9.5H27.5L24 14.25L27.5 19H15Z" fill="#2563EB" stroke="#2563EB" stroke-width="1.5" stroke-linejoin="round"/><circle cx="13.5" cy="7.5" r="2.6" fill="#10B981" stroke="#fff" stroke-width="1.5"/>' },
  { key: 'budget', label: 'Budget', svg: '<rect width="36" height="36" rx="10" fill="#FEF3C7"/><circle cx="18" cy="18" r="9.5" fill="none" stroke="#B45309" stroke-width="3"/><path d="M18 18V8.5A9.5 9.5 0 0 1 27.5 18Z" fill="#D97706"/>' },
  { key: 'laget', label: 'Laget', svg: '<rect width="36" height="36" rx="10" fill="#ECFDF5"/><circle cx="23" cy="11.5" r="2.8" fill="none" stroke="#006C4A" stroke-width="2.5"/><path d="M18.25 23a4.75 4.75 0 0 1 9.5 0" fill="none" stroke="#006C4A" stroke-width="2.5" stroke-linecap="round"/><circle cx="13.5" cy="16" r="3.4" fill="#ECFDF5" stroke="#006C4A" stroke-width="3"/><path d="M7.5 28.5a6 6 0 0 1 12 0" fill="#ECFDF5" stroke="#006C4A" stroke-width="3" stroke-linecap="round"/><circle cx="28.5" cy="27" r="2.6" fill="#10B981" stroke="#fff" stroke-width="1.5"/>' },
];
const classLogo = key => CLASS_LOGOS.find(l => l.key === key) || CLASS_LOGOS[0];
const classLogoSvg = (key, size = 44, extra = '') => `<svg viewBox="0 0 36 36" width="${size}" height="${size}" class="shrink-0 ${extra}" role="img" aria-label="Klasslogga: ${classLogo(key).label}">${classLogo(key).svg}</svg>`;

const PACKAGE_META = { label: 'Klasslektion', icon: 'groups', iconBg: 'bg-primary-tint', iconColor: 'text-primary-deep' };
const metaOf = l => CATEGORY_META[l?.category] || (l?.package_id ? PACKAGE_META : CATEGORY_META.aktier);

// Prototype test round: a one-time welcome guide. Clicking the "Prototyp" badge in
// the header reopens it. (The feedback button and Google Form are removed; feedback
// now comes directly from the schools.)
function renderPrototypeChrome(user) {
  document.querySelectorAll('[data-prototype-guide]').forEach(b => b.addEventListener('click', showPrototypeGuide));

  const key = `ue-guide-seen-${user.id}`;
  let seen = false;
  try { seen = localStorage.getItem(key) === '1'; } catch (e) { seen = true; }
  if (!seen && document.getElementById('dashboard-root')) {
    showPrototypeGuide();
    try { localStorage.setItem(key, '1'); } catch (e) { /* private mode: show again next time */ }
  }
}

function showPrototypeGuide() {
  if (document.getElementById('prototype-guide')) return;
  const item = (n, title, text) => `
    <li class="flex gap-3">
      <span class="w-7 h-7 shrink-0 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md text-label-md">${n}</span>
      <div><p class="font-label-md text-label-md text-text-primary">${title}</p><p class="font-body-regular text-[14px] text-text-secondary">${text}</p></div>
    </li>`;
  const overlay = document.createElement('div');
  overlay.id = 'prototype-guide';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'prototype-guide-title');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  overlay.innerHTML = `
    <div class="bg-surface-card rounded-2xl shadow-lg w-full p-space-lg md:p-space-xl" style="max-width:480px;max-height:calc(100vh - 32px);overflow:auto">
      <span class="inline-flex items-center px-2 py-0.5 rounded-full bg-primary-tint text-primary-deep text-[11px] font-semibold uppercase tracking-wide">Prototyp</span>
      <h2 class="font-headline-2 text-headline-2 text-text-primary mt-3" id="prototype-guide-title">Välkommen till UngEkonom!</h2>
      <p class="font-body-regular text-body-regular text-text-secondary mt-1">Tack för att du testar vår första prototyp. Så här hjälper du oss mest:</p>
      <ol class="flex flex-col gap-4 mt-space-lg">
        ${item(1, 'Gör de 5 lektionerna', 'En per ämne. Du behöver nästan alla rätt på quizet för att klara en lektion.')}
        ${item(2, 'Testa aktiesimulatorn', 'Den finns i sista steget av lektionen om aktier – köp en aktie med låtsaspengar.')}
      </ol>
      <p class="font-caption-micro text-caption-micro text-text-tertiary mt-space-lg">Det här är en tidig version, så saker kan ändras eller strula. Klicka på "Prototyp" i menyn för att se den här rutan igen.</p>
      <div class="flex flex-wrap gap-3 mt-space-lg">
        <button type="button" data-guide-close class="px-6 py-3 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm">Kom igång</button>
      </div>
    </div>`;
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onEsc); };
  const onEsc = e => { if (e.key === 'Escape') close(); };
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  overlay.querySelector('[data-guide-close]').addEventListener('click', close);
  document.addEventListener('keydown', onEsc);
  document.body.appendChild(overlay);
  overlay.querySelector('[data-guide-close]').focus();
}
function isLessonOpen(lesson, lessons) {
  if (lesson?.package_id) return APP_ROLE === 'teacher' || CLASS_PACKAGES.has(lesson.package_id);
  if (!lesson || PAUSED_CATEGORIES.has(lesson.category)) return false;
  const sameCategory = lessons.filter(l => l.category === lesson.category).sort((a, b) => a.order_index - b.order_index);
  const pos = sameCategory.findIndex(l => l.id === lesson.id);
  return pos >= 0 && pos < OPEN_LESSONS_PER_CATEGORY;
}

function initialsFromName(name) {
  if (!name) return '–';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || name[0].toUpperCase();
}

const XP_LEVELS = [
  { level: 1, xp: 0, title: 'Ekonomi Rookie' },
  { level: 2, xp: 100, title: 'Pengakollare' },
  { level: 3, xp: 250, title: 'Spararen' },
  { level: 4, xp: 500, title: 'Budget Boss' },
  { level: 5, xp: 850, title: 'Pengamästare' },
  { level: 6, xp: 1250, title: 'Investeraren' },
  { level: 7, xp: 1750, title: 'Ekonomisk Strateg' },
  { level: 8, xp: 2500, title: 'Ekonomisk Ninja' },
  { level: 9, xp: 3500, title: 'Money Master' },
  { level: 10, xp: 5000, title: 'Ekonomisk Legend' },
];

function levelFromXp(xp) {
  let current = XP_LEVELS[0];
  let next = null;
  for (const entry of XP_LEVELS) {
    if (xp >= entry.xp) current = entry;
    else { next = entry; break; }
  }
  const xpToNext = next ? next.xp - xp : 0;
  const levelSpan = next ? next.xp - current.xp : 1;
  const levelProgressPct = next ? Math.round(((xp - current.xp) / levelSpan) * 100) : 100;
  return { level: current.level, title: current.title, next, xpToNext, levelProgressPct };
}

// Elevens profil i kontomenyn: titel, XP kvar till nästa nivå och alla nivåer i en lista
// som fälls ut. Stilen ligger i stitch-assets/profile-menu.css.
function levelMenuHtml(profile) {
  const xp = profile.xp || 0;
  const lv = levelFromXp(xp);
  const rows = XP_LEVELS.map(l => {
    const state = l.level < lv.level ? 'done' : l.level === lv.level ? 'now' : 'next';
    const mark = state === 'done' ? '<span class="material-symbols-outlined" aria-hidden="true">check</span>' : l.level;
    const info = state === 'done' ? 'Klar' : state === 'now' ? 'Du är här' : `${fmtNum(l.xp - xp)} XP kvar`;
    return `<li class="pm-level is-${state}"${state === 'now' ? ' aria-current="step"' : ''}><span class="pm-num">${mark}</span><span class="pm-title">${l.title}</span><span class="pm-info">${info}</span></li>`;
  }).join('');
  return `
    <p class="pm-now">Nivå ${lv.level}: ${lv.title}</p>
    <div class="pm-bar" role="progressbar" aria-label="Framsteg till nästa nivå" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.levelProgressPct}"><i style="width:${lv.levelProgressPct}%"></i></div>
    <p class="pm-left">${lv.next ? `<b>${fmtNum(lv.xpToNext)} XP</b> kvar till ${lv.next.title}` : 'Du har nått högsta nivån'}</p>
    <button type="button" class="pm-toggle" data-levels-toggle aria-expanded="false" aria-controls="pm-levels"><span data-levels-label>Visa alla nivåer</span><span class="material-symbols-outlined" aria-hidden="true">expand_more</span></button>
    <ol class="pm-levels" id="pm-levels" hidden>${rows}</ol>`;
}

function bindLevelMenu(box) {
  const btn = box.querySelector('[data-levels-toggle]');
  btn.addEventListener('click', () => {
    const list = box.querySelector('#pm-levels');
    list.hidden = !list.hidden;
    btn.setAttribute('aria-expanded', String(!list.hidden));
    btn.querySelector('[data-levels-label]').textContent = list.hidden ? 'Visa alla nivåer' : 'Dölj nivåerna';
  });
}

async function signOut() {
  await sb.auth.signOut();
  location.href = 'index.html';
}

// Legacy lesson content ("next-up-links") calls this inline via onclick to
// jump straight to another lesson id.
window.openLektion = function (id) {
  location.href = 'lektion.html?id=' + encodeURIComponent(id);
};

// Legacy lesson content ("Du har klarat allt!") calls this to return home.
window.goHome = function () {
  location.href = APP_HOME;
};

// Students and teachers each stay in their own app. Teacher access lives in
// app_metadata (set only by an admin in the admin panel). Someone who signed up on
// larare-konto.html but isn't approved yet is "pending" (or "rejected").
let APP_ROLE = 'student';
let APP_HOME = 'oversikt.html';
// Kurssidan (kurser.html) är borttagen för elever men finns kvar: sätt till true för att få
// tillbaka menyvalet Kurser och länkarna. Lärare har den kvar som "Lektioner".
const STUDENT_COURSES_PAGE = false;
const coursesHref = () => (APP_ROLE === 'student' && !STUDENT_COURSES_PAGE ? APP_HOME : 'kurser.html');

function roleOf(user) {
  const app = user?.app_metadata || {};
  const meta = user?.user_metadata || {};
  if (app.role === 'admin') return 'admin';
  if (app.role === 'teacher') return 'teacher';
  if (meta.requested_role === 'teacher' || meta.role === 'teacher') return app.teacher_status === 'rejected' ? 'rejected' : 'pending';
  return 'student';
}
const isTeacherSide = role => role === 'teacher' || role === 'pending' || role === 'rejected';

// Shown on larare.html until an admin has approved the teacher account
function renderTeacherPending(role, user) {
  const root = document.getElementById('teacher-root');
  if (!root) return;
  const rejected = role === 'rejected';
  root.innerHTML = `
    <div class="max-w-xl mx-auto text-center bg-surface-card rounded-3xl shadow-sm p-space-xl md:p-12">
      <div class="w-16 h-16 rounded-full ${rejected ? 'bg-surface-subdued text-text-secondary' : 'bg-primary-tint text-primary-deep'} flex items-center justify-center mx-auto mb-space-md">
        <span class="material-symbols-outlined text-[32px]">${rejected ? 'block' : 'hourglass_top'}</span>
      </div>
      <h1 class="font-headline-1 text-headline-1 text-text-primary">${rejected ? 'Ansökan godkändes inte' : 'Ditt lärarkonto granskas'}</h1>
      <p class="font-body-regular text-body-regular text-text-secondary mt-2">${rejected
        ? 'Vi kunde inte godkänna kontot som lärarkonto. Hör av dig om du tror att det blivit fel.'
        : 'Tack för att du vill använda UngEkonom i klassrummet! Vi kontrollerar alla lärarkonton innan de får tillgång till lärarvyn. Du får tillgång så snart kontot är godkänt.'}</p>
      <div class="bg-bg-root rounded-xl px-space-md mt-space-lg text-left">
        <div class="flex justify-between gap-4 py-2.5 border-b border-border-subtle"><span class="font-body-regular text-[14px] text-text-secondary">E-post</span><span class="font-label-md text-[14px] text-text-primary truncate">${user.email || ''}</span></div>
        <div class="flex justify-between gap-4 py-2.5"><span class="font-body-regular text-[14px] text-text-secondary">Skola</span><span class="font-label-md text-[14px] text-text-primary truncate">${user.user_metadata?.school || '–'}</span></div>
      </div>
      <a href="mailto:hej@ungekonom.se?subject=L%C3%A4rarkonto" class="mt-space-lg inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-surface-subdued hover:bg-surface-container text-text-primary font-label-md text-label-md transition-colors"><span class="material-symbols-outlined text-[18px]">mail</span>Kontakta oss</a>
    </div>`;
}

// Logo, nav and header chips for the signed-in role. The only way back to the
// public site is "Logga ut" in the account menu.
function renderAppChrome(role) {
  document.querySelectorAll('[data-home]').forEach(a => { a.href = APP_HOME; });
  const nav = document.querySelector('[data-app-nav]');
  if (nav) {
    const links = role === 'teacher'
      ? [['larare.html', 'Klassöversikt'], ['planering.html', 'Planering'], ['kurser.html', 'Lektioner']]
      : [['oversikt.html', 'Översikt'], ...(STUDENT_COURSES_PAGE ? [['kurser.html', 'Kurser']] : []), ['verktyg.html', 'Verktyg']];
    const page = location.pathname.split('/').pop() || 'oversikt.html';
    const current = page === 'lektion.html' ? coursesHref() : page;
    nav.innerHTML = links.map(([href, label]) => `<a class="font-label-md text-label-md transition-colors ${href === current ? 'text-primary-deep' : 'text-on-surface-variant hover:text-on-surface'}" href="${href}">${label}</a>`).join('');
  }
  if (role === 'student' && !STUDENT_COURSES_PAGE) document.querySelectorAll('[data-courses-back]').forEach(a => {
    a.href = APP_HOME;
    const label = a.querySelector('span:last-child');
    if (label) label.textContent = 'Översikten';
  });
  if (isTeacherSide(role)) document.querySelectorAll('[data-student-only]').forEach(el => el.remove());
  if (nav && role !== 'teacher' && role !== 'student') nav.innerHTML = '';
}

// Teachers can open lessons as a preview: nothing is saved and no XP is given.
function renderTeacherPreviewBanner(text) {
  // Insert above the page's render root so re-renders don't wipe it
  const anchor = document.querySelector('main [id$="-root"]');
  if (!anchor || document.getElementById('teacher-preview')) return;
  const el = document.createElement('div');
  el.id = 'teacher-preview';
  el.className = 'flex items-start gap-3 bg-primary-tint rounded-2xl px-space-lg py-space-md mb-space-lg';
  el.innerHTML = `<span class="material-symbols-outlined text-[20px] text-primary-deep mt-0.5">visibility</span><p class="font-body-regular text-[14px] text-text-secondary"><strong class="text-text-primary">Förhandsvisning som lärare.</strong> ${text}</p>`;
  if (anchor.parentNode.tagName === 'MAIN') {
    // The root is the page container itself: give the banner a matching container
    const box = document.createElement('div');
    box.className = 'max-w-5xl mx-auto px-margin pt-10 -mb-8 w-full';
    el.classList.remove('mb-space-lg');
    box.appendChild(el);
    anchor.parentNode.insertBefore(box, anchor);
  } else {
    anchor.parentNode.insertBefore(el, anchor);
  }
}

function renderAccountMenu(user, profile, role) {
  const avatar = document.getElementById('hdr-avatar');
  if (!avatar || avatar.dataset.menuReady) return;
  avatar.dataset.menuReady = '1';
  const name = profile.display_name || user.email?.split('@')[0] || 'Konto';
  const roleLabel = { teacher: 'Lärare', pending: 'Lärare (väntar på godkännande)', rejected: 'Lärare (ej godkänd)' }[role] || 'Elev';

  const wrap = document.createElement('div');
  wrap.className = 'relative';
  avatar.parentNode.insertBefore(wrap, avatar);
  wrap.appendChild(avatar);

  const menu = document.createElement('div');
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  menu.className = 'absolute right-0 top-full mt-2 w-64 bg-surface-card rounded-2xl shadow-lg border border-border-subtle p-2 z-[60]';
  menu.innerHTML = `
    <div class="px-3 py-2.5 border-b border-border-subtle mb-1">
      <p class="font-label-md text-label-md text-text-primary truncate">${escapeHtml(name)}</p>
      <p class="font-caption-micro text-caption-micro text-text-tertiary truncate">${escapeHtml(user.email || '')}</p>
    </div>
    ${role === 'student' ? `<div class="pm" data-level-menu>${levelMenuHtml(profile)}</div>` : ''}
    <button type="button" role="menuitem" data-open-settings class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left font-label-md text-label-md text-text-primary hover:bg-surface-subdued transition-colors">
      <span class="material-symbols-outlined text-[20px] text-text-secondary">settings</span>Inställningar
    </button>`;
  wrap.appendChild(menu);
  if (role === 'student') {
    // Menyn visar också nivåerna, så den är en vanlig ruta och inte en ren meny
    menu.classList.add('pm-menu');
    menu.removeAttribute('role');
    menu.querySelector('[data-open-settings]').removeAttribute('role');
    avatar.removeAttribute('aria-haspopup');
    avatar.setAttribute('aria-label', 'Din profil');
    bindLevelMenu(menu.querySelector('[data-level-menu]'));
  }

  const setOpen = open => { menu.hidden = !open; avatar.setAttribute('aria-expanded', String(open)); };
  avatar.addEventListener('click', e => { e.stopPropagation(); setOpen(menu.hidden); });
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  menu.querySelector('[data-open-settings]').addEventListener('click', () => { setOpen(false); showSettings(); });

  function showSettings() {
    if (document.getElementById('settings-panel')) return;
    const row = (label, value) => value ? `<div class="flex justify-between gap-4 py-2.5 border-b border-border-subtle last:border-0"><span class="font-body-regular text-[14px] text-text-secondary">${label}</span><span class="font-label-md text-[14px] text-text-primary text-right truncate">${value}</span></div>` : '';
    const overlay = document.createElement('div');
    overlay.id = 'settings-panel';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'settings-title');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
    overlay.innerHTML = `
      <div class="bg-surface-card rounded-2xl shadow-lg w-full p-space-lg md:p-space-xl" style="max-width:420px">
        <div class="flex items-center justify-between mb-space-lg">
          <h2 class="font-headline-2 text-headline-2 text-text-primary" id="settings-title">Inställningar</h2>
          <button type="button" data-settings-close aria-label="Stäng" class="w-9 h-9 rounded-full hover:bg-surface-subdued flex items-center justify-center text-text-secondary"><span class="material-symbols-outlined text-[20px]">close</span></button>
        </div>
        <div class="flex items-center gap-3 mb-space-md">
          <div class="w-12 h-12 rounded-full bg-primary-tint text-primary-deep flex items-center justify-center font-headline-3 text-headline-3">${initialsFromName(name)}</div>
          <div class="min-w-0"><p class="font-label-md text-[15px] text-text-primary truncate">${name}</p><p class="font-caption-micro text-caption-micro text-text-tertiary truncate">${user.email || ''}</p></div>
        </div>
        <div class="bg-bg-root rounded-xl px-space-md">
          ${row('Kontotyp', roleLabel)}
          ${row('Skola', isTeacherSide(role) ? user.user_metadata?.school : '')}
          ${row('E-post', user.email)}
        </div>
        <button type="button" data-settings-signout class="mt-space-lg w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-border-subtle hover:bg-[#FEF2F2] hover:border-[#FCA5A5] text-critical-danger font-label-md text-label-md transition-all">
          <span class="material-symbols-outlined text-[18px]">logout</span>Logga ut
        </button>
        <div class="mt-space-md pt-space-md border-t border-border-subtle flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <a href="integritetspolicy.html" target="_blank" rel="noopener" class="font-label-md text-[13px] text-text-secondary hover:text-text-primary">Integritetspolicy</a>
          <button type="button" data-settings-delete aria-expanded="false" class="inline-flex items-center gap-1 font-label-md text-[13px] text-text-tertiary hover:text-critical-danger"><span class="material-symbols-outlined text-[16px]">delete</span>Radera konto</button>
        </div>
        <div data-delete-panel hidden class="mt-space-md"></div>
      </div>`;
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onEsc); avatar.focus(); };
    const onEsc = e => { if (e.key === 'Escape') close(); };
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('[data-settings-close]').addEventListener('click', close);
    overlay.querySelector('[data-settings-signout]').addEventListener('click', e => { e.currentTarget.disabled = true; signOut(); });
    initDeleteAccount(overlay);
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-settings-close]').focus();
  }

  // "Radera konto": type your e-mail over the faint grey copy of it; when it
  // matches, the button schedules deletion in 30 days (pg_cron deletes it then).
  // Until then the request can be cancelled here.
  function initDeleteAccount(overlay) {
    const toggle = overlay.querySelector('[data-settings-delete]');
    const panel = overlay.querySelector('[data-delete-panel]');
    const email = user.email || '';
    const fmt = d => new Date(d).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });
    let pending = null;

    const showScheduled = () => {
      toggle.style.display = 'none';
      panel.hidden = false;
      panel.innerHTML = `
        <div class="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-space-md">
          <p class="font-label-md text-[14px] text-critical-danger flex items-center gap-1.5"><span class="material-symbols-outlined text-[18px]">schedule</span>Ditt konto raderas ${fmt(pending)}</p>
          <p class="mt-1 font-body-regular text-[13px] text-text-secondary">Då tas allt om dig bort: konto, progress, XP och klasser. Ändrar du dig kan du ångra fram till dess.</p>
          <button type="button" data-delete-cancel class="mt-space-sm w-full px-4 py-2.5 rounded-xl bg-surface-card border border-border-subtle hover:bg-surface-subdued text-text-primary font-label-md text-[14px] transition-colors disabled:opacity-60">Ångra – behåll mitt konto</button>
          <p data-delete-msg class="hidden mt-2 text-[13px] text-critical-danger"></p>
        </div>`;
      panel.querySelector('[data-delete-cancel]').addEventListener('click', async e => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const { error } = await sb.rpc('cancel_account_deletion');
        if (error) {
          btn.disabled = false;
          const msg = panel.querySelector('[data-delete-msg]');
          msg.textContent = 'Det gick inte att ångra just nu. Försök igen.';
          msg.classList.remove('hidden');
          return;
        }
        pending = null;
        panel.hidden = true;
        panel.innerHTML = '';
        toggle.style.display = '';
        toggle.setAttribute('aria-expanded', 'false');
      });
    };

    const showConfirm = () => {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      panel.innerHTML = `
        <div class="rounded-xl border border-border-subtle bg-bg-root p-space-md">
          <p class="font-label-md text-[14px] text-text-primary">Radera ditt konto</p>
          <p class="mt-1 font-body-regular text-[13px] text-text-secondary">Kontot och allt om dig raderas om 30 dagar. Skriv din e-postadress för att bekräfta.</p>
          <label for="delete-email" class="sr-only">Skriv din e-postadress för att bekräfta</label>
          <div class="relative mt-space-sm rounded-xl border border-border-subtle bg-surface-card focus-within:ring-2 focus-within:ring-critical-danger/40 overflow-hidden">
            <div data-delete-ghost aria-hidden="true" class="absolute inset-0 px-4 py-2.5 font-body-regular text-[15px] leading-6 whitespace-pre overflow-hidden pointer-events-none text-text-tertiary opacity-60"></div>
            <input id="delete-email" type="email" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="email"
              class="relative w-full px-4 py-2.5 bg-transparent font-body-regular text-[15px] leading-6 text-text-primary focus:outline-none"/>
          </div>
          <button type="button" data-delete-confirm disabled class="mt-space-sm w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-critical-danger hover:opacity-90 text-on-primary font-label-md text-[14px] transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"><span class="material-symbols-outlined text-[18px]">delete</span>Radera konto</button>
          <p data-delete-msg class="hidden mt-2 text-[13px] text-critical-danger"></p>
        </div>`;
      const input = panel.querySelector('#delete-email');
      const ghost = panel.querySelector('[data-delete-ghost]');
      const btn = panel.querySelector('[data-delete-confirm]');
      const msg = panel.querySelector('[data-delete-msg]');
      const norm = v => v.trim().toLowerCase();
      const sync = () => {
        const typed = input.value;
        const prefix = email.toLowerCase().startsWith(typed.toLowerCase());
        // Typed part hidden (it sits under the real text), the rest shown faintly
        ghost.innerHTML = prefix ? `<span class="invisible">${escapeHtml(typed)}</span>${escapeHtml(email.slice(typed.length))}` : '';
        ghost.scrollLeft = input.scrollLeft;
        btn.disabled = !email || norm(typed) !== norm(email);
        msg.classList.add('hidden');
      };
      input.addEventListener('input', sync);
      input.addEventListener('scroll', () => { ghost.scrollLeft = input.scrollLeft; });
      input.addEventListener('keydown', e => { if (e.key === 'Enter' && !btn.disabled) btn.click(); });
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const { data, error } = await sb.rpc('request_account_deletion', { p_email: input.value });
        if (error) {
          msg.textContent = error.code === 'P0001' ? error.message : 'Det gick inte att radera kontot just nu. Försök igen.';
          msg.classList.remove('hidden');
          btn.disabled = false;
          return;
        }
        pending = data;
        showScheduled();
      });
      sync();
      input.focus();
    };

    toggle.addEventListener('click', () => {
      if (!panel.hidden) { panel.hidden = true; panel.innerHTML = ''; toggle.setAttribute('aria-expanded', 'false'); return; }
      showConfirm();
    });

    // Already scheduled? Show the date and the undo button instead.
    sb.from('account_deletions').select('delete_after').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => { if (data?.delete_after && overlay.isConnected) { pending = data.delete_after; showScheduled(); } });
  }
}

function renderSidebarChrome(profile) {
  const sbName = document.getElementById('sb-name');
  if (sbName) sbName.textContent = profile.display_name;
  const sbInitials = document.getElementById('sb-initials');
  if (sbInitials) sbInitials.textContent = initialsFromName(profile.display_name);
  const { level, title } = levelFromXp(profile.xp);
  const sbLevelXp = document.getElementById('sb-level-xp');
  if (sbLevelXp) sbLevelXp.textContent = `Nivå ${level} • ${title}`;
  const hdrXp = document.getElementById('hdr-xp');
  if (hdrXp) hdrXp.textContent = `${profile.xp.toLocaleString('sv-SE')} XP`;
  const hdrStreak = document.getElementById('hdr-streak');
  if (hdrStreak) hdrStreak.textContent = profile.streak_days;
  const sbStreak = document.getElementById('sb-streak-days');
  if (sbStreak) sbStreak.textContent = `${profile.streak_days} dagars streak`;
  const goalPct = profile.daily_goal_minutes ? Math.min(100, Math.round((profile.minutes_today / profile.daily_goal_minutes) * 100)) : 0;
  const sbGoalPct = document.getElementById('sb-goal-pct');
  if (sbGoalPct) sbGoalPct.textContent = `${goalPct}%`;
  const sbGoalText = document.getElementById('sb-goal-text');
  if (sbGoalText) sbGoalText.textContent = `${profile.minutes_today} / ${profile.daily_goal_minutes} min idag`;
  const sbGoalBar = document.getElementById('sb-goal-bar');
  if (sbGoalBar) sbGoalBar.style.width = `${goalPct}%`;
  const hdrAvatar = document.getElementById('hdr-avatar');
  if (hdrAvatar) hdrAvatar.textContent = initialsFromName(profile.display_name);
  const levelMenu = document.querySelector('[data-level-menu]');
  if (levelMenu) { levelMenu.innerHTML = levelMenuHtml(profile); bindLevelMenu(levelMenu); }
}

// ---------------------------------------------------------------------
// Hem/dashboard page rendering (only runs if the page has #subjects-grid)
// ---------------------------------------------------------------------
// Elevens översikt (oversikt.html): hälsning och siffror, nästa lektion, klassens
// lektionspaket (de färdiga lektionerna och mallen för vardagsbudget), topplistan i klassen, XP per lektion,
// verktyg och lektionerna i ämnena. Stilen ligger i stitch-assets/dash.css.
// lessons.difficulty: 1–3. XP per lektion (lessons.xp_reward) = 5 per minut + 0, 10 eller 20 för svårigheten.
const DIFFICULTY = { 1: 'Lätt', 2: 'Medel', 3: 'Svår' };
const fmtNum = n => Number(n || 0).toLocaleString('sv-SE');

// Dagens första besök på översikten: skelettet ligger kvar en halv sekund extra.
// Datumet sparas bara i elevens egen webbläsare. Utan localStorage: ingen extra väntan.
const SKELETON_EXTRA_MS = 500;
function firstVisitToday(userId) {
  const key = `ue-besok-${userId}`;
  const today = new Date().toLocaleDateString('sv-SE');
  try {
    if (localStorage.getItem(key) === today) return false;
    localStorage.setItem(key, today);
    return localStorage.getItem(key) === today;
  } catch (e) { return false; }
}

async function renderDashboard(data) {
  const { profile, lessons, progress } = data;
  const root = document.getElementById('dashboard-root');
  const progressByLesson = new Map(progress.map(p => [p.lesson_id, p]));
  const statusOf = l => progressByLesson.get(l.id)?.status;
  const cls = (data.classes || [])[0] || null;

  const [{ data: packages }, board] = await Promise.all([
    sb.from('lesson_packages').select('id, title'),
    cls ? sb.rpc('class_leaderboard') : Promise.resolve({ data: [] }),
  ]);
  const pkgId = cls?.package_id || 'test-lektion';
  const pkgTitle = (packages || []).find(p => p.id === pkgId)?.title || 'Lektionspaketet';
  const pkgLessons = (data.packageLessons || []).filter(l => l.package_id === pkgId).sort((a, b) => a.order_index - b.order_index);
  const pkgDone = cls ? pkgLessons.filter(l => statusOf(l) === 'completed').length : 0;

  const openLessons = lessons.filter(l => isLessonOpen(l, lessons));
  const doable = cls ? [...pkgLessons, ...openLessons] : openLessons;
  const doneCount = doable.filter(l => statusOf(l) === 'completed').length;
  const lv = levelFromXp(profile.xp);

  const hour = new Date().getHours();
  const greeting = hour < 10 ? 'God morgon' : hour < 18 ? 'Hej' : 'God kväll';
  const firstName = escapeHtml((profile.display_name || '').trim().split(/\s+/)[0] || 'du');

  // Nästa lektion: påbörjad först, sedan klassens paket, sedan ämnena
  const byRecent = (a, b) => new Date(progressByLesson.get(b.id).updated_at) - new Date(progressByLesson.get(a.id).updated_at);
  const inProgress = doable.filter(l => statusOf(l) === 'in_progress').sort(byRecent)[0];
  const nextUp = inProgress || doable.find(l => statusOf(l) !== 'completed');
  const metaLabel = l => l.package_id ? pkgTitle : (CATEGORY_META[l.category]?.label || '');

  const icon = (name, cls2 = '') => `<span class="material-symbols-outlined ${cls2}" aria-hidden="true">${name}</span>`;

  const stats = `
    <div class="d-stats">
      <div class="d-stat">
        <div class="d-stat-top">${icon('bolt', 'd-ic d-ic-blue')}<span class="d-stat-label">Nivå ${lv.level}: ${escapeHtml(lv.title)}</span></div>
        <p class="d-stat-num">${fmtNum(profile.xp)} <span>XP</span></p>
        <div class="d-bar"><i style="width:${lv.next ? lv.levelProgressPct : 100}%"></i></div>
        <p class="d-stat-sub">${lv.next ? `${fmtNum(lv.xpToNext)} XP till ${escapeHtml(lv.next.title)}` : 'Högsta nivån'}</p>
      </div>
      <div class="d-stat">
        <div class="d-stat-top">${icon('local_fire_department', 'd-ic d-ic-amber')}<span class="d-stat-label">Streak</span></div>
        <p class="d-stat-num">${fmtNum(profile.streak_days)} <span>${profile.streak_days === 1 ? 'dag i rad' : 'dagar i rad'}</span></p>
        <p class="d-stat-sub">Bästa: ${fmtNum(profile.best_streak_days || 0)} dagar</p>
      </div>
      <div class="d-stat">
        <div class="d-stat-top">${icon('task_alt', 'd-ic d-ic-green')}<span class="d-stat-label">Klara lektioner</span></div>
        <p class="d-stat-num">${doneCount} <span>av ${doable.length}</span></p>
        <div class="d-bar d-bar-green"><i style="width:${doable.length ? Math.round(doneCount / doable.length * 100) : 0}%"></i></div>
        <p class="d-stat-sub">${cls ? 'Klassens paket och ämnena' : 'Av de öppna lektionerna'}</p>
      </div>
    </div>`;

  const next = nextUp ? `
    <a class="d-next" href="lektion.html?id=${encodeURIComponent(nextUp.id)}">
      <div class="d-next-text">
        <p class="d-next-kicker">${inProgress ? 'Fortsätt där du slutade' : 'Nästa lektion'}: ${escapeHtml(metaLabel(nextUp))}</p>
        <h2>${escapeHtml(nextUp.title)}</h2>
        <p class="d-next-meta">${icon('schedule')}${nextUp.estimated_minutes} min, ${nextUp.xp_reward} XP</p>
      </div>
      <span class="d-btn d-btn-white">${inProgress ? 'Fortsätt' : 'Starta lektionen'}${icon('arrow_forward')}</span>
    </a>` : `
    <div class="d-next d-next-done">
      <div class="d-next-text">
        <h2>Alla öppna lektioner är klara</h2>
        <p class="d-next-meta">Fler lektioner är under utveckling${STUDENT_COURSES_PAGE ? '. Du kan göra om en lektion i Kurser' : ''}</p>
      </div>
      ${STUDENT_COURSES_PAGE ? `<a class="d-btn d-btn-white" href="kurser.html">Gå till Kurser${icon('arrow_forward')}</a>` : ''}
    </div>`;

  // Lektionspaketet: bara färdiga lektioner, mallen för vardagsbudget direkt efter
  const pkgRows = pkgLessons.map((l, i) => {
    const st = statusOf(l);
    const pill = !cls ? `<span class="d-pill d-pill-lock">${icon('lock')}Låst</span>`
      : st === 'completed' ? `<span class="d-pill d-pill-done">${icon('check')}Klar</span>`
      : st === 'in_progress' ? '<span class="d-pill d-pill-blue">Påbörjad</span>'
      : `<span class="d-pill">${l.estimated_minutes} min</span>`;
    const inner = `
        <span class="d-row-num ${st === 'completed' && cls ? 'is-done' : ''}">${st === 'completed' && cls ? icon('check') : i + 1}</span>
        <span class="d-row-main"><span class="d-row-title">${escapeHtml(l.title)}</span><span class="d-row-desc">${escapeHtml(l.description || '')}</span><span class="d-row-sub d-row-mob">${l.estimated_minutes} min, ${l.xp_reward} XP</span></span>
        ${pill}`;
    return cls
      ? `<li><a class="d-row" href="lektion.html?id=${encodeURIComponent(l.id)}">${inner}${icon('chevron_right', 'd-row-go')}</a></li>`
      : `<li class="d-row d-row-locked">${inner}</li>`;
  }).join('');

  const joinBox = cls ? '' : `
      <div class="d-join">
        <div class="d-join-text">
          <h3>Gå med i din klass</h3>
          <p>Skriv in klasskoden från din lärare så öppnas lektionerna och topplistan</p>
        </div>
        <form data-join-class class="d-join-form" novalidate>
          <label class="sr-only" for="join-code">Klasskod</label>
          <input id="join-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="Till exempel KLASS-7K2M"/>
          <button type="submit" class="d-btn d-btn-primary">Gå med${icon('arrow_forward')}</button>
        </form>
        <p data-join-msg class="hidden" role="status"></p>
      </div>`;

  const pkgCard = `
    <section class="d-card d-pkg" aria-labelledby="pkg-title">
      <div class="d-card-head">
        <div>
          <h2 id="pkg-title">${escapeHtml(pkgTitle)}</h2>
          <p class="d-lead">${pkgLessons.length === 1 ? '1 kort digital lektion' : `${pkgLessons.length} korta digitala lektioner`} och en mall för vardagsbudget</p>
        </div>
        ${cls ? `<div class="d-pkg-prog"><div class="d-bar"><i style="width:${pkgLessons.length ? Math.round(pkgDone / pkgLessons.length * 100) : 0}%"></i></div><span>${pkgDone} av ${pkgLessons.length} klara</span></div>` : ''}
      </div>
      ${joinBox}
      <ol class="d-rows">${pkgRows}
        <li><a class="d-row d-row-tool" href="verktyg.html#vardagsbudget">
          <span class="d-row-num d-num-amber">${icon('account_balance_wallet')}</span>
          <span class="d-row-main"><span class="d-row-title">Mall för vardagsbudget</span><span class="d-row-sub">Fyll i dina egna siffror</span></span>
          <span class="d-pill d-pill-amber">Verktyg</span>${icon('chevron_right', 'd-row-go')}
        </a></li>
      </ol>
    </section>`;

  // Topplistan i klassen
  const list = board?.data || [];
  let boardBody;
  if (!cls) {
    boardBody = `<div class="d-empty">${icon('leaderboard')}<p>Gå med i din klass för att se hur du ligger till</p></div>`;
  } else if (board?.error || !list.length) {
    boardBody = `<div class="d-empty">${icon('leaderboard')}<p>Topplistan visas när klassen har kommit igång</p></div>`;
  } else {
    const meIdx = list.findIndex(r => r.is_me);
    const top = list.slice(0, 5);
    const rows = top.map(r => boardRow(r)).join('') + (meIdx >= 5 ? `<li class="d-lb-gap" aria-hidden="true">…</li>${boardRow(list[meIdx])}` : '');
    const me = list[meIdx];
    boardBody = `
      ${me ? `<p class="d-lb-me">Du ligger på plats <b>${me.rank}</b> av ${list.length}</p>` : ''}
      <ol class="d-lb">${rows}</ol>`;
  }
  function boardRow(r) {
    return `<li class="d-lb-row ${r.is_me ? 'is-me' : ''}"><span class="d-lb-rank r${r.rank}">${r.rank}</span><span class="d-lb-name">${escapeHtml(r.name)}${r.is_me ? ' <em>Du</em>' : ''}</span><span class="d-lb-xp">${fmtNum(r.xp)} XP</span></li>`;
  }
  const boardCard = `
    <section class="d-card d-board" aria-labelledby="board-title">
      <div class="d-card-head">
        <div class="d-board-title">
          ${cls ? classLogoSvg(cls.logo, 40) : ''}
          <div><h2 id="board-title">Topplistan i klassen</h2>${cls ? `<p class="d-lead">${escapeHtml(cls.name)}${cls.school ? `, ${escapeHtml(cls.school)}` : ''}</p>` : ''}</div>
        </div>
      </div>
      ${boardBody}
    </section>`;

  // Så många XP ger varje lektion i paketet (längre och svårare lektioner ger mer)
  const xpRows = pkgLessons.map(l => {
    const d = DIFFICULTY[l.difficulty] ? l.difficulty : 2;
    const done = cls && statusOf(l) === 'completed';
    return `<li class="d-xp-row">
        <span class="d-xp-main"><span class="d-xp-title">${escapeHtml(l.title)}</span>
          <span class="d-xp-meta"><span class="d-diff" aria-hidden="true">${[1, 2, 3].map(n => `<i${n <= d ? ' class="on"' : ''}></i>`).join('')}</span>${DIFFICULTY[d]}, ${l.estimated_minutes} min</span></span>
        <span class="d-xp-val ${done ? 'is-done' : ''}">${done ? icon('check') : '+'}${l.xp_reward} XP</span>
      </li>`;
  }).join('');
  const xpCard = pkgLessons.length ? `
    <section class="d-card d-xp" aria-labelledby="xp-title">
      <div class="d-card-head"><div><h2 id="xp-title">XP per lektion</h2><p class="d-lead">Längre och svårare lektioner ger mer XP</p></div></div>
      <ul class="d-xp-list">${xpRows}</ul>
    </section>` : '';

  // Verktyg
  const tools = `
    <section class="d-sec" aria-labelledby="tools-title">
      <div class="d-sec-head"><h2 id="tools-title">Verktyg</h2></div>
      <div class="d-grid">
        <a class="d-tool" href="verktyg.html#vardagsbudget">
          <span class="d-tile d-tile-amber">${icon('account_balance_wallet')}</span>
          <h3>Vardagsbudget</h3>
          <p>Fyll i dina inkomster och utgifter och se vad du har kvar varje månad</p>
          <span class="d-link">Öppna mallen${icon('arrow_forward')}</span>
        </a>
        <div class="d-tool d-tool-soon">
          <span class="d-tile d-tile-grey">${icon('construction')}</span>
          <h3>Fler verktyg</h3>
          <p>Vi utvecklar fler verktyg som hjälper dig att planera dina pengar</p>
          <span class="d-pill d-pill-soon">Under utveckling</span>
        </div>
      </div>
    </section>`;

  // Lektioner i ämnena
  const byCategory = {};
  for (const l of lessons) (byCategory[l.category] ||= []).push(l);
  for (const cat in byCategory) byCategory[cat].sort((a, b) => a.order_index - b.order_index);
  const categoryKeys = Object.keys(CATEGORY_META).filter(k => (byCategory[k] || []).length)
    .sort((a, b) => PAUSED_CATEGORIES.has(a) - PAUSED_CATEGORIES.has(b));
  const subjects = categoryKeys.map(key => {
    const meta = CATEGORY_META[key];
    const first = byCategory[key].find(l => isLessonOpen(l, lessons));
    if (!first) return `
      <div class="d-subj d-subj-soon">
        <div class="d-subj-top"><span class="d-tile d-tile-grey">${icon(meta.icon)}</span><span class="d-pill d-pill-soon">Under utveckling</span></div>
        <h3>${meta.label}</h3>
      </div>`;
    const st = statusOf(first);
    return `
      <a class="d-subj" href="lektion.html?id=${encodeURIComponent(first.id)}">
        <div class="d-subj-top"><span class="d-tile ${key === 'fonder' || key === 'ranta' ? 'd-tile-green' : 'd-tile-blue'}">${icon(meta.icon)}</span>${st === 'completed' ? `<span class="d-pill d-pill-done">${icon('check')}Klar</span>` : st === 'in_progress' ? '<span class="d-pill d-pill-blue">Påbörjad</span>' : `<span class="d-pill">${first.estimated_minutes} min, ${first.xp_reward} XP</span>`}</div>
        <h3>${meta.label}</h3>
        <p>${escapeHtml(first.title)}</p>
      </a>`;
  }).join('');

  if (firstVisitToday(data.user.id)) await new Promise(r => setTimeout(r, SKELETON_EXTRA_MS));
  root.innerHTML = `
    <div class="d-wrap">
      <header class="d-hero">
        <div>
          <h1>${greeting}, ${firstName}</h1>
          <p class="d-lead">${escapeHtml(greetingLine('elev', profile.streak_days))}</p>
        </div>
      </header>
      ${stats}
      ${next}
      <div class="d-two">
        ${pkgCard}
        <div class="d-col">${boardCard}${xpCard}</div>
      </div>
      ${tools}
      <section class="d-sec" aria-labelledby="subj-title">
        <div class="d-sec-head"><h2 id="subj-title">Fler lektioner</h2>${STUDENT_COURSES_PAGE ? `<a class="d-link" href="kurser.html">Alla kurser${icon('arrow_forward')}</a>` : ''}</div>
        <div class="d-grid d-grid-3">${subjects}</div>
      </section>
    </div>`;
  bindJoinClass(root);
}

function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function bindJoinClass(root) {
  const form = root.querySelector('[data-join-class]');
  if (!form) return;
  const msg = root.querySelector('[data-join-msg]');
  const show = (text, ok) => {
    msg.textContent = text;
    msg.className = `font-body-regular text-[14px] mt-2 ${ok ? 'text-positive-spruce' : 'text-critical-danger'}`;
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const code = form.code.value.trim().toUpperCase();
    if (!code) { show('Skriv in klasskoden du fått av din lärare.', false); form.code.focus(); return; }
    const btn = form.querySelector('button');
    btn.disabled = true;
    const { data, error } = await sb.rpc('join_class', { p_code: code });
    if (error) {
      btn.disabled = false;
      // join_class raises its own Swedish messages (P0001)
      show(error.code === 'P0001' ? error.message : 'Det gick inte att gå med just nu. Försök igen om en stund.', false);
      return;
    }
    if (data?.error) { btn.disabled = false; show(data.error, false); return; }
    show(`Klart! Du är nu med i ${data?.class_name || 'klassen'}.`, true);
    setTimeout(() => location.reload(), 900);
  });
}

// ---------------------------------------------------------------------
// Lektion page: steps -> quiz -> completion, backed by real progress rows
// ---------------------------------------------------------------------
function isYesterday(dateStr) {
  if (!dateStr) return false;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return dateStr === y.toISOString().slice(0, 10);
}

async function initLessonPage(ctx) {
  const { user, profile, lessons } = ctx;
  const preview = ctx.role === 'teacher';
  if (preview) renderTeacherPreviewBanner('Du ser lektionen som eleverna gör. Dina svar sparas inte och ger ingen XP.');
  const root = document.getElementById('lesson-root');
  const lessonId = new URLSearchParams(location.search).get('id');
  if (!lessonId) {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Ingen lektion vald. <a class="text-primary " href="' + coursesHref() + '">' + (coursesHref() === 'kurser.html' ? 'Gå till kurser' : 'Gå till översikten') + '</a></p>';
    return;
  }

  const [{ data: lesson, error: lessonError }, { data: existingProgress }] = await Promise.all([
    sb.from('lessons').select('*').eq('id', lessonId).single(),
    sb.from('user_lesson_progress').select('*').eq('user_id', user.id).eq('lesson_id', lessonId).maybeSingle(),
  ]);

  if (lessonError || !lesson) {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Kunde inte hitta lektionen.</p>';
    return;
  }

  if (!isLessonOpen(lesson, lessons)) {
    root.innerHTML = `
      <div class="text-center py-space-xl">
        <div class="w-16 h-16 rounded-full bg-surface-subdued text-text-tertiary flex items-center justify-center mx-auto mb-4">
          <span class="material-symbols-outlined text-[32px]">lock</span>
        </div>
        <h1 class="font-headline-1 text-headline-1 text-text-primary mb-2">Under utveckling</h1>
        <p class="font-body-regular text-body-regular text-text-secondary mb-6">Den här lektionen är inte klar än. Börja med första lektionen i ett ämne så länge.</p>
        <a href="${coursesHref()}" class="inline-flex px-6 py-3 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm">${coursesHref() === 'kurser.html' ? 'Till kurser' : 'Till översikten'}</a>
      </div>`;
    return;
  }

  const catMeta = metaOf(lesson);

  const steps = lesson.content.steps;
  const quiz = lesson.content.quiz || [];
  // Mutable: becomes true once this visit completes, so retakes never award XP twice
  let alreadyCompleted = existingProgress?.status === 'completed';
  let saving = false;
  let stepIndex = alreadyCompleted ? 0 : Math.min(existingProgress?.current_step || 0, steps.length - 1);
  // Furthest step reached; step dots let you jump back to any of these
  let maxStep = alreadyCompleted ? steps.length - 1 : stepIndex;

  // One key handler for the page; each view swaps in its own behaviour
  let onKey = null;
  document.addEventListener('keydown', e => {
    if (!onKey || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (document.activeElement?.closest('[data-widget-root]')) return; // widgets own their keys
    // Enter on a focused button/link already clicks it natively
    if (e.key === 'Enter' && /^(BUTTON|A)$/.test(tag)) return;
    onKey(e);
  });

  function toTop() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  // Shared header: subject chip, label, counter and a bar covering steps + quiz
  function lessonHeader(label, counter, position) {
    const total = steps.length + quiz.length;
    // During the quiz the dots are a static indicator; jumping back is only via
    // "Tillbaka till lektionen", which restarts the quiz.
    const inQuiz = position >= steps.length;
    const dots = steps.map((_, i) => {
      if (inQuiz) return `<span class="w-2.5 h-2.5 rounded-full bg-primary-fixed" aria-hidden="true"></span>`;
      const state = i === stepIndex ? 'bg-primary-container' : i <= maxStep ? 'bg-primary-fixed hover:bg-primary-deep' : 'bg-surface-subdued';
      return `<button type="button" class="step-dot w-2.5 h-2.5 rounded-full ${state} transition-all" data-step="${i}" aria-label="Steg ${i + 1}" ${i > maxStep ? 'disabled' : ''}></button>`;
    }).join('');
    return `
      <div class="mb-space-lg">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2 min-w-0">
            <span class="px-2.5 py-1 rounded-full ${catMeta.iconBg} ${catMeta.iconColor} font-label-md text-label-md shrink-0">${catMeta.label}</span>
            <span class="font-body-regular text-body-regular text-text-secondary truncate">${lesson.title}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">${dots}</div>
        </div>
        <div class="flex items-center justify-between mb-2">
          <span class="font-caption-micro text-caption-micro text-primary">${label}</span>
          <span class="font-caption-micro text-caption-micro text-text-tertiary">${counter}</span>
        </div>
        <div class="w-full h-1.5 bg-surface-subdued rounded-full overflow-hidden">
          <div class="h-full bg-primary-container rounded-full transition-all duration-300" style="width:${((position + 1) / total) * 100}%"></div>
        </div>
      </div>`;
  }

  function bindStepDots() {
    root.querySelectorAll('.step-dot').forEach(dot => dot.addEventListener('click', () => {
      const i = Number(dot.dataset.step);
      if (i > maxStep) return;
      stepIndex = i;
      renderStep();
    }));
  }
  let quizIndex = 0;
  let correctCount = 0;
  let answers = []; // per question: { chosen, correct } in original option indexes
  let quizOrders = []; // per question: shuffled display order of option indexes

  function shuffled(n) {
    const a = [...Array(n).keys()];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Feedback strings in the content are written as if the answer was right
  // ("Rätt! …", "Precis – …"); strip that so it reads as a plain explanation.
  function explanation(text) {
    const t = (text || '').replace(/^(Helt rätt|Rätt|Precis|Korrekt|Exakt)\s*[!.]?\s*[–-]?\s*/i, '');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  let attemptSaved = false;
  function resetQuiz() {
    quizIndex = 0;
    correctCount = 0;
    answers = [];
    attemptSaved = false;
    quizOrders = quiz.map(q => shuffled(q.options.length));
  }
  resetQuiz();

  // The client only saves "in progress"; completion goes through completeLesson
  async function saveProgress(status, currentStep) {
    if (preview) return;
    const payload = { user_id: user.id, lesson_id: lessonId, status, current_step: currentStep, updated_at: new Date().toISOString() };
    const { error } = await sb.from('user_lesson_progress').upsert(payload);
    if (error) throw error;
  }

  // Completion, quiz grading and XP happen on the server (RPC complete_lesson),
  // so progress and XP can't be faked from the browser. Answers are sent as the
  // original option indexes.
  async function completeLesson() {
    const picks = quiz.map((_, i) => answers[i]?.chosen ?? -1);
    const { data, error } = await sb.rpc('complete_lesson', { p_lesson_id: lessonId, p_answers: picks });
    if (error) throw error;
    if (data?.profile) {
      Object.assign(profile, data.profile);
      renderSidebarChrome(profile); // refresh XP / streak in the header right away
    }
    return data || {};
  }
  // Every finished quiz run in a class lesson is saved (right/wrong per question) so the
  // teacher sees the first attempt. Must run before completeLesson; never stops the student.
  async function saveAttempt() {
    if (preview || !lesson.package_id || alreadyCompleted || attemptSaved) return;
    attemptSaved = true;
    try {
      const { error } = await sb.rpc('record_quiz_attempt', { p_lesson_id: lessonId, p_answers: quiz.map((_, i) => answers[i]?.chosen ?? -1) });
      if (error) throw error;
    } catch { attemptSaved = false; }
  }
  const TOO_FAST = 'Det gick lite för fort. Ta dig tid att läsa igenom lektionen och försök igen om en stund.';

  // Step progress is saved in the background so "Nästa" never waits on the network
  function saveInBackground(status, currentStep) {
    saveProgress(status, currentStep).catch(() => toast('Kunde inte spara ditt framsteg – kontrollera din uppkoppling.'));
  }

  function toast(message) {
    let el = document.getElementById('lesson-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'lesson-toast';
      el.setAttribute('role', 'status');
      el.className = 'fixed z-50 px-4 py-3 rounded-xl bg-text-primary text-on-primary font-label-md text-label-md shadow-lg';
      el.style.cssText = 'left:50%;bottom:24px;transform:translateX(-50%);max-width:calc(100% - 32px)';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.hidden = false;
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.hidden = true; }, 5000);
  }

  // Legacy lesson bodies link onward via onclick="openLektion('id')"; disable
  // links to lessons that are still locked in the MVP.
  function lockClosedLinks() {
    root.querySelectorAll('[onclick*="openLektion"]').forEach(el => {
      const m = el.getAttribute('onclick').match(/openLektion\(\s*['"]([^'"]+)/);
      const target = m && lessons.find(l => l.id === m[1]);
      if (isLessonOpen(target, lessons)) return;
      el.removeAttribute('onclick');
      el.disabled = true;
      el.style.opacity = '.55';
      el.style.cursor = 'default';
      el.textContent += ' (under utveckling)';
    });
  }

  function renderStep() {
    const s = steps[stepIndex];
    const stepLabel = (s.label || '').replace(/^Steg \d+ av \d+\s*[–-]\s*/, '');
    root.innerHTML = `
      ${lessonHeader(stepLabel, `Steg ${stepIndex + 1} av ${steps.length}`, stepIndex)}
      <h1 class="font-headline-1 text-headline-1 text-text-primary mb-4">${s.title}</h1>
      <div class="prose-lesson">${s.body}</div>
      <div class="flex items-center justify-between mt-space-xl pt-space-lg border-t border-border-subtle">
        <button id="lesson-back" class="px-5 py-2.5 rounded-xl font-label-md text-label-md text-text-secondary hover:bg-surface-subdued transition-all ${stepIndex === 0 ? 'invisible' : ''}">← Tillbaka</button>
        <button id="lesson-next" class="px-6 py-3 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm flex items-center gap-2">
          <span>${stepIndex < steps.length - 1 ? 'Nästa' : quiz.length ? 'Till quiz' : 'Slutför lektionen'}</span>
          <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
        </button>
      </div>`;
    // The "Vad du ska kunna / Fortsätt med" box is shown on the done screen after
    // a passed quiz instead, so hide it while reading.
    root.querySelectorAll('.prose-lesson .section-next-up').forEach(el => el.remove());
    if (window.LessonWidgets) LessonWidgets.mount(root, lesson.id, stepIndex);
    lockClosedLinks();
    bindStepDots();
    toTop();
    const back = () => { if (stepIndex > 0) { stepIndex--; renderStep(); } };
    const next = async () => {
      if (stepIndex < steps.length - 1) {
        stepIndex++;
        maxStep = Math.max(maxStep, stepIndex);
        if (!alreadyCompleted) saveInBackground('in_progress', maxStep);
        renderStep();
      } else if (!quiz.length) {
        finishWithoutQuiz();
      } else {
        if (!alreadyCompleted) saveInBackground('in_progress', steps.length);
        resetQuiz();
        renderQuiz();
      }
    };
    document.getElementById('lesson-back').addEventListener('click', back);
    document.getElementById('lesson-next').addEventListener('click', next);
    onKey = e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    };
  }

  // Lessons without a quiz (e.g. the package lessons) are done after the last step
  async function finishWithoutQuiz() {
    if (saving) return;
    const btn = document.getElementById('lesson-next');
    let earnedXp = false;
    if (!alreadyCompleted && !preview) {
      saving = true;
      btn.disabled = true;
      btn.textContent = 'Sparar…';
      let res;
      try {
        res = await completeLesson();
      } catch (err) {
        saving = false;
        btn.disabled = false;
        btn.textContent = 'Försök igen';
        toast(err?.code === 'P0001' ? err.message : 'Kunde inte spara. Kontrollera din uppkoppling och försök igen.');
        return;
      }
      saving = false;
      if (!res.passed) {
        btn.disabled = false;
        btn.textContent = 'Slutför lektionen';
        toast(TOO_FAST);
        return;
      }
      earnedXp = res.xp_awarded > 0;
    }
    alreadyCompleted = true;
    renderDone(100, earnedXp);
  }

  function renderQuiz() {
    let answered = false;
    const q = quiz[quizIndex];
    root.innerHTML = `
      ${lessonHeader('Quiz', `Fråga ${quizIndex + 1} av ${quiz.length}`, steps.length + quizIndex)}
      <h2 class="font-headline-2 text-headline-2 text-text-primary mb-6">${q.question}</h2>
      <div id="quiz-options" class="flex flex-col gap-3"></div>
      <div id="quiz-feedback" class="mt-4 flex flex-col gap-1 hidden" aria-live="polite"></div>
      <div class="flex items-center justify-between gap-3 mt-space-xl pt-space-lg border-t border-border-subtle">
        <button id="quiz-back" type="button" class="px-5 py-2.5 rounded-xl font-label-md text-label-md text-text-secondary hover:bg-surface-subdued transition-all" title="Quizet börjar om när du kommer tillbaka">← Tillbaka till lektionen</button>
        <button id="quiz-next" class="invisible px-6 py-3 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm">${quizIndex === quiz.length - 1 ? 'Se resultat' : 'Nästa fråga'}</button>
      </div>`;
    bindStepDots();
    toTop();
    document.getElementById('quiz-back').addEventListener('click', () => { stepIndex = steps.length - 1; renderStep(); });
    const optionsEl = document.getElementById('quiz-options');
    quizOrders[quizIndex].forEach(idx => {
      const opt = q.options[idx];
      const btn = document.createElement('button');
      btn.className = 'text-left px-5 py-3.5 rounded-xl border border-border-subtle hover:border-primary-container hover:bg-primary-tint transition-all font-body-regular text-body-regular text-text-primary';
      btn.textContent = opt;
      btn.dataset.idx = idx;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const correct = idx === q.correct_index;
        if (correct) correctCount++;
        answers[quizIndex] = { chosen: idx, correct };
        Array.from(optionsEl.children).forEach(b => {
          const i = Number(b.dataset.idx);
          b.disabled = true;
          if (i === q.correct_index) { b.style.borderColor = '#10B981'; b.style.background = '#ECFDF5'; }
          else if (i === idx) { b.style.borderColor = '#DC2626'; b.style.background = '#ffdad6'; }
        });
        const fb = document.getElementById('quiz-feedback');
        // Verdict on its own line (green/red), right answer in green below, explanation in grey
        const line = (cls, text) => { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; };
        const why = explanation(q.feedback);
        fb.replaceChildren(
          correct
            ? line('font-label-md text-label-md text-positive-spruce', '✓ Rätt!')
            : line('font-label-md text-label-md text-critical-danger', '✗ Inte riktigt.'),
          ...(correct ? [] : [line('font-body-medium text-body-medium text-positive-spruce', `Rätt svar: ${q.options[q.correct_index]}`)]),
          ...(why ? [line('font-body-regular text-body-regular text-text-secondary', why)] : []),
        );
        fb.classList.remove('hidden');
        document.getElementById('quiz-next').classList.remove('invisible');
      });
      optionsEl.appendChild(btn);
    });
    const goNext = async () => {
      if (!answered || saving) return;
      if (quizIndex < quiz.length - 1) {
        quizIndex++;
        renderQuiz();
      } else {
        const score = Math.round((correctCount / quiz.length) * 100);
        if (score < PASS_THRESHOLD) { saveAttempt(); renderDone(score, false); return; }
        const btn = document.getElementById('quiz-next');
        btn.disabled = true;
        btn.textContent = 'Sparar…';
        saving = true;
        let earnedXp = false;
        if (!preview) {
          let res;
          await saveAttempt();
          try {
            res = await completeLesson();
          } catch (err) {
            saving = false;
            btn.disabled = false;
            btn.textContent = 'Försök igen';
            toast(err?.code === 'P0001' ? err.message : 'Kunde inte spara resultatet. Kontrollera din uppkoppling och försök igen.');
            return;
          }
          if (res.too_fast) {
            saving = false;
            btn.disabled = false;
            btn.textContent = 'Se resultat';
            toast(TOO_FAST);
            return;
          }
          if (!res.passed) { saving = false; renderDone(res.score, false); return; }
          earnedXp = res.xp_awarded > 0;
        }
        saving = false;
        alreadyCompleted = true;
        renderDone(score, earnedXp);
      }
    };
    document.getElementById('quiz-next').addEventListener('click', goNext);
    // 1–4 picks an answer, Enter / → moves on once answered
    onKey = e => {
      const n = Number(e.key);
      if (n >= 1 && n <= optionsEl.children.length) { e.preventDefault(); optionsEl.children[n - 1].click(); }
      else if ((e.key === 'Enter' || e.key === 'ArrowRight') && answered) { e.preventDefault(); goNext(); }
    };
  }

  // "Vad du ska kunna" bullets from the lesson's own next-up box, reused as a recap
  function masteryPoints() {
    const tmp = document.createElement('div');
    tmp.innerHTML = steps.map(s => s.body).join('');
    const el = tmp.querySelector('.next-up-mastery');
    if (!el) return [];
    return el.innerHTML.split(/<br\s*\/?>|·/i).map(h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\u00a0/g, ' ').trim(); }).filter(Boolean);
  }

  // Suggest the first open, not yet completed lesson in another subject
  function suggestedNext() {
    const done = new Set(ctx.progress.filter(p => p.status === 'completed').map(p => p.lesson_id));
    done.add(lesson.id);
    // In a lesson package: the next lesson of the same package that isn't done
    if (lesson.package_id) {
      return (ctx.packageLessons || [])
        .filter(l => l.package_id === lesson.package_id && !done.has(l.id))
        .sort((a, b) => a.order_index - b.order_index)
        .find(l => l.order_index > lesson.order_index) || null;
    }
    const order = Object.keys(CATEGORY_META);
    return lessons
      .filter(l => l.category !== lesson.category && isLessonOpen(l, lessons) && !done.has(l.id))
      .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category))[0] || null;
  }

  function renderDone(score, earnedXp) {
    onKey = null;
    const passed = score >= PASS_THRESHOLD;
    const points = passed ? masteryPoints() : [];
    const missed = quiz.map((q, i) => ({ q, a: answers[i] })).filter(x => x.a && !x.a.correct);
    const next = suggestedNext();
    const nextMeta = next && metaOf(next);
    const nextLabel = next && (next.package_id ? next.title.replace(/^.*–\s*/, '') : nextMeta.label);
    const btnPrimary = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm';
    const btnSecondary = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-surface-subdued hover:bg-surface-container text-text-primary font-label-md text-label-md transition-all';

    root.innerHTML = `
      <div class="text-center pt-4">
        <span class="px-2.5 py-1 rounded-full ${catMeta.iconBg} ${catMeta.iconColor} font-label-md text-label-md">${catMeta.label}</span>
        <div class="w-20 h-20 rounded-full ${passed ? 'bg-positive-wash text-positive-spruce' : 'bg-primary-tint text-primary-deep'} flex items-center justify-center mx-auto mt-6 mb-4">
          <span class="material-symbols-outlined text-[40px]">${passed ? 'celebration' : 'school'}</span>
        </div>
        <h2 class="font-headline-1 text-headline-1 text-text-primary mb-2">${passed ? 'Lektion klar!' : 'Nästan där!'}</h2>
        ${quiz.length
          ? `<p class="font-body-medium text-body-medium text-text-secondary">Du fick <strong>${correctCount} av ${quiz.length}</strong> rätt (${score}%)${earnedXp ? ` och tjänade <strong class="text-primary-deep">+${lesson.xp_reward} XP</strong>` : ''}.</p>`
          : `<p class="font-body-medium text-body-medium text-text-secondary">Bra jobbat${earnedXp ? ` – du tjänade <strong class="text-primary-deep">+${lesson.xp_reward} XP</strong>` : ''}!</p>`}
        ${passed ? '' : `<p class="font-body-regular text-body-regular text-text-secondary mt-1">Du behöver minst ${Math.ceil(quiz.length * PASS_THRESHOLD / 100)} av ${quiz.length} rätt för att gå vidare.</p>`}
      </div>
      ${points.length ? `
      <div class="mt-space-xl bg-positive-wash rounded-2xl p-space-lg">
        <p class="font-label-md text-label-md text-positive-spruce mb-2">Det här kan du nu</p>
        <ul class="flex flex-col gap-1.5">
          ${points.map(p => `<li class="flex items-start gap-2 font-body-regular text-body-regular text-text-primary"><span class="material-symbols-outlined text-[20px] text-positive-spruce">check_circle</span>${p}</li>`).join('')}
        </ul>
      </div>` : ''}
      ${missed.length ? `
      <div class="mt-space-lg">
        <p class="font-label-md text-label-md text-text-primary mb-3">Frågor att titta på igen</p>
        <div class="flex flex-col gap-3">
          ${missed.map(({ q, a }) => `
          <div class="border border-border-subtle rounded-xl p-space-md">
            <p class="font-label-md text-label-md text-text-primary">${q.question}</p>
            <p class="font-body-regular text-[14px] text-critical-danger mt-1">Ditt svar: ${q.options[a.chosen]}</p>
            <p class="font-body-regular text-[14px] text-positive-spruce">Rätt svar: ${q.options[q.correct_index]}</p>
            ${q.feedback ? `<p class="font-body-regular text-[14px] text-text-secondary mt-1">${explanation(q.feedback)}</p>` : ''}
          </div>`).join('')}
        </div>
      </div>` : ''}
      <div class="mt-space-xl pt-space-lg border-t border-border-subtle flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
        ${passed && next
          ? `<a href="lektion.html?id=${encodeURIComponent(next.id)}" class="${btnPrimary}"><span>Nästa: ${nextLabel}</span><span class="material-symbols-outlined text-[18px]">arrow_forward</span></a>`
          : ''}
        ${quiz.length ? `<button id="done-retake" type="button" class="${passed && next ? btnSecondary : btnPrimary}"><span class="material-symbols-outlined text-[18px]">replay</span><span>Gör om quizet</span></button>` : ''}
        ${passed ? '' : `<button id="done-reread" type="button" class="${btnSecondary}"><span class="material-symbols-outlined text-[18px]">menu_book</span><span>Läs lektionen igen</span></button>`}
        <a href="${APP_HOME}" class="${btnSecondary}">${preview ? 'Till klassöversikten' : 'Till översikten'}</a>
      </div>
      ${passed && !next ? `<p class="text-center font-body-regular text-body-regular text-text-secondary mt-space-md">${lesson.package_id ? 'Du har gjort alla lektioner i paketet – snyggt!' : 'Du har klarat alla öppna lektioner – fler är under utveckling!'}</p>` : ''}`;
    toTop();
    document.getElementById('done-retake')?.addEventListener('click', () => { resetQuiz(); renderQuiz(); });
    document.getElementById('done-reread')?.addEventListener('click', () => { stepIndex = 0; renderStep(); });
  }

  if (quiz.length && existingProgress?.status === 'in_progress' && existingProgress.current_step >= steps.length) {
    renderQuiz();
  } else {
    renderStep();
  }
}

// ---------------------------------------------------------------------
// Kurser page: every lesson, grouped by category, with real progress
// ---------------------------------------------------------------------
function lessonStatusBadge(status) {
  if (status === 'completed') return { icon: 'check_circle', label: 'Klar', cls: 'text-positive-spruce' };
  if (status === 'in_progress') return { icon: 'radio_button_unchecked', label: 'Pågår', cls: 'text-primary' };
  return { icon: 'radio_button_unchecked', label: '', cls: 'text-text-tertiary' };
}

function initCoursesPage(ctx) {
  const { lessons, progress } = ctx;
  if (ctx.role === 'teacher') renderTeacherPreviewBanner('Här ser du lektionerna som eleverna har. Öppna en lektion för att testa den – inget sparas.');
  const progressByLesson = new Map(progress.map(p => [p.lesson_id, p]));
  const root = document.getElementById('courses-root');

  const byCategory = {};
  for (const l of lessons) (byCategory[l.category] ||= []).push(l);
  for (const cat in byCategory) byCategory[cat].sort((a, b) => a.order_index - b.order_index);

  // Open categories first, paused ones last
  const categoryKeys = Object.keys(CATEGORY_META).filter(k => (byCategory[k] || []).length)
    .sort((a, b) => PAUSED_CATEGORIES.has(a) - PAUSED_CATEGORIES.has(b));

  const openLessons = lessons.filter(l => isLessonOpen(l, lessons));
  const openCompleted = openLessons.filter(l => progressByLesson.get(l.id)?.status === 'completed').length;
  const underDev = '<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-subdued text-text-tertiary text-[11px] font-semibold uppercase tracking-wide">Under utveckling</span>';

  const chipBase = 'filter-chip px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all shadow-sm';
  const chipIdle = `${chipBase} bg-surface-card text-text-secondary hover:bg-surface-subdued`;
  const chipActive = `${chipBase} bg-primary-deep text-on-primary`;
  const filterBar = `
    <div class="flex flex-wrap gap-2 mb-space-xl" id="courses-filter">
      <button data-filter="alla" class="${chipActive}">Alla ämnen</button>
      ${categoryKeys.map(key => `<button data-filter="${key}" class="${chipIdle}">${CATEGORY_META[key].label}</button>`).join('')}
    </div>`;

  const sections = categoryKeys.map(key => {
    const meta = CATEGORY_META[key];
    const paused = PAUSED_CATEGORIES.has(key);
    return `
      <section class="course-section mb-12" data-category="${key}">
        <div class="flex items-center gap-3 mb-space-md">
          <div class="w-10 h-10 rounded-xl ${meta.iconBg} ${meta.iconColor} flex items-center justify-center">
            <span class="material-symbols-outlined text-[22px]">${meta.icon}</span>
          </div>
          <h2 class="font-headline-2 text-headline-2 text-text-primary">${meta.label}</h2>
          ${paused ? underDev : ''}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${byCategory[key].map(l => {
            if (!isLessonOpen(l, lessons)) {
              return `
            <div class="flex items-center justify-between gap-3 bg-surface-card rounded-xl p-space-md opacity-60" title="Under utveckling">
              <div class="flex items-center gap-3 min-w-0">
                <span class="material-symbols-outlined text-[22px] text-text-tertiary">lock</span>
                <div class="flex flex-col min-w-0">
                  <span class="font-label-md text-label-md text-text-secondary truncate">${l.title}</span>
                  <span class="font-caption-micro text-caption-micro text-text-tertiary">Under utveckling</span>
                </div>
              </div>
            </div>`;
            }
            const badge = lessonStatusBadge(progressByLesson.get(l.id)?.status);
            return `
            <a href="lektion.html?id=${encodeURIComponent(l.id)}" class="flex items-center justify-between gap-3 bg-surface-card rounded-xl p-space-md shadow-sm hover:shadow-md transition-all">
              <div class="flex items-center gap-3 min-w-0">
                <span class="material-symbols-outlined text-[22px] ${badge.cls}">${badge.icon}</span>
                <div class="flex flex-col min-w-0">
                  <span class="font-label-md text-label-md text-text-primary truncate">${l.title}</span>
                  <span class="font-caption-micro text-caption-micro text-text-tertiary">${l.estimated_minutes} min, ${l.xp_reward} XP${badge.label ? ', ' + badge.label : ''}</span>
                </div>
              </div>
              <span class="material-symbols-outlined text-[18px] text-primary-container shrink-0">chevron_right</span>
            </a>`;
          }).join('')}
        </div>
      </section>`;
  }).join('');

  root.innerHTML = `
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-lg">
      <div>
        <h1 class="font-display-xl text-display-xl text-text-primary tracking-tight">Lär dig ekonomi</h1>
        <p class="font-body-medium text-body-medium text-text-secondary mt-2 max-w-2xl">Första lektionen i varje ämne är öppen. Fler lektioner är under utveckling.</p>
      </div>
      <div class="flex items-center gap-2 bg-surface-card px-4 py-2.5 rounded-xl shadow-sm shrink-0">
        <span class="material-symbols-outlined text-positive-spruce text-[20px]">task_alt</span>
        <span class="font-label-md text-label-md text-text-primary">${openCompleted} av ${openLessons.length} lektioner klara</span>
      </div>
    </div>
    ${filterBar}
    <div id="courses-sections">${sections}</div>`;

  document.querySelectorAll('#courses-filter .filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      document.querySelectorAll('#courses-filter .filter-chip').forEach(b => { b.className = chipIdle; });
      btn.className = chipActive;
      document.querySelectorAll('.course-section').forEach(sec => {
        sec.hidden = !(filter === 'alla' || sec.dataset.category === filter);
      });
    });
  });
}

// ---------------------------------------------------------------------
// Min resa: progress summary per category + full completed-lesson log
// ---------------------------------------------------------------------
function initJourneyPage(ctx) {
  const { lessons, progress, profile } = ctx;
  const root = document.getElementById('journey-root');
  if (!root) return;
  const progressByLesson = new Map(progress.map(p => [p.lesson_id, p]));
  const byCategory = {};
  for (const l of lessons) (byCategory[l.category] ||= []).push(l);

  const completedList = progress
    .filter(p => p.status === 'completed')
    .map(p => ({ p, lesson: lessons.find(l => l.id === p.lesson_id) }))
    .filter(x => x.lesson)
    .sort((a, b) => new Date(b.p.completed_at || b.p.updated_at) - new Date(a.p.completed_at || a.p.updated_at));

  const catCards = Object.entries(CATEGORY_META).map(([key, meta]) => {
    const catLessons = byCategory[key] || [];
    const done = catLessons.filter(l => progressByLesson.get(l.id)?.status === 'completed').length;
    const pct = catLessons.length ? Math.round((done / catLessons.length) * 100) : 0;
    return `
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-xl ${meta.iconBg} ${meta.iconColor} flex items-center justify-center"><span class="material-symbols-outlined text-[20px]">${meta.icon}</span></div>
          <h3 class="font-headline-3 text-headline-3 text-text-primary">${meta.label}</h3>
        </div>
        <div class="flex justify-between text-caption-micro font-caption-micro text-text-tertiary mb-1.5">
          <span>${done} av ${catLessons.length}</span><span class="font-medium text-text-primary">${pct}%</span>
        </div>
        <div class="w-full h-1.5 bg-surface-subdued rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');

  root.innerHTML = `
    <h1 class="font-headline-1 text-headline-1 text-text-primary tracking-tight mb-2">Min resa</h1>
    <p class="font-body-regular text-body-regular text-text-secondary mb-space-lg">${profile.xp.toLocaleString('sv-SE')} XP samlat och ${profile.streak_days} dagars streak</p>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md mb-space-xl">${catCards}</div>
    <h2 class="font-headline-2 text-headline-2 text-text-primary mb-space-md">Avklarade lektioner</h2>
    ${completedList.length ? `<div class="flex flex-col gap-2">${completedList.map(({ p, lesson }) => `
      <a href="lektion.html?id=${encodeURIComponent(lesson.id)}" class="flex items-center justify-between gap-3 bg-surface-card rounded-xl p-space-md shadow-sm hover:shadow-md transition-all">
        <div class="flex items-center gap-3">
          <span class="material-symbols-outlined text-[20px] text-positive-spruce">check_circle</span>
          <span class="font-label-md text-label-md text-text-primary">${lesson.title}</span>
        </div>
        <span class="font-caption-micro text-caption-micro text-text-tertiary">Quiz: ${p.quiz_score ?? '–'}%</span>
      </a>`).join('')}</div>` : `<p class="font-body-regular text-body-regular text-text-secondary">Du har inte slutfört någon lektion än. <a class="text-primary " href="kurser.html">Börja här →</a></p>`}
  `;
}

// ---------------------------------------------------------------------
// Profil page: real account info + sign out
// ---------------------------------------------------------------------
const SV_MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
function swedishMonthYear(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${SV_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function computeBadges(ctx, readCount) {
  const { profile, lessons, progress } = ctx;
  const completed = progress.filter(p => p.status === 'completed');
  const perfect = progress.some(p => p.quiz_score === 100);
  const byCategory = {};
  for (const l of lessons) (byCategory[l.category] ||= []).push(l);
  const progressByLesson = new Map(progress.map(p => [p.lesson_id, p]));
  const mastered = Object.entries(CATEGORY_META).find(([key]) => {
    const catLessons = byCategory[key] || [];
    return catLessons.length > 0 && catLessons.every(l => progressByLesson.get(l.id)?.status === 'completed');
  });
  const totalLessons = lessons.length;
  const halfGoal = Math.max(1, Math.ceil(totalLessons / 2));

  return [
    { icon: 'target', bg: 'bg-indigo-50', color: 'text-indigo-600', title: 'Första lektionen', desc: 'Slutförde din första lektion och tog första steget mot ekonomisk koll.', unlocked: completed.length >= 1, progressText: `${Math.min(completed.length, 1)} / 1 lektion` },
    { icon: 'trophy', bg: 'bg-amber-50', color: 'text-amber-600', title: 'Perfekt poäng', desc: 'Fick 100% rätt på ett quiz utan ledtrådar.', unlocked: perfect, progressText: perfect ? null : 'Klara ett quiz med 100%' },
    { icon: 'bolt', bg: 'bg-blue-50', color: 'text-blue-600', title: 'Kunskapstörst', desc: 'Läste minst 5 artiklar om sparande, fonder och privatekonomi.', unlocked: readCount >= 5, progressText: `${Math.min(readCount, 5)} / 5 artiklar` },
    { icon: 'local_fire_department', bg: 'bg-[#FEF3C7]', color: 'text-[#D97706]', title: 'Vecko-streak', desc: 'Höll igång en aktiv streak i 7 dagar.', unlocked: (profile.best_streak_days || 0) >= 7, progressText: `${Math.min(profile.best_streak_days || 0, 7)} / 7 dagar` },
    { icon: 'trending_up', bg: 'bg-emerald-50', color: 'text-emerald-600', title: 'Halvvägs', desc: 'Slutförde minst hälften av alla lektioner på UngEkonom.', unlocked: completed.length >= halfGoal, progressText: `${Math.min(completed.length, halfGoal)} / ${halfGoal} lektioner` },
    { icon: 'workspace_premium', bg: 'bg-primary-tint', color: 'text-primary-deep', title: 'Ämnesmästare', desc: mastered ? `Klarade alla lektioner inom ${CATEGORY_META[mastered[0]].label}.` : 'Klara alla lektioner inom ett ämne.', unlocked: !!mastered, progressText: mastered ? null : 'Slutför alla lektioner i ett ämne' },
  ];
}

function computeWeeklyActivity(ctx, readArticles) {
  const dayNames = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    buckets.push({ date: d, count: 0 });
  }
  const events = [
    ...ctx.progress.filter(p => p.status === 'completed').map(p => p.completed_at || p.updated_at),
    ...readArticles.map(r => r.read_at),
  ];
  events.forEach(dateStr => {
    if (!dateStr) return;
    const d = new Date(dateStr);
    d.setHours(0, 0, 0, 0);
    const bucket = buckets.find(b => b.date.getTime() === d.getTime());
    if (bucket) bucket.count++;
  });
  const max = Math.max(1, ...buckets.map(b => b.count));
  return buckets.map((b, i) => ({
    label: i === 6 ? 'Idag' : dayNames[b.date.getDay()],
    count: b.count,
    pct: b.count ? Math.max(12, Math.round((b.count / max) * 100)) : 4,
    isToday: i === 6,
  }));
}

async function initProfilePage(ctx) {
  const { user, profile, lessons, progress } = ctx;
  const root = document.getElementById('profile-root');
  if (!root) return;
  const { level, title, next, xpToNext, levelProgressPct } = levelFromXp(profile.xp);
  const completedList = progress
    .filter(p => p.status === 'completed')
    .map(p => ({ ...p, lesson: lessons.find(l => l.id === p.lesson_id) }))
    .filter(x => x.lesson);
  const completed = completedList.length;
  const totalLessons = lessons.length;
  const scored = progress.filter(p => p.quiz_score !== null && p.quiz_score !== undefined);
  const avgQuizScore = scored.length ? Math.round(scored.reduce((s, p) => s + p.quiz_score, 0) / scored.length) : null;
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const completedThisWeek = completedList.filter(x => new Date(x.completed_at || x.updated_at) >= weekAgo).length;

  const [{ data: articleReads }, { data: allArticles }, { data: savedRows }] = await Promise.all([
    sb.from('user_article_reads').select('article_id, read_at').eq('user_id', user.id),
    sb.from('articles').select('id, title, category, read_minutes').order('order_index'),
    sb.from('user_saved_articles').select('article_id, saved_at').eq('user_id', user.id),
  ]);
  const readArticles = (articleReads || [])
    .map(r => ({ ...r, article: (allArticles || []).find(a => a.id === r.article_id) }))
    .filter(x => x.article);
  const readMinutesTotal = readArticles.reduce((s, x) => s + (x.article.read_minutes || 0), 0);
  const savedArticles = (savedRows || [])
    .map(r => ({ ...r, article: (allArticles || []).find(a => a.id === r.article_id) }))
    .filter(x => x.article)
    .sort((a, b) => new Date(b.saved_at) - new Date(a.saved_at));

  const byCategory = {};
  for (const l of lessons) (byCategory[l.category] ||= []).push(l);
  const progressByLesson = new Map(progress.map(p => [p.lesson_id, p]));
  const categoryCards = Object.entries(CATEGORY_META).map(([key, meta]) => {
    const catLessons = byCategory[key] || [];
    if (!catLessons.length) return '';
    const done = catLessons.filter(l => progressByLesson.get(l.id)?.status === 'completed').length;
    const pct = Math.round((done / catLessons.length) * 100);
    return `
      <div class="bg-surface-subdued rounded-xl p-space-md">
        <div class="flex items-center gap-2 mb-2">
          <div class="w-8 h-8 rounded-lg ${meta.iconBg} ${meta.iconColor} flex items-center justify-center"><span class="material-symbols-outlined text-[16px]">${meta.icon}</span></div>
          <span class="font-label-md text-label-md text-text-primary">${meta.label}</span>
        </div>
        <div class="flex justify-between text-caption-micro font-caption-micro text-text-tertiary mb-1">
          <span>${done} av ${catLessons.length}</span><span class="font-medium text-text-primary">${pct}%</span>
        </div>
        <div class="w-full h-1.5 bg-border-subtle rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');

  const badges = computeBadges(ctx, readArticles.length);
  const unlockedCount = badges.filter(b => b.unlocked).length;
  const badgesHtml = badges.map(b => `
    <div class="relative bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-all ${b.unlocked ? '' : 'opacity-70'}">
      <div class="flex items-start gap-space-md">
        <div class="w-12 h-12 rounded-2xl ${b.unlocked ? b.bg : 'bg-surface-subdued'} ${b.unlocked ? b.color : 'text-text-tertiary'} flex items-center justify-center shadow-sm shrink-0"><span class="material-symbols-outlined text-[26px]" aria-hidden="true">${b.unlocked ? b.icon : 'lock'}</span></div>
        <div class="flex flex-col">
          <h3 class="font-headline-3 text-headline-3 text-text-primary">${b.title}</h3>
          <p class="font-body-regular text-body-regular text-text-secondary text-sm mt-0.5">${b.desc}</p>
        </div>
      </div>
      <div class="mt-space-md pt-space-sm flex items-center justify-between">
        ${b.unlocked
          ? `<span class="inline-flex items-center gap-1 font-caption-micro text-caption-micro text-positive-spruce font-semibold"><span class="material-symbols-outlined text-[16px]">check_circle</span> Upplåst</span>`
          : `<span class="font-caption-micro text-caption-micro text-text-tertiary">${b.progressText}</span>`}
      </div>
    </div>`).join('');

  // Pågående kurser & nästa steg: prefer in-progress, then not-started
  const inProgress = lessons
    .map(l => ({ lesson: l, p: progressByLesson.get(l.id) }))
    .filter(x => x.p && x.p.status === 'in_progress')
    .sort((a, b) => new Date(b.p.updated_at) - new Date(a.p.updated_at));
  const notStarted = lessons
    .map(l => ({ lesson: l, p: progressByLesson.get(l.id) }))
    .filter(x => !x.p || x.p.status === 'not_started');
  const nextSteps = [...inProgress, ...notStarted].slice(0, 2);
  const nextStepsHtml = nextSteps.map(({ lesson, p }) => {
    const meta = CATEGORY_META[lesson.category] || CATEGORY_META.aktier;
    const steps = lesson.content?.steps?.length || 1;
    const pct = p ? Math.round(((p.current_step || 0) / steps) * 100) : 0;
    return `
      <a href="lektion.html?id=${encodeURIComponent(lesson.id)}" class="bg-surface-card rounded-2xl p-space-lg shadow-sm hover:shadow-md transition-all flex flex-col gap-space-sm">
        <div class="flex items-center gap-space-xs">
          <span class="${meta.iconBg} ${meta.iconColor} font-caption-micro text-caption-micro px-2 py-0.5 rounded-full font-medium">${meta.label}</span>
          <span class="text-text-tertiary text-caption-micro font-caption-micro">• ${lesson.estimated_minutes} min</span>
        </div>
        <h3 class="font-headline-3 text-headline-3 text-text-primary truncate">${lesson.title}</h3>
        <p class="font-body-regular text-body-regular text-text-secondary text-sm line-clamp-1">${lesson.description}</p>
        <div class="mt-1 flex items-center justify-between gap-space-md">
          <div class="flex-1"><div class="w-full h-1.5 bg-surface-subdued rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${pct}%"></div></div></div>
          <span class="inline-flex items-center gap-1 px-space-md py-1.5 rounded-xl bg-primary-container text-on-primary font-label-md text-label-md shrink-0"><span>${p ? 'Fortsätt' : 'Starta'}</span><span class="material-symbols-outlined text-[16px]">play_arrow</span></span>
        </div>
      </a>`;
  }).join('');

  const weekly = computeWeeklyActivity(ctx, readArticles);
  const weeklyHtml = weekly.map(d => `
    <div class="flex flex-col items-center gap-2">
      <div class="w-full h-28 bg-surface-subdued rounded-xl flex items-end p-1 ${d.isToday ? 'ring-2 ring-primary-container' : ''}">
        <div class="w-full ${d.count ? 'bg-primary-container' : 'bg-surface-container'} rounded-lg transition-all" style="height:${d.pct}%"></div>
      </div>
      <span class="font-caption-micro text-caption-micro ${d.isToday ? 'text-primary-deep font-semibold' : 'text-text-secondary'}">${d.label}</span>
      <span class="font-caption-micro text-caption-micro text-text-tertiary">${d.count}</span>
    </div>`).join('');

  const savedHtml = savedArticles.length ? savedArticles.map(x => `
    <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="bg-primary-tint text-primary-deep font-caption-micro text-caption-micro px-2.5 py-0.5 rounded-full font-medium">${ARTICLE_CATEGORY_LABELS[x.article.category] || x.article.category}</span>
          <button data-remove-saved="${x.article.id}" class="text-primary-container hover:text-critical-danger transition-colors p-1" title="Ta bort bokmärke" type="button">
            <span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' 1;">bookmark</span>
          </button>
        </div>
        <h3 class="font-headline-3 text-headline-3 text-text-primary mb-1">${x.article.title}</h3>
      </div>
      <div class="mt-4 pt-3 flex items-center justify-between font-caption-micro text-caption-micro text-text-tertiary">
        <span>${x.article.read_minutes} min lästid</span>
        <a class="font-label-md text-label-md text-primary-container " href="utkast/plattform-v1/artikel.html?id=${encodeURIComponent(x.article.id)}">Läs artikel →</a>
      </div>
    </div>`).join('') : `<p class="font-body-regular text-body-regular text-text-secondary col-span-full">Inga sparade artiklar än. <a class="text-primary " href="utkast/plattform-v1/artiklar.html">Bläddra bland artiklar →</a></p>`;

  root.innerHTML = `
    <section class="relative bg-surface-card rounded-2xl shadow-sm p-space-xl mb-space-lg overflow-hidden">
      <div class="absolute -right-16 -top-16 w-80 h-80 bg-primary-tint rounded-full filter blur-3xl opacity-70 pointer-events-none"></div>
      <div class="absolute right-40 -bottom-20 w-64 h-64 bg-positive-wash rounded-full filter blur-2xl opacity-60 pointer-events-none"></div>
      <div class="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-space-lg">
        <div class="flex items-center gap-space-lg">
          <div class="relative shrink-0">
            <div class="w-24 h-24 rounded-2xl overflow-hidden shadow-sm bg-primary-tint text-primary-deep flex items-center justify-center font-headline-1 text-headline-1">${initialsFromName(profile.display_name)}</div>
            <div class="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-surface-card flex items-center justify-center shadow-sm"><span class="w-3.5 h-3.5 rounded-full bg-positive-spruce"></span></div>
          </div>
          <div class="flex flex-col min-w-0">
            <div class="flex flex-wrap items-center gap-space-sm mb-1">
              <h1 class="font-headline-1 text-headline-1 text-text-primary tracking-tight truncate">${profile.display_name}</h1>
            </div>
            <p class="font-body-regular text-body-regular text-text-secondary mb-3 truncate">${user.email} • Medlem sedan ${swedishMonthYear(profile.created_at)}</p>
            <div class="flex flex-col sm:flex-row sm:items-center gap-space-sm">
              <div class="inline-flex items-center gap-1.5 bg-surface-subdued text-text-primary px-3 py-1 rounded-xl">
                <span class="material-symbols-outlined text-primary-container text-[18px]">verified</span>
                <span class="font-label-md text-label-md">Nivå ${level}: ${title}</span>
              </div>
              <div class="flex items-center gap-space-sm min-w-[220px]">
                <div class="w-36 h-2 bg-surface-subdued rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full transition-all duration-700" style="width:${levelProgressPct}%"></div></div>
                <span class="font-caption-micro text-caption-micro text-text-tertiary font-semibold">${next ? `${xpToNext} XP till nästa nivå` : 'Högsta nivå'}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-space-sm self-stretch md:self-auto justify-end">
          <button id="share-profile-btn" class="flex-1 md:flex-initial inline-flex items-center justify-center gap-space-xs px-space-lg py-2.5 rounded-xl bg-surface-subdued text-text-primary hover:bg-border-subtle transition-all font-label-md text-label-md" type="button">
            <span class="material-symbols-outlined text-[18px]">share</span><span>Dela profil</span>
          </button>
          <button id="edit-profile-btn" class="flex-1 md:flex-initial inline-flex items-center justify-center gap-space-xs px-space-lg py-2.5 rounded-xl bg-primary-container text-on-primary hover:bg-primary-deep shadow-sm transition-all font-label-md text-label-md" type="button">
            <span class="material-symbols-outlined text-[18px]">edit</span><span>Redigera profil</span>
          </button>
        </div>
      </div>
    </section>

    <section class="grid grid-cols-2 lg:grid-cols-4 gap-space-md mb-space-xl">
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
        <div class="flex items-center justify-between mb-space-sm">
          <span class="font-label-md text-label-md text-text-secondary">Lektioner klara</span>
          <div class="w-9 h-9 rounded-xl bg-primary-tint flex items-center justify-center text-primary-deep"><span class="material-symbols-outlined text-[20px]">menu_book</span></div>
        </div>
        <div>
          <div class="flex items-baseline gap-space-xs"><span class="font-display-xl text-display-xl text-text-primary tracking-tight">${completed}<span class="text-text-tertiary text-[20px] font-normal"> / ${totalLessons}</span></span></div>
          <div class="mt-2 flex items-center justify-between font-caption-micro text-caption-micro text-text-tertiary">
            <span>${totalLessons ? Math.round((completed / totalLessons) * 100) : 0}% av läroplan</span>
            <span class="text-positive-spruce font-semibold">+${completedThisWeek} denna vecka</span>
          </div>
          <div class="w-full h-1.5 bg-surface-subdued rounded-full mt-2 overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${totalLessons ? Math.round((completed / totalLessons) * 100) : 0}%"></div></div>
        </div>
      </div>
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
        <div class="flex items-center justify-between mb-space-sm">
          <span class="font-label-md text-label-md text-text-secondary">Genomförda quiz</span>
          <div class="w-9 h-9 rounded-xl bg-positive-wash flex items-center justify-center text-positive-spruce"><span class="material-symbols-outlined text-[20px]">task_alt</span></div>
        </div>
        <div>
          <div class="flex items-baseline gap-space-xs"><span class="font-display-xl text-display-xl text-text-primary tracking-tight">${scored.length}</span><span class="font-label-md text-label-md text-text-secondary">st</span></div>
          <div class="mt-2 flex items-center justify-between font-caption-micro text-caption-micro text-text-tertiary">
            <span>Träffsäkerhet</span><span class="text-positive-spruce font-semibold">${avgQuizScore === null ? '–' : `${avgQuizScore}% snitt`}</span>
          </div>
          <div class="w-full h-1.5 bg-surface-subdued rounded-full mt-2 overflow-hidden"><div class="h-full bg-positive-spruce rounded-full" style="width:${avgQuizScore || 0}%"></div></div>
        </div>
      </div>
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
        <div class="flex items-center justify-between mb-space-sm">
          <span class="font-label-md text-label-md text-text-secondary">Artiklar lästa</span>
          <div class="w-9 h-9 rounded-xl bg-surface-subdued flex items-center justify-center text-text-primary"><span class="material-symbols-outlined text-[20px]">newspaper</span></div>
        </div>
        <div>
          <div class="flex items-baseline gap-space-xs"><span class="font-display-xl text-display-xl text-text-primary tracking-tight">${readArticles.length}</span><span class="font-label-md text-label-md text-text-secondary">st</span></div>
          <div class="mt-2 flex items-center justify-between font-caption-micro text-caption-micro text-text-tertiary">
            <span>Motsvarar ~${(readMinutesTotal / 60).toFixed(1)} tim</span><span class="text-text-secondary font-semibold">${savedArticles.length} sparade</span>
          </div>
          <div class="w-full h-1.5 bg-surface-subdued rounded-full mt-2 overflow-hidden"><div class="h-full bg-text-primary rounded-full" style="width:${Math.min(100, readArticles.length * 15)}%"></div></div>
        </div>
      </div>
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
        <div class="flex items-center justify-between mb-space-sm">
          <span class="font-label-md text-label-md text-text-secondary">Aktiv streak</span>
          <div class="w-9 h-9 rounded-xl bg-[#FEF3C7] flex items-center justify-center text-[#D97706]"><span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">local_fire_department</span></div>
        </div>
        <div>
          <div class="flex items-baseline gap-space-xs"><span class="font-display-xl text-display-xl text-text-primary tracking-tight">${profile.streak_days}</span><span class="font-label-md text-label-md text-text-secondary">dagar</span></div>
          <div class="mt-2 flex items-center justify-between font-caption-micro text-caption-micro text-text-tertiary">
            <span>Personbästa: ${profile.best_streak_days || profile.streak_days} dagar</span><span class="text-[#D97706] font-semibold">${profile.streak_days > 0 ? 'Aktiv idag' : 'Ingen streak'}</span>
          </div>
          <div class="w-full h-1.5 bg-surface-subdued rounded-full mt-2 overflow-hidden"><div class="h-full bg-[#D97706] rounded-full" style="width:${profile.best_streak_days ? Math.round((profile.streak_days / profile.best_streak_days) * 100) : 0}%"></div></div>
        </div>
      </div>
    </section>

    <div class="flex items-center gap-space-xs bg-surface-card p-1.5 rounded-2xl shadow-sm mb-space-xl overflow-x-auto">
      <button class="tab-btn active inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded-xl font-label-md text-label-md bg-primary-tint text-primary-deep transition-all" data-tab="tab-overview" type="button"><span class="material-symbols-outlined text-[18px]">verified</span><span>Översikt &amp; Prestationer</span></button>
      <button class="tab-btn inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded-xl font-label-md text-label-md text-text-secondary hover:text-text-primary hover:bg-surface-subdued transition-all" data-tab="tab-saved" type="button"><span class="material-symbols-outlined text-[18px]">bookmark</span><span>Sparade artiklar <span class="bg-surface-subdued text-text-secondary px-2 py-0.5 rounded-full text-caption-micro">${savedArticles.length}</span></span></button>
      <button class="tab-btn inline-flex items-center gap-space-xs px-space-lg py-2.5 rounded-xl font-label-md text-label-md text-text-secondary hover:text-text-primary hover:bg-surface-subdued transition-all" data-tab="tab-settings" type="button"><span class="material-symbols-outlined text-[18px]">tune</span><span>Kontoinställningar</span></button>
    </div>

    <div class="flex flex-col gap-space-xl" id="tab-overview">
      <div class="flex flex-col">
        <div class="flex items-center justify-between mb-space-md">
          <div><h2 class="font-headline-2 text-headline-2 text-text-primary tracking-tight">Utmärkelser &amp; Badges</h2><p class="font-body-regular text-body-regular text-text-secondary">Dina milstolpar och bevis på finansiellt kunnande</p></div>
          <span class="bg-positive-wash text-positive-spruce font-label-md text-label-md px-3 py-1 rounded-full">${unlockedCount} av ${badges.length} upplåsta</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md">${badgesHtml}</div>
      </div>

      ${nextSteps.length ? `
      <div class="flex flex-col">
        <div class="flex items-center justify-between mb-space-md">
          <div><h2 class="font-headline-2 text-headline-2 text-text-primary tracking-tight">Pågående kurser &amp; Nästa steg</h2><p class="font-body-regular text-body-regular text-text-secondary">Fortsätt där du slutade senast för att behålla din streak</p></div>
          <a class="hidden sm:inline-flex items-center gap-space-xs font-label-md text-label-md text-primary-container hover:text-primary-deep" href="kurser.html"><span>Se alla kurser</span><span class="material-symbols-outlined text-[18px]">chevron_right</span></a>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-md">${nextStepsHtml}</div>
      </div>` : ''}

      <div class="bg-surface-card rounded-2xl p-space-xl shadow-sm">
        <h2 class="font-headline-3 text-headline-3 text-text-primary mb-space-md">Framsteg per ämne</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">${categoryCards}</div>
      </div>

      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm">
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-sm mb-space-lg">
          <div><h3 class="font-headline-3 text-headline-3 text-text-primary">Aktivitet per veckodag</h3><p class="font-body-regular text-body-regular text-text-secondary">Lektioner och artiklar du klarat av de senaste 7 dagarna</p></div>
        </div>
        <div class="grid grid-cols-7 gap-space-sm pt-2">${weeklyHtml}</div>
      </div>
    </div>

    <div class="hidden flex-col gap-space-md" id="tab-saved">
      <div class="flex items-center justify-between mb-space-xs">
        <div><h2 class="font-headline-2 text-headline-2 text-text-primary tracking-tight">Sparade artiklar &amp; guider</h2><p class="font-body-regular text-body-regular text-text-secondary">Artiklar du har bokmärkt för fördjupad läsning</p></div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md" id="saved-articles-grid">${savedHtml}</div>
    </div>

    <div class="hidden flex-col gap-space-lg" id="tab-settings">
      <div><h2 class="font-headline-2 text-headline-2 text-text-primary tracking-tight">Kontoinställningar &amp; Preferenser</h2><p class="font-body-regular text-body-regular text-text-secondary">Hantera ditt namn, dagliga mål och konto</p></div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
        <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col gap-space-md">
          <h3 class="font-headline-3 text-headline-3 text-text-primary">Profil</h3>
          <div>
            <label class="block font-label-md text-label-md text-text-primary mb-1">Visningsnamn</label>
            <div class="flex gap-2">
              <input id="settings-display-name" class="flex-1 bg-surface-subdued px-3 py-2 rounded-xl font-body-regular text-body-regular text-text-primary outline-none focus:ring-2 focus:ring-primary-container" type="text" value="${profile.display_name}"/>
              <button id="save-display-name" class="px-space-md py-2 rounded-xl bg-primary-container text-on-primary hover:bg-primary-deep font-label-md text-label-md transition-all" type="button">Spara</button>
            </div>
          </div>
          <div>
            <label class="block font-label-md text-label-md text-text-primary mb-1">Dagligt lär-mål (minuter)</label>
            <div class="flex gap-2">
              <input id="settings-daily-goal" class="flex-1 bg-surface-subdued px-3 py-2 rounded-xl font-body-regular text-body-regular text-text-primary outline-none focus:ring-2 focus:ring-primary-container" type="number" min="5" max="120" step="5" value="${profile.daily_goal_minutes}"/>
              <button id="save-daily-goal" class="px-space-md py-2 rounded-xl bg-primary-container text-on-primary hover:bg-primary-deep font-label-md text-label-md transition-all" type="button">Spara</button>
            </div>
          </div>
          <p id="settings-saved-msg" class="font-caption-micro text-caption-micro text-positive-spruce hidden">Sparat!</p>
        </div>
        <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col gap-space-md">
          <h3 class="font-headline-3 text-headline-3 text-text-primary">Konto</h3>
          <div>
            <label class="block font-label-md text-label-md text-text-primary mb-1">Registrerad e-post</label>
            <input class="w-full bg-surface-subdued px-3 py-2 rounded-xl font-body-regular text-body-regular text-text-primary outline-none" readonly type="email" value="${user.email}"/>
          </div>
          <div class="pt-2 flex items-center justify-between">
            <span class="text-caption-micro font-caption-micro text-text-tertiary">Medlem sedan ${swedishMonthYear(profile.created_at)}</span>
            <button id="signout-btn" class="font-label-md text-label-md text-critical-danger " type="button">Logga ut</button>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById('signout-btn').addEventListener('click', signOut);

  document.getElementById('edit-profile-btn').addEventListener('click', () => {
    document.querySelector('.tab-btn[data-tab="tab-settings"]').click();
    document.getElementById('settings-display-name')?.focus();
  });
  document.getElementById('share-profile-btn').addEventListener('click', async (e) => {
    const text = `Jag är ${title} (Nivå ${level}) på UngEkonom med ${profile.xp.toLocaleString('sv-SE')} XP och ${completed} avklarade lektioner!`;
    try { await navigator.clipboard.writeText(text); } catch (err) { /* clipboard unavailable */ }
    const btn = e.currentTarget;
    const original = btn.innerHTML;
    btn.innerHTML = '<span class="material-symbols-outlined text-[18px]">check</span><span>Kopierat!</span>';
    setTimeout(() => { btn.innerHTML = original; }, 2000);
  });

  document.getElementById('save-display-name').addEventListener('click', async () => {
    const value = document.getElementById('settings-display-name').value.trim();
    if (!value) return;
    await sb.from('profiles').update({ display_name: value, updated_at: new Date().toISOString() }).eq('id', user.id);
    profile.display_name = value;
    renderSidebarChrome(profile);
    const msg = document.getElementById('settings-saved-msg');
    msg.classList.remove('hidden');
    setTimeout(() => msg.classList.add('hidden'), 2000);
  });
  document.getElementById('save-daily-goal').addEventListener('click', async () => {
    const value = Number(document.getElementById('settings-daily-goal').value) || 15;
    await sb.from('profiles').update({ daily_goal_minutes: value, updated_at: new Date().toISOString() }).eq('id', user.id);
    profile.daily_goal_minutes = value;
    renderSidebarChrome(profile);
    const msg = document.getElementById('settings-saved-msg');
    msg.classList.remove('hidden');
    setTimeout(() => msg.classList.add('hidden'), 2000);
  });

  document.querySelectorAll('#saved-articles-grid [data-remove-saved]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const articleId = btn.dataset.removeSaved;
      await sb.from('user_saved_articles').delete().eq('user_id', user.id).eq('article_id', articleId);
      initProfilePage(ctx);
    });
  });

  const tabs = document.querySelectorAll('.tab-btn');
  const tabContents = {
    'tab-overview': document.getElementById('tab-overview'),
    'tab-saved': document.getElementById('tab-saved'),
    'tab-settings': document.getElementById('tab-settings'),
  };
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => { t.classList.remove('bg-primary-tint', 'text-primary-deep'); t.classList.add('text-text-secondary'); });
      Object.values(tabContents).forEach(c => { if (c) { c.classList.add('hidden'); c.classList.remove('flex'); } });
      tab.classList.remove('text-text-secondary');
      tab.classList.add('bg-primary-tint', 'text-primary-deep');
      const target = tabContents[tab.dataset.tab];
      if (target) { target.classList.remove('hidden'); target.classList.add('flex'); }
    });
  });
}

// ---------------------------------------------------------------------
// Artiklar: listing + single-article reader
// ---------------------------------------------------------------------
const ARTICLE_CATEGORY_LABELS = { aktier: 'Aktier', fonder: 'Fonder', privatekonomi: 'Privatekonomi', vardering: 'Värdering', krypto: 'Krypto', ranta: 'Ränta på ränta', risker: 'Risker' };

async function initArticlesPage() {
  const root = document.getElementById('articles-root');
  const { data: articles, error } = await sb.from('articles').select('id, category, order_index, title, intro, read_minutes').order('order_index');
  if (error || !articles) {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Kunde inte ladda artiklarna.</p>';
    return;
  }
  root.innerHTML = `
    <h1 class="font-headline-1 text-headline-1 text-text-primary tracking-tight mb-1">Artiklar</h1>
    <p class="font-body-regular text-body-regular text-text-secondary mb-space-lg">Fördjupning kring aktier, fonder och sparande.</p>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
      ${articles.map(a => `
        <a href="utkast/plattform-v1/artikel.html?id=${encodeURIComponent(a.id)}" class="bg-surface-card rounded-2xl p-space-lg shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col gap-2">
          <span class="self-start px-2.5 py-0.5 rounded-full bg-primary-tint text-primary-deep font-caption-micro text-caption-micro">${ARTICLE_CATEGORY_LABELS[a.category] || a.category}</span>
          <h3 class="font-headline-3 text-headline-3 text-text-primary">${a.title}</h3>
          <p class="font-body-regular text-[14px] text-text-secondary leading-relaxed line-clamp-3">${a.intro}</p>
          <span class="font-caption-micro text-caption-micro text-text-tertiary mt-2">${a.read_minutes} min läsning</span>
        </a>`).join('')}
    </div>`;
}

async function initArticleReaderPage(ctx) {
  const root = document.getElementById('article-root');
  const articleId = new URLSearchParams(location.search).get('id');
  if (!articleId) {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Ingen artikel vald. <a class="text-primary " href="utkast/plattform-v1/artiklar.html">Till artiklar →</a></p>';
    return;
  }
  const { data: article, error } = await sb.from('articles').select('*').eq('id', articleId).single();
  if (error || !article) {
    root.innerHTML = '<p class="font-body-regular text-body-regular text-text-secondary">Kunde inte hitta artikeln.</p>';
    return;
  }
  let isSaved = false;
  if (ctx?.user) {
    sb.from('user_article_reads').upsert({ user_id: ctx.user.id, article_id: articleId, read_at: new Date().toISOString() });
    const { data: savedRow } = await sb.from('user_saved_articles').select('article_id').eq('user_id', ctx.user.id).eq('article_id', articleId).maybeSingle();
    isSaved = !!savedRow;
  }
  const crumb = document.getElementById('article-crumb');
  if (crumb) crumb.textContent = article.title;
  root.innerHTML = `
    <div class="flex items-center justify-between gap-space-sm">
      <span class="px-2.5 py-0.5 rounded-full bg-primary-tint text-primary-deep font-caption-micro text-caption-micro">${ARTICLE_CATEGORY_LABELS[article.category] || article.category}</span>
      <button id="save-article-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-label-md text-label-md transition-all ${isSaved ? 'bg-primary-tint text-primary-deep' : 'bg-surface-subdued text-text-secondary hover:text-text-primary'}" type="button">
        <span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' ${isSaved ? 1 : 0};">bookmark</span>
        <span>${isSaved ? 'Sparad' : 'Spara artikel'}</span>
      </button>
    </div>
    <h1 class="font-headline-1 text-headline-1 text-text-primary mt-3 mb-2">${article.title}</h1>
    <p class="font-body-medium text-body-medium text-text-secondary mb-space-lg">${article.intro}</p>
    <div class="prose-lesson">${article.body}</div>
    <div class="mt-space-xl pt-space-lg border-t border-border-subtle">
      <a href="utkast/plattform-v1/artiklar.html" class="px-6 py-3 rounded-xl bg-surface-subdued hover:bg-surface-container text-text-primary font-label-md text-label-md transition-all inline-flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">arrow_back</span><span>Fler artiklar</span></a>
    </div>`;

  const saveBtn = document.getElementById('save-article-btn');
  if (saveBtn && ctx?.user) {
    saveBtn.addEventListener('click', async () => {
      isSaved = !isSaved;
      if (isSaved) await sb.from('user_saved_articles').upsert({ user_id: ctx.user.id, article_id: articleId, saved_at: new Date().toISOString() });
      else await sb.from('user_saved_articles').delete().eq('user_id', ctx.user.id).eq('article_id', articleId);
      saveBtn.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-label-md text-label-md transition-all ${isSaved ? 'bg-primary-tint text-primary-deep' : 'bg-surface-subdued text-text-secondary hover:text-text-primary'}`;
      saveBtn.innerHTML = `<span class="material-symbols-outlined text-[18px]" style="font-variation-settings: 'FILL' ${isSaved ? 1 : 0};">bookmark</span><span>${isSaved ? 'Sparad' : 'Spara artikel'}</span>`;
    });
  }
}

// ---------------------------------------------------------------------
// Lärarvy (demo): a fictional class built on the real open lessons, so
// teachers can see what the dashboard will look like. No real student data.
// ---------------------------------------------------------------------
const DEMO_CLASSES = [
  { id: 'ek24a', name: 'EK24A', course: 'Företagsekonomi 1', seed: 7, names: ['Alva Lindqvist', 'Elias Berg', 'Maja Holm', 'Omar Haddad', 'Ella Sjöberg', 'Noah Ek', 'Saga Nyström', 'Liam Karlsson', 'Wilma Strand', 'Hugo Dahl', 'Nora Lund', 'Adam Ali', 'Selma Åberg', 'Leo Forsberg', 'Ines Persson', 'Viktor Engström', 'Agnes Holmberg', 'Melvin Sandberg', 'Stella Wikström', 'Ali Yilmaz', 'Freja Lindgren', 'William Björk', 'Elsa Hedlund', 'Isak Nilsson'] },
  { id: 'sa24b', name: 'SA24B', course: 'Samhällskunskap 1b', seed: 23, names: ['Alice Johansson', 'Lucas Andersson', 'Olivia Eriksson', 'Theo Gustafsson', 'Astrid Olsson', 'Oscar Larsson', 'Vera Pettersson', 'Charlie Svensson', 'Juni Jonsson', 'Sam Hansson', 'Tilde Axelsson', 'Mohammed Ahmed', 'Ebba Lindberg', 'Melker Jakobsson', 'Lova Magnusson', 'Albin Bengtsson', 'Edith Fredriksson', 'Gustav Mattsson', 'Molly Sundberg', 'Emil Holmgren'] },
];

function demoRandom(seed) {
  let x = seed;
  return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
}

function buildDemoClass(cls, lessons) {
  const rnd = demoRandom(cls.seed);
  return cls.names.map((name, i) => {
    const engagement = rnd();
    const done = lessons.map((l, j) => engagement > 0.12 && rnd() < engagement + 0.25 - j * 0.08);
    const scores = done.map(d => (d ? Math.round(60 + rnd() * 40) : null));
    const taken = scores.filter(v => v !== null);
    const quiz = taken.length ? Math.round(taken.reduce((a, b) => a + b, 0) / taken.length) : null;
    const lastActiveDays = engagement < 0.12 ? null : Math.floor(rnd() * (engagement > 0.5 ? 4 : 14));
    const completed = done.filter(Boolean).length;
    let status = 'ok';
    if (completed === 0) status = 'none';
    else if ((quiz !== null && quiz < 70) || lastActiveDays > 7) status = 'support';
    return { id: `${cls.id}-${i}`, name, done, scores, completed, quiz, lastActiveDays, status };
  });
}

// The lesson package a teacher holds: the teacher file (PDF, served only to
// approved teachers by the teacher-file Edge Function) + the students' lessons.
function packageCardHtml(ctx) {
  const pl = (ctx.packageLessons || []).filter(l => l.package_id === 'test-lektion').sort((a, b) => a.order_index - b.order_index);
  return `
    <div class="bg-surface-card rounded-3xl shadow-sm p-space-lg md:p-space-xl mb-space-xl">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div class="flex items-start gap-space-md min-w-0">
          <div class="w-12 h-12 shrink-0 rounded-xl bg-primary-container text-on-primary flex items-center justify-center"><span class="material-symbols-outlined text-[26px]">menu_book</span></div>
          <div class="min-w-0">
            <p class="font-caption-micro text-caption-micro text-text-tertiary">Ditt lektionspaket</p>
            <h2 class="font-headline-2 text-headline-2 text-text-primary">Test lektion</h2>
            <p class="font-body-regular text-[14px] text-text-secondary mt-1">En lektion för dig att hålla (PDF) och ${pl.length || 5} lektioner för eleverna, som de hittar på sin översikt när de gått med i klassen.</p>
          </div>
        </div>
        <button type="button" data-teacher-file="test-lektion" class="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm disabled:opacity-60"><span class="material-symbols-outlined text-[20px]">download</span><span>Ladda ner lektionen</span></button>
      </div>
      ${pl.length ? `
      <div class="mt-space-lg pt-space-md border-t border-border-subtle">
        <p class="font-label-md text-[13px] text-text-secondary mb-2">Elevernas lektioner <span class="text-text-tertiary font-normal">(klicka för att förhandsgranska)</span></p>
        <div class="flex flex-wrap gap-2">
          ${pl.map((l, i) => `<a href="lektion.html?id=${encodeURIComponent(l.id)}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-subdued hover:bg-primary-tint text-text-primary hover:text-primary-deep font-label-md text-[12px] transition-colors" title="${escapeHtml(l.title)}"><span class="material-symbols-outlined text-[16px]">visibility</span>Lektion ${i + 1}</a>`).join('')}
        </div>
      </div>` : ''}
      <p data-teacher-file-msg class="font-body-regular text-[14px] text-critical-danger mt-3 hidden" role="status"></p>
    </div>`;
}

function bindTeacherFileDownload(root) {
  const btn = root.querySelector('[data-teacher-file]');
  if (!btn) return;
  const msg = root.querySelector('[data-teacher-file-msg]');
  btn.addEventListener('click', async () => {
    const label = btn.querySelector('span:last-child');
    btn.disabled = true;
    label.textContent = 'Hämtar…';
    msg.classList.add('hidden');
    try {
      const { data: { session } } = await sb.auth.getSession();
      const res = await fetch(`${SUPABASE_URL}/functions/v1/teacher-file`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token}`, apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ package_id: btn.dataset.teacherFile }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Det gick inte att hämta filen just nu.');
      }
      const blob = await res.blob();
      const name = (res.headers.get('content-disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'test-lektion.pdf';
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      msg.textContent = e.message || 'Det gick inte att hämta filen just nu.';
      msg.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      label.textContent = 'Ladda ner lektionen';
    }
  });
}

// The demo class view (made-up classes and students), shown behind "Visa exempel"
function renderTeacherDemo(ctx, root) {
  let lessons = ctx.lessons.filter(l => isLessonOpen(l, ctx.lessons));
  if (!lessons.length) {
    lessons = Object.keys(CATEGORY_META).filter(k => !PAUSED_CATEGORIES.has(k)).slice(0, 5)
      .map(k => ({ id: k, category: k, title: CATEGORY_META[k].label }));
  }
  const state = { classId: DEMO_CLASSES[0].id, filter: 'all', query: '' };
  const firstName = (ctx.profile.display_name || 'lärare').split(/\s+/)[0];

  const statusChip = s => ({
    ok: '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-positive-wash text-secondary font-caption-micro text-caption-micro">I fas</span>',
    support: '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-caption-micro text-caption-micro">Behöver stöd</span>',
    none: '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-subdued text-text-tertiary font-caption-micro text-caption-micro">Inte startat</span>',
  }[s]);
  const lastActive = d => d === null ? '–' : d === 0 ? 'Idag' : d === 1 ? 'Igår' : `${d} dagar sedan`;

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[70] bg-text-primary text-on-primary font-label-md text-label-md px-4 py-3 rounded-xl shadow-lg';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  function render() {
    const cls = DEMO_CLASSES.find(c => c.id === state.classId);
    const students = buildDemoClass(cls, lessons);
    const n = students.length;
    const activeWeek = students.filter(s => s.lastActiveDays !== null && s.lastActiveDays <= 7).length;
    const avgProgress = Math.round(students.reduce((a, s) => a + s.completed, 0) / (n * lessons.length) * 100);
    const quizzes = students.filter(s => s.quiz !== null);
    const avgQuiz = quizzes.length ? Math.round(quizzes.reduce((a, s) => a + s.quiz, 0) / quizzes.length) : null;
    const needSupport = students.filter(s => s.status === 'support').length;

    const stat = (icon, value, label, sub) => `
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col gap-1">
        <span class="material-symbols-outlined text-[22px] text-primary-container">${icon}</span>
        <span class="font-headline-1 text-headline-1 text-text-primary mt-1">${value}</span>
        <span class="font-label-md text-label-md text-text-primary">${label}</span>
        <span class="font-caption-micro text-caption-micro text-text-tertiary">${sub}</span>
      </div>`;

    const lessonRows = lessons.map((l, j) => {
      const meta = CATEGORY_META[l.category] || CATEGORY_META.aktier;
      const doneCount = students.filter(s => s.done[j]).length;
      const sc = students.map(s => s.scores[j]).filter(v => v !== null);
      const avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null;
      const pct = Math.round(doneCount / n * 100);
      return `
        <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col sm:flex-row sm:items-center gap-space-md">
          <div class="flex items-center gap-space-md sm:w-2/5 min-w-0">
            <div class="w-10 h-10 shrink-0 rounded-xl ${meta.iconBg} ${meta.iconColor} flex items-center justify-center"><span class="material-symbols-outlined text-[22px]">${meta.icon}</span></div>
            <div class="min-w-0"><p class="font-caption-micro text-caption-micro text-text-tertiary">${meta.label}</p><p class="font-label-md text-[14px] text-text-primary truncate">${l.title}</p></div>
          </div>
          <div class="flex-1 flex flex-col gap-1.5">
            <div class="flex justify-between font-caption-micro text-caption-micro text-text-secondary"><span>${doneCount} av ${n} klara</span><span>${pct}%</span></div>
            <div class="h-2 bg-border-subtle rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${pct}%"></div></div>
          </div>
          <div class="flex items-center gap-space-md sm:w-48 sm:justify-end">
            <span class="font-caption-micro text-caption-micro text-text-secondary whitespace-nowrap">Quiz ${avg === null ? '–' : avg + '%'}</span>
            <button type="button" data-assign="${l.title.replace(/"/g, '&quot;')}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary-tint hover:bg-primary-fixed text-primary-deep font-label-md text-[12px] transition-colors"><span class="material-symbols-outlined text-[16px]">assignment_add</span>Tilldela</button>
          </div>
        </div>`;
    }).join('');

    const q = state.query.trim().toLowerCase();
    const visible = students
      .filter(s => state.filter === 'all' || s.status === state.filter)
      .filter(s => !q || s.name.toLowerCase().includes(q));

    const filterBtn = (key, label, count) => `
      <button type="button" data-filter="${key}" class="px-3 py-1.5 rounded-full font-label-md text-[12px] transition-colors ${state.filter === key ? 'bg-text-primary text-on-primary' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${label} <span class="opacity-60">${count}</span></button>`;

    const rows = visible.map(s => `
      <tr class="border-t border-border-subtle">
        <td class="py-3 pr-4">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 shrink-0 rounded-full bg-surface-subdued flex items-center justify-center font-label-md text-[12px] text-text-primary">${initialsFromName(s.name)}</div>
            <span class="font-label-md text-[14px] text-text-primary whitespace-nowrap">${s.name}</span>
          </div>
        </td>
        <td class="py-3 pr-4">
          <div class="flex items-center gap-1" title="${s.completed} av ${lessons.length} lektioner">
            ${s.done.map(d => `<span class="w-4 h-1.5 rounded-full ${d ? 'bg-primary-container' : 'bg-border-subtle'}"></span>`).join('')}
            <span class="ml-2 font-caption-micro text-caption-micro text-text-secondary">${s.completed}/${lessons.length}</span>
          </div>
        </td>
        <td class="py-3 pr-4 font-body-regular text-[14px] ${s.quiz !== null && s.quiz < 70 ? 'text-[#B45309] font-semibold' : 'text-text-primary'}">${s.quiz === null ? '–' : s.quiz + '%'}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${lastActive(s.lastActiveDays)}</td>
        <td class="py-3">${statusChip(s.status)}</td>
      </tr>`).join('');

    root.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-lg">
        <div>
          <h1 class="font-display-xl text-display-xl text-text-primary tracking-tight">Hej, ${firstName}</h1>
          <p class="font-body-regular text-body-regular text-text-secondary mt-1">Exempeldata: ${cls.name}, ${cls.course}, ${n} elever</p>
        </div>
        <div class="flex gap-2">${DEMO_CLASSES.map(c => `<button type="button" data-class="${c.id}" class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors ${c.id === state.classId ? 'bg-primary-container text-on-primary shadow-sm' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${c.name}</button>`).join('')}</div>
      </div>
      <div class="flex items-start gap-3 bg-primary-tint rounded-2xl px-space-lg py-space-md mb-space-xl">
        <span class="material-symbols-outlined text-[20px] text-primary-deep mt-0.5">info</span>
        <p class="font-body-regular text-[14px] text-text-secondary">Det här är ett <strong class="text-text-primary">exempel</strong> på hur lärarvyn ser ut med en full klass. Klasserna och eleverna är påhittade.</p>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        ${stat('group', `${activeWeek}/${n}`, 'Aktiva elever', 'senaste 7 dagarna')}
        ${stat('donut_large', `${avgProgress}%`, 'Snittprogress', 'av tilldelade lektioner')}
        ${stat('quiz', avgQuiz === null ? '–' : `${avgQuiz}%`, 'Quizsnitt', 'för hela klassen')}
        ${stat('support', needSupport, 'Behöver stöd', 'lågt quiz eller inaktiv')}
      </div>
      <div class="mt-12">
        <h2 class="font-headline-2 text-headline-2 text-text-primary mb-space-md">Lektioner</h2>
        <div class="flex flex-col gap-3">${lessonRows}</div>
      </div>
      <div class="mt-12">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md mb-space-md">
          <h2 class="font-headline-2 text-headline-2 text-text-primary">Elever</h2>
          <div class="flex flex-wrap items-center gap-2">
            ${filterBtn('all', 'Alla', n)}
            ${filterBtn('support', 'Behöver stöd', needSupport)}
            ${filterBtn('none', 'Inte startat', students.filter(s => s.status === 'none').length)}
            <label class="relative"><span class="material-symbols-outlined text-[18px] text-text-tertiary absolute left-2.5 top-1/2 -translate-y-1/2">search</span><input data-search type="search" placeholder="Sök elev" value="${state.query.replace(/"/g, '&quot;')}" class="pl-8 pr-3 py-1.5 w-40 rounded-full border border-border-subtle bg-surface-card font-body-regular text-[13px] focus:outline-none focus:border-primary-container"/></label>
          </div>
        </div>
        <div class="bg-surface-card rounded-2xl shadow-sm px-space-lg py-2 overflow-x-auto">
          <table class="w-full text-left">
            <thead><tr class="font-caption-micro text-caption-micro text-text-tertiary uppercase tracking-wide">
              <th class="py-3 pr-4 font-semibold">Elev</th><th class="py-3 pr-4 font-semibold">Lektioner</th><th class="py-3 pr-4 font-semibold">Quiz</th><th class="py-3 pr-4 font-semibold">Senast aktiv</th><th class="py-3 font-semibold">Status</th>
            </tr></thead>
            <tbody>${rows || `<tr><td colspan="5" class="py-6 text-center font-body-regular text-[14px] text-text-tertiary">Inga elever matchar.</td></tr>`}</tbody>
          </table>
        </div>
      </div>`;

    root.querySelectorAll('[data-class]').forEach(b => b.addEventListener('click', () => { state.classId = b.dataset.class; state.filter = 'all'; state.query = ''; render(); }));
    root.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => { state.filter = b.dataset.filter; render(); }));
    root.querySelectorAll('[data-assign]').forEach(b => b.addEventListener('click', () => toast(`Demo: "${b.dataset.assign}" tilldelades ${cls.name}`)));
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
  render();
}

// ---------------------------------------------------------------------
// Lärarvy (real): the teacher's own classes, join codes, students and their
// progress in the class's lesson package. RLS only returns the teacher's own
// classes and the profiles/progress of students in them.
// ---------------------------------------------------------------------
async function initTeacherPage(ctx) {
  const root = document.getElementById('teacher-root');
  const firstName = escapeHtml((ctx.profile.display_name || 'lärare').split(/\s+/)[0]);
  const state = { demo: false, classId: null, creating: false, loaded: null };
  const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary-container hover:bg-primary-deep text-on-primary font-label-md text-label-md transition-all shadow-sm disabled:opacity-60';
  const btnGhost = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary font-label-md text-label-md transition-colors';

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[70] bg-text-primary text-on-primary font-label-md text-label-md px-4 py-3 rounded-xl shadow-lg';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  async function load() {
    const [{ data: link }, { data: classes, error }] = await Promise.all([
      sb.from('school_teachers').select('school_id, schools(name, city)').eq('user_id', ctx.user.id).maybeSingle(),
      sb.from('classes').select('id, name, join_code, package_id, max_students, logo, created_at').eq('teacher_id', ctx.user.id).order('created_at'),
    ]);
    if (error) throw error;
    const classIds = (classes || []).map(c => c.id);
    const { data: members } = classIds.length
      ? await sb.from('class_members').select('class_id, user_id, joined_at').in('class_id', classIds)
      : { data: [] };
    const userIds = [...new Set((members || []).map(m => m.user_id))];
    const pkgLessonIds = (ctx.packageLessons || []).map(l => l.id);
    const [{ data: profiles }, { data: progress }, { data: attempts }] = userIds.length
      ? await Promise.all([
          sb.from('profiles').select('id, display_name, last_active_date').in('id', userIds),
          sb.from('user_lesson_progress').select('user_id, lesson_id, status, updated_at, completed_at').in('user_id', userIds).in('lesson_id', pkgLessonIds),
          sb.from('quiz_attempts').select('user_id, lesson_id, correct, created_at').in('user_id', userIds).in('lesson_id', pkgLessonIds).order('created_at'),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];
    return { school: link?.schools || null, hasSchool: !!link, classes: classes || [], members: members || [], profiles: profiles || [], progress: progress || [], attempts: attempts || [] };
  }

  const daysSince = d => {
    if (!d) return null;
    const ms = new Date(new Date().toISOString().slice(0, 10)) - new Date(String(d).slice(0, 10));
    return Math.max(0, Math.round(ms / 86400000));
  };
  const lastActive = d => d === null ? '–' : d === 0 ? 'Idag' : d === 1 ? 'Igår' : `${d} dagar sedan`;
  const shortDate = d => new Date(d).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });

  const rightCount = a => a.correct.filter(Boolean).length;
  const rightShare = a => rightCount(a) / a.correct.length * 100;

  function studentsOf(data, cls) {
    const lessons = (ctx.packageLessons || []).filter(l => l.package_id === cls.package_id).sort((a, b) => a.order_index - b.order_index);
    const students = data.members.filter(m => m.class_id === cls.id).map(m => {
      const p = data.profiles.find(x => x.id === m.user_id) || {};
      const mine = data.progress.filter(x => x.user_id === m.user_id);
      const status = lessons.map(l => mine.find(x => x.lesson_id === l.id)?.status || null);
      const attempts = lessons.map(l => data.attempts.filter(x => x.user_id === m.user_id && x.lesson_id === l.id));
      const firsts = attempts.filter(a => a.length).map(a => rightShare(a[0]));
      const quiz = firsts.length ? Math.round(firsts.reduce((a, x) => a + x, 0) / firsts.length) : null;
      const latest = mine.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), p.last_active_date || '');
      return { id: m.user_id, name: p.display_name || 'Elev', joined: m.joined_at, status, attempts, quiz, completed: status.filter(s => s === 'completed').length, lastActiveDays: daysSince(latest || null) };
    }).sort((a, b) => a.name.localeCompare(b.name, 'sv'));
    return { lessons, students };
  }

  // One form for "Ny klass" and for "Inställningar" on an existing class (cls)
  const MAX_MIN = 1, MAX_MAX = 100;
  const classForm = (id, cls = null) => {
    const edit = !!cls;
    const field = 'w-full px-4 py-2.5 rounded-xl border border-border-subtle bg-surface-card font-body-regular text-body-regular focus:outline-none focus:border-primary-container';
    const pill = 'flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border-subtle bg-surface-card cursor-pointer font-label-md text-[14px] text-text-secondary transition-colors has-[:checked]:border-primary-container has-[:checked]:bg-primary-tint has-[:checked]:text-primary-deep has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container';
    const codeModes = edit
      ? [['keep', `Behåll ${escapeHtml(cls.join_code)}`], ['random', 'Ny slumpad kod'], ['own', 'Välj egen kod']]
      : [['random', 'Slumpa en kod'], ['own', 'Välj egen kod']];
    const logo = cls?.logo || 'tillvaxt';
    const max = cls?.max_students || 30;
    return `
    <form data-class-form="${id}" ${edit ? `data-class-id="${cls.id}"` : ''} class="flex flex-col gap-space-lg" novalidate>
      <div class="flex flex-col gap-1.5">
        <label for="cf-name-${id}" class="font-label-md text-label-md text-text-primary">Klassens namn</label>
        <input id="cf-name-${id}" name="classname" maxlength="40" autocomplete="off" value="${escapeHtml(cls?.name || '')}" placeholder="T.ex. Ek21b" class="${field}"/>
      </div>
      <fieldset class="flex flex-col gap-2">
        <legend class="font-label-md text-label-md text-text-primary mb-1.5">Klasskod</legend>
        <div class="flex flex-wrap gap-2">${codeModes.map(([v, l], k) => `
          <label class="${pill}"><input type="radio" name="codemode" value="${v}" ${k === 0 ? 'checked' : ''} class="sr-only"/>${l}</label>`).join('')}
        </div>
        <div data-own-code hidden><div class="flex flex-col gap-1.5 mt-1">
          <label for="cf-code-${id}" class="sr-only">Egen klasskod</label>
          <input id="cf-code-${id}" name="code" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="T.ex. EKONOMI-21B" class="${field} uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal"/>
          <p class="font-caption-micro text-caption-micro text-text-tertiary">6–16 tecken: bokstäver A–Z, siffror och bindestreck. Välj något som är svårt att gissa.</p>
        </div></div>
      </fieldset>
      <div class="flex flex-col gap-1.5">
        <label for="cf-max-${id}" class="font-label-md text-label-md text-text-primary">Antal elever</label>
        <div class="flex items-center gap-2">
          <button type="button" data-step="-1" aria-label="En elev färre" class="w-11 h-11 shrink-0 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subdued text-text-primary flex items-center justify-center disabled:opacity-40"><span class="material-symbols-outlined text-[20px]">remove</span></button>
          <input id="cf-max-${id}" name="max" type="number" inputmode="numeric" min="${MAX_MIN}" max="${MAX_MAX}" value="${max}" class="w-20 h-11 px-2 rounded-xl border border-border-subtle bg-surface-card text-center font-headline-3 text-headline-3 text-text-primary focus:outline-none focus:border-primary-container [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"/>
          <button type="button" data-step="1" aria-label="En elev till" class="w-11 h-11 shrink-0 rounded-xl border border-border-subtle bg-surface-card hover:bg-surface-subdued text-text-primary flex items-center justify-center disabled:opacity-40"><span class="material-symbols-outlined text-[20px]">add</span></button>
        </div>
        <p class="font-caption-micro text-caption-micro text-text-tertiary">Så många elever kan gå med med koden. Du kan ändra det senare.</p>
      </div>
      <fieldset class="flex flex-col gap-2">
        <legend class="font-label-md text-label-md text-text-primary mb-1.5">Klassens logga</legend>
        <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">${CLASS_LOGOS.map(l => `
          <label class="flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 border-transparent cursor-pointer hover:bg-surface-subdued transition-colors has-[:checked]:border-primary-container has-[:checked]:bg-primary-tint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container">
            <input type="radio" name="logo" value="${l.key}" ${l.key === logo ? 'checked' : ''} class="sr-only"/>
            ${classLogoSvg(l.key, 44)}
            <span class="font-caption-micro text-caption-micro text-text-secondary text-center">${l.label}</span>
          </label>`).join('')}
        </div>
      </fieldset>
      <div class="flex flex-col sm:flex-row sm:items-center gap-3">
        <button type="submit" class="${btnPrimary} sm:self-start"><span class="material-symbols-outlined text-[18px]">${edit ? 'check' : 'add'}</span>${edit ? 'Spara ändringar' : 'Skapa klass'}</button>
        <p data-create-msg class="font-body-regular text-[14px] text-critical-danger hidden" role="status"></p>
      </div>
    </form>`;
  };

  function bindClassForm(form, onDone) {
    const own = form.querySelector('[data-own-code]');
    const maxInput = form.max;
    const clamp = v => Math.min(MAX_MAX, Math.max(MAX_MIN, Number.isFinite(v) ? Math.round(v) : 30));
    const syncSteps = () => {
      const v = Number(maxInput.value);
      form.querySelector('[data-step="-1"]').disabled = v <= MAX_MIN;
      form.querySelector('[data-step="1"]').disabled = v >= MAX_MAX;
    };
    form.querySelectorAll('[name=codemode]').forEach(r => r.addEventListener('change', () => {
      own.hidden = form.codemode.value !== 'own';
      if (!own.hidden) form.code.focus();
    }));
    form.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      maxInput.value = clamp(Number(maxInput.value) + Number(b.dataset.step));
      syncSteps();
    }));
    maxInput.addEventListener('change', () => { maxInput.value = clamp(Number(maxInput.value)); syncSteps(); });
    maxInput.addEventListener('input', syncSteps);
    syncSteps();

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = form.querySelector('[data-create-msg]');
      const fail = text => { msg.textContent = text; msg.classList.remove('hidden'); };
      msg.classList.add('hidden');
      const name = form.classname.value.trim();
      const mode = form.codemode.value;
      const code = form.code.value.trim().toUpperCase();
      const max = clamp(Number(maxInput.value));
      maxInput.value = max;
      if (!name) { fail('Skriv ett namn på klassen.'); form.classname.focus(); return; }
      if (mode === 'own' && !/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(code)) { fail('Koden får bara innehålla bokstäver A–Z, siffror och bindestreck.'); form.code.focus(); return; }
      if (mode === 'own' && (code.length < 6 || code.length > 16)) { fail('Koden ska vara 6–16 tecken lång.'); form.code.focus(); return; }
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      const classId = form.dataset.classId;
      const { data: saved, error } = classId
        ? await sb.rpc('update_class', { p_class_id: classId, p_name: name, p_max_students: max, p_logo: form.logo.value, p_code: mode === 'own' ? code : null, p_random_code: mode === 'random' })
        : await sb.rpc('create_class', { p_name: name, p_code: mode === 'own' ? code : null, p_max_students: max, p_logo: form.logo.value });
      if (error) {
        btn.disabled = false;
        fail(error.code === 'P0001' ? error.message : 'Det gick inte att spara just nu. Försök igen.');
        return;
      }
      onDone(saved, name);
    });
  }

  function openClassSettings(cls) {
    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'class-settings-title');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
    overlay.innerHTML = `
      <div class="bg-surface-card rounded-2xl shadow-lg w-full p-space-lg md:p-space-xl" style="max-width:560px;max-height:calc(100vh - 32px);overflow:auto">
        <div class="flex items-center justify-between mb-space-lg">
          <h2 class="font-headline-2 text-headline-2 text-text-primary" id="class-settings-title">Inställningar för ${escapeHtml(cls.name)}</h2>
          <button type="button" data-close aria-label="Stäng" class="w-9 h-9 rounded-full hover:bg-surface-subdued flex items-center justify-center text-text-secondary"><span class="material-symbols-outlined text-[20px]">close</span></button>
        </div>
        ${classForm('edit', cls)}
      </div>`;
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onEsc); };
    const onEsc = e => { if (e.key === 'Escape') close(); };
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('[data-close]').addEventListener('click', close);
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(overlay);
    bindClassForm(overlay.querySelector('[data-class-form]'), async saved => {
      close();
      try { state.loaded = await load(); } catch { /* keep old data */ }
      state.classId = saved?.id || state.classId;
      render();
      toast(saved?.join_code && saved.join_code !== cls.join_code ? `Sparat – ny klasskod: ${saved.join_code}` : 'Ändringarna är sparade');
    });
    overlay.querySelector('[name=classname]').focus();
  }

  // Quiz results for one student: first attempt, number of attempts and the questions that went wrong
  const quizQuestions = {};
  async function openQuizResults(cls, studentId, opener) {
    const { lessons, students } = studentsOf(state.loaded, cls);
    const s = students.find(x => x.id === studentId);
    if (!s) return;
    const overlay = document.createElement('div');
    overlay.className = 'qr-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'qr-title');
    const body = failed => lessons.map((l, j) => {
      const tries = s.attempts[j];
      const done = s.status[j] === 'completed';
      const label = done ? ['is-done', 'Klar'] : s.status[j] === 'in_progress' || tries.length ? ['is-started', 'Påbörjad'] : ['', 'Inte påbörjad'];
      let inner;
      if (!tries.length) {
        inner = `<p class="qr-note">${done ? 'Klarade quizet men försöken sparades inte då' : 'Inget quizförsök än'}</p>`;
      } else {
        const first = tries[0];
        const best = Math.max(...tries.map(rightCount));
        const wrong = first.correct.map((ok, i) => ok ? null : i).filter(i => i !== null);
        const qs = quizQuestions[l.id];
        inner = `
          <dl class="qr-nums">
            <div><dt>Första försöket</dt><dd>${rightCount(first)} av ${first.correct.length} rätt</dd></div>
            <div><dt>Bästa försöket</dt><dd>${best} av ${first.correct.length} rätt</dd></div>
            <div><dt>Antal försök</dt><dd>${tries.length}</dd></div>
          </dl>
          ${wrong.length ? `<p class="qr-sub">Fel på första försöket</p>
          <ul class="qr-wrong">${wrong.map(i => `<li>${qs?.[i] ? escapeHtml(qs[i]) : `Fråga ${i + 1}`}</li>`).join('')}</ul>` : '<p class="qr-note is-good">Alla rätt på första försöket</p>'}`;
      }
      return `<section class="qr-lesson"><div class="qr-head"><h3>${escapeHtml(l.title)}</h3><span class="qr-pill ${label[0]}">${label[1]}</span></div>${inner}</section>`;
    }).join('') + (failed ? '<p class="qr-note">Frågornas text kunde inte hämtas just nu</p>' : '');
    overlay.innerHTML = `
      <div class="qr-card">
        <div class="qr-top">
          <div><h2 id="qr-title">${escapeHtml(s.name)}</h2><p>${s.completed} av ${lessons.length} lektioner klara</p></div>
          <button type="button" data-close aria-label="Stäng"><span class="material-symbols-outlined">close</span></button>
        </div>
        <div data-qr-body>${body(false)}</div>
      </div>`;
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKeydown); opener?.focus(); };
    const onKeydown = e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Tab') { e.preventDefault(); overlay.querySelector('[data-close]').focus(); }
    };
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('[data-close]').addEventListener('click', close);
    document.addEventListener('keydown', onKeydown);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-close]').focus();
    const missing = lessons.filter(l => !quizQuestions[l.id]).map(l => l.id);
    if (!missing.length) return;
    const { data, error } = await sb.from('lessons').select('id, quiz:content->quiz').in('id', missing);
    (data || []).forEach(l => { quizQuestions[l.id] = (l.quiz || []).map(q => q.question); });
    if (overlay.isConnected) overlay.querySelector('[data-qr-body]').innerHTML = body(!!error);
  }

  // Students who need to catch up, with one reason each (the most urgent first):
  // stuck on a quiz (2+ attempts), not started, behind (lessons at least half the class has done)
  // or inactive. New students get CATCH_UP_DAYS days before the last three apply.
  const CATCH_UP_DAYS = 7;
  const CATCH_UP_SHOWN = 5;
  function needsCatchUp(lessons, students) {
    const half = lessons.map((_, j) => students.filter(s => s.status[j] === 'completed').length * 2 >= students.length);
    return students.map(s => {
      if (s.completed === lessons.length) return null;
      const stuck = lessons.map((l, j) => j).filter(j => s.status[j] !== 'completed' && s.attempts[j].length >= 2)
        .sort((a, b) => s.attempts[b].length - s.attempts[a].length)[0];
      if (stuck !== undefined) {
        const tries = s.attempts[stuck];
        return { s, rank: 0, weight: tries.length, kind: 'is-stuck', label: 'Fastnat på quiz', text: `${lessons[stuck].title}: ${tries.length} försök, bäst ${Math.max(...tries.map(rightCount))} av ${tries[0].correct.length} rätt` };
      }
      const joined = daysSince(s.joined);
      if (joined < CATCH_UP_DAYS) return null;
      if (!s.completed && s.status.every(x => !x) && s.attempts.every(a => !a.length)) {
        return { s, rank: 1, weight: joined, kind: 'is-late', label: 'Inte börjat', text: `Gick med i klassen för ${joined} dagar sedan` };
      }
      const behind = lessons.filter((l, j) => half[j] && s.status[j] !== 'completed');
      if (behind.length) {
        return { s, rank: 2, weight: behind.length, kind: 'is-late', label: 'Ligger efter', text: `Har kvar: ${behind.map(l => l.title).join(', ')}` };
      }
      if (s.lastActiveDays !== null && s.lastActiveDays >= CATCH_UP_DAYS) {
        return { s, rank: 3, weight: s.lastActiveDays, kind: '', label: 'Inte aktiv', text: `Har gjort ${s.completed} av ${lessons.length} lektioner` };
      }
      return null;
    }).filter(Boolean).sort((a, b) => a.rank - b.rank || b.weight - a.weight || a.s.name.localeCompare(b.s.name, 'sv'));
  }

  function catchUpSection(lessons, students) {
    if (!students.length || !lessons.length) return '';
    const list = needsCatchUp(lessons, students);
    const row = (x, i) => `
      <li class="cu-row" ${i >= CATCH_UP_SHOWN ? 'hidden' : ''}>
        <span class="cu-av" aria-hidden="true">${escapeHtml(initialsFromName(x.s.name))}</span>
        <div class="cu-main">
          <button type="button" class="qr-open" data-quiz-student="${x.s.id}" aria-label="Visa quizresultat för ${escapeHtml(x.s.name)}">${escapeHtml(x.s.name)}</button>
          <p>${escapeHtml(x.text)}</p>
        </div>
        <div class="cu-side"><span class="cu-pill ${x.kind}">${x.label}</span><span>Senast aktiv: ${lastActive(x.s.lastActiveDays).toLowerCase()}</span></div>
      </li>`;
    return `
      <section class="cu" aria-labelledby="cu-title">
        <h2 id="cu-title">Behöver komma ikapp</h2>
        <p class="cu-lead">${list.length ? `${list.length} av ${students.length} elever kan behöva extra stöd` : 'Inga elever ligger efter just nu'}</p>
        ${list.length ? `<div class="cu-card"><ul>${list.map(row).join('')}</ul>
          ${list.length > CATCH_UP_SHOWN ? `<button type="button" class="cu-more" data-catch-up-more>Visa alla ${list.length}</button>` : ''}</div>` : ''}
      </section>`;
  }

  function classView(data, cls) {
    const { lessons, students } = studentsOf(data, cls);
    const n = students.length;
    const activeWeek = students.filter(s => s.lastActiveDays !== null && s.lastActiveDays <= 7).length;
    const totalDone = students.reduce((a, s) => a + s.completed, 0);
    const avg = n && lessons.length ? Math.round(totalDone / (n * lessons.length) * 100) : 0;
    const allDone = students.filter(s => lessons.length && s.completed === lessons.length).length;
    const stat = (icon, value, label, sub) => `
      <div class="bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col gap-1">
        <span class="material-symbols-outlined text-[22px] text-primary-container">${icon}</span>
        <span class="font-headline-1 text-headline-1 text-text-primary mt-1">${value}</span>
        <span class="font-label-md text-label-md text-text-primary">${label}</span>
        <span class="font-caption-micro text-caption-micro text-text-tertiary">${sub}</span>
      </div>`;
    const full = n >= (cls.max_students || 30);
    const header = `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md mb-space-md">
        <div class="flex items-center gap-space-md min-w-0">
          ${classLogoSvg(cls.logo, 52)}
          <div class="min-w-0">
            <h2 class="font-headline-2 text-headline-2 text-text-primary truncate">${escapeHtml(cls.name)}</h2>
            <p class="font-body-regular text-[14px] text-text-secondary">${n} av ${cls.max_students || 30} platser används</p>
          </div>
        </div>
        <button type="button" data-edit-class="${cls.id}" class="${btnGhost} self-start sm:self-auto"><span class="material-symbols-outlined text-[18px]">tune</span>Inställningar</button>
      </div>
      ${full ? `<div class="flex items-start gap-2 rounded-2xl bg-[#FEF3C7] px-space-md py-3 mb-space-md"><span class="material-symbols-outlined text-[20px] text-[#B45309]">info</span><p class="font-body-regular text-[14px] text-[#92400E]">Klassen är full. Nya elever kan inte gå med förrän du höjer antalet under <strong>Inställningar</strong>.</p></div>` : ''}`;
    const codeCard = `
      <div class="bg-primary-container rounded-3xl p-space-lg md:p-space-xl text-on-primary flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div>
          <p class="font-label-md text-label-md text-primary-fixed">Klasskod för ${escapeHtml(cls.name)}</p>
          <p class="font-display-xl text-[40px] leading-tight tracking-widest mt-1 select-all" data-code>${escapeHtml(cls.join_code)}</p>
          <p class="font-body-regular text-[14px] text-primary-fixed mt-1 max-w-md">Eleverna skapar ett elevkonto, går till <strong class="text-on-primary">Översikt</strong> och skriver in koden under "Gå med i din klass".</p>
        </div>
        <button type="button" data-copy-code="${escapeHtml(cls.join_code)}" class="shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-surface-card hover:bg-primary-tint text-primary-deep font-label-md text-label-md transition-all shadow-sm"><span class="material-symbols-outlined text-[18px]">content_copy</span>Kopiera koden</button>
      </div>`;
    const lessonRows = lessons.map((l, j) => {
      const done = students.filter(s => s.status[j] === 'completed').length;
      const started = students.filter(s => s.status[j] === 'in_progress').length;
      const pct = n ? Math.round(done / n * 100) : 0;
      return `
        <div class="bg-surface-card rounded-2xl p-space-md md:px-space-lg shadow-sm flex flex-col sm:flex-row sm:items-center gap-space-sm sm:gap-space-md">
          <div class="sm:w-2/5 min-w-0"><p class="font-caption-micro text-caption-micro text-text-tertiary">Lektion ${j + 1}</p><p class="font-label-md text-[14px] text-text-primary truncate">${escapeHtml(l.title)}</p></div>
          <div class="flex-1 flex flex-col gap-1.5">
            <div class="flex justify-between font-caption-micro text-caption-micro text-text-secondary"><span>${done} av ${n} klara${started ? `, ${started} påbörjade` : ''}</span><span>${pct}%</span></div>
            <div class="h-2 bg-border-subtle rounded-full overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${pct}%"></div></div>
          </div>
        </div>`;
    }).join('');
    const dot = s => s === 'completed' ? 'bg-primary-container' : s === 'in_progress' ? 'bg-primary-container opacity-40' : 'bg-border-subtle';
    const rows = students.map(s => `
      <tr class="border-t border-border-subtle">
        <td class="py-3 pr-4"><div class="flex items-center gap-3">
          <div class="w-8 h-8 shrink-0 rounded-full bg-surface-subdued flex items-center justify-center font-label-md text-[12px] text-text-primary">${escapeHtml(initialsFromName(s.name))}</div>
          <button type="button" class="qr-open font-label-md text-[14px] whitespace-nowrap" data-quiz-student="${s.id}" aria-label="Visa quizresultat för ${escapeHtml(s.name)}">${escapeHtml(s.name)}</button></div></td>
        <td class="py-3 pr-4"><div class="flex items-center gap-1" title="${s.completed} av ${lessons.length} klara (ljusblå = påbörjad)">
          ${s.status.map(st => `<span class="w-4 h-1.5 rounded-full ${dot(st)}"></span>`).join('')}
          <span class="ml-2 font-caption-micro text-caption-micro text-text-secondary">${s.completed}/${lessons.length}</span></div></td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap" title="Andel rätt i snitt på första försöket">${s.quiz === null ? '–' : `${s.quiz} %`}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${lastActive(s.lastActiveDays)}</td>
        <td class="py-3 pr-4 font-body-regular text-[14px] text-text-secondary whitespace-nowrap">${shortDate(s.joined)}</td>
        <td class="py-3 text-right"><button type="button" data-remove-student="${s.id}" data-student-name="${escapeHtml(s.name)}" aria-label="Ta bort ${escapeHtml(s.name)} ur klassen" title="Ta bort ur klassen" class="w-9 h-9 inline-flex items-center justify-center rounded-full text-text-tertiary hover:text-critical-danger hover:bg-[#FEF2F2] transition-colors"><span class="material-symbols-outlined text-[20px]">person_remove</span></button></td>
      </tr>`).join('');
    return `
      ${header}
      ${codeCard}
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-space-lg">
        ${stat('group', n, n === 1 ? 'elev' : 'elever', 'har gått med i klassen')}
        ${stat('bolt', `${activeWeek}/${n}`, 'Aktiva', 'senaste 7 dagarna')}
        ${stat('donut_large', `${avg}%`, 'Snittprogress', 'av paketets lektioner')}
        ${stat('task_alt', allDone, 'Klara med allt', `alla ${lessons.length} lektioner`)}
      </div>
      ${catchUpSection(lessons, students)}
      <div class="mt-12">
        <h2 class="font-headline-2 text-headline-2 text-text-primary mb-space-md">Lektioner</h2>
        <div class="flex flex-col gap-3">${lessonRows || '<p class="font-body-regular text-[14px] text-text-tertiary">Paketet har inga elevlektioner än.</p>'}</div>
      </div>
      <div class="mt-12">
        <h2 class="font-headline-2 text-headline-2 text-text-primary ${n ? 'mb-1' : 'mb-space-md'}">Elever</h2>
        ${n ? `
        <p class="font-body-regular text-[14px] text-text-secondary mb-space-md">Klicka på ett namn för att se quizresultaten</p>
        <div class="bg-surface-card rounded-2xl shadow-sm px-space-lg py-2 overflow-x-auto">
          <table class="w-full text-left">
            <thead><tr class="font-caption-micro text-caption-micro text-text-tertiary uppercase tracking-wide">
              <th class="py-3 pr-4 font-semibold">Elev</th><th class="py-3 pr-4 font-semibold">Lektioner</th><th class="py-3 pr-4 font-semibold">Quiz, 1:a försöket</th><th class="py-3 pr-4 font-semibold">Senast aktiv</th><th class="py-3 pr-4 font-semibold">Gick med</th><th class="py-3 relative"><span class="sr-only">Ta bort</span></th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>` : `
        <div class="bg-surface-card rounded-2xl shadow-sm p-space-xl text-center">
          <span class="material-symbols-outlined text-[36px] text-text-tertiary">person_add</span>
          <p class="font-label-md text-label-md text-text-primary mt-2">Inga elever än</p>
          <p class="font-body-regular text-[14px] text-text-secondary mt-1">Dela klasskoden <strong class="text-text-primary">${escapeHtml(cls.join_code)}</strong> med eleverna. De dyker upp här när de har gått med.</p>
        </div>`}
      </div>`;
  }

  function render() {
    const data = state.loaded;
    if (state.demo) {
      root.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-subdued rounded-2xl px-space-lg py-space-md mb-space-xl">
          <p class="font-body-regular text-[14px] text-text-secondary"><strong class="text-text-primary">Exempelvy</strong> – så här ser lärarvyn ut med en full klass.</p>
          <button type="button" data-exit-demo class="${btnGhost}"><span class="material-symbols-outlined text-[18px]">arrow_back</span>Tillbaka till mina klasser</button>
        </div>
        <div data-demo-root></div>`;
      root.querySelector('[data-exit-demo]').addEventListener('click', () => { state.demo = false; render(); });
      renderTeacherDemo(ctx, root.querySelector('[data-demo-root]'));
      window.scrollTo({ top: 0 });
      return;
    }
    const cls = data.classes.find(c => c.id === state.classId) || data.classes[0] || null;
    if (cls) state.classId = cls.id;
    const schoolLine = data.school ? `${escapeHtml(data.school.name)}${data.school.city ? `, ${escapeHtml(data.school.city)}` : ''}` : '';

    let body;
    if (!data.hasSchool) {
      body = `
        <div class="bg-surface-card rounded-3xl shadow-sm p-space-xl flex items-start gap-space-md">
          <span class="material-symbols-outlined text-[28px] text-primary-container">domain</span>
          <div>
            <h2 class="font-headline-3 text-headline-3 text-text-primary">Ditt konto är inte kopplat till en skola än</h2>
            <p class="font-body-regular text-body-regular text-text-secondary mt-1">UngEkonom kopplar ditt konto till din skola. Därefter kan du skapa klasser här och få en klasskod till eleverna. Under tiden kan du ladda ner lektionen och titta på exemplet.</p>
          </div>
        </div>`;
    } else if (!data.classes.length) {
      body = `
        <div class="bg-surface-card rounded-3xl shadow-sm p-space-lg md:p-space-xl">
          <div class="flex items-start gap-space-md mb-space-md">
            <div class="w-11 h-11 shrink-0 rounded-xl bg-primary-tint text-primary-deep flex items-center justify-center"><span class="material-symbols-outlined text-[24px]">group_add</span></div>
            <div>
              <h2 class="font-headline-3 text-headline-3 text-text-primary">Skapa din första klass</h2>
              <p class="font-body-regular text-[14px] text-text-secondary mt-1">Välj namn, klasskod, hur många elever som får plats och en logga. Allt går att ändra senare.</p>
            </div>
          </div>
          <div class="max-w-xl">${classForm('first')}</div>
        </div>`;
    } else {
      const tabs = data.classes.map(c => `<button type="button" data-class-tab="${c.id}" class="inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-xl font-label-md text-label-md transition-colors ${c.id === cls.id ? 'bg-primary-container text-on-primary shadow-sm' : 'bg-surface-card text-text-secondary hover:text-text-primary border border-border-subtle'}">${classLogoSvg(c.logo, 24)}${escapeHtml(c.name)}</button>`).join('');
      body = `
        <div class="flex flex-wrap items-center gap-2 mb-space-md">
          ${tabs}
          <button type="button" data-toggle-create class="${btnGhost}"><span class="material-symbols-outlined text-[18px]">${state.creating ? 'close' : 'add'}</span>${state.creating ? 'Avbryt' : 'Ny klass'}</button>
        </div>
        ${state.creating ? `<div class="bg-surface-card rounded-3xl shadow-sm p-space-lg md:p-space-xl mb-space-xl max-w-xl"><h2 class="font-headline-3 text-headline-3 text-text-primary mb-space-md">Ny klass</h2>${classForm('more')}</div>` : ''}
        ${classView(data, cls)}`;
    }

    root.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-lg">
        <div>
          <h1 class="font-display-xl text-display-xl text-text-primary tracking-tight">Hej, ${firstName}</h1>
          <p class="font-body-medium text-body-medium text-text-secondary mt-1">${escapeHtml(greetingLine('larare'))}</p>
          ${schoolLine ? `<p class="font-body-regular text-body-regular text-text-secondary mt-1">${schoolLine}</p>` : ''}
        </div>
        <button type="button" data-show-demo class="${btnGhost} self-start md:self-auto"><span class="material-symbols-outlined text-[18px]">visibility</span>Visa exempel</button>
      </div>
      ${packageCardHtml(ctx)}
      ${body}`;

    bindTeacherFileDownload(root);
    root.querySelector('[data-show-demo]').addEventListener('click', () => { state.demo = true; render(); });
    root.querySelectorAll('[data-class-tab]').forEach(b => b.addEventListener('click', () => { state.classId = b.dataset.classTab; render(); }));
    root.querySelector('[data-toggle-create]')?.addEventListener('click', () => {
      state.creating = !state.creating;
      render();
      root.querySelector('[data-class-form] [name=classname]')?.focus();
    });
    root.querySelectorAll('[data-copy-code]').forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copyCode); toast('Klasskoden är kopierad'); }
      catch { toast(`Klasskoden: ${b.dataset.copyCode}`); }
    }));
    root.querySelectorAll('[data-class-form]').forEach(form => bindClassForm(form, async (created, name) => {
      state.creating = false;
      try { state.loaded = await load(); } catch { /* keep old data */ }
      state.classId = created?.id || state.classId;
      render();
      toast(`Klassen ${name} är skapad`);
    }));
    root.querySelectorAll('[data-edit-class]').forEach(b => b.addEventListener('click', () => {
      const cls = state.loaded.classes.find(c => c.id === b.dataset.editClass);
      if (cls) openClassSettings(cls);
    }));
    root.querySelector('[data-catch-up-more]')?.addEventListener('click', e => {
      const hidden = [...root.querySelectorAll('.cu-row[hidden]')];
      hidden.forEach(li => { li.hidden = false; });
      e.currentTarget.remove();
      hidden[0]?.querySelector('button').focus();
    });
    root.querySelectorAll('[data-quiz-student]').forEach(b => b.addEventListener('click', () => {
      const cls = state.loaded.classes.find(c => c.id === state.classId);
      if (cls) openQuizResults(cls, b.dataset.quizStudent, b);
    }));
    root.querySelectorAll('[data-remove-student]').forEach(b => b.addEventListener('click', () => {
      const cls = state.loaded.classes.find(c => c.id === state.classId);
      if (cls) confirmRemoveStudent(cls, b.dataset.removeStudent, b.dataset.studentName);
    }));
  }

  // Removing a student only ends their class membership; their own account and
  // progress stay. They can then join another class with a code.
  function confirmRemoveStudent(cls, userId, name) {
    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'remove-student-title');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
    overlay.innerHTML = `
      <div class="bg-surface-card rounded-2xl shadow-lg w-full p-space-lg md:p-space-xl" style="max-width:420px">
        <h2 class="font-headline-2 text-headline-2 text-text-primary" id="remove-student-title">Ta bort ${escapeHtml(name)}?</h2>
        <p class="font-body-regular text-body-regular text-text-secondary mt-2">${escapeHtml(name)} tas bort ur ${escapeHtml(cls.name)} och ser inte längre klassens lektioner. Elevens eget konto finns kvar. Byt gärna klasskod under <strong class="text-text-primary">Inställningar</strong> om koden har spridits.</p>
        <p data-remove-msg class="hidden mt-2 font-body-regular text-[14px] text-critical-danger" role="status"></p>
        <div class="flex flex-wrap justify-end gap-2 mt-space-lg">
          <button type="button" data-cancel class="${btnGhost}">Avbryt</button>
          <button type="button" data-ok class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-critical-danger hover:opacity-90 text-on-primary font-label-md text-label-md transition-opacity disabled:opacity-60"><span class="material-symbols-outlined text-[18px]">person_remove</span>Ta bort ur klassen</button>
        </div>
      </div>`;
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onEsc); };
    const onEsc = e => { if (e.key === 'Escape') close(); };
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('[data-cancel]').addEventListener('click', close);
    overlay.querySelector('[data-ok]').addEventListener('click', async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const { error } = await sb.rpc('remove_class_member', { p_class_id: cls.id, p_user_id: userId });
      if (error) {
        btn.disabled = false;
        const msg = overlay.querySelector('[data-remove-msg]');
        msg.textContent = error.code === 'P0001' ? error.message : 'Det gick inte att ta bort eleven just nu. Försök igen.';
        msg.classList.remove('hidden');
        return;
      }
      close();
      try { state.loaded = await load(); } catch { /* keep old data */ }
      render();
      toast(`${name} är borttagen ur klassen`);
    });
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-cancel]').focus();
  }

  try {
    state.loaded = await load();
  } catch (e) {
    root.innerHTML = `<p class="font-body-regular text-body-regular text-text-secondary">Kunde inte ladda dina klasser. Ladda om sidan för att försöka igen.</p>`;
    return;
  }
  render();
}

// ---------------------------------------------------------------------
// Planering (teachers): a month calendar, ready-made lesson plans (coming
// soon) and a way to book a guest lecture.
// ---------------------------------------------------------------------
const LESSON_PLANS = [
  { icon: 'account_balance_wallet', title: 'Budget & buffert', desc: 'Eleverna gör en egen månadsbudget och räknar fram en rimlig buffert.', minutes: 60 },
  { icon: 'savings', title: 'Sparande', desc: 'Sparkonto, fonder och vanor – hur man kommer igång med att spara.', minutes: 45 },
  { icon: 'credit_card', title: 'Lån & krediter', desc: 'Effektiv ränta, avbetalningar och vad ett sms-lån egentligen kostar.', minutes: 60 },
  { icon: 'auto_graph', title: 'Ränta på ränta', desc: 'Räkneövningar som visar hur tid och ränta växer tillsammans.', minutes: 45 },
  { icon: 'pie_chart', title: 'Fonder & aktier', desc: 'Risk, spridning och avgifter – grunderna innan första investeringen.', minutes: 60 },
  { icon: 'receipt_long', title: 'Lönebesked & skatt', desc: 'Läs ett lönebesked och förstå vart skatten tar vägen.', minutes: 45 },
];

function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
}

function initPlanningPage() {
  const root = document.getElementById('planning-root');
  const today = new Date();
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthName = d => d.toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' });
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const plans = LESSON_PLANS.map(p => `
    <div class="plan-card group relative bg-surface-card rounded-2xl p-space-lg shadow-sm flex flex-col gap-space-sm overflow-hidden" tabindex="0" aria-label="${p.title} – kommer snart">
      <div class="w-11 h-11 rounded-xl bg-primary-tint text-primary-deep flex items-center justify-center"><span class="material-symbols-outlined text-[24px]">${p.icon}</span></div>
      <h3 class="font-headline-3 text-headline-3 text-text-primary mt-1">${p.title}</h3>
      <p class="font-body-regular text-[14px] leading-relaxed text-text-secondary">${p.desc}</p>
      <span class="mt-auto pt-2 inline-flex items-center gap-1 font-caption-micro text-caption-micro text-text-tertiary"><span class="material-symbols-outlined text-[15px]">schedule</span>${p.minutes} min, lektionsupplägg</span>
      <div class="absolute inset-0 bg-surface-card/85 backdrop-blur-[2px] flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity duration-300" aria-hidden="true">
        <span class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-text-primary text-on-primary font-label-md text-label-md shadow-sm"><span class="material-symbols-outlined text-[18px]">hourglass_top</span>Kommer snart…</span>
      </div>
    </div>`).join('');

  root.innerHTML = `
    <div class="mb-space-xl">
      <h1 class="font-display-xl text-display-xl text-text-primary tracking-tight">Planering</h1>
      <p class="font-body-regular text-body-regular text-text-secondary mt-1">Planera terminen, hitta färdiga lektionsupplägg och boka en gästföreläsning.</p>
    </div>
    <div class="bg-surface-card rounded-3xl shadow-sm p-space-lg md:p-space-xl" id="calendar"></div>
    <div class="mt-12">
      <h2 class="font-headline-2 text-headline-2 text-text-primary">Färdiga lektioner</h2>
      <p class="font-body-regular text-body-regular text-text-secondary mt-1 mb-space-md">Kompletta upplägg med genomgång, övningar och quiz som du kan använda direkt i klassrummet.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${plans}</div>
    </div>
    <div class="mt-12 relative overflow-hidden bg-primary-container rounded-3xl px-space-xl py-10 md:px-12 flex flex-col md:flex-row md:items-center justify-between gap-space-lg">
      <div class="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 pointer-events-none"></div>
      <div class="relative">
        <h2 class="font-headline-1 text-headline-1 text-on-primary tracking-tight">Vill du testa med fler klasser?</h2>
        <p class="font-body-medium text-body-medium text-primary-fixed mt-1">Begär en demo så visar vi lektionspaketet och lärarvyn.</p>
      </div>
      <a href="demo.html" class="relative inline-flex items-center justify-center gap-1.5 shrink-0 bg-surface-card hover:bg-primary-tint text-primary-deep font-label-md text-label-md px-space-lg py-3 rounded-xl transition-all shadow-sm"><span class="material-symbols-outlined text-[18px]">co_present</span>Begär demo för lärare</a>
    </div>`;

  const cal = root.querySelector('#calendar');
  function renderCalendar() {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7)); // back to Monday
    const weeks = [];
    const cursor = new Date(start);
    do {
      const days = [];
      for (let i = 0; i < 7; i++) { days.push(new Date(cursor)); cursor.setDate(cursor.getDate() + 1); }
      weeks.push(days);
    } while (cursor.getMonth() === view.getMonth());

    const head = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];
    const cell = d => {
      const inMonth = d.getMonth() === view.getMonth();
      const isToday = sameDay(d, today);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      return `<div class="min-h-[64px] md:min-h-[88px] rounded-xl p-1.5 md:p-2 ${inMonth ? (weekend ? 'bg-bg-root' : 'bg-surface-card border border-border-subtle') : ''}">
        <span class="inline-flex items-center justify-center w-7 h-7 rounded-full font-label-md text-[13px] ${isToday ? 'bg-primary-container text-on-primary' : inMonth ? (weekend ? 'text-text-tertiary' : 'text-text-primary') : 'text-border-subtle'}">${d.getDate()}</span>
      </div>`;
    };
    const title = monthName(view);
    cal.innerHTML = `
      <div class="flex items-center justify-between gap-space-md mb-space-lg">
        <h2 class="font-headline-2 text-headline-2 text-text-primary">${title.charAt(0).toUpperCase() + title.slice(1)}</h2>
        <div class="flex items-center gap-2">
          <button type="button" data-cal="today" class="px-3 py-1.5 rounded-xl border border-border-subtle hover:bg-surface-subdued font-label-md text-[12px] text-text-secondary transition-colors">Idag</button>
          <button type="button" data-cal="-1" aria-label="Föregående månad" class="w-9 h-9 rounded-xl border border-border-subtle hover:bg-surface-subdued flex items-center justify-center text-text-secondary transition-colors"><span class="material-symbols-outlined text-[20px]">chevron_left</span></button>
          <button type="button" data-cal="1" aria-label="Nästa månad" class="w-9 h-9 rounded-xl border border-border-subtle hover:bg-surface-subdued flex items-center justify-center text-text-secondary transition-colors"><span class="material-symbols-outlined text-[20px]">chevron_right</span></button>
        </div>
      </div>
      <div class="grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] gap-1 md:gap-1.5">
        <div></div>${head.map(h => `<div class="text-center font-caption-micro text-caption-micro text-text-tertiary uppercase tracking-wide pb-1">${h}</div>`).join('')}
        ${weeks.map(w => `<div class="flex items-start justify-center pt-2.5 font-caption-micro text-[11px] text-text-tertiary">v${isoWeek(w[0])}</div>${w.map(cell).join('')}`).join('')}
      </div>`;
    cal.querySelectorAll('[data-cal]').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.cal;
      view = v === 'today' ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(view.getFullYear(), view.getMonth() + Number(v), 1);
      renderCalendar();
    }));
  }
  renderCalendar();
}


// ---------------------------------------------------------------------
// Verktyg (verktyg.html): mall för vardagsbudget. Siffrorna sparas bara i
// elevens webbläsare (localStorage), inget skickas till oss.
// ---------------------------------------------------------------------
const BUDGET_TEMPLATE = {
  in: ['Studiebidrag eller CSN', 'Lön från extrajobb', 'Övrigt'],
  out: ['Mat och snacks', 'Transport', 'Mobil och abonnemang', 'Kläder', 'Nöje och fritid', 'Sparande', 'Övrigt'],
};
function initToolsPage(ctx) {
  const root = document.getElementById('tools-root');
  const key = `ue-budget-${ctx.user.id}`;
  const fresh = () => ({ in: BUDGET_TEMPLATE.in.map(n => ({ n, v: 0 })), out: BUDGET_TEMPLATE.out.map(n => ({ n, v: 0 })) });
  let state;
  try { state = JSON.parse(localStorage.getItem(key)) || fresh(); } catch (e) { state = fresh(); }
  if (!Array.isArray(state.in) || !Array.isArray(state.out)) state = fresh();
  const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) { /* privat läge */ } };
  const kr = n => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n)).toLocaleString('sv-SE')} kr`;
  const parse = v => { const n = Number(String(v).replace(/[\s  ]/g, '').replace(',', '.').replace('−', '-')); return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0; };
  const icon = n => `<span class="material-symbols-outlined" aria-hidden="true">${n}</span>`;

  const rowsHtml = side => state[side].map((r, i) => `
      <div class="b-row">
        <label class="sr-only" for="b-${side}-n-${i}">Namn på raden</label>
        <input class="b-name" id="b-${side}-n-${i}" data-side="${side}" data-i="${i}" data-f="n" value="${escapeHtml(r.n)}" maxlength="40"/>
        <div class="b-amount">
          <label class="sr-only" for="b-${side}-v-${i}">Belopp för ${escapeHtml(r.n)}</label>
          <input id="b-${side}-v-${i}" data-side="${side}" data-i="${i}" data-f="v" inputmode="numeric" value="${r.v ? r.v.toLocaleString('sv-SE') : ''}" placeholder="0"/>
          <span>kr</span>
        </div>
        <button type="button" class="b-del" data-del="${side}" data-i="${i}" aria-label="Ta bort ${escapeHtml(r.n)}">${icon('close')}</button>
      </div>`).join('');

  function render() {
    root.innerHTML = `
      <div class="d-wrap">
        <header class="d-hero"><div>
          <h1>Verktyg</h1>
          <p class="d-lead">Praktiska verktyg som hjälper dig att planera dina pengar</p>
        </div></header>
        <section class="d-card b-card" id="vardagsbudget" aria-labelledby="b-title">
          <div class="d-card-head">
            <div class="d-board-title">
              <span class="d-tile d-tile-amber">${icon('account_balance_wallet')}</span>
              <div><h2 id="b-title">Vardagsbudget</h2><p class="d-lead">Fyll i dina inkomster och utgifter för en vanlig månad och se vad du har kvar</p></div>
            </div>
          </div>
          <div class="b-grid">
            <div class="b-col">
              <h3>Inkomster</h3>
              <div data-rows="in">${rowsHtml('in')}</div>
              <button type="button" class="b-add" data-add="in">${icon('add')}Lägg till inkomst</button>
              <h3 class="b-h-out">Utgifter</h3>
              <div data-rows="out">${rowsHtml('out')}</div>
              <button type="button" class="b-add" data-add="out">${icon('add')}Lägg till utgift</button>
            </div>
            <aside class="b-sum" aria-live="polite">
              <h3>Din månad</h3>
              <dl>
                <div><dt>Inkomster</dt><dd data-sum="in"></dd></div>
                <div><dt>Utgifter</dt><dd data-sum="out"></dd></div>
              </dl>
              <div class="b-left"><span>Kvar varje månad</span><strong data-sum="left"></strong></div>
              <div class="b-meter" aria-hidden="true"><i data-meter></i></div>
              <p class="b-note" data-note></p>
              <button type="button" class="b-reset" data-reset>${icon('restart_alt')}Börja om</button>
              <p class="b-privacy">${icon('lock')}Budgeten sparas bara i den här webbläsaren</p>
            </aside>
          </div>
        </section>
      </div>`;
    bind();
    totals();
  }
  function totals() {
    const tin = state.in.reduce((s, r) => s + r.v, 0), tout = state.out.reduce((s, r) => s + r.v, 0), left = tin - tout;
    root.querySelector('[data-sum="in"]').textContent = kr(tin);
    root.querySelector('[data-sum="out"]').textContent = kr(tout);
    const l = root.querySelector('[data-sum="left"]');
    l.textContent = kr(left);
    l.className = left < 0 ? 'is-neg' : left > 0 ? 'is-pos' : '';
    const pct = tin ? Math.min(100, Math.round(tout / tin * 100)) : (tout ? 100 : 0);
    const m = root.querySelector('[data-meter]');
    m.style.width = pct + '%';
    m.className = left < 0 ? 'is-neg' : '';
    root.querySelector('[data-note]').textContent = !tin && !tout ? 'Börja med det du får in varje månad'
      : left < 0 ? 'Utgifterna är större än inkomsterna. Se om någon utgift kan bli mindre'
      : `Utgifterna tar ${pct} % av inkomsterna`;
  }
  function bind() {
    root.querySelectorAll('input[data-side]').forEach(inp => {
      inp.addEventListener('input', () => {
        const r = state[inp.dataset.side][Number(inp.dataset.i)];
        if (inp.dataset.f === 'n') r.n = inp.value.slice(0, 40);
        else r.v = parse(inp.value);
        save(); totals();
      });
      if (inp.dataset.f === 'v') inp.addEventListener('blur', () => { const v = state[inp.dataset.side][Number(inp.dataset.i)].v; inp.value = v ? v.toLocaleString('sv-SE') : ''; });
    });
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { state[b.dataset.del].splice(Number(b.dataset.i), 1); save(); render(); }));
    root.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => {
      const side = b.dataset.add;
      state[side].push({ n: side === 'in' ? 'Ny inkomst' : 'Ny utgift', v: 0 });
      save(); render();
      const last = root.querySelector(`[data-rows="${side}"] .b-row:last-child .b-name`);
      if (last) { last.focus(); last.select(); }
    }));
    root.querySelector('[data-reset]').addEventListener('click', () => { if (confirm('Vill du tömma budgeten och börja om?')) { state = fresh(); save(); render(); } });
  }
  render();
  if (location.hash === '#vardagsbudget') document.getElementById('vardagsbudget')?.scrollIntoView();
}

document.addEventListener('DOMContentLoaded', async () => {
  const isTeacherPage = !!document.querySelector('#teacher-root, #planning-root');
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    location.href = isTeacherPage ? 'larare-konto.html' : 'auth.html';
    return;
  }
  const user = session.user;
  APP_ROLE = roleOf(user);
  // Admin accounts only work in the admin panel, never as a student or teacher
  if (APP_ROLE === 'admin') { await sb.auth.signOut({ scope: 'local' }); location.replace(isTeacherPage ? 'larare-konto.html' : 'auth.html'); return; }
  APP_HOME = isTeacherSide(APP_ROLE) ? 'larare.html' : 'oversikt.html';
  // Each role has its own dashboard; send people to theirs
  if (APP_ROLE === 'teacher' && document.getElementById('dashboard-root')) { location.replace('larare.html'); return; }
  if (APP_ROLE === 'student' && isTeacherPage) { location.replace('oversikt.html'); return; }
  if (APP_ROLE === 'student' && !STUDENT_COURSES_PAGE && document.getElementById('courses-root')) { location.replace('oversikt.html'); return; }
  // Unapproved teachers only see the waiting screen on larare.html
  if ((APP_ROLE === 'pending' || APP_ROLE === 'rejected') && !document.getElementById('teacher-root')) { location.replace('larare.html'); return; }
  renderAppChrome(APP_ROLE);
  if (APP_ROLE === 'pending' || APP_ROLE === 'rejected') {
    const name = user.user_metadata?.display_name || user.email?.split('@')[0] || 'Lärare';
    renderAccountMenu(user, { display_name: name }, APP_ROLE);
    const avatar = document.getElementById('hdr-avatar');
    if (avatar) avatar.textContent = initialsFromName(name);
    renderTeacherPending(APP_ROLE, user);
    return;
  }

  const [{ data: profile }, { data: lessons }, { data: progress }, { data: memberships }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user.id).single(),
    sb.from('lessons').select('id, category, order_index, title, description, estimated_minutes, xp_reward, difficulty, package_id').order('order_index'),
    sb.from('user_lesson_progress').select('lesson_id, status, current_step, quiz_score, updated_at, completed_at').eq('user_id', user.id),
    APP_ROLE === 'student'
      ? sb.from('class_members').select('class_id, joined_at, classes(id, name, package_id, logo, schools(name))').eq('user_id', user.id)
      : Promise.resolve({ data: [] }),
  ]);
  const classes = (memberships || []).filter(m => m.classes).map(m => ({
    id: m.classes.id, name: m.classes.name, package_id: m.classes.package_id, logo: m.classes.logo,
    school: m.classes.schools?.name || '', joined_at: m.joined_at,
  }));
  CLASS_PACKAGES = new Set(classes.map(c => c.package_id).filter(Boolean));

  const safeProfile = profile || { display_name: user.email?.split('@')[0] || 'Medlem', xp: 0, streak_days: 0, best_streak_days: 0, daily_goal_minutes: 15, minutes_today: 0, last_active_date: null, created_at: new Date().toISOString() };
  renderSidebarChrome(safeProfile);
  renderPrototypeChrome(user);
  renderAccountMenu(user, safeProfile, APP_ROLE);

  const allLessons = lessons || [];
  const ctx = {
    user, role: APP_ROLE, profile: safeProfile, progress: progress || [], classes,
    lessons: allLessons.filter(l => !l.package_id), // the regular course lessons
    packageLessons: allLessons.filter(l => l.package_id),
  };

  if (document.getElementById('dashboard-root')) renderDashboard(ctx);
  else if (document.getElementById('lesson-root')) initLessonPage(ctx);
  else if (document.getElementById('courses-root')) initCoursesPage(ctx);
  else if (document.getElementById('journey-root')) initJourneyPage(ctx);
  else if (document.getElementById('profile-root')) initProfilePage(ctx);
  else if (document.getElementById('articles-root')) initArticlesPage();
  else if (document.getElementById('article-root')) initArticleReaderPage(ctx);
  else if (document.getElementById('teacher-root')) initTeacherPage(ctx);
  else if (document.getElementById('planning-root')) initPlanningPage(ctx);
  else if (document.getElementById('tools-root')) initToolsPage(ctx);
});
