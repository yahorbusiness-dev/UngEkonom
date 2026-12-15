# Bygger alla publika undersidor i startsidans design (var-vision, samarbete, fragor-och-svar, kontakt, for-elever,
# for-larare, for-gymnasieskolor, engagera-dig, integritetspolicy, demo, demo-gymnasiet).
# Sidhuvud och sidfot kopieras från index.html, och integritetspolicyns text ligger i policy.json.
# Kör från repots rot: python3 _tools/gen-pages.py
# Ändra undersidorna HÄR och kör skriptet, inte direkt i HTML-filerna: annars skrivs ändringen över nästa gång.
import os
import re
idx = open('index.html').read()
hdr = idx[idx.index('<header class="hdr">'):idx.index('</header>') + 9]
hdr = re.sub(r'href="mailto:hej@ungekonom\.se\?subject=Demo[^"]*"', 'href="demo.html"', hdr)
foot = idx[idx.index('<footer class="foot">'):idx.index('</footer>') + 9]
hdr = hdr.replace('href="#top" aria-label="UngEkonom, till toppen"', 'href="index.html" aria-label="UngEkonom, till startsidan"')
for a in ['caset', 'plattformen', 'partners']:
    hdr = hdr.replace(f'href="#{a}"', f'href="index.html#{a}"')
foot = foot.replace('<a class="brand" href="#top">', '<a class="brand" href="index.html" aria-label="UngEkonom, till startsidan">')
NL = '\n        '
DEMO = 'demo.html'
DEMO_OLD = 'mailto:hej@ungekonom.se?subject=Demo%20av%20UngEkonom%20f%C3%B6r%20l%C3%A4rare&amp;body=Hej!%20Jag%20vill%20g%C3%A4rna%20se%20en%20demo%20av%20UngEkonom.%0A%0ANamn%3A%20%0ASkola%3A%20%0AKlass%20och%20%C3%A4mne%3A%20'

def page(file, title, desc, main):
    f = foot.replace(f'<li><a href="{file}">', f'<li><a href="{file}" aria-current="page">')
    main = re.sub(r'\n?[ \t]*<p class="eyebrow"[^>]*>.*?</p>', '', main)  # inga etiketter ovanför rubriker (användarens beslut)
    html = f'''<!DOCTYPE html>
<html lang="sv" class="no-js">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>{title}</title>
<meta name="description" content="{desc}"/>
<link rel="icon" href="stitch-assets/app-icon.svg" type="image/svg+xml"/>
<link rel="stylesheet" href="stitch-assets/fonts.css"/>
<link rel="stylesheet" href="stitch-assets/landing/landing.css?v=41"/>
<link rel="stylesheet" href="stitch-assets/landing/pages.css?v=19"/>
<script src="stitch-assets/vendor/lenis.min.js"></script>
<script defer src="stitch-assets/landing/pages.js?v=10"></script>
</head>
<body data-theme="ungekonom">
<div class="progress" aria-hidden="true"></div>

{hdr}

<main id="top">
{main.strip()}
</main>

{f}
</body>
</html>
'''
    open(file, 'w').write(html)

def cta(eyebrow, title, lead, actions):
    l = f'      <p class="lead">{lead}</p>\n' if lead else ''
    return f'''  <section class="wrap" aria-labelledby="cta-title">
    <div class="cta" data-reveal>
      <canvas aria-hidden="true"></canvas>
      <p class="eyebrow"><span class="dot"></span>{eyebrow}</p>
      <h2 class="h2 split" id="cta-title">{title}</h2>
{l}      <div class="hero-actions">
        {actions}
      </div>
    </div>
  </section>'''

back = '<a class="crumb" href="index.html"><span class="icon" aria-hidden="true">arrow_back</span>Till startsidan</a>'

# ---------------- Vår vision ----------------
tl = [
  ('December 2025', 'lightbulb', 'Idén föds', 'Idén om UngEkonom tar form för första gången.', ''),
  ('April 2026', 'construction', 'Vi börjar bygga plattformen', 'Utvecklingen av plattformen tar fart.', ''),
  ('Augusti 2026', 'palette', 'UngEkonom får sin identitet', 'Idéerna formas till ett namn, ett utseende och ett tydligt uppdrag.', ''),
  ('Oktober 2026', 'school', 'Första pilotskolan', 'Vi startar samarbetet med vår första pilotskola.', ''),
  ('19 november 2026', 'workspace_premium', 'Vinst på Business Gala', 'UngEkonom kommer på plats 1 på Business Gala och tar hem priset på 10 000 kr.', 'win'),
  ('Härnäst', 'trending_up', 'Fler skolor, fler lektioner', 'Nästa kapitel skriver vi tillsammans, med fler skolor, fler unga ekonomer och fler event runt om i Sverige.', 'next'),
]
tl_html = '\n'.join(f'''        <li class="{c}"><span class="node"><span class="icon" aria-hidden="true">{ic}</span></span><div class="tl-card"><span class="when">{w}</span><h3>{h}</h3><p>{p}</p></div></li>''' for w, ic, h, p, c in tl)
page('var-vision.html', 'Vår vision – UngEkonom',
 'UngEkonom startades för att ge gymnasieelever ett tydligt ställe att lära sig privatekonomi. Läs om vår resa från idé till första pilotskolan.', f'''
  <section class="page-hero" aria-labelledby="page-title">
    <svg class="hero-mark" viewBox="170 280 690 460" aria-hidden="true"><defs><linearGradient id="hm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DBE1FF"/><stop offset=".6" stop-color="#EFF6FF"/><stop offset="1" stop-color="#ECFDF5"/></linearGradient></defs><path d="M187,297H320V545A62,64 0 0 0 444,545V462A158,165 0 0 1 602,297H838L773,408H622A67,67 0 0 0 555,475V545A184,176 0 0 1 187,545Z"/><path d="M458,720A207,207 0 0 0 578,545V523A65,65 0 0 1 643,458H815L752,560H632A25,25 0 0 0 632,610H837L772,720Z"/></svg>
    <div class="wrap">
      <div class="sec-head">
        {back}
        <p class="eyebrow" data-reveal><span class="dot"></span>Vår vision</p>
        <h1 class="h1 split" id="page-title">UngEkonom startades utifrån ett samhällsproblem</h1>
        <p class="lead" data-reveal>Vi ville bygga det vi själva hade önskat fanns när vi var yngre: ett enkelt ställe att lära sig privatekonomi och sparande. Vi lyssnar på vad unga frågar efter och förbättrar lektionerna hela tiden, så att fler känner sig trygga med sina pengar</p>
      </div>
      <div class="stats" data-stagger>
        <div><b data-count="13">13</b><span>aktiva elever</span></div>
        <div><b data-count="1">1</b><span>gymnasieskola i pilot</span></div>
        <div><b>Plats 1</b><span>på Business Gala 2026</span></div>
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="resa-title">
    <div class="wrap">
      <div class="sec-head center">
        <p class="eyebrow" data-reveal><span class="dot"></span>Vår resa</p>
        <h2 class="h2 split" id="resa-title">Vår resa hittills</h2>
        <p class="lead" data-reveal>Från en idé i december 2025 till första pilotskolan och vinsten på Business Gala hösten 2026</p>
      </div>
      <ol class="timeline" data-stagger>
{tl_html}
      </ol>
    </div>
  </section>

{cta('Var med', 'Nästa kapitel skriver vi tillsammans', 'Vill du vara med och bygga UngEkonom, eller har du en idé om hur fler unga kan lära sig om pengar? Hör av dig',
 '<a class="btn btn-primary" href="engagera-dig.html"><span class="icon" aria-hidden="true">volunteer_activism</span>Engagera dig<span class="icon" aria-hidden="true">arrow_forward</span></a>' + NL + '<a class="btn btn-ghost" href="kontakt.html"><span class="icon" aria-hidden="true">mail</span>Kontakta oss</a>')}
''')

