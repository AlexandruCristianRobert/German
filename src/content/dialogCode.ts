import type { Dialog } from '../dialogLogic'

export const codeDialogs: Dialog[] = [
  {
    lesson: 'code-01',
    title: 'Gratis bis zur Kasse',
    scene: 'Ihr prüft gemeinsam eine Änderung am Bestellvorgang. Bei einer Testbestellung stimmen die Versandkosten im Warenkorb und an der Kasse nicht überein.',
    roles: ['Tester', 'Entwicklerin'],
    lines: [
      {
        text: 'Darf ich bei den Versandkosten kurz einhaken? Im Warenkorb ist die Lieferung gratis, an der Kasse kostet sie plötzlich fünf Euro.',
        goal: 'Bitte höflich ums Wort und schildere den Preissprung von null auf fünf Euro beim Wechsel zur Kasse.',
        hint: 'Darf ich bei den Versandkosten …',
        tip: 'Mit „kurz einhaken“ unterbrichst du höflich, um einen bestimmten Punkt zu klären.',
      },
      {
        text: 'Die fünf Euro sind für den Fall gedacht, dass noch kein Preis vorliegt. Wie hast du den Fehler denn nachgestellt?',
        goal: 'Erkläre, dass die fünf Euro nur bei fehlender Preisangabe vorgesehen sind, und frag nach dem Testablauf.',
        hint: 'Die fünf Euro sind für den Fall …',
        tip: 'Die Partikel „denn“ lässt die Nachfrage interessiert und weniger förmlich klingen.',
      },
      {
        text: 'Ich habe der Funktion direkt null Euro übergeben. Offenbar behandelt sie die Null so, als würde der Preis fehlen.',
        goal: 'Beschreibe deinen direkten Aufruf mit dem Wert null und vermute eine Verwechslung mit einer fehlenden Angabe.',
        hint: 'Ich habe der Funktion direkt …',
        tip: 'Im irrealen Vergleich folgt „würde“ direkt auf „als“. Mit „als ob“ rückt es ans Ende.',
      },
      {
        text: 'Ach, jetzt sehe ich es. Ich ändere die Prüfung so, dass nur bei fehlender Angabe die fünf Euro anfallen.',
        goal: 'Signalisiere, dass du die Ursache erkannt hast, und grenze ein, wann die Funktion künftig den Ersatzbetrag berechnen soll.',
        hint: 'Ach, jetzt sehe ich es. Ich ändere …',
        tip: '„Bei“ verlangt den Dativ. Ohne Artikel heißt es „bei fehlender Angabe“, mit Artikel „bei der fehlenden Angabe“.',
      },
      {
        text: 'Könntest du beide Fälle getrennt testen, damit wir den Unterschied bei der nächsten Änderung im Blick behalten?',
        goal: 'Bitte um zwei getrennte Tests und begründe, weshalb sie bei späteren Änderungen nützlich sind.',
        hint: 'Könntest du beide Fälle …',
        tip: 'Mit „damit“ begründest du die Bitte aus Sicht des Teams. Die Kollegin testet, das ganze Team profitiert.',
      },
      {
        text: 'Mach ich. Ich ergänze einen Test für den kostenlosen Versand und einen für die fünf Euro bei fehlendem Preis.',
        goal: 'Sage zu und nenne für beide neuen Prüfungen die erwarteten Versandkosten.',
        hint: 'Mach ich. Ich ergänze …',
        tip: 'Im zweiten Satzteil steht „einen“ für „einen Test“. So sparst du dir die Wiederholung.',
      },
    ],
  },
  {
    lesson: 'code-03',
    title: 'Wo bleibt Saal vier?',
    scene: 'Die Kinoleitung verteilt montags die Filme auf die Säle. Im neuen Bericht über die Reservierungen für die kommende Woche fehlt ein Saal.',
    roles: ['Kinoleiter', 'Datenanalystin'],
    lines: [
      {
        text: 'Im Wochenbericht fehlt schon wieder Saal vier. Kannst du mir erklären, woran das liegt?',
        goal: 'Melde, dass Saal vier erneut in der Übersicht fehlt, und frage nach der Ursache.',
        hint: 'Im Wochenbericht fehlt …',
        tip: '„Woran“ greift die Verbindung „an etwas liegen“ auf. In der indirekten Frage steht „liegt“ am Ende.',
      },
      {
        text: 'Ich habe gerade nachgesehen. Für den Saal gab es nur eine Reservierung, und die wurde gestern storniert.',
        goal: 'Berichte, dass die einzige Reservierung für Saal vier gestern storniert wurde.',
        hint: 'Ich habe gerade nachgesehen. Für den Saal …',
        tip: 'Das Passiv „wurde storniert“ passt, wenn die Stornierung wichtig ist und die handelnde Person keine Rolle spielt.',
      },
      {
        text: 'Gerade solche Säle muss ich doch sehen, sonst weiß ich gar nicht, welche Filme ich verlegen sollte.',
        goal: 'Betone, dass du auch Säle ohne gültige Buchungen für die Entscheidung über einen Filmwechsel brauchst.',
        hint: 'Gerade solche Säle …',
        tip: '„Gerade“ hebt hier den entscheidenden Fall hervor. Es bedeutet an dieser Stelle „ausgerechnet“.',
      },
      {
        text: 'Dann wähle ich die aktiven Buchungen schon beim Verknüpfen der Tabellen aus. Der nachträgliche Filter entfernt sonst den ganzen Saal.',
        goal: 'Verlege die Auswahl gültiger Buchungen in den Schritt, der die Tabellen verbindet, und erkläre den Nachteil des bisherigen Filters.',
        hint: 'Dann wähle ich die aktiven Buchungen …',
        tip: '„Schon beim Verknüpfen“ benennt den genauen Zeitpunkt. Nach „beim“ wird der Infinitiv zum Nomen und großgeschrieben.',
      },
      {
        text: 'Wenn der Saal jetzt eine eigene Zeile bekommt, zählt das Programm die dann als Buchung mit?',
        goal: 'Frage nach, ob eine Zeile ohne passende Reservierung das Ergebnis fälschlich um eins erhöhen könnte.',
        hint: 'Wenn der Saal jetzt …',
        tip: '„Die“ verweist in der gesprochenen Sprache auf „eine eigene Zeile“. Betone das Pronomen, um die Zeile hervorzuheben.',
      },
      {
        text: 'Nein, ich zähle nur die vorhandenen Buchungsnummern. Dann steht bei Saal vier eine Null, genau wie bei Sälen ohne jede Reservierung.',
        goal: 'Erkläre, was gezählt wird, und nenne das Ergebnis sowohl für stornierte als auch für völlig fehlende Buchungen.',
        hint: 'Nein, ich zähle nur …',
        tip: '„Genau wie“ verbindet zwei Fälle mit demselben Ergebnis. Nach „bei“ steht hier der Dativ Plural „Sälen“.',
      },
    ],
  },
  {
    lesson: 'code-05',
    title: 'Berlin oder Bern?',
    scene: 'In der Fahrplanauskunft springt die Trefferliste manchmal zurück, obwohl der Ortsname schon vollständig eingegeben ist. Ihr wollt den Fehler zuverlässig nachstellen und beheben.',
    roles: ['Entwickler', 'Testerin'],
    lines: [
      {
        text: 'Ich würde mit der Ortssuche warten, bis beim Tippen eine kurze Pause entsteht. So schicken wir weniger Anfragen ab.',
        goal: 'Schlage eine kurze Wartezeit nach der Eingabe vor und nenne den Vorteil für die Zahl der Anfragen.',
        hint: 'Ich würde mit der Ortssuche …',
        tip: '„Ich würde“ kennzeichnet einen Vorschlag, über den ihr noch verhandeln könnt.',
      },
      {
        text: 'Das hilft bestimmt, aber was ist, wenn ich mitten im Ortsnamen kurz stocke und dann weitertippe?',
        goal: 'Würdige den Vorschlag und gib zu bedenken, dass jemand beim Schreiben des Namens kurz zögern könnte.',
        hint: 'Das hilft bestimmt, aber …',
        tip: 'Mit „Was ist, wenn …?“ bringst du ein Gegenbeispiel ins Gespräch, ohne die Idee gleich abzulehnen.',
      },
      {
        text: 'Dann sind unter Umständen zwei Anfragen gleichzeitig unterwegs. Weißt du noch, welche Antwort bei dir zuerst ankam?',
        goal: 'Räume eine mögliche Überschneidung ein und frage nach der tatsächlichen Reihenfolge der Antworten im Test.',
        hint: 'Dann sind unter Umständen …',
        tip: '„Unter Umständen“ bezeichnet eine Möglichkeit. Du lässt offen, wie häufig der Fall eintritt.',
      },
      {
        text: 'Zuerst kamen die Treffer für Berlin. Kurz darauf hat die Antwort auf die ersten drei Buchstaben wieder Bern an die Spitze geschoben.',
        goal: 'Berichte, dass zuerst die Ergebnisse für Berlin ankamen und die Suche nach den ersten drei Buchstaben danach Bern nach vorn brachte.',
        hint: 'Zuerst kamen die Treffer …',
        tip: '„Kurz darauf“ bezieht sich auf das unmittelbar zuvor genannte Ereignis. Das gebeugte Verb „hat“ folgt direkt danach.',
      },
      {
        text: 'Dann nummeriere ich die Anfragen beim Abschicken. Nur die Antwort auf die zuletzt gesendete Anfrage darf die Liste verändern.',
        goal: 'Schlage fortlaufende Nummern beim Versand vor und lege fest, welche Antwort die Anzeige aktualisieren darf.',
        hint: 'Dann nummeriere ich …',
        tip: '„Zuletzt gesendet“ legt den Versand als Maßstab fest. „Zuletzt eingetroffen“ würde die Reihenfolge der Antworten beschreiben.',
      },
      {
        text: 'Gut, dann halte ich im Test die erste Antwort zurück und prüfe, ob Berlin auch nach ihrer Freigabe oben bleibt.',
        goal: 'Verzögere im Test die Antwort auf die ältere Anfrage für die ersten drei Buchstaben. Sag, was nach beiden Antworten oben bleiben soll.',
        hint: 'Gut, dann halte ich im Test …',
        tip: '„Zurückhalten“ ist trennbar. Im Hauptsatz umschließen „halte“ und „zurück“ den restlichen Satzteil.',
      },
    ],
  },
  {
    lesson: 'code-07',
    title: 'Wann läuft die Uhr?',
    scene: 'Vor jedem Rundbrief gleicht ein Programm die Empfängernummern mit einer Sperrliste ab. Ihr besprecht, ob sich die neue Variante wirklich lohnt.',
    roles: ['Programmierer', 'Teamleiterin'],
    lines: [
      {
        text: 'Ich habe die gesperrten Nummern in einer Menge abgelegt. Dadurch ging das Nachschlagen bei meinem ersten Versuch deutlich schneller.',
        goal: 'Erkläre, dass du die gesperrten Nummern als Menge speicherst, und berichte vom schnelleren Nachschlagen.',
        hint: 'Ich habe die gesperrten Nummern …',
        tip: '„Dadurch“ verweist auf die zuvor beschriebene Maßnahme und stellt einen Zusammenhang mit dem Ergebnis her.',
      },
      {
        text: 'Klingt vielversprechend. Hast du bei der Messung auch berücksichtigt, wie lange es dauert, die Menge aufzubauen?',
        goal: 'Reagiere positiv und frage, ob die Vorbereitung der neuen Datenstruktur in die Zeitmessung eingeflossen ist.',
        hint: 'Klingt vielversprechend. Hast du …',
        tip: '„Klingt vielversprechend“ ist die gesprochene Kurzform von „Das klingt vielversprechend“. Die Bewertung bleibt vorläufig.',
      },
      {
        text: 'Ehrlich gesagt habe ich die Uhr erst danach gestartet. Ich lasse beide Varianten noch mal von Anfang an mit denselben Daten laufen.',
        goal: 'Räume ein, dass die Vorbereitung bislang fehlt, und biete einen vollständigen Vergleich mit identischen Eingabedaten an.',
        hint: 'Ehrlich gesagt habe ich …',
        tip: '„Dieselben Daten“ sind identische Eingaben. Nach „mit“ steht der Dativ Plural „denselben Daten“.',
      },
      {
        text: 'Bei der Gelegenheit könntest du auch die Reihenfolge prüfen. Das nächste Programm ordnet jeder Zeile genau eine Zeile aus einer zweiten Datei zu.',
        goal: 'Bitte zusätzlich um eine Prüfung der Reihenfolge und begründe sie mit der späteren zeilenweisen Zuordnung zweier Dateien.',
        hint: 'Bei der Gelegenheit könntest du …',
        tip: 'Mit „bei der Gelegenheit“ knüpfst du eine zusätzliche Bitte an eine schon vereinbarte Aufgabe.',
      },
      {
        text: 'Die Empfängerliste gehe ich weiterhin von vorne bis hinten durch. Nur die gesperrten Nummern landen in der Menge.',
        goal: 'Erkläre, wie du die ursprüngliche Reihenfolge beibehältst und für welchen Teil du die Menge verwendest.',
        hint: 'Die Empfängerliste gehe ich …',
        tip: 'Das vorangestellte Objekt „die Empfängerliste“ lenkt den Blick auf die Daten, deren Reihenfolge erhalten bleiben muss.',
      },
      {
        text: 'Dann vergleich bitte beide Ergebnisdateien Zeile für Zeile, damit uns auch bei doppelten Einträgen nichts entgeht.',
        goal: 'Bitte um einen genauen Vergleich der beiden Ausgaben, der auch unbeabsichtigte Änderungen bei Wiederholungen aufdeckt.',
        hint: 'Dann vergleich bitte …',
        tip: 'Bei „jemandem entgeht etwas“ steht die Person im Dativ. „Uns“ bezeichnet hier das Team.',
      },
    ],
  },
  {
    lesson: 'code-11',
    title: 'Ein freier Tag?',
    scene: 'Mehrere Paketboten haben morgens wegen einer leeren Tourenliste angerufen. Ihr klärt, welche Auskunft die Anwendung in welcher Situation geben soll.',
    roles: ['Entwickler', 'Disponentin'],
    lines: [
      {
        text: 'Du hattest von mehreren Anrufen erzählt. Was genau bekommen die Fahrer denn morgens auf dem Bildschirm zu sehen?',
        goal: 'Greife die gemeldeten Anrufe auf und erkundige dich nach der Anzeige zu Schichtbeginn.',
        hint: 'Du hattest von mehreren Anrufen …',
        tip: '„Etwas zu sehen bekommen“ fragt hier nach der tatsächlichen Anzeige und hilft, Beobachtung und Vermutung zu trennen.',
      },
      {
        text: 'Angeblich stehen heute keine Touren an. Dabei habe ich die Aufträge schon gestern Abend auf die Fahrer verteilt.',
        goal: 'Gib die Meldung über fehlende Touren skeptisch wieder. Erkläre, dass du die Aufträge schon gestern Abend verteilt hast.',
        hint: 'Angeblich stehen heute …',
        tip: '„Angeblich“ signalisiert Zweifel an einer Aussage. Mit „dabei“ leitest du den Widerspruch ein.',
      },
      {
        text: 'Jetzt wird mir einiges klar. Bei einem Verbindungsfehler bleibt die Liste genauso leer wie an einem freien Tag.',
        goal: 'Zeige, dass du die Ursache verstehst, und vergleiche die Anzeige bei einer gestörten Verbindung mit der an einem arbeitsfreien Tag.',
        hint: 'Jetzt wird mir einiges klar. Bei …',
        tip: 'Mit „genauso … wie“ beschreibst du eine Übereinstimmung. Das Adjektiv „leer“ steht in der Grundform.',
      },
      {
        text: 'Dann brauchen wir für den Fehler eine eigene Meldung. Die Fahrer müssen schließlich wissen, wie sie die Touren erneut abrufen können.',
        goal: 'Fordere einen gesonderten Fehlerhinweis und begründe, weshalb er auch den nächsten Handlungsschritt erklären soll.',
        hint: 'Dann brauchen wir für den Fehler …',
        tip: '„Schließlich“ führt hier eine Begründung an, die dein Gegenüber gut nachvollziehen kann.',
      },
      {
        text: 'Einverstanden. Solange wir auf die Antwort warten, zeigen wir den Ladevorgang an, und bei einem Fehler bieten wir einen neuen Versuch an.',
        goal: 'Stimme zu und unterscheide die Anzeige während der Wartezeit von der Bedienmöglichkeit nach einem Fehler.',
        hint: 'Einverstanden. Solange wir …',
        tip: '„Solange“ beschreibt die Dauer des Wartens. Der anschließende Hauptsatz beginnt mit dem gebeugten Verb „zeigen“.',
      },
      {
        text: 'Und nur wenn die Zentrale ausdrücklich bestätigt, dass keine Aufträge vorliegen, darf die Anwendung einen freien Tag melden. Richtig?',
        goal: 'Fasse die einzige zulässige Voraussetzung für die Meldung über einen freien Tag zusammen und bitte um Bestätigung.',
        hint: 'Und nur wenn die Zentrale …',
        tip: '„Nur wenn“ nennt eine notwendige Bedingung. Die kurze Rückfrage „Richtig?“ sichert die gemeinsame Vereinbarung ab.',
      },
    ],
  },
]
