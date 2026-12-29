-- Lektion 4 i klassens paket: Din första faktura (7 min, Lätt = 35 XP).
insert into public.lessons (id, category, order_index, title, description, estimated_minutes, difficulty, xp_reward, package_id, content)
values ('klass-faktura', 'klasspaket', 4, 'Din första faktura', 'Vad som står på en faktura, hur du betalar den i tid och vad du gör om något inte stämmer.', 7, 1, 35, 'test-lektion', $j${
 "steps": [
  {
   "label": "Steg 1 av 4 – Vad står på fakturan?",
   "title": "Vad står på fakturan?",
   "body": "<p>En faktura är en räkning. Du har köpt något eller använt en tjänst och ska betala senast ett visst datum.</p> <p>Leta alltid efter 4 saker:</p> <ul><li><strong>Avsändare:</strong> vem som vill ha betalt</li><li><strong>Belopp:</strong> hur mycket du ska betala</li><li><strong>Förfallodatum:</strong> dagen då pengarna senast ska ha kommit fram</li><li><strong>OCR-nummer:</strong> siffrorna som visar att betalningen gäller just din faktura</li></ul> <div class=\"modal-example\"><div class=\"modal-example-label\">Exempel: Alex första mobilfaktura</div><p>Avsändare: Mobilbolaget<br>Belopp: <strong>249 kr</strong><br>Förfallodatum: <strong>28 februari</strong><br>Bankgiro: 123-4567<br>OCR-nummer: 4471 2093 58</p></div>"
  },
  {
   "label": "Steg 2 av 4 – Så betalar du",
   "title": "Så betalar du",
   "body": "<p>Du betalar oftast i bankens app. Gör så här:</p> <ol><li>Välj att betala en räkning.</li><li>Skanna fakturan eller skriv in numret till bankgiro eller plusgiro.</li><li>Fyll i beloppet och OCR-numret.</li><li>Kontrollera mottagaren och välj datum.</li><li>Godkänn betalningen.</li></ol> <div class=\"modal-callout\">Skriv OCR-numret exakt som det står. Blir det fel kan företaget ha svårt att se att det är du som har betalat.</div> <details class=\"deep\"><summary>Fördjupning: e-faktura och autogiro</summary><p>Med e-faktura kommer räkningen direkt till banken och du godkänner den själv. Med autogiro dras pengarna automatiskt på förfallodagen. Då behöver du se till att det finns pengar på kontot.</p></details>"
  },
  {
   "label": "Steg 3 av 4 – Betala i tid",
   "title": "Betala i tid",
   "body": "<p>Pengarna ska ha kommit fram på förfallodatumet. Det kan ta en bankdag eller mer, så lägg in betalningen några dagar innan. Helger räknas inte som bankdagar.</p> <p>Du behöver inte vänta. Lägg in fakturan samma dag som du får den och välj ett datum längre fram. Då dras pengarna först den dagen.</p> <div class=\"modal-example\"><div class=\"modal-example-label\">Exempel: Alex planerar</div><p>Alex får lön den 25 februari och fakturan ska vara betald den 28 februari. Alex lägger in betalningen direkt och väljer den 26 februari.<br>Fakturan blir betald <strong>i tid</strong> och Alex slipper komma ihåg den.</p></div> <div class=\"modal-callout\">Missade du datumet? Betala så fort du kan. Kan du inte betala allt ska du kontakta företaget direkt och fråga om du kan få mer tid.</div> <details class=\"deep\"><summary>Fördjupning: vad kostar det att betala för sent?</summary><p>En påminnelse får kosta högst 60 kr och bara om ni kom överens om avgiften när du handlade. Ett inkassokrav får kosta högst 180 kr. Företaget kan också ta ut dröjsmålsränta.</p></details>"
  },
  {
   "label": "Steg 4 av 4 – När något inte stämmer",
   "title": "När något inte stämmer",
   "body": "<p>Betala inte en faktura som du inte känner igen. Det kan vara ett misstag eller en <strong>bluffaktura</strong>, alltså en räkning för något du aldrig har beställt.</p> <p>Gör så här:</p> <ol><li>Kontrollera avsändaren och vad fakturan gäller.</li><li>Skriv till företaget att du <strong>bestrider</strong> fakturan och varför. Det betyder att du inte går med på kravet.</li><li>Spara en kopia på det du har skrivit.</li></ol> <div class=\"modal-callout\">Får du ett brev från Kronofogden om kravet ska du alltid svara i tid, även om fakturan är fel. Annars kan du bli skyldig att betala.</div> <details class=\"deep\"><summary>Fördjupning: vem kan hjälpa till?</summary><p>Konsumentverkets vägledning Hallå konsument svarar på frågor om fakturor. Tror du att någon har försökt lura dig kan du polisanmäla det.</p></details>"
  }
 ],
 "quiz": [
  {
   "question": "Vad är OCR-numret till för?",
   "options": [
    "Det visar hur mycket du ska betala",
    "Det visar att betalningen gäller just din faktura",
    "Det är företagets telefonnummer",
    "Det är ditt kontonummer"
   ],
   "correct_index": 1,
   "feedback": "Rätt – med OCR-numret ser företaget vilken faktura du har betalat."
  },
  {
   "question": "Fakturan har förfallodatum 28 februari. Vad betyder det?",
   "options": [
    "Du får fakturan den dagen",
    "Du kan börja betala den dagen",
    "Pengarna ska senast ha kommit fram den dagen",
    "Fakturan slutar gälla den dagen"
   ],
   "correct_index": 2,
   "feedback": "Rätt – därför är det bra att lägga in betalningen några dagar innan."
  },
  {
   "question": "Du får en faktura idag men får lön först nästa vecka, före förfallodatumet. Vad är smartast?",
   "options": [
    "Vänta på en påminnelse",
    "Lägga in betalningen nu med ett datum efter lönen",
    "Slänga fakturan",
    "Betala efter förfallodatumet"
   ],
   "correct_index": 1,
   "feedback": "Rätt – då dras pengarna först när lönen har kommit och du slipper komma ihåg fakturan."
  },
  {
   "question": "Du har glömt att betala en faktura. Vad gör du?",
   "options": [
    "Betalar så fort du kan",
    "Väntar tills inkasso hör av sig",
    "Låtsas att du inte fick den",
    "Betalar nästa år"
   ],
   "correct_index": 0,
   "feedback": "Rätt – ju snabbare du betalar, desto mindre är risken för avgifter och ränta."
  },
  {
   "question": "Du får en faktura för något du aldrig har beställt. Vad gör du?",
   "options": [
    "Betalar för säkerhets skull",
    "Betalar halva beloppet",
    "Struntar i alla brev",
    "Bestrider den skriftligt och betalar inte"
   ],
   "correct_index": 3,
   "feedback": "Rätt – skriv till företaget att du inte går med på kravet och spara en kopia."
  }
 ]
}$j$::jsonb)
on conflict (id) do update set title = excluded.title, description = excluded.description, content = excluded.content,
  order_index = excluded.order_index, estimated_minutes = excluded.estimated_minutes, difficulty = excluded.difficulty, xp_reward = excluded.xp_reward;