# ---------------- Samarbete ----------------
page('samarbete.html', 'Samarbete – UngEkonom',
 'Samarbeta med UngEkonom och ge fler unga verktygen att förstå sin ekonomi. Partnerskap, expertis och räckvidd, alltid med utbildningen först.', f'''
  <section class="page-hero" aria-labelledby="page-title">
    <svg class="hero-mark" viewBox="170 280 690 460" aria-hidden="true"><defs><linearGradient id="hm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DBE1FF"/><stop offset=".6" stop-color="#EFF6FF"/><stop offset="1" stop-color="#ECFDF5"/></linearGradient></defs><path d="M187,297H320V545A62,64 0 0 0 444,545V462A158,165 0 0 1 602,297H838L773,408H622A67,67 0 0 0 555,475V545A184,176 0 0 1 187,545Z"/><path d="M458,720A207,207 0 0 0 578,545V523A65,65 0 0 1 643,458H815L752,560H632A25,25 0 0 0 632,610H837L772,720Z"/></svg>
    <div class="wrap">
      <div class="sec-head">
        {back}
        <p class="eyebrow" data-reveal><span class="dot"></span>Samarbete</p>
        <h1 class="h1 split" id="page-title">Bygg framtidens ekonomiska trygghet tillsammans med oss</h1>
        <p class="lead" data-reveal>Vi söker företag, organisationer och myndigheter som vill ge fler unga verktygen att förstå och ta kontroll över sin ekonomi</p>
        <div class="hero-actions" data-reveal>
          <a class="btn btn-primary" href="kontakt.html">Diskutera ett samarbete<span class="icon" aria-hidden="true">arrow_forward</span></a>
          <a class="btn btn-ghost" href="#bidra">Så kan ni bidra</a>
        </div>
        <ul class="checks" data-reveal>
          <li><span class="icon" aria-hidden="true">check_circle</span>Elever kan engagera sig och bygga erfarenhet inför arbetslivet</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Fler gästföreläsningar i klassrummet</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Vi når ut till fler skolor</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Fler lär sig privatekonomi och undviker skuldsättning</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Utbildning kommer alltid först</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="section tight" id="bidra" aria-labelledby="bidra-title">
    <div class="wrap">
      <div class="sec-head">
        <p class="eyebrow" data-reveal><span class="dot"></span>Möjligheter</p>
        <h2 class="h2 split" id="bidra-title">Så kan ni bidra</h2>
      </div>
      <div class="cards" data-stagger>
        <article class="card"><span class="ic"><span class="icon" aria-hidden="true">handshake</span></span><h3>Partnerskap och sponsring</h3><p>Stå bakom UngEkonom och hjälp nästa generation mot ett ekonomiskt starkare Sverige.</p></article>
        <article class="card"><span class="ic green"><span class="icon" aria-hidden="true">school</span></span><h3>Innehåll och expertis</h3><p>Bidra med sakkunskap till lektioner och artiklar, granskade och faktakollade tillsammans med oss.</p></article>
        <article class="card"><span class="ic amber"><span class="icon" aria-hidden="true">groups</span></span><h3>Distribution och räckvidd</h3><p>Hjälp oss nå fler gymnasieskolor och unga sparare genom era kanaler och nätverk.</p></article>
      </div>
    </div>
  </section>

  <section class="section tight alt" aria-labelledby="med-title">
    <div class="wrap">
      <div class="sec-head center">
        <p class="eyebrow" data-reveal><span class="dot"></span>Partners</p>
        <h2 class="h2 split" id="med-title">Vi vill samarbeta med</h2>
        <p class="lead" data-reveal>Aktörer som delar vår tro på att ekonomisk kunskap är en rättighet, inte ett privilegium</p>
      </div>
      <div class="chips" data-stagger style="justify-content:center">
        <span class="chip"><span class="icon" aria-hidden="true">account_balance</span>Banker</span>
        <span class="chip"><span class="icon" aria-hidden="true">smartphone</span>Fintechbolag</span>
        <span class="chip"><span class="icon" aria-hidden="true">gavel</span>Myndigheter</span>
        <span class="chip"><span class="icon" aria-hidden="true">diversity_3</span>Ideella organisationer</span>
        <span class="chip"><span class="icon" aria-hidden="true">business_center</span>Företag</span>
        <span class="chip"><span class="icon" aria-hidden="true">school</span>Gymnasieskolor</span>
      </div>
    </div>
  </section>

  <section class="section tight" id="radgivargrupp" aria-labelledby="rad-title">
    <div class="wrap">
      <div class="sec-head">
        <h2 class="h2 split" id="rad-title">Teamet bakom UngEkonom</h2>
        <p class="lead" data-reveal>Grundaren och rådgivargruppen som hjälper oss att ta både praktiska och strategiska beslut</p>
      </div>
      <div class="advisor" id="yahor">
        <figure class="advisor-card" data-reveal><img src="stitch-assets/radgivare/yahor-melchanka.jpg?v=2" alt="Yahor Melchanka, grundare av UngEkonom" width="900" height="891" loading="lazy" decoding="async"/></figure>
        <div class="advisor-text" data-reveal>
          <div class="advisor-head">
            <div>
              <h3>Yahor Melchanka</h3>
              <p class="advisor-role">Grundare</p>
            </div>
            <a class="advisor-li" href="https://www.linkedin.com/in/yahor-melchanka-4a4160335" target="_blank" rel="noopener">LinkedIn<span class="icon" aria-hidden="true">north_east</span><span class="sr-only"> (öppnas i ny flik)</span></a>
          </div>
          <p>Yahor Melchanka grundade UngEkonom med en idé och en dröm om att påverka den svenska gymnasieutbildningen genom att integrera privatekonomin mer i undervisningen.</p>
        </div>
      </div>
      <div class="advisor advisor-2" id="morgan">
        <figure class="advisor-card" data-reveal><img src="stitch-assets/radgivare/morgan-lindstrom.jpg?v=3" alt="Morgan Lindström, rådgivare i UngEkonom" width="900" height="891" loading="lazy" decoding="async"/></figure>
        <div class="advisor-text" data-reveal>
          <div class="advisor-head">
            <div>
              <h3>Morgan Lindström</h3>
              <p class="advisor-role">Rådgivare</p>
            </div>
            <a class="advisor-li" href="https://www.linkedin.com/in/morgan-lindstr%C3%B6m/" target="_blank" rel="noopener">LinkedIn<span class="icon" aria-hidden="true">north_east</span><span class="sr-only"> (öppnas i ny flik)</span></a>
          </div>
          <img class="advisor-org" src="stitch-assets/partners/nya-ledarskapet.png?v=2" alt="Nya Ledarskapet" width="678" height="88" loading="lazy" decoding="async"/>
          <p>Morgan Lindström började engagera sig i UngEkonom i december 2026 som rådgivare och diskussionspartner. I UngEkonom bidrar Morgan med erfarenhet och perspektiv kring ledarskap, affärsutveckling och strategiska frågor i organisationens utveckling.</p>
          <p>Morgan arbetar idag med ledarutveckling på Nya Ledarskapet. Han har en lång bakgrund inom näringslivet, bland annat som VD, försäljningschef och i ledande nordiska befattningar inom försäljning och marknadsföring.</p>
        </div>
      </div>
      <div class="advisor advisor-3" id="oliver">
        <figure class="advisor-card" data-reveal><img src="stitch-assets/radgivare/oliver-lindh.jpg?v=2" alt="Oliver Lindh, rådgivare i UngEkonom" width="900" height="891" loading="lazy" decoding="async"/></figure>
        <div class="advisor-text" data-reveal>
          <div class="advisor-head">
            <div>
              <h3>Oliver Lindh</h3>
              <p class="advisor-role">Rådgivare</p>
            </div>
            <a class="advisor-li" href="https://www.linkedin.com/in/oliver-lindh-495106203/" target="_blank" rel="noopener">LinkedIn<span class="icon" aria-hidden="true">north_east</span><span class="sr-only"> (öppnas i ny flik)</span></a>
          </div>
          <p>Oliver Lindh började engagera sig i UngEkonom i november 2026 som rådgivare och diskussionspartner. I UngEkonom bidrar Oliver med perspektiv och råd kring både praktiska och strategiska frågor i organisationens utveckling.</p>
          <p>Oliver arbetar idag som privatrådgivare på Swedbank. Han har tidigare varit aktiv i flera olika organisationer och har även grundat en ideell förening.</p>
          <p>Oliver har en kandidatexamen i ekonomi från Södertörns högskola.</p>
        </div>
      </div>
      <div class="advisor advisor-2" id="ian">
        <figure class="advisor-card" data-reveal><img src="stitch-assets/radgivare/ian-machnev.jpg?v=1" alt="Ian Machnev, Junior B2B Representative i UngEkonom" width="900" height="891" loading="lazy" decoding="async"/></figure>
        <div class="advisor-text" data-reveal>
          <div class="advisor-head">
            <div>
              <h3>Ian Machnev</h3>
              <p class="advisor-role">Junior B2B Representative</p>
            </div>
          </div>
          <p>Ian Machnev började engagera sig i UngEkonom som Junior B2B Representative, där han bidrar till organisationens försäljningsarbete och affärsutveckling. I UngEkonom arbetar Ian med att utveckla företagets B2B-försäljning, etablera nya kundkontakter och bygga långsiktiga relationer.</p>
          <p>Ian studerar idag till Account Manager på Stockholm School of Business.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="int-title">
    <div class="wrap split2">
      <div>
        <p class="eyebrow" data-reveal><span class="dot"></span>Integritet</p>
        <h2 class="h2 split" id="int-title">Utbildning kommer alltid först</h2>
        <p class="lead" data-reveal>Vi är noga med vår integritet. Det är därför unga, lärare och skolor litar på oss</p>
      </div>
      <div class="panel-box" data-reveal>
        <span class="icon big" aria-hidden="true">verified_user</span>
        <h3>Det här lovar vi</h3>
        <ul class="checks stack">
          <li style="color:#E2E8F0"><span class="icon" aria-hidden="true" style="color:#85F8C4">check_circle</span>Samarbeten påverkar aldrig innehållets objektivitet</li>
          <li style="color:#E2E8F0"><span class="icon" aria-hidden="true" style="color:#85F8C4">check_circle</span><span><b>Transparens</b>: ni ser hur samarbetet används och vad det leder till</span></li>
          <li style="color:#E2E8F0"><span class="icon" aria-hidden="true" style="color:#85F8C4">check_circle</span><span><b>Professionalism</b> i varje del av samarbetet</span></li>
          <li style="color:#E2E8F0"><span class="icon" aria-hidden="true" style="color:#85F8C4">check_circle</span><span><b>Mätbar effekt</b> som vi följer upp tillsammans</span></li>
        </ul>
      </div>
    </div>
  </section>

{cta('Kom igång', 'Låt oss skapa värde tillsammans', '',
 '<a class="btn btn-primary" href="kontakt.html"><span class="icon" aria-hidden="true">handshake</span>Diskutera ett samarbete<span class="icon" aria-hidden="true">arrow_forward</span></a>' + NL + '<a class="btn btn-ghost" href="engagera-dig.html"><span class="icon" aria-hidden="true">volunteer_activism</span>Engagera dig som elev</a>')}
''')

