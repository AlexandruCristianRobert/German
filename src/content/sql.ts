export type SqlExercise = {
  id: string
  lesson: string
  title: string
  concept: string
  goal: string
  schema: string
  datasets: { label: string; insert: string }[]
  starter: string
  solution: string
  hint: string
  why: string
  german: { sentence: string; answers: string[]; hint: string; why: string }
}

export const sqlExercises: SqlExercise[] = [
  {
    id: 'ticket-filter',
    lesson: 'azure-02',
    title: 'Was muss in die Übergabe?',
    concept: 'AND / OR',
    goal: 'Der Spätdienst übernimmt nur offene Tickets. Ein offenes Ticket gehört auf die Liste, wenn seine Priorität hoch ist oder es seit mindestens drei Tagen wartet. Gib die Spalten id und tage aus. Sortiere nach tage absteigend und bei Gleichstand nach id aufsteigend.',
    schema: `CREATE TABLE ticket (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL,
  prioritaet TEXT NOT NULL,
  tage INTEGER NOT NULL
);`,
    datasets: [
      {
        label: 'Ein dringender Fall und die Dreitagesgrenze',
        insert: `INSERT INTO ticket VALUES
  (1, 'offen', 'hoch', 0),
  (2, 'offen', 'normal', 3),
  (3, 'offen', 'normal', 2),
  (4, 'geschlossen', 'hoch', 1);`,
      },
      {
        label: 'Alte Tickets aus dem Archiv',
        insert: `INSERT INTO ticket VALUES
  (9, 'offen', 'hoch', 4),
  (7, 'geschlossen', 'normal', 8),
  (3, 'offen', 'normal', 4),
  (2, 'geschlossen', 'hoch', 3),
  (5, 'offen', 'normal', 6);`,
      },
      {
        label: 'Heute ist die Übergabeliste leer',
        insert: `INSERT INTO ticket VALUES
  (1, 'geschlossen', 'hoch', 7),
  (2, 'offen', 'normal', 1);`,
      },
    ],
    starter: `SELECT id, tage
FROM ticket
WHERE status = 'offen'
  AND prioritaet = 'hoch' OR tage >= 3
ORDER BY tage DESC, id ASC`,
    solution: `SELECT id, tage
FROM ticket
WHERE status = 'offen'
  AND (prioritaet = 'hoch' OR tage >= 3)
ORDER BY tage DESC, id ASC`,
    hint: 'Unter welcher Bedingung darf ein Ticket überhaupt in die Übergabe? Fasse die beiden alternativen Gründe mit Klammern zusammen.',
    why: 'SQL wertet AND vor OR aus. Ohne Klammern genügt ein Alter von drei Tagen, selbst bei geschlossenen Tickets. Die Klammern sorgen dafür, dass der Status für beide Alternativen gilt.',
    german: {
      sentence: 'Bitte achte bei der Übergabe ___, dass bereits geschlossene Tickets ausgeblendet bleiben.',
      answers: ['darauf'],
      hint: 'Ergänze das Pronominaladverb zu „auf etwas achten“.',
      why: '„Darauf“ verweist auf den folgenden dass-Satz. Vor der Präposition „auf“ verbindet ein r die beiden Teile des Wortes.',
    },
  },
  {
    id: 'versand-preis',
    lesson: 'code-01',
    title: 'Porto für kostenlose Pakete?',
    concept: 'COALESCE',
    goal: 'Für jedes Paket gilt zuerst der vereinbarte Preis in Cent. Fehlt er, verwende den Tarif. Fehlen beide Angaben, berechne 500 Cent. Eine eingetragene 0 bedeutet kostenlosen Versand. Gib id und den berechneten Betrag als cent aus, nach id aufsteigend.',
    schema: `CREATE TABLE paket (
  id INTEGER PRIMARY KEY,
  preis INTEGER,
  tarif INTEGER
);`,
    datasets: [
      {
        label: 'Vereinbarter Preis, Tarif oder Ersatzwert',
        insert: `INSERT INTO paket VALUES
  (3, NULL, NULL),
  (1, 150, 300),
  (2, NULL, 250),
  (4, 400, NULL);`,
      },
      {
        label: 'Versandaktion mit kostenfreien Paketen',
        insert: `INSERT INTO paket VALUES
  (2, 0, NULL),
  (5, 0, 450),
  (1, NULL, 0),
  (4, 100, 0);`,
      },
    ],
    starter: `SELECT id,
       COALESCE(NULLIF(preis, 0), tarif, 500) AS cent
FROM paket
ORDER BY id ASC`,
    solution: `SELECT id,
       COALESCE(preis, tarif, 500) AS cent
FROM paket
ORDER BY id ASC`,
    hint: 'Sieh dir an, welchen Wert NULLIF liefert, wenn der vereinbarte Preis genau 0 beträgt.',
    why: 'NULLIF(preis, 0) macht aus einem gültigen Preis von 0 den Wert NULL. COALESCE allein nimmt die erste vorhandene Angabe von links und behält dabei auch 0 bei.',
    german: {
      sentence: 'Ein Preis von null Cent ist verbindlich, ___ wir bei einer fehlenden Preisangabe auf den Tarif zurückgreifen.',
      answers: ['während', 'wohingegen', 'wogegen'],
      hint: 'Verbinde zwei gegensätzliche Fälle mit einer Konjunktion. Das gebeugte Verb steht am Ende.',
      why: '„Während“ kann neben einem zeitlichen Zusammenhang auch einen Gegensatz ausdrücken. „Wohingegen“ macht den Gegensatz besonders deutlich.',
    },
  },
  {
    id: 'lauf-summe',
    lesson: 'azure-05',
    title: 'Zwei Läufe, dieselbe Dauer',
    concept: 'GROUP BY / HAVING',
    goal: 'Für die Retrospektive zählen nur erfolgreiche Läufe. Zeige jeden Auftrag mit mindestens zwei erfolgreichen Läufen genau einmal. Die Spalte dauer enthält Minuten. Gib auftrag, die Zahl dieser Läufe als anzahl und die Summe ihrer Laufzeiten als minuten aus. Sortiere nach minuten absteigend, bei gleicher Summe nach auftrag aufsteigend.',
    schema: `CREATE TABLE lauf (
  id INTEGER PRIMARY KEY,
  auftrag TEXT NOT NULL,
  status TEXT NOT NULL,
  dauer INTEGER NOT NULL
);`,
    datasets: [
      {
        label: 'Ein langsamer Fehlschlag',
        insert: `INSERT INTO lauf VALUES
  (1, 'Paket', 'erfolgreich', 2),
  (2, 'Paket', 'erfolgreich', 5),
  (3, 'Paket', 'fehlgeschlagen', 9),
  (4, 'Suche', 'erfolgreich', 6),
  (5, 'Suche', 'fehlgeschlagen', 1),
  (6, 'Kasse', 'erfolgreich', 5),
  (7, 'Kasse', 'erfolgreich', 4);`,
      },
      {
        label: 'Gleiche Zeiten und ein Gleichstand',
        insert: `INSERT INTO lauf VALUES
  (1, 'Suche', 'erfolgreich', 4),
  (2, 'Suche', 'erfolgreich', 4),
  (3, 'Kasse', 'erfolgreich', 3),
  (4, 'Kasse', 'erfolgreich', 5),
  (5, 'Paket', 'erfolgreich', 3),
  (6, 'Paket', 'erfolgreich', 3),
  (7, 'Paket', 'erfolgreich', 4);`,
      },
    ],
    starter: `SELECT auftrag, COUNT(*) AS anzahl,
       SUM(DISTINCT dauer) AS minuten
FROM lauf
WHERE status = 'erfolgreich'
GROUP BY auftrag
HAVING COUNT(*) >= 2
ORDER BY minuten DESC, auftrag ASC`,
    solution: `SELECT auftrag, COUNT(*) AS anzahl,
       SUM(dauer) AS minuten
FROM lauf
WHERE status = 'erfolgreich'
GROUP BY auftrag
HAVING COUNT(*) >= 2
ORDER BY minuten DESC, auftrag ASC`,
    hint: 'Zwei verschiedene Läufe können beide vier Minuten dauern. Wie viele Minuten landen dann in der Summe?',
    why: 'DISTINCT in SUM entfernt gleiche Zahlenwerte. Das verkürzt die berechnete Laufzeit. WHERE wählt zuerst die erfolgreichen Läufe aus. HAVING prüft anschließend, ob der jeweilige Auftrag oft genug vorkommt.',
    german: {
      sentence: 'Hätten wir jeden Zeitwert nur einmal berücksichtigt, ___ die Summe zu niedrig ausgefallen.',
      answers: ['wäre'],
      hint: 'Vervollständige die irreale Folge in der Vergangenheit. „Ausfallen“ bildet das Perfekt mit „sein“.',
      why: '„Wäre … ausgefallen“ steht im Konjunktiv II der Vergangenheit. Nach dem vorangestellten Bedingungssatz folgt das gebeugte Verb direkt vor „die Summe“.',
    },
  },
  {
    id: 'kino-belegung',
    lesson: 'code-03',
    title: 'Jeder Saal zählt',
    concept: 'LEFT JOIN',
    goal: 'Die Kinoleitung braucht eine Zeile pro Saal, auch wenn dort niemand gebucht hat oder alle Buchungen storniert wurden. Zähle ausschließlich aktive Reservierungen und addiere deren Plätze. Gib die Saalnummer als saal, die Anzahl als buchungen und die Platzsumme als plaetze aus. Nutze für beide Kennzahlen bei fehlenden Treffern 0. Sortiere nach saal aufsteigend.',
    schema: `CREATE TABLE saal (
  nr INTEGER PRIMARY KEY
);
CREATE TABLE reservierung (
  id INTEGER PRIMARY KEY,
  saal_nr INTEGER NOT NULL,
  status TEXT NOT NULL,
  plaetze INTEGER NOT NULL
);`,
    datasets: [
      {
        label: 'Eine Gruppe und ein Saal ohne Buchung',
        insert: `INSERT INTO saal VALUES (1), (2), (3);
INSERT INTO reservierung VALUES
  (1, 1, 'aktiv', 4),
  (2, 1, 'aktiv', 2),
  (3, 1, 'storniert', 3),
  (4, 3, 'aktiv', 1);`,
      },
      {
        label: 'Die letzte Gruppe hat abgesagt',
        insert: `INSERT INTO saal VALUES (4), (5), (6), (7);
INSERT INTO reservierung VALUES
  (1, 4, 'storniert', 2),
  (2, 4, 'storniert', 3),
  (3, 5, 'aktiv', 2),
  (4, 5, 'aktiv', 2),
  (5, 7, 'storniert', 1);`,
      },
      {
        label: 'Der Vorverkauf beginnt erst morgen',
        insert: `INSERT INTO saal VALUES (2), (8);`,
      },
    ],
    starter: `SELECT s.nr AS saal, COUNT(r.id) AS buchungen,
       COALESCE(SUM(r.plaetze), 0) AS plaetze
FROM saal AS s
LEFT JOIN reservierung AS r ON r.saal_nr = s.nr
WHERE r.status = 'aktiv' OR r.id IS NULL
GROUP BY s.nr
ORDER BY s.nr ASC`,
    solution: `SELECT s.nr AS saal, COUNT(r.id) AS buchungen,
       COALESCE(SUM(r.plaetze), 0) AS plaetze
FROM saal AS s
LEFT JOIN reservierung AS r
  ON r.saal_nr = s.nr AND r.status = 'aktiv'
GROUP BY s.nr
ORDER BY s.nr ASC`,
    hint: 'Ein Saal mit ausschließlich stornierten Buchungen hat beim ursprünglichen JOIN durchaus Treffer. Zu welchem Zeitpunkt muss die Abfrage deren Status prüfen?',
    why: 'Die Bedingung im ON schränkt die passenden Buchungen schon beim Verknüpfen ein. Gibt es keine aktive Buchung, erhält der LEFT JOIN den Saal mit leeren Buchungsfeldern. COUNT(r.id) ergibt dann 0. Bei der Summe setzt COALESCE die fehlende Angabe auf 0.',
    german: {
      sentence: 'Bitte führe auch die Säle auf, ___ sämtliche Buchungen storniert wurden.',
      answers: ['für die', 'für welche', 'in denen', 'in welchen', 'bei denen', 'bei welchen'],
      hint: 'Verbinde „für“ mit einem Relativpronomen im Plural. Es bezieht sich auf „die Säle“.',
      why: '„Für“ verlangt den Akkusativ. Das Relativpronomen im Plural lautet hier „die“ oder „welche“. Bei einer Ortsangabe mit „in“ passt auch „in denen“.',
    },
  },
  {
    id: 'archiv-seite',
    lesson: 'code-09',
    title: 'Kein Brief darf fehlen',
    concept: 'ORDER BY / LIMIT',
    goal: 'Im Archiv stehen neuere Veröffentlichungstage zuerst. Bei gleichem Tag steht die höhere Nummer vorn. Der letzte sichtbare Brief trägt die Nummer 8 und erschien am 10. März 2026. Lade die nächsten zwei Briefe, sofern vorhanden. Gib tag und nr in dieser Reihenfolge aus. Sortiere zuerst nach tag absteigend, dann nach nr absteigend.',
    schema: `CREATE TABLE brief (
  nr INTEGER PRIMARY KEY,
  tag TEXT NOT NULL
);`,
    datasets: [
      {
        label: 'Die Seite endet mitten im selben Tag',
        insert: `INSERT INTO brief VALUES
  (9, '2026-03-10'),
  (8, '2026-03-10'),
  (5, '2026-03-10'),
  (7, '2026-03-10'),
  (6, '2026-03-09');`,
      },
      {
        label: 'Höhere Nummern am Vortag',
        insert: `INSERT INTO brief VALUES
  (1, '2026-03-11'),
  (8, '2026-03-10'),
  (7, '2026-03-10'),
  (2, '2026-03-09'),
  (11, '2026-03-09'),
  (12, '2026-03-08');`,
      },
      {
        label: 'Nur noch ein älterer Brief',
        insert: `INSERT INTO brief VALUES
  (4, '2026-03-11'),
  (10, '2026-03-10'),
  (8, '2026-03-10'),
  (9, '2026-03-06');`,
      },
    ],
    starter: `SELECT tag, nr
FROM brief
WHERE tag <= '2026-03-10' AND nr < 8
ORDER BY tag DESC, nr DESC
LIMIT 2`,
    solution: `SELECT tag, nr
FROM brief
WHERE tag < '2026-03-10'
   OR (tag = '2026-03-10' AND nr < 8)
ORDER BY tag DESC, nr DESC
LIMIT 2`,
    hint: 'An welchem Tag spielt die Nummer 8 für die Auswahl überhaupt eine Rolle? Trenne frühere Tage und den letzten sichtbaren Tag.',
    why: 'Bei früheren Veröffentlichungstagen ist jede Briefnummer zulässig. Nur am 10. März fallen Nummer 8 und alle höheren Nummern weg. Die Sortierung bestimmt, welche beiden der verbleibenden Briefe auf die nächste Seite gehören.',
    german: {
      sentence: 'Zeig bitte den älteren Brief an, ___ seine Nummer höher ist als die des letzten Treffers.',
      answers: ['selbst wenn', 'auch wenn', 'sogar wenn', 'selbst falls', 'auch falls', 'sogar falls'],
      hint: 'Gesucht sind zwei Wörter. Räume mit einer Bedingung ein, dass die Nummer höher sein könnte.',
      why: '„Selbst wenn“ und „auch wenn“ leiten eine Bedingung ein, die an der Anweisung nichts ändert. Das gebeugte Verb steht im Nebensatz vor dem nachgestellten Vergleich.',
    },
  },
  {
    id: 'build-pruefung',
    lesson: 'azure-06',
    title: 'Grün ohne Testnachweis',
    concept: 'NOT EXISTS',
    goal: 'Prüfe alle Builds mit dem Status „grün“. Melde jeden davon genau einmal, falls für diesen Build kein einziger bestandener Integrationstest vorliegt. Ein bestandener Integrationstest genügt auch nach einem Fehlversuch. Tests ohne Zuordnung zählen für keinen Build. Gib id und branch aus. Sortiere nach branch aufsteigend und innerhalb jedes Branches nach id absteigend.',
    schema: `CREATE TABLE build (
  id INTEGER PRIMARY KEY,
  branch TEXT NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE test (
  id INTEGER PRIMARY KEY,
  build_id INTEGER,
  art TEXT NOT NULL,
  ergebnis TEXT NOT NULL
);`,
    datasets: [
      {
        label: 'Erst fehlgeschlagen, dann bestanden',
        insert: `INSERT INTO build VALUES
  (1, 'main', 'grün'),
  (2, 'main', 'grün'),
  (3, 'hotfix', 'rot'),
  (4, 'hotfix', 'grün'),
  (5, 'main', 'grün');
INSERT INTO test VALUES
  (1, 1, 'Integration', 'fehlgeschlagen'),
  (2, 1, 'Integration', 'bestanden'),
  (3, 2, 'Modul', 'bestanden'),
  (4, 4, 'Integration', 'fehlgeschlagen');`,
      },
      {
        label: 'Ein Ergebnis ohne Buildnummer',
        insert: `INSERT INTO build VALUES
  (1, 'main', 'grün'),
  (2, 'hotfix', 'grün'),
  (3, 'main', 'rot'),
  (4, 'main', 'grün');
INSERT INTO test VALUES
  (1, NULL, 'Integration', 'bestanden'),
  (2, 1, 'Integration', 'bestanden'),
  (3, 2, 'Integration', 'fehlgeschlagen'),
  (4, 4, 'Modul', 'bestanden');`,
      },
      {
        label: 'Zwei Nachweise für denselben Build',
        insert: `INSERT INTO build VALUES
  (2, 'main', 'grün'),
  (3, 'main', 'grün'),
  (6, 'main', 'grün');
INSERT INTO test VALUES
  (1, 2, 'Integration', 'bestanden'),
  (2, 2, 'Integration', 'bestanden'),
  (3, 6, 'Integration', 'fehlgeschlagen'),
  (4, 6, 'Integration', 'fehlgeschlagen');`,
      },
    ],
    starter: `SELECT b.id, b.branch
FROM build AS b
WHERE b.status = 'grün'
  AND b.id NOT IN (
    SELECT t.build_id FROM test AS t
    WHERE t.art = 'Integration'
      AND t.ergebnis = 'bestanden'
  )
ORDER BY b.branch ASC, b.id DESC`,
    solution: `SELECT b.id, b.branch
FROM build AS b
WHERE b.status = 'grün'
  AND NOT EXISTS (
    SELECT 1 FROM test AS t
    WHERE t.build_id = b.id
      AND t.art = 'Integration'
      AND t.ergebnis = 'bestanden'
  )
ORDER BY b.branch ASC, b.id DESC`,
    hint: 'Die Liste in NOT IN kann NULL enthalten. Prüfe für jeden einzelnen Build, ob zu seiner eigenen ID ein passender Nachweis existiert.',
    why: 'Enthält die Unterabfrage NULL, ergibt NOT IN für eine nicht gefundene Nummer den Wahrheitswert „unbekannt“. WHERE lässt nur wahre Bedingungen durch. NOT EXISTS prüft stattdessen, ob es für den jeweiligen Build eine passende Testzeile gibt. Ein Test ohne Buildnummer passt zu keiner ID.',
    german: {
      sentence: 'Solange der Nachweis fehlt, sollten wir von einer Freigabe ___.',
      answers: ['absehen', 'Abstand nehmen'],
      hint: 'Gesucht ist ein trennbares Verb mit „ab-“ im Infinitiv. Der Ausdruck bedeutet, vorerst auf etwas zu verzichten.',
      why: '„Von einer Freigabe absehen“ bedeutet, vorerst darauf zu verzichten. Nach „sollten“ steht der vollständige Infinitiv am Satzende. Ohne Modalverb heißt es „Wir sehen von einer Freigabe ab.“',
    },
  },
]
