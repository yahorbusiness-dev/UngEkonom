# UngEkonom – ungekonom-sajten

Statisk sajt på GitHub Pages (grenen `main`) med Supabase som backend.
Sidorna i roten är de riktiga sidorna. Deras namn är också adresserna på sajten,
så de byter inte namn: Supabase och mejllänkar pekar på dem.

## Karta

### Publika sidor (för alla besökare)

| Fil | Sida |
|---|---|
| `index.html` | Startsidan (UngEkonom-landningen sedan dec 2026: partikelhero, räkneexempel, plattformen för elever och lärare, partnerkort, CTA). Genereras med `python3 _tools/landing-build.py`; stil, skript och lektionsfiler i `stitch-assets/landing/` |
| `var-vision.html` | Om oss |
| `for-elever.html` | För elever |
| `for-larare.html` | För lärare |
| `for-gymnasieskolor.html` | För skolor |
| `samarbete.html` | Bli samarbetspartner |
| `engagera-dig.html` | Engagera dig, med intresseanmälan (sparas i Supabase, syns i adminpanelen) |
| `fragor-och-svar.html` | Frågor och svar |
| `kontakt.html` | Kontakt |
| `demo.html` | Begär demo: formulär för lärare (namn, skola, kontaktuppgifter) |
| `demo-gymnasiet.html` | Demo för gymnasiet: skolor bokar en demo för sina lärare (sparas i Supabase, syns i adminpanelen) |
| `integritetspolicy.html` | Integritetspolicy |

### Inloggning

| Fil | Sida |
|---|---|
| `auth.html` | Elevinloggning och skapa elevkonto |
| `larare-konto.html` | Lärarinloggning och skapa lärarkonto |
| `nytt-losenord.html` | Välj nytt lösenord (från återställningsmejlet) |

### Elevens app (kräver inloggning)

| Fil | Sida |
|---|---|
| `oversikt.html` | Elevens översikt: siffror, nästa lektion, lektionspaketet (5 platser + budgetmallen), topplistan i klassen, verktyg och ämnen (`stitch-assets/dash.css`) |
| `verktyg.html` | Verktyg för elever: mall för vardagsbudget (sparas bara i webbläsaren) |
| `kurser.html` | Kurser och lektioner (lärare ser dem som Lektioner) |
| `lektion.html` | En lektion med steg och quiz |

### Lärarens app (kräver lärarkonto)

| Fil | Sida |
|---|---|
| `larare.html` | Klassöversikt: klasser, klasskod, elever och framsteg |
| `planering.html` | Planering |

### Admin

| Fil | Sida |
|---|---|
| `_admin/` | Adminpanelen (`index.html` och `admin.js`), öppnas från en Claude-session |
| `admin.html` | Tillfällig publik ingång till adminpanelen under testerna |

### Kod och filer som delas

| Mapp | Innehåll |
|---|---|
| `stitch-assets/` | Gemensam kod och stil: `app.js` (elev- och lärarapp), `tailwind.css`, typsnitt, bilder, video och `vendor/` (supabase-js) |
| `supabase/functions/` | Edge Functions: `admin` och `teacher-file` |
| `supabase/migrations/` | Databasens tabeller, regler och funktioner |

### Utkast och arkiv (inte en del av sajten som används)

| Fil | Vad det är |
|---|---|
| `utkast/plattform-v1/` | Den gamla plattformen före MVP: `start.html`, artiklar, events, verktyg, min resa, profil med mera. Även i git-taggen `plattform-v1` |
| `utkast/startsida-v2.html` | Ny startsida under arbete: intro med UE-märket i silver över ett interaktivt prickfält (Obsidian), sedan hero med dator som öppnas när man scrollar, elev- och lärarspår, omdömen och avslutande CTA. Skärmbilderna ligger i `stitch-assets/img/v2/` |
| `utkast/startsida-utkast.html` | Tidigare utkast till startsidan |
| `utkast/gammal-startsida.html` | Den allra första startsidan |
| `utkast/logo-koncept.html` | Tre interaktiva koncept för den nya UE-logotypen (Obsidian, Ember, Tillväxt) med nedladdningsbara SVG:er |
| `utkast/startsida-arkiv-2026-12.html` | Startsidan som den var före bytet i dec 2026 (appbilden i heron, ämnen, artiklar) |
| `utkast/kopia-nr3-start-point.html` | Kopia nr 3 – start point: startsidan som den var med appbilden och maskoten till höger i heron |
| `utkast/landing/` | Tre landningssidor för validering: `ember.html`, `obsidian.html`, `ungekonom.html`. Samma innehåll (interaktiv hero, räkneexempel, plattformen för elever och lärare, partnerkort, CTA, sidfot), olika tema (UngEkonom har Embers partikelanimation i UngEkonoms färger). Byggs med `_tools/landing-build.py` (samma mall som startsidan). Delad stil och logik i `stitch-assets/landing/landing.css` och `landing.js`. Partnernamnen är platshållare. `stitch-assets/landing/filer/` har demolektionen ”Första steg till att ta smarta ekonomiska beslut” (PowerPoint, Word-lärarhandledning, omslagsbild) som lärarvyn visar (nedladdning kräver lärarinloggning) |

Mer om hur allt hänger ihop finns i `CLAUDE.md`.