# ---------------- Frågor och svar ----------------
faqs = [
 ('vem', 'Vem kan använda UngEkonom?', '<p>Plattformen är gjord för gymnasieelever, men innehållet passar alla som vill lära sig grunderna i privatekonomi och sparande.</p><p>Lärare får en egen lärarvy med ett färdigt lektionspaket, en klasskod och elevernas framsteg. Läs mer på sidan <a href="for-larare.html">För lärare</a>.</p>'),
 ('forkunskaper', 'Behöver jag några förkunskaper?', '<p>Nej. Lektionerna börjar från grunden och bygger stegvis vidare på dina kunskaper. Med hjälp av quiz kan du testa vad du har lärt dig innan du går vidare till nästa avsnitt.</p>'),
 ('konto', 'Hur skapar jag ett konto?', '<p>Klicka på <a href="auth.html?mode=register">Skapa konto som elev</a> högst upp på sidan, ange din e-postadress och välj ett lösenord. Sedan är du igång på mindre än 1 minut.</p>'),
 ('skola', 'Kan min skola samarbeta med UngEkonom?', '<p>Ja. Plattformen ingår, med lektionspaketet för eleverna och lärarvyn där lärarna följer klassen. <a href="kontakt.html">Ta kontakt med oss</a> så berättar vi mer, eller <a href="demo-gymnasiet.html">boka en demo för gymnasiet</a> direkt.</p>'),
 ('kontakt', 'Vad gör jag om jag inte hittar svaret?', '<p>Kontakta oss gärna, så hjälper vi dig. Besök vår <a href="kontakt.html">kontaktsida</a> för att se alla sätt att komma i kontakt med oss.</p>'),
]
faq_html = '\n'.join(f'''        <details id="fraga-{i}"><summary><h3>{q}</h3><span class="pm" aria-hidden="true"><span class="icon">add</span></span></summary><div class="ans"><div>{a}</div></div></details>''' for i, q, a in faqs)
page('fragor-och-svar.html', 'Frågor och svar – UngEkonom',
 'Vanliga frågor om UngEkonom: vem det är för, hur du skapar ett konto och hur skolor kan samarbeta med oss.', f'''
  <section class="page-hero center" aria-labelledby="page-title">
    <div class="wrap">
      <div class="sec-head">
        {back}
        <p class="eyebrow" data-reveal><span class="dot"></span>Frågor och svar</p>
        <h1 class="h1 split" id="page-title">Vanliga frågor om UngEkonom</h1>
        <p class="lead" data-reveal>Hittar du inte svaret du letar efter? Hör av dig till oss, vi svarar gärna</p>
      </div>
    </div>
  </section>

  <section class="section tight" style="padding-top:8px" aria-label="Frågor">
    <div class="wrap">
      <div class="faq" data-stagger>
{faq_html}
      </div>
    </div>
  </section>

{cta('Fler frågor', 'Vi svarar gärna', 'Mejla oss om du undrar något mer. Lärare kan också boka en demo av lärarvyn',
 '<a class="btn btn-primary" href="kontakt.html"><span class="icon" aria-hidden="true">mail</span>Kontakta oss<span class="icon" aria-hidden="true">arrow_forward</span></a>' + NL + '<a class="btn btn-ghost" href="' + DEMO + '"><span class="icon" aria-hidden="true">co_present</span>Begär demo för lärare</a>')}
''')

# ---------------- Kontakt ----------------
M = 'mailto:hej@ungekonom.se'
page('kontakt.html', 'Kontakt – UngEkonom',
 'Kontakta UngEkonom på hej@ungekonom.se. Boka en demo, diskutera ett samarbete, engagera dig eller ställ en fråga.', f'''
  <section class="page-hero center" aria-labelledby="page-title">
    <div class="wrap">
      <div class="sec-head">
        {back}
        <p class="eyebrow" data-reveal><span class="dot"></span>Kontakt</p>
        <h1 class="h1 split" id="page-title">Hör av dig till oss</h1>
        <p class="lead" data-reveal>Har du en fråga, vill boka en demo, engagera dig eller bara säga hej? Mejla oss, vi svarar så snart vi kan</p>
      </div>
      <div class="mailcard" data-reveal>
        <span class="ic"><span class="icon" aria-hidden="true">mail</span></span>
        <div class="addr"><small>E-post</small><a href="{M}">hej@ungekonom.se</a></div>
        <div class="acts">
          <a class="btn btn-primary" href="{M}">Skicka mejl<span class="icon" aria-hidden="true">arrow_forward</span></a>
          <button type="button" class="btn btn-ghost copy" data-copy="hej@ungekonom.se"><span class="icon" aria-hidden="true">content_copy</span><span data-copy-label>Kopiera adress</span></button>
        </div>
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="vad-title">
    <div class="wrap">
      <div class="sec-head center">
        <p class="eyebrow" data-reveal><span class="dot"></span>Vad gäller det?</p>
        <h2 class="h2 split" id="vad-title">Så når du oss snabbast</h2>
      </div>
      <div class="cards two" data-stagger>
        <article class="card"><span class="ic"><span class="icon" aria-hidden="true">co_present</span></span><h3>Boka en demo</h3><p>Lärare och gymnasieskolor kan boka en demo av lektionspaketet. Efter demon kan ni också boka en föreläsning för eleverna.</p>
          <div class="actions"><a class="tlink" href="demo-gymnasiet.html">Demo för gymnasiet<span class="icon" aria-hidden="true">arrow_forward</span></a><a class="tlink muted" href="demo.html">Demo för lärare</a></div></article>
        <article class="card"><span class="ic green"><span class="icon" aria-hidden="true">handshake</span></span><h3>Samarbete</h3><p>Företag, organisation eller myndighet? Berätta kort om er och vad ni vill åstadkomma.</p>
          <div class="actions"><a class="tlink" href="{M}?subject=Samarbete">Mejla om samarbete<span class="icon" aria-hidden="true">arrow_forward</span></a><a class="tlink muted" href="samarbete.html">Läs om samarbeten</a></div></article>
        <article class="card"><span class="ic amber"><span class="icon" aria-hidden="true">volunteer_activism</span></span><h3>Engagera dig</h3><p>Vill du vara med och bygga UngEkonom? Fyll i intresseanmälan så hör vi av oss.</p>
          <div class="actions"><a class="tlink" href="engagera-dig.html">Till intresseanmälan<span class="icon" aria-hidden="true">arrow_forward</span></a></div></article>
        <article class="card"><span class="ic"><span class="icon" aria-hidden="true">help</span></span><h3>Övriga frågor</h3><p>Kolla gärna Frågor och svar först, annars är du alltid välkommen att mejla.</p>
          <div class="actions"><a class="tlink" href="{M}?subject=Fr%C3%A5ga%20till%20UngEkonom">Mejla en fråga<span class="icon" aria-hidden="true">arrow_forward</span></a><a class="tlink muted" href="fragor-och-svar.html">Frågor och svar</a></div></article>
      </div>
    </div>
  </section>

{cta('Kom igång', 'Läs, repetera och använd kunskaperna', 'Med våra interaktiva lektioner kan du använda det du lär dig i verkligheten',
 '<a class="btn btn-primary" href="auth.html?mode=register"><span class="icon" aria-hidden="true">school</span>Skapa konto<span class="icon" aria-hidden="true">arrow_forward</span></a>' + NL + '<a class="btn btn-ghost" href="auth.html"><span class="icon" aria-hidden="true">login</span>Logga in</a>')}
''')
print('ok')

# =================== Fler sidor ===================
import json
REG = 'auth.html?mode=register'
def ic_card(icon, title, text, tone=''):
    return f'<article class="card"><span class="ic {tone}"><span class="icon" aria-hidden="true">{icon}</span></span><h3>{title}</h3><p>{text}</p></article>'
def chip(icon, t):
    return f'<span class="chip"><span class="icon" aria-hidden="true">{icon}</span>{t}</span>'
def steps(items):
    return '\n'.join(f'        <li><span class="n">{i+1}</span><h3>{h}</h3><p>{p}</p></li>' for i, (h, p) in enumerate(items))
def checks(items, extra=''):
    return '<ul class="checks" data-reveal' + extra + '>' + ''.join(f'<li><span class="icon" aria-hidden="true">check_circle</span>{t}</li>' for t in items) + '</ul>'
def hero(eyebrow, h1, lead, actions='', after='', center=False, mark=True):
    m = '''    <svg class="hero-mark" viewBox="170 280 690 460" aria-hidden="true"><defs><linearGradient id="hm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DBE1FF"/><stop offset=".6" stop-color="#EFF6FF"/><stop offset="1" stop-color="#ECFDF5"/></linearGradient></defs><path d="M187,297H320V545A62,64 0 0 0 444,545V462A158,165 0 0 1 602,297H838L773,408H622A67,67 0 0 0 555,475V545A184,176 0 0 1 187,545Z"/><path d="M458,720A207,207 0 0 0 578,545V523A65,65 0 0 1 643,458H815L752,560H632A25,25 0 0 0 632,610H837L772,720Z"/></svg>
''' if mark and not center else ''
    acts = f'\n        <div class="hero-actions" data-reveal>\n          {actions}\n        </div>' if actions else ''
    return f'''  <section class="page-hero{' center' if center else ''}" aria-labelledby="page-title">
{m}    <div class="wrap">
      <div class="sec-head">
        {back}
        <p class="eyebrow" data-reveal><span class="dot"></span>{eyebrow}</p>
        <h1 class="h1 split" id="page-title">{h1}</h1>
        <p class="lead" data-reveal>{lead}</p>{acts}
        {after}
      </div>
    </div>
  </section>'''
def head(eyebrow, h2, lead='', center=False, hid=''):
    l = f'\n        <p class="lead" data-reveal>{lead}</p>' if lead else ''
    return f'''      <div class="sec-head{' center' if center else ''}">
        <p class="eyebrow" data-reveal><span class="dot"></span>{eyebrow}</p>
        <h2 class="h2 split"{f' id="{hid}"' if hid else ''}>{h2}</h2>{l}
      </div>'''
def btn(href, label, icon='', kind='primary', arrow=True):
    i = f'<span class="icon" aria-hidden="true">{icon}</span>' if icon else ''
    a = '<span class="icon" aria-hidden="true">arrow_forward</span>' if arrow else ''
    return f'<a class="btn btn-{kind}" href="{href}">{i}{label}{a}</a>'

# ---------------- För elever ----------------
topics = [
 ('trending_up', 'Aktier', 'Från noll till ditt första aktieköp: vad en aktie är och vad som driver kursen.', '1 lektion öppen', REG, 'Starta spåret'),
 ('pie_chart', 'Fonder och indexfonder', 'Låga avgifter, riskspridning och skillnaden mellan aktiv och passiv förvaltning.', '1 lektion öppen', REG, 'Starta spåret'),
 ('account_balance_wallet', 'Privatekonomi och budget', 'CSN, en studentbudget med 50/30/20 och en buffert för det oväntade.', '1 lektion öppen', REG, 'Starta spåret'),
 ('query_stats', 'Värdering och analys', 'P/E-tal, fritt kassaflöde och hur du avgör om en aktie är billig eller dyr.', '1 lektion öppen', REG, 'Starta spåret'),
 ('percent', 'Ränta på ränta', 'Räkna själv på hur små summor som sparas tidigt växer över tid.', 'Interaktiv lektion', 'index.html#ranta-pa-ranta', 'Prova kalkylatorn'),
]
tones = ['', 'green', 'amber', '', 'green']
topic_html = '\n'.join(f'''        <article class="card"><span class="ic {tones[i]}"><span class="icon" aria-hidden="true">{ic}</span></span><span class="card-role">{tag}</span><h3>{h}</h3><p>{p}</p><div class="actions"><a class="tlink" href="{href}">{lbl}<span class="icon" aria-hidden="true">arrow_forward</span></a></div></article>''' for i, (ic, h, p, tag, href, lbl) in enumerate(topics))
page('for-elever.html', 'För elever – UngEkonom',
 'Korta lektioner i privatekonomi som ger dig kunskap och självförtroende att ta smarta ekonomiska beslut i vuxenlivet.', f'''
{hero('För elever', 'Ekonomi som faktiskt fastnar', 'Ingen lär dig att deklarera, jämföra sparkonton eller läsa ditt första lönebesked i skolan. Inte än i alla fall. Tills dess finns UngEkonom: korta lektioner du hinner med på bussen hem',
  btn(REG, 'Skapa konto', 'school') + NL + '  ' + btn('#amnen', 'Se vad du lär dig', '', 'ghost', False),
  checks(['3–5 minuter per lektion', 'Ett quiz efter varje lektion']))}

  <section class="section tight" aria-labelledby="bygg-title">
    <div class="wrap">
{head('Så funkar det', 'Byggt för dig som har fullt upp', 'Du behöver inte avsätta en hel kväll. En lektion tar några minuter, och du fortsätter där du slutade', hid='bygg-title')}
      <div class="cards" data-stagger>
        {ic_card('schedule', 'Korta lektioner', 'Varje lektion handlar om en sak i taget. Inga långa föreläsningar.')}
        {ic_card('bolt', 'XP och streak', 'Varje avklarad lektion ger XP och håller din streak vid liv. Quizet visar att du faktiskt har förstått.', 'amber')}
        {ic_card('route', 'I din egen takt', 'Börja med grunderna, eller hoppa direkt till aktier och värdering om du redan kan det enklare.', 'green')}
      </div>
    </div>
  </section>

  <section class="section tight alt" id="amnen" aria-labelledby="amnen-title">
    <div class="wrap">
{head('Ämnen', 'Det här lär du dig', '5 ämnen som tar dig från noll till att förstå hur pengar fungerar. Den första lektionen i varje ämne är öppen nu', hid='amnen-title')}
      <div class="cards" data-stagger>
{topic_html}
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="steg-title">
    <div class="wrap">
{head('Kom igång', '3 steg till din första lektion', 'Från konto till första avklarade lektion på ungefär 5 minuter', hid='steg-title')}
      <ol class="steps" data-stagger>
{steps([('Skapa ett konto', 'Det tar under 1 minut.'), ('Välj ett ämne', 'Börja där du är nyfiken. Du kan byta när du vill.'), ('Klara första lektionen', 'Läs, gör quizet och samla dina första XP.')])}
      </ol>
    </div>
  </section>

{cta('Redo att börja?', 'Ta din första lektion idag', 'Skapa ett konto och kom igång direkt. Vill du att hela klassen ska vara med? Tipsa din lärare om UngEkonom för lärare',
 btn(REG, 'Skapa konto som elev', 'school') + NL + btn('for-larare.html', 'UngEkonom för lärare', 'co_present', 'ghost', False))}
''')

# ---------------- För lärare ----------------
TREG = 'larare-konto.html?mode=register'
page('for-larare.html', 'För lärare – UngEkonom',
 'Ett färdigt lektionspaket, en klasskod och hela klassens framsteg i en lärarvy.', f'''
{hero('För lärare', 'Gör privatekonomi till en del av din undervisning', 'Ett färdigt lektionspaket och en egen lärarvy som kompletterar din undervisning. Byggt tillsammans med lärare, för klassrummet',
  btn(TREG, 'Skapa lärarkonto', 'co_present') + NL + '  ' + btn(DEMO, 'Begär demo', 'calendar_month', 'ghost', False),
  checks(['Klart att använda', 'Anpassat efter klassen']))}

  <section class="section tight" id="erbjudande" aria-labelledby="erb-title">
    <div class="wrap">
{head('Erbjudande', 'Komplettera, inte ersätta', hid='erb-title')}
      <div class="cards two" data-stagger>
        {ic_card('menu_book', 'Färdigt lektionspaket', 'Lektionspaketet innehåller 1 lektionsupplägg och 5 korta onlinelektioner för eleverna.')}
        {ic_card('monitoring', 'Lärarvyn', 'Skapa en klass, dela klasskoden och följ vilka elever som har klarat lektionerna och vem som kan behöva extra stöd.', 'green')}
      </div>
    </div>
  </section>

  <section class="section tight alt" aria-labelledby="vy-title">
    <div class="wrap split2">
      <div>
        <p class="eyebrow" data-reveal><span class="dot"></span>Lärarvyn</p>
        <h2 class="h2 split" id="vy-title">Följ klassen på ett ställe</h2>
        <p class="lead" data-reveal>Se hur många som har klarat varje lektion och vilka elever som kan behöva lite extra stöd. Eleverna går med med en klasskod, och lektionspaketet dyker upp på deras översikt</p>
        <ul class="checks stack" data-reveal>
          <li><span class="icon" aria-hidden="true">check_circle</span>Klasskod och antal platser som du väljer själv</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Status per elev och lektion</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Lektionspaketet att ladda ner som PDF</li>
        </ul>
        <div class="hero-actions" data-reveal>
          {btn(TREG, 'Skapa lärarkonto', 'co_present')}
          <a class="btn btn-ghost" href="larare-konto.html">Logga in</a>
        </div>
        <p class="small" data-reveal style="margin-top:14px">Lärarkonton godkänns av UngEkonom innan du kan skapa en klass.</p>
      </div>
      <div class="shot" data-reveal>
        <div class="shot-bar" aria-hidden="true"><i></i><i></i><i></i><span>ungekonom.se/larare</span></div>
        <img src="stitch-assets/img/v2/app-larare.webp?v=3" width="2000" height="1250" loading="lazy" alt="Lärarvyn: elevlistan för en klass med hur många av fem lektioner varje elev har klarat (exempeldata)"/>
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="boka-title">
    <div class="wrap">
{head('Processen', 'Så kommer ni igång', hid='boka-title')}
      <ol class="steps" data-stagger>
{steps([('Begär en demo', 'Vi visar lektionspaketet och lärarvyn, och stämmer av vad klassen redan kan.'), ('Testa med klassen', 'Skapa en klass och dela klasskoden med eleverna.'), ('Följ framstegen', 'Se i lärarvyn vilka elever som har klarat lektionerna och vem som behöver stöd.')])}
      </ol>
    </div>
  </section>

{cta('Kom igång', 'Vill du testa med din klass?', 'Begär en demo så visar vi lektionspaketet och lärarvyn. Vill hela skolan vara med? Läs om UngEkonom för skolor',
 btn('demo.html', 'Begär demo', 'co_present') + NL + btn('for-gymnasieskolor.html', 'UngEkonom för skolor', 'school', 'ghost', False))}
''')

# ---------------- För skolor ----------------
page('for-gymnasieskolor.html', 'För skolor – UngEkonom',
 'För gymnasieskolor erbjuder vi ett lektionspaket, en demoversion av plattformen och ett upplägg för en lyckad integration.', f'''
{hero('UngEkonom i skolan', 'Gör privatekonomi levande i klassrummet', 'Vårt program för gymnasieskolor som gör undervisningen i privatekonomi mer varierad, relevant och engagerande för eleverna',
  btn('demo-gymnasiet.html', 'Boka demo för gymnasiet', 'co_present') + NL + '  ' + btn('#program', 'Se programmet', '', 'ghost', False),
  checks(['För gymnasieskolor', 'Komplement till undervisningen', 'Praktisk kunskap för livet']))}

  <section class="section tight" aria-labelledby="varf-title">
    <div class="wrap">
{head('Varför', 'Vad skolan får ut av det', hid='varf-title')}
      <div class="cards" data-stagger>
        {ic_card('shuffle', 'Varierad undervisning', 'Ett nytt ansikte och nya grepp som bryter av och engagerar eleverna.')}
        {ic_card('home', 'Nära elevernas vardag', 'Kunskap om pengar som eleverna kan använda både idag och i framtiden.', 'green')}
        {ic_card('schedule', 'Sparar tid för lärare', 'Färdigt innehåll som stärker undervisningen utan att ta tid från planeringen.', 'amber')}
      </div>
    </div>
  </section>

  <section class="section tight alt" id="program" aria-labelledby="prog-title">
    <div class="wrap">
{head('Programmet', 'Det här ingår', hid='prog-title')}
      <div class="cards two" data-stagger>
        <article class="card"><span class="ic"><span class="icon" aria-hidden="true">co_present</span></span><span class="card-role">Idag</span><h3>Föreläsningar</h3><p>Efter demon kan ni boka en föreläsning för eleverna, som komplement till den ordinarie undervisningen.</p>
          {checks(['Sparande, budget, lån och skulder', 'Ekonomiska beslut nära elevernas vardag', 'Anpassas efter klassens nivå'], ' style="flex-direction:column;gap:8px;margin-top:6px"').replace(' data-reveal', '')}
</article>
        <article class="card"><span class="ic green"><span class="icon" aria-hidden="true">devices</span></span><span class="card-role">Pilot</span><h3>Lektionspaket och lärarvy</h3><p>Interaktiva lektioner för eleverna och en lärarvy med klassens framsteg. Testas just nu i vår första pilotskola.</p>
          {checks(['Se elevernas resultat och utveckling', 'Ladda ner färdigt lektionsmaterial', 'Se vilka elever som behöver stöd'], ' style="flex-direction:column;gap:8px;margin-top:6px"').replace(' data-reveal', '')}
          <div class="actions"><a class="tlink" href="for-larare.html">Läs om lärarvyn<span class="icon" aria-hidden="true">arrow_forward</span></a><a class="tlink muted" href="demo-gymnasiet.html">Boka demo för gymnasiet</a></div></article>
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="lar-title">
    <div class="wrap">
{head('Innehåll', 'Det här lär sig eleverna', 'Enkelt att förstå och nära vardagen, från första lönen till första sparandet', hid='lar-title')}
      <div class="chips" data-stagger>
        {chip('account_balance_wallet', 'Budget')}{chip('savings', 'Sparande')}{chip('credit_card', 'Lån och skulder')}{chip('balance', 'Ekonomiska beslut')}{chip('auto_graph', 'Ränta på ränta')}{chip('pie_chart', 'Fonder och aktier')}
      </div>
    </div>
  </section>

{cta('Kom igång', 'Ge eleverna bättre ekonomiska förutsättningar', 'Boka en demo av lektionspaketet för skolans lärare. Efter demon kan ni också boka en föreläsning för eleverna. Är du lärare och vill börja med din egen klass? Skapa ett lärarkonto',
 btn('demo-gymnasiet.html', 'Boka demo för gymnasiet', 'co_present') + NL + btn('kontakt.html', 'Kontakta oss', 'mail', 'ghost', False))}
''')

def field(name, label, typ='text', req=True, auto='', ph='', hint='', extra=''):
    star = '' if req else ' <span class="opt">(valfritt)</span>'
    r = ' required' if req else ''
    a = f' autocomplete="{auto}"' if auto else ''
    p = f' placeholder="{ph}"' if ph else ''
    h = f'<small class="hint" id="{name}-hint">{hint}</small>' if hint else ''
    d = f' aria-describedby="{name}-hint {name}-err"' if hint else f' aria-describedby="{name}-err"'
    return f'''          <div class="field">
            <label for="{name}">{label}{star}</label>
            <input id="{name}" name="{name}" type="{typ}"{r}{a}{p}{d}{extra}/>
            {h}<small class="err" id="{name}-err" role="alert"></small>
          </div>'''

# ---------------- Engagera dig ----------------
FORM = 'https://forms.gle/PecENPRKvtCQTkHX7'
areas = [('account_balance', 'Ekonomi och finans'), ('campaign', 'Kommunikation och sociala medier'), ('insights', 'Marknadsföring'), ('handshake', 'Försäljning och partnerskap'), ('event', 'Event och projektledning'), ('code', 'Webb och utveckling'), ('palette', 'UX/UI och design'), ('photo_camera', 'Foto och video'), ('menu_book', 'Innehåll och utbildningsmaterial'), ('query_stats', 'Research och analys'), ('rocket_launch', 'Entreprenörskap och affärsutveckling'), ('sports_esports', 'Spelutveckling'), ('lightbulb', 'Annat, din egen idé')]
FORMBTN = '<a class="btn btn-primary" href="#anmalan"><span class="icon" aria-hidden="true">edit_note</span>Fyll i intresseanmälan<span class="icon" aria-hidden="true">arrow_downward</span></a>'
VOL_AREAS = [(i, 'Annat' if t.startswith('Annat') else t) for i, t in areas]
TIMES = ['Några timmar i månaden', '1–3 timmar i veckan', '3–5 timmar i veckan', '5+ timmar i veckan']
def optbox(typ, name, v, ic=''):
    i = f'<span class="icon" aria-hidden="true">{ic}</span>' if ic else ''
    return f'              <label class="opt-box"><input type="{typ}" name="{name}" value="{v}"/><span>{i}{v}</span></label>'
def qset(name, legend, opts, cls=''):
    return f'''          <fieldset class="qset" aria-describedby="{name}-err">
            <legend>{legend}</legend>
            <div class="opts{cls}">
{NL.join(opts)}
            </div>
            <small class="err" id="{name}-err" role="alert"></small>
          </fieldset>'''
def area(name, label, ph=''):
    p = f' placeholder="{ph}"' if ph else ''
    return f'''          <div class="field">
            <label for="{name}">{label} <span class="opt">(valfritt)</span></label>
            <textarea id="{name}" name="{name}" rows="3" maxlength="2000"{p}></textarea>
          </div>'''
VOL_FORM = f'''  <section class="section tight" id="anmalan" aria-labelledby="anm-title">
    <div class="wrap vol-wrap">
{head('Intresseanmälan', 'Berätta lite om dig', 'Det tar några minuter. Vi går igenom ditt svar och hör av oss om vi ser en möjlighet att matcha dina intressen och erfarenheter med något inom UngEkonom', True, 'anm-title')}
      <form class="demo-form vol-form" data-vol-form novalidate data-reveal>
        <div data-form-body>
{qset('areas', 'Vad skulle du helst vilja arbeta med? <span class="opt">Välj ett eller flera</span>', [optbox('checkbox', 'areas', t, i) for i, t in VOL_AREAS])}
{area('experience', 'Har du tidigare erfarenhet av något som kan vara relevant?', 'Till exempel skolprojekt, jobb, föreningar eller något du har byggt')}
{qset('time', 'Hur mycket tid skulle du ungefär vilja lägga på UngEkonom?', [optbox('radio', 'time', t) for t in TIMES], ' two')}
{qset('events', 'Skulle du vara intresserad av att delta i framtida events och aktiviteter?', [optbox('radio', 'events', t) for t in ['Ja', 'Nej', 'Kanske']], ' three')}
{area('message', 'Är det något annat du vill berätta för oss?')}
          <div class="row3">
{field('name', 'Vad heter du?', auto='name', ph='Förnamn Efternamn')}
{field('age', 'Hur gammal är du?', 'number', ph='17', extra=' inputmode="numeric" min="13" max="99"')}
          </div>
{field('email', 'E-post', 'email', auto='email', ph='namn@exempel.se')}
          <label class="consent"><input type="checkbox" name="consent" required aria-describedby="consent-err"/><span>Jag godkänner att UngEkonom sparar mina svar för att kunna kontakta mig om att engagera mig. Läs mer i vår <a href="integritetspolicy.html#engagera">integritetspolicy</a>.</span></label>
          <small class="err" id="consent-err" role="alert"></small>
          <p class="form-error" data-form-error role="alert" hidden></p>
          <button type="submit" class="btn btn-primary submit" data-submit><span class="icon" aria-hidden="true">send</span><span data-submit-label>Skicka anmälan</span></button>
        </div>
        <div class="demo-done" data-form-done hidden tabindex="-1">
          <span class="done-ic" aria-hidden="true"><svg viewBox="0 0 52 52"><circle class="dc" cx="26" cy="26" r="24"/><path class="dk" d="M15.5 27.5l7 7 14-15"/></svg></span>
          <h2 class="h3">Tack för att du vill engagera dig i UngEkonom</h2>
          <p>Vi går igenom ditt svar och återkommer till <b data-done-email></b> om vi ser en möjlighet att matcha dina intressen och erfarenheter med något inom UngEkonom.</p>
        </div>
      </form>
    </div>
  </section>'''
page('engagera-dig.html', 'Engagera dig – UngEkonom',
 'Engagera dig i UngEkonom: bygg erfarenhet, testa dina styrkor och hjälp fler ungdomar att få koll på sin ekonomi. Fyll i intresseanmälan.', f'''
{hero('Engagera dig', 'Engagera dig i UngEkonom', 'Är du ung och vill engagera dig i UngEkonom? Här kan du välja vad du vill vara med och göra',
  FORMBTN + NL + '  ' + btn('#omraden', 'Se vad du kan göra', '', 'ghost', False))}

  <section class="section tight" aria-labelledby="ut-title">
    <div class="wrap">
{head('Varför', 'Vad får du ut av det?', hid='ut-title')}
      <div class="cards" data-stagger>
        {ic_card('groups', 'Nätverk', 'Lär känna motiverade unga, grundarteamet, lärare och gäster från näringslivet på våra event.')}
        {ic_card('description', 'Ett starkare cv', 'Ta riktigt ansvar från start, erfarenhet som sticker ut när du söker jobb, praktik eller utbildning.', 'green')}
        {ic_card('trending_up', 'Personlig utveckling', 'Testa nya färdigheter, tala inför publik och led projekt i en stöttande miljö.', 'amber')}
      </div>
    </div>
  </section>

  <section class="section tight alt" id="omraden" aria-labelledby="omr-title">
    <div class="wrap">
{head('Områden', 'Hur kan jag engagera mig?', 'Välj ett eller flera områden som låter roligt. Du behöver inte vara expert, bara nyfiken', True, 'omr-title')}
      <div class="chips" data-stagger style="justify-content:center">
        {''.join(chip(i, t) for i, t in areas)}
      </div>
    </div>
  </section>

  <section class="section tight" aria-labelledby="fun-title">
    <div class="wrap">
{head('Processen', 'Så fungerar det', hid='fun-title')}
      <ol class="steps" data-stagger>
{steps([('Fyll i intresseanmälan', 'Berätta kort om dig själv och vad du vill göra.'), ('Vi bokar ett samtal', 'Vi lär känna dig och berättar mer om rollen.'), ('Kom igång', 'Du får introduktion, stöd och ditt första uppdrag.')])}
      </ol>
    </div>
  </section>

{VOL_FORM}

{cta('Företag', 'Representerar du ett företag?', 'Är du över 30 år, arbetar i näringslivet eller representerar ett företag? Bli samarbetspartner i stället',
 btn('samarbete.html', 'Bli samarbetspartner', 'handshake') + NL + btn('kontakt.html', 'Kontakta oss', 'mail', 'ghost', False))}
''')

# ---------------- Integritetspolicy ----------------
pol = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'policy.json')))
toc = '\n'.join(f'          <li><a href="#{sid}">{h}</a></li>' for sid, h, _ in pol['secs'])
secs = '\n'.join(f'''        <section id="{sid}" class="pol-sec" data-reveal><h2>{h}</h2>{body}</section>''' for sid, h, body in pol['secs'])
page('integritetspolicy.html', 'Integritetspolicy – UngEkonom',
 'Så hanterar UngEkonom dina personuppgifter: vad vi sparar, varför, vem som ser dem, hur länge och hur du raderar ditt konto.', f'''
{hero('Integritet', 'Integritetspolicy', 'Så här hanterar UngEkonom dina personuppgifter: vad vi sparar, varför, vem som ser dem och hur du får dem raderade', '', f'<p class="small" data-reveal style="margin-top:16px">{pol["upd"]}</p>', mark=False)}

  <section class="section tight" style="padding-top:8px" aria-label="Policyn">
    <div class="wrap pol">
      <nav class="pol-toc" aria-label="Innehåll i policyn">
        <p class="eyebrow"><span class="dot"></span>Innehåll</p>
        <ol>
{toc}
        </ol>
      </nav>
      <div class="pol-body">
{secs}
      </div>
    </div>
  </section>
''')
s2 = open('engagera-dig.html').read()
s2 = s2.replace('<script defer src="stitch-assets/landing/pages.js', '<script defer src="stitch-assets/vendor/supabase-js-2.45.4/supabase.min.js"></script>\n<script defer src="stitch-assets/landing/volunteer.js?v=2"></script>\n<script defer src="stitch-assets/landing/pages.js', 1)
open('engagera-dig.html', 'w').write(s2)
print('ok2')

# ---------------- Begär demo ----------------
page('demo.html', 'Begär demo – UngEkonom',
 'Begär en demo av UngEkonom för din klass. Fyll i namn, skola och kontaktuppgifter så visar vi lärarvyn och lektionspaketet.', f'''
  <section class="page-hero" aria-labelledby="page-title">
    <div class="wrap demo-grid">
      <div class="sec-head">
        {back}
        <p class="eyebrow" data-reveal><span class="dot"></span>För lärare</p>
        <h1 class="h1 split" id="page-title">Begär en demo</h1>
        <p class="lead" data-reveal>Berätta vem du är och vilken skola du arbetar på, så hör vi av oss och visar lärarvyn och lektionspaketet</p>
        <ul class="checks stack" data-reveal>
          <li><span class="icon" aria-hidden="true">check_circle</span>Vi går igenom lärarvyn och lektionspaketet</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Du får en klasskod att testa med direkt</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Vi svarar inom 24 timmar</li>
        </ul>
        <p class="small demo-alt" data-reveal><span class="icon" aria-hidden="true">domain</span>Kontaktar du oss för hela skolan? <a href="demo-gymnasiet.html">Boka demo för gymnasiet</a></p>
      </div>
      <form class="demo-form" data-demo-form novalidate data-reveal>
        <div data-form-body>
          <h2 class="h3">Dina uppgifter</h2>
          <div class="row2">
{field('name', 'Namn', auto='name', ph='Förnamn Efternamn')}
{field('school', 'Skola', auto='organization', ph='Skolans namn')}
          </div>
          <div class="row2">
{field('email', 'E-post', 'email', auto='email', ph='namn@skola.se')}
{field('phone', 'Telefon', 'tel', False, 'tel', '070-123 45 67')}
          </div>
{field('role', 'Ämne och årskurs', req=False, ph='Till exempel samhällskunskap, åk 2')}
          <div class="field">
            <label for="message">Meddelande <span class="opt">(valfritt)</span></label>
            <textarea id="message" name="message" rows="4" maxlength="2000" placeholder="När passar det dig, och vad vill du veta mer om?" aria-describedby="message-err"></textarea>
            <small class="err" id="message-err" role="alert"></small>
          </div>
          <label class="consent"><input type="checkbox" name="consent" required aria-describedby="consent-err"/><span>Jag godkänner att UngEkonom sparar uppgifterna för att kontakta mig om en demo. Läs mer i vår <a href="integritetspolicy.html#demo">integritetspolicy</a>.</span></label>
          <small class="err" id="consent-err" role="alert"></small>
          <p class="form-error" data-form-error role="alert" hidden></p>
          <button type="submit" class="btn btn-primary submit" data-submit><span class="icon" aria-hidden="true">send</span><span data-submit-label>Skicka förfrågan</span></button>
          <p class="small form-note">Vill du hellre mejla? Skriv till <a href="mailto:hej@ungekonom.se">hej@ungekonom.se</a>.</p>
        </div>
        <div class="demo-done" data-form-done hidden tabindex="-1">
          <span class="done-ic" aria-hidden="true"><svg viewBox="0 0 52 52"><circle class="dc" cx="26" cy="26" r="24"/><path class="dk" d="M15.5 27.5l7 7 14-15"/></svg></span>
          <h2 class="h3">Tack, vi har fått din förfrågan</h2>
          <p>Vi hör av oss till <b data-done-email></b> inom 24 timmar.</p>
          <div class="hero-actions"><a class="btn btn-ghost" href="for-larare.html">Läs mer för lärare</a><a class="btn btn-primary" href="larare-konto.html?mode=register"><span class="icon" aria-hidden="true">co_present</span>Skapa lärarkonto<span class="icon" aria-hidden="true">arrow_forward</span></a></div>
        </div>
      </form>
    </div>
  </section>
'''.replace('<script defer src="stitch-assets/landing/pages.js', '<script defer src="stitch-assets/landing/pages.js'))
# Supabase-skript bara på demosidan
s = open('demo.html').read()
s = s.replace('<script defer src="stitch-assets/landing/pages.js', '<script defer src="stitch-assets/vendor/supabase-js-2.45.4/supabase.min.js"></script>\n<script defer src="stitch-assets/landing/demo.js?v=2"></script>\n<script defer src="stitch-assets/landing/pages.js', 1)
open('demo.html', 'w').write(s)

# ---------------- Demo för gymnasiet ----------------
def radios(name, legend, opts, cls='', hint=''):
    h = f'<p class="small qhint">{hint}</p>' if hint else ''
    return f"""          <fieldset class="qset" aria-describedby="{name}-err">
            <legend>{legend}</legend>{h}
            <div class="opts{cls}">
{NL.join(f'              <label class="opt-box"><input type="radio" name="{name}" value="{v}"/><span>{v}</span></label>' for v in opts)}
            </div>
            <small class="err" id="{name}-err" role="alert"></small>
          </fieldset>"""
ROLES = ['Rektor', 'Biträdande rektor', 'Studie- och yrkesvägledare', 'Ämnesansvarig', 'Lärare', 'Annat']
page('demo-gymnasiet.html', 'Demo för gymnasiet – UngEkonom',
 'Boka en demo av UngEkonom för gymnasieskolans lärare. På plats i Stockholm, digitalt i resten av landet.', f"""
  <section class="page-hero" aria-labelledby="page-title">
    <div class="wrap demo-grid">
      <div class="sec-head">
        <a class="crumb" href="for-gymnasieskolor.html"><span class="icon" aria-hidden="true">arrow_back</span>UngEkonom för skolor</a>
        <p class="eyebrow" data-reveal><span class="dot"></span>För gymnasieskolor</p>
        <h1 class="h1 split" id="page-title">Boka demo för gymnasiet</h1>
        <p class="lead" data-reveal>Vi visar lektionspaketet och lärarvyn för skolans lärare, så att ni kan se hur UngEkonom passar i er undervisning. Vi bokar demon tillsammans och bestämmer en tid som passar er</p>
        <ul class="checks stack" data-reveal>
          <li><span class="icon" aria-hidden="true">check_circle</span>Genomgång av lärarvyn och lektionspaketet</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Så fungerar klasser och klasskoder</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Frågor och svar med lärarna</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>På plats i Stockholm, digitalt i resten av landet</li>
          <li><span class="icon" aria-hidden="true">check_circle</span>Efter demon kan ni boka en föreläsning för eleverna</li>
        </ul>
        <p class="small demo-alt" data-reveal><span class="icon" aria-hidden="true">person</span>Är du lärare och vill testa med din egen klass? <a href="demo.html">Begär demo för lärare</a></p>
      </div>
      <form class="demo-form" data-school-demo-form novalidate data-reveal>
        <div data-form-body>
          <h2 class="h3">Om dig och skolan</h2>
          <div class="row2">
{field('name', 'Ditt namn', auto='name', ph='Förnamn Efternamn')}
          <div class="field">
            <label for="role">Din roll</label>
            <select id="role" name="role" required aria-describedby="role-err"><option value="">Välj roll</option>{''.join(f'<option>{r}</option>' for r in ROLES)}</select>
            <small class="err" id="role-err" role="alert"></small>
          </div>
          </div>
          <div class="row2">
{field('school', 'Skola', auto='organization', ph='Skolans namn')}
{field('city', 'Ort eller kommun', req=False, auto='address-level2', ph='Till exempel Stockholm')}
          </div>
          <div class="row2">
{field('email', 'E-post', 'email', auto='email', ph='namn@skola.se')}
{field('phone', 'Telefon', 'tel', False, 'tel', '070-123 45 67')}
          </div>
{radios('teachers', 'Ungefär hur många lärare vill vara med?', ['1–3', '4–10', 'Fler än 10'], ' three')}
{radios('format', 'Hur vill ni ha demon?', ['Digitalt', 'På plats i Stockholm', 'Spelar ingen roll'], ' three', 'På plats erbjuder vi i Stockholm, i resten av landet kör vi digitalt.')}
{field('timing', 'När passar det?', req=False, ph='Till exempel vecka 5, eftermiddagar', extra=' maxlength="200"')}
          <div class="field">
            <label for="message">Meddelande <span class="opt">(valfritt)</span></label>
            <textarea id="message" name="message" rows="3" maxlength="2000" placeholder="Vilka ämnen och program gäller det, och vad vill ni veta mer om?"></textarea>
          </div>
          <label class="consent"><input type="checkbox" name="consent" required aria-describedby="consent-err"/><span>Jag godkänner att UngEkonom sparar uppgifterna för att kontakta mig om en demo. Läs mer i vår <a href="integritetspolicy.html#demo">integritetspolicy</a>.</span></label>
          <small class="err" id="consent-err" role="alert"></small>
          <p class="form-error" data-form-error role="alert" hidden></p>
          <button type="submit" class="btn btn-primary submit" data-submit><span class="icon" aria-hidden="true">send</span><span data-submit-label>Skicka förfrågan</span></button>
          <p class="small form-note">Vill du hellre mejla? Skriv till <a href="mailto:hej@ungekonom.se">hej@ungekonom.se</a>.</p>
        </div>
        <div class="demo-done" data-form-done hidden tabindex="-1">
          <span class="done-ic" aria-hidden="true"><svg viewBox="0 0 52 52"><circle class="dc" cx="26" cy="26" r="24"/><path class="dk" d="M15.5 27.5l7 7 14-15"/></svg></span>
          <h2 class="h3">Tack, vi har fått er förfrågan</h2>
          <p>Vi hör av oss till <b data-done-email></b> inom 24 timmar och föreslår en tid för demon.</p>
          <div class="hero-actions"><a class="btn btn-ghost" href="for-gymnasieskolor.html">Tillbaka till För skolor</a></div>
        </div>
      </form>
    </div>
  </section>
""")
s = open('demo-gymnasiet.html').read()
s = s.replace('<script defer src="stitch-assets/landing/pages.js', '<script defer src="stitch-assets/vendor/supabase-js-2.45.4/supabase.min.js"></script>\n<script defer src="stitch-assets/landing/school-demo.js?v=2"></script>\n<script defer src="stitch-assets/landing/pages.js', 1)
open('demo-gymnasiet.html', 'w').write(s)
print('ok3')
