import type { Lesson } from '../types'

export const code: Lesson[] = [
  {
    id: 'code-01',
    track: 'code',
    title: 'Im Code-Review',
    intro: 'Weise im Review höflich auf einen Fehler bei den Versandkosten hin.',
    reading: 'Im Warenkorb steht „Kostenloser Versand“, an der Kasse tauchen plötzlich fünf Euro auf. Beim Durchsehen der Änderung fällt dir auf, dass die Kasse seit gestern eine gemeinsame Hilfsfunktion nutzt. Sie soll mit fünf Euro rechnen, falls der Versanddienst noch keinen Preis geliefert hat. Allerdings betrachtet die Funktion auch einen Preis von null Euro als fehlende Angabe. Der bisherige Test prüft lediglich eine Lieferung für drei Euro. Die Kollegin, die die Funktion geschrieben hat, ist heute zum ersten Mal für die Kasse zuständig. Formuliere deinen Einwand so, dass sie das Problem nachstellen kann, ohne sich erst durch den gesamten Bestellvorgang klicken zu müssen.',
    read: {
      question: 'Warum ist der bisherige Test trotz des Fehlers erfolgreich?',
      choices: ['Er prüft die Anzeige im Warenkorb.', 'Er verwendet einen positiven Preis.', 'Er läuft noch mit der alten Funktion.'],
      correct: 1,
      why: 'Drei Euro bleiben drei Euro. Erst bei einem ausdrücklich angegebenen Preis von null Euro wird der Unterschied sichtbar.',
    },
    listening: 'Du, danke für den Hinweis. Ich hatte tatsächlich nur an Pakete mit Porto gedacht. Könntest du in meinem Branch einen kleinen Test für den kostenlosen Versand ergänzen? Um die Funktion kümmere ich mich selbst. Mit der Freigabe warten wir am besten, bis wir auch einmal zusammen eine Bestellung ohne Preisangabe durchgespielt haben.',
    listen: {
      question: 'Was sollst du allein übernehmen?',
      choices: ['Die Änderung freigeben', 'Die Hilfsfunktion anpassen', 'Einen Test für kostenlosen Versand ergänzen'],
      correct: 2,
      why: 'Deine Kollegin ändert die Funktion selbst. Für den Fall ohne Preisangabe verabredet ihr euch zu zweit.',
    },
    lab: {
      code: `function shipping(price?: number) {
  return price || 5
}

console.log(shipping(0), shipping())`,
      question: 'Welche TypeScript-Änderung liefert für die beiden Aufrufe zuerst 0 und dann 5?',
      choices: ['return price ?? 5', 'return price && 5', 'return price || 0'],
      correct: 0,
      why: 'Bei ?? greift der Ersatzwert nur für null oder undefined. Die Zahl 0 bleibt erhalten. Der Operator || würde auch bei 0 auf die 5 ausweichen.',
    },
    grammar: {
      sentence: 'An deiner Stelle ___ ich noch einen Test für kostenlosen Versand ergänzen.',
      answers: ['würde'],
      hint: 'Gib einen höflichen Rat mit dem Konjunktiv II von „werden“.',
      why: '„An deiner Stelle würde ich …“ stellt den Rat als persönliche Einschätzung dar. Der Infinitiv „ergänzen“ steht am Ende.',
    },
    words: [
      { de: 'auf etwas hinweisen', en: 'to point something out', example: 'Ich möchte auf einen Sonderfall hinweisen.' },
      { de: 'einen Fehler nachstellen', en: 'to reproduce a bug', example: 'Mit diesem Aufruf lässt sich der Fehler nachstellen.' },
      { de: 'die fehlende Angabe', en: 'the missing information', example: 'Bei einer fehlenden Angabe setzen wir einen Standardwert ein.' },
      { de: 'der Einwand', en: 'the objection', example: 'Dein Einwand ist berechtigt.' },
      { de: 'etwas durchspielen', en: 'to run through a scenario', example: 'Lass uns die Bestellung einmal gemeinsam durchspielen.' },
      { de: 'die Freigabe erteilen', en: 'to grant approval', example: 'Sobald die Tests laufen, kann ich die Freigabe erteilen.' },
    ],
    writing: {
      task: 'Schreibe einen kurzen Review-Kommentar zur Versandfunktion. Mach der Kollegin einen konkreten Vorschlag.',
      check: ['Einen Aufruf zum Nachstellen nennen', 'Ist- und Sollwert unterscheiden', 'Den Vorschlag höflich formulieren'],
      model: 'Mir ist beim Aufruf shipping(0) aufgefallen, dass die Funktion fünf Euro zurückgibt. Bei kostenlosem Versand sollten es aber null Euro sein. Könntest du hier den Operator ?? einsetzen? Dann greift der Standardwert weiterhin, wenn die Preisangabe fehlt. Einen passenden Test ergänze ich gern.',
    },
    speaking: {
      task: 'Erkläre der Kollegin in einem kurzen Gespräch, weshalb du mit der Freigabe noch warten möchtest.',
      check: ['Die Auswirkung auf Kunden beschreiben', 'Den bisherigen Test einordnen', 'Einen gemeinsamen nächsten Schritt anbieten'],
      model: 'Ich würde mit der Freigabe gern noch warten. Im Moment zahlen manche Kunden an der Kasse fünf Euro zu viel. Unser Test mit drei Euro läuft zwar durch, aber damit erwischen wir den Fehler nicht. Wollen wir nach der Korrektur zusammen prüfen, was bei einer fehlenden Preisangabe passiert?',
    },
  },
  {
    id: 'code-02',
    track: 'code',
    title: 'Die rätselhafte Packliste',
    intro: 'Grenze einen Python-Fehler ein und verfasse einen nachvollziehbaren Fehlerbericht.',
    reading: 'Für eine Wanderwoche stellt ein Verein mehrere Packlisten zusammen. Wer ohne Vorlage anfängt, bekommt auf Knopfdruck einen ersten Gegenstand vorgeschlagen. Beim Probelauf enthält die zweite neue Liste neben dem gewünschten Regenschutz auch die Stirnlampe aus der ersten Liste. Nach einem Neustart des Programms scheint alles wieder in Ordnung zu sein, bis jemand ein zweites Mal ohne Vorlage beginnt. Eine Kollegin vermutet, dass die Datenbank alte Einträge liefert. Du rufst die Python-Funktion zweimal direkt auf, ohne überhaupt eine Verbindung zur Datenbank aufzubauen. Der Fehler tritt erneut auf. Jetzt braucht das Team eine möglichst knappe Beschreibung für das Ticket.',
    read: {
      question: 'Welche Beobachtung spricht gegen die Vermutung der Kollegin?',
      choices: ['Der Fehler tritt auch ohne Datenbankverbindung auf.', 'Die Stirnlampe steht ganz oben auf der Liste.', 'Ein Neustart hilft beim ersten Versuch.'],
      correct: 0,
      why: 'Schon zwei direkte Funktionsaufrufe lösen den Fehler aus. Dafür ist kein Zugriff auf gespeicherte Einträge nötig.',
    },
    listening: 'Ich hab noch was ausprobiert. Wenn ich bei beiden Aufrufen ausdrücklich eine neue, leere Liste mitgebe, bekomme ich genau das, was ich erwarte. Lass ich das zweite Argument weg, ist die Stirnlampe wieder da. Ich würde deshalb erst mal schauen, wann Python eigentlich die Liste anlegt, die in der Funktionsdefinition steht.',
    listen: {
      question: 'Unter welcher Bedingung bleiben die beiden Listen getrennt?',
      choices: ['Wenn man die Reihenfolge der Gegenstände umkehrt', 'Wenn jeder Aufruf eine eigene leere Liste erhält', 'Wenn man das zweite Argument beide Male weglässt'],
      correct: 1,
      why: 'Entscheidend ist, dass jeder Aufruf eine eigene Liste erhält. Ohne zweites Argument kommt dieselbe Liste erneut zum Einsatz.',
    },
    lab: {
      code: `def pack(item, items=[]):
    items.append(item)
    return items

first = pack("Lampe")
second = pack("Jacke")
print(first)`,
      question: 'Was gibt Python nach dem zweiten Aufruf für first aus?',
      choices: ['Nur die Lampe', 'Nur die Jacke', 'Die Lampe und die Jacke'],
      correct: 2,
      why: 'Python legt das Standardargument beim Definieren der Funktion einmal an. Beide Namen verweisen auf dieselbe veränderliche Liste. Mit items=None und einer neuen Liste im Fall items is None bleibt jeder Standardaufruf unabhängig.',
    },
    grammar: {
      sentence: 'Der Fehler tritt auf, ___ eine Verbindung zur Datenbank aufgebaut wird.',
      answers: ['ohne dass'],
      hint: 'Drücke mit zwei Wörtern aus, dass ein Begleitumstand ausbleibt.',
      why: '„Ohne dass“ leitet einen Nebensatz ein. Die Subjekte sind verschieden. Im Hauptsatz geht es um den Fehler, im Nebensatz um die Verbindung.',
    },
    words: [
      { de: 'einen Fehler eingrenzen', en: 'to narrow down the cause of a bug', example: 'Mit zwei Versuchen konnte ich den Fehler eingrenzen.' },
      { de: 'die Vorlage', en: 'the template', example: 'Als Vorlage dient die Liste vom letzten Jahr.' },
      { de: 'erneut auftreten', en: 'to recur', example: 'Nach dem zweiten Aufruf trat das Problem erneut auf.' },
      { de: 'etwas weglassen', en: 'to omit something', example: 'Was passiert, wenn ich das Argument weglasse?' },
      { de: 'auf etwas verweisen', en: 'to refer to something', example: 'Beide Variablen verweisen auf dieselbe Liste.' },
      { de: 'nachvollziehbar', en: 'easy to follow', example: 'Dank des Beispiels ist der Bericht gut nachvollziehbar.' },
    ],
    writing: {
      task: 'Verfasse ein Fehlerticket, mit dem ein Kollege das Verhalten ohne die Vereinssoftware nachstellen kann.',
      check: ['Zwei Aufrufe in der richtigen Reihenfolge nennen', 'Das unerwartete Ergebnis festhalten', 'Das erwartete Verhalten erklären'],
      model: 'Bitte rufe in derselben Python-Sitzung zuerst pack("Lampe") und danach pack("Jacke") auf. Lass bei beiden Aufrufen das zweite Argument weg. Anschließend enthalten beide Listen die Lampe und die Jacke. Ich hätte erwartet, dass die erste Liste unverändert bleibt und die zweite ausschließlich die Jacke enthält.',
    },
    speaking: {
      task: 'Besprich die Vermutung zur Datenbank mit deiner Kollegin und schlage eine Korrektur vor.',
      check: ['Auf die Vermutung eingehen', 'Das Experiment erläutern', 'Eine mögliche Lösung nennen'],
      model: 'Ich verstehe, warum du die Datenbank im Verdacht hast. Allerdings konnte ich das Problem auch ohne Verbindung nachstellen. Gebe ich jedes Mal eine eigene leere Liste mit, klappt es. Wir könnten als Standardwert None verwenden und die Liste erst in der Funktion anlegen, wenn keine übergeben wurde.',
    },
  },
  {
    id: 'code-03',
    track: 'code',
    title: 'Die verschwundenen Säle',
    intro: 'Erkläre dem Kinoteam, warum seine Auswertung ausgerechnet die leeren Säle verschweigt.',
    reading: 'Montags entscheidet die Kinoleitung anhand der Reservierungszahlen, welche Filme in einen kleineren Saal umziehen. Seit der Umstellung auf einen neuen Bericht fehlen regelmäßig einzelne Säle. Ausgerechnet für die schwächsten Vorstellungen liegen dadurch kaum Zahlen vor. Laut Fachabteilung soll jeder Saal in der Übersicht erscheinen, selbst wenn für die kommende Woche noch niemand einen Platz reserviert hat. Stornierte Reservierungen zählen dabei nicht mit. Die Entwicklerin hat die Tabellen bereits über einen LEFT JOIN verbunden. Anschließend hat sie alle Zeilen entfernt, in denen der Status der Reservierung nicht „aktiv“ lautet. Bei einem Saal ohne Reservierungen bleibt so keine einzige Zeile übrig.',
    read: {
      question: 'Welche Anforderung erfüllt der neue Bericht noch nicht?',
      choices: ['Er soll die Säle nach ihrer Größe sortieren.', 'Er soll stornierte Plätze gesondert ausweisen.', 'Er soll auch Säle ohne aktive Reservierung aufführen.'],
      correct: 2,
      why: 'Ein Saal mit null aktiven Reservierungen gehört zur Entscheidungsgrundlage und muss deshalb im Bericht bleiben.',
    },
    listening: 'Wir haben uns die Vorschau eben zu dritt angesehen. Saal vier ist jetzt wieder drin, prima. Da steht allerdings eine Eins, obwohl die einzige Reservierung heute früh storniert wurde. Für die Sitzung am Montag reicht es, wenn da eine Null steht. Die Namen der Filme tragen wir diesmal noch von Hand nach.',
    listen: {
      question: 'Was muss bis Montag noch korrigiert werden?',
      choices: ['Die angezeigte Anzahl für Saal vier', 'Die automatische Zuordnung der Filmtitel', 'Die fehlende Zeile für Saal vier'],
      correct: 0,
      why: 'Der Saal erscheint bereits wieder. Nur die Anzahl stimmt noch nicht. Die Filmtitel ergänzt das Team vorerst selbst.',
    },
    lab: {
      code: `SELECT s.id, COUNT(*)
FROM saal AS s
LEFT JOIN reservierung AS r
  ON r.saal_id = s.id AND r.status = 'aktiv'
GROUP BY s.id;`,
      question: 'Welche Änderung zeigt bei fehlenden Treffern 0 an, wenn r.id der Primärschlüssel ist?',
      choices: ['COUNT(s.id) verwenden', 'COUNT(r.id) verwenden', 'Die Statusbedingung in WHERE verschieben'],
      correct: 1,
      why: 'Der LEFT JOIN erhält eine Zeile für jeden Saal ohne Treffer. COUNT(*) zählt auch diese Zeile. COUNT(r.id) überspringt den fehlenden Wert NULL auf der rechten Seite.',
    },
    grammar: {
      sentence: 'Das ist der Saal, in ___ heute niemand einen Platz reserviert hat.',
      answers: ['dem', 'welchem'],
      hint: 'Ergänze das Relativpronomen. Gefragt ist der Ort, an dem etwas passiert.',
      why: '„In“ verlangt hier den Dativ. „Der Saal“ ist maskulin und steht im Singular. Daher heißt es „in dem“ oder etwas förmlicher „in welchem“.',
    },
    words: [
      { de: 'anhand der Zahlen', en: 'based on the figures', example: 'Anhand der Zahlen entscheiden wir über den Saalwechsel.' },
      { de: 'ausgerechnet', en: 'of all things', example: 'Ausgerechnet der kleinste Saal fehlt.' },
      { de: 'die Auswertung', en: 'the analysis or report', example: 'Die Auswertung umfasst alle Vorstellungen.' },
      { de: 'etwas stornieren', en: 'to cancel a booking', example: 'Zwei Gäste haben ihre Plätze storniert.' },
      { de: 'etwas aufführen', en: 'to list something', example: 'Der Bericht führt auch Säle ohne Gäste auf.' },
      { de: 'von Hand nachtragen', en: 'to add manually afterwards', example: 'Die Titel tragen wir später von Hand nach.' },
    ],
    writing: {
      task: 'Bestätige der Kinoleitung per E-Mail, wie du die Anforderungen an den Bericht verstanden hast.',
      check: ['Alle Säle berücksichtigen', 'Den Umgang mit Stornierungen nennen', 'Einen konkreten Kontrollfall anführen'],
      model: 'Guten Tag,\n\nin der Übersicht soll jeder Saal erscheinen. Wir zählen nur aktive Reservierungen für die kommende Woche. Falls etwa die einzige Buchung für Saal vier storniert wurde, bleibt der Saal mit dem Wert null in der Liste. Bitte geben Sie mir kurz Bescheid, ob das Ihren Vorstellungen entspricht.\n\nViele Grüße aus der Entwicklung',
    },
    speaking: {
      task: 'Erkläre einem neuen Teammitglied am Beispiel von Saal vier den Unterschied zwischen einer Zeile und einer Reservierung.',
      check: ['Das Beispiel mit der Stornierung aufgreifen', 'Die erhaltene Zeile erklären', 'Die passende Zählweise begründen'],
      model: 'Stell dir vor, die einzige Reservierung für Saal vier wurde storniert. Wir wollen den Saal trotzdem sehen. Deshalb behalten wir mit dem LEFT JOIN eine Zeile, in der die Buchungsdaten fehlen. Zählen wir alle Zeilen, kommen wir auf eins. Zählen wir nur vorhandene Reservierungsnummern, erhalten wir wie gewünscht null.',
    },
  },
  {
    id: 'code-04',
    track: 'code',
    title: 'Abbruch auf Wunsch',
    intro: 'Verhandle mit dem Produktteam, was beim Abbrechen eines Imports passieren soll.',
    reading: 'Im Mitgliederportal können Vereine bis zu zehntausend Adressen auf einmal importieren. Bisher verschwindet nach einem Klick auf „Abbrechen“ lediglich das Fenster. Im Hintergrund läuft der Import bis zum Ende weiter. Die Sachbearbeiterin startet daraufhin einen zweiten Versuch und erhält zahlreiche Meldungen über doppelte Einträge. Das Produktteam hat nun festgelegt, dass ein angefangener Block noch vollständig gespeichert werden darf. Vor jedem weiteren Block soll das Programm prüfen, ob inzwischen ein Abbruch angefordert wurde. Bereits gespeicherte Adressen bleiben erhalten. Zum Schluss soll das Portal die tatsächlich gespeicherte Anzahl anzeigen, damit die Sachbearbeiterin weiß, wo sie wieder ansetzen kann.',
    read: {
      question: 'Was darf nach einem Klick auf „Abbrechen“ noch passieren?',
      choices: ['Der laufende Block darf noch gespeichert werden.', 'Das Portal darf alle bisherigen Blöcke löschen.', 'Ein zweiter Import darf automatisch starten.'],
      correct: 0,
      why: 'Die Vereinbarung sieht eine Prüfung zwischen den Blöcken vor. Bereits gespeicherte Daten sollen erhalten bleiben.',
    },
    listening: 'Mir wäre wichtig, dass wir die Schaltfläche sofort deaktivieren, sobald jemand draufklickt. Dann merkt man wenigstens, dass sich etwas tut. Solange der letzte Block noch läuft, könnten wir „Abbruch angefordert“ einblenden. Die endgültige Zahl würde ich erst zeigen, wenn vom Server die Bestätigung da ist. Sonst versprechen wir womöglich zu viel.',
    listen: {
      question: 'Wann soll die endgültige Anzahl erscheinen?',
      choices: ['Direkt nach dem Klick', 'Sobald der letzte Block beginnt', 'Nach der Bestätigung durch den Server'],
      correct: 2,
      why: 'Zuerst soll nur der Wunsch nach Abbruch sichtbar sein. Die verlässliche Zahl steht erst nach der Rückmeldung fest.',
    },
    lab: {
      code: `async Task<int> ImportAsync(
    IEnumerable<string[]> blocks,
    CancellationToken token)
{
    int saved = 0;
    foreach (var block in blocks)
    {
        if (token.IsCancellationRequested) break;
        await SaveBlockAsync(block);
        saved += block.Length;
    }
    return saved;
}`,
      question: 'Drei Blöcke enthalten jeweils 100 Adressen. Während der zweite erfolgreich gespeichert wird, wird der Abbruch angefordert. Was gibt die C#-Methode zurück?',
      choices: ['100', '200', '300'],
      correct: 1,
      why: 'Die Methode prüft den Abbruch vor dem Speichern. Der zweite Block wird noch mitgezählt. Vor dem dritten Block beendet break die Schleife.',
    },
    grammar: {
      sentence: 'Die Anzahl darf erst angezeigt werden, nachdem der Server den Abbruch ___ hat.',
      answers: ['bestätigt'],
      hint: 'Setze das Partizip II von „bestätigen“ ein.',
      why: 'Das untrennbare Präfix „be-“ schließt ein zusätzliches „ge-“ aus. Im Nebensatz steht das Hilfsverb „hat“ hinter dem Partizip.',
    },
    words: [
      { de: 'im Hintergrund weiterlaufen', en: 'to keep running in the background', example: 'Der Import läuft im Hintergrund weiter.' },
      { de: 'daraufhin', en: 'in response to that', example: 'Das Fenster verschwand. Daraufhin klickte sie erneut auf Start.' },
      { de: 'den Abbruch anfordern', en: 'to request cancellation', example: 'Ein Klick fordert den Abbruch an.' },
      { de: 'erhalten bleiben', en: 'to be retained', example: 'Die bisherigen Einträge bleiben erhalten.' },
      { de: 'etwas einblenden', en: 'to display something on screen', example: 'Wir blenden einen kurzen Hinweis ein.' },
      { de: 'wieder ansetzen', en: 'to pick up again', example: 'An welcher Stelle kann ich wieder ansetzen?' },
    ],
    writing: {
      task: 'Schreibe einen kurzen Hilfetext für das Mitgliederportal. Sprich die Leser mit „Sie“ an.',
      check: ['Die Wirkung des Klicks erklären', 'Auf bereits gespeicherte Daten eingehen', 'Den Zeitpunkt für einen Neustart nennen'],
      model: 'Wenn Sie auf „Abbrechen“ klicken, schließen wir den laufenden Block noch ab. Ihre bisher gespeicherten Adressen bleiben erhalten. Warten Sie bitte, bis die endgültige Anzahl angezeigt wird. Starten Sie erst dann bei Bedarf einen neuen Import mit den noch fehlenden Adressen.',
    },
    speaking: {
      task: 'Begründe in der Produktbesprechung, warum die Oberfläche zwei verschiedene Meldungen braucht.',
      check: ['Den Wunsch nach schneller Rückmeldung aufgreifen', 'Eine Zwischenmeldung vorschlagen', 'Die Verzögerung der endgültigen Zahl begründen'],
      model: 'Natürlich möchten die Leute sofort sehen, dass der Klick angekommen ist. Deshalb würde ich kurz „Abbruch angefordert“ einblenden. Die genaue Anzahl kennen wir in dem Moment aber noch nicht, weil gerade ein Block gespeichert werden könnte. Sobald der Server antwortet, ersetzen wir den Hinweis durch das endgültige Ergebnis.',
    },
  },
  {
    id: 'code-05',
    track: 'code',
    title: 'Zu spät geliefert',
    intro: 'Rekonstruiere eine vertauschte Reihenfolge und erkläre, welche Suchergebnisse sichtbar bleiben sollen.',
    reading: 'In der Fahrplanauskunft sucht eine Reisende nach Berlin. Bereits nach den ersten drei Buchstaben erscheinen Vorschläge. Kurz nachdem sie den Ortsnamen zu Ende getippt hat, steht plötzlich wieder Bern ganz oben. Die Aufzeichnung zeigt, dass der Browser für „Ber“ und für „Berlin“ jeweils eine Anfrage abschickt. Die Antwort für „Berlin“ trifft zuerst ein. Wenig später überschreibt die ältere Antwort die gerade angezeigten Treffer. Das Team erwägt, vor jeder Anfrage eine kurze Tipp-Pause abzuwarten. Dadurch dürfte die Zahl der Anfragen sinken. Wenn die Reisende zwischendurch innehält, können sich die Antworten allerdings nach wie vor überholen.',
    read: {
      question: 'Warum reicht eine kurze Wartezeit vor dem Absenden allein nicht aus?',
      choices: ['Dadurch erscheint Bern immer zuerst.', 'Auch nach einer Tipp-Pause können mehrere Anfragen unterwegs sein.', 'Dadurch wird eine Suche nach drei Buchstaben unmöglich.'],
      correct: 1,
      why: 'Eine Pause kann Anfragen einsparen. Sie legt aber nicht fest, in welcher Reihenfolge die Antworten eintreffen.',
    },
    listening: 'Bei mir am Schreibtisch ist das nie passiert. Dann hab ich im Test die erste Antwort absichtlich zurückgehalten und die zweite gleich durchgelassen. Kaum hab ich die erste freigegeben, stand wieder Bern da. Wenn wir genau diese Reihenfolge im Test fest vorgeben, müssen wir künftig nicht mehr auf eine zufällig langsame Verbindung hoffen.',
    listen: {
      question: 'Wie hat der Kollege den Fehler zuverlässig ausgelöst?',
      choices: ['Er hat die erste Antwort gezielt verzögert.', 'Er hat zwischen zwei Buchstaben eine Pause gemacht.', 'Er hat beide Anfragen gleichzeitig abgebrochen.'],
      correct: 0,
      why: 'Der Kollege kontrolliert im Test die Reihenfolge der Antworten. Damit hängt das Ergebnis nicht von der tatsächlichen Netzgeschwindigkeit ab.',
    },
    lab: {
      code: `let latest = 0
let city = ""

function startSearch() {
  const id = ++latest
  return (result: string) => {
    if (id === latest) city = result
  }
}

const first = startSearch()
const second = startSearch()
second("Berlin")
first("Bern")
console.log(city)`,
      question: 'Welche Stadt zeigt der TypeScript-Test am Ende an?',
      choices: ['Bern, weil first zuletzt ausgeführt wird', 'Keine, weil beide Antworten verworfen werden', 'Berlin, weil nur die zweite Suche die aktuelle Nummer hat'],
      correct: 2,
      why: 'Jede zurückgegebene Funktion merkt sich ihre eigene Nummer. Beim Aufruf von first ist die aktuelle Nummer bereits 2. Die ältere Antwort darf die Anzeige daher nicht mehr ändern.',
    },
    grammar: {
      sentence: 'Je langsamer die erste Anfrage beantwortet wird, ___ größer ist die Gefahr einer veralteten Anzeige.',
      answers: ['desto', 'umso'],
      hint: 'Vervollständige den zweiteiligen Vergleich mit „je“.',
      why: '„Je … desto …“ und „je … umso …“ beschreiben eine Abhängigkeit. Hinter beiden Teilen steht jeweils ein Komparativ.',
    },
    words: [
      { de: 'die Fahrplanauskunft', en: 'the journey planner', example: 'Die Fahrplanauskunft schlägt mehrere Bahnhöfe vor.' },
      { de: 'eintreffen', en: 'to arrive', example: 'Wann ist die Antwort eingetroffen?' },
      { de: 'etwas überschreiben', en: 'to overwrite something', example: 'Alte Daten überschreiben die aktuellen Treffer.' },
      { de: 'zwischendurch innehalten', en: 'to pause briefly midway', example: 'Beim Tippen hielt sie zwischendurch inne.' },
      { de: 'nach wie vor', en: 'still, as before', example: 'Der Fehler tritt nach wie vor auf.' },
      { de: 'etwas zurückhalten', en: 'to hold something back', example: 'Im Test halten wir die erste Antwort zurück.' },
    ],
    writing: {
      task: 'Beschreibe für die Qualitätssicherung einen wiederholbaren Test mit den Suchbegriffen „Ber“ und „Berlin“.',
      check: ['Die Eingaben ordnen', 'Die Antworten bewusst vertauschen', 'Die erwartete Anzeige festlegen'],
      model: 'Gib zuerst „Ber“ ein und halte die Antwort zurück. Vervollständige den Suchbegriff zu „Berlin“ und lass die zweite Antwort sofort durch. Gib danach die erste Antwort frei. Die Treffer für „Berlin“ müssen weiterhin zu sehen sein, auch wenn die ältere Antwort Bern an erster Stelle enthält.',
    },
    speaking: {
      task: 'Antworte im Team auf den Vorschlag, vor jeder Suche einfach etwas länger zu warten.',
      check: ['Einen Vorteil anerkennen', 'Ein Gegenbeispiel nennen', 'Eine zusätzliche Maßnahme vorschlagen'],
      model: 'Eine kurze Wartezeit finde ich sinnvoll, weil wir damit weniger Anfragen verschicken. Stell dir aber vor, jemand hält mitten im Wort kurz inne und tippt dann weiter. In dem Fall können sich zwei Antworten immer noch überholen. Ich würde deshalb zusätzlich jeder Suche eine Nummer geben und nur die jeweils neueste Antwort anzeigen.',
    },
  },
  {
    id: 'code-06',
    track: 'code',
    title: 'Der letzte Platz',
    intro: 'Unterscheide eine unverbindliche Anzeige von einer erfolgreichen Platzvergabe.',
    reading: 'Für einen Töpferkurs ist noch ein Platz frei. Zwei Interessenten sehen die Anzeige zur selben Zeit und klicken fast gleichzeitig auf „Buchen“. Im bisherigen Ablauf fragt die Anwendung zunächst die Zahl der freien Plätze ab. Ist sie größer als null, zieht die Anwendung in einem getrennten Schritt einen Platz ab und verschickt die Bestätigung. Gestern erhielten auf diese Weise beide Interessenten eine Zusage. Im Kursplan stand anschließend der Wert minus eins. Die Kursleiterin schlägt vor, die Anzeige häufiger zu aktualisieren. Das Entwicklungsteam möchte dagegen die Verfügbarkeit direkt beim Abbuchen prüfen und eine Bestätigung erst nach erfolgreicher Buchung verschicken.',
    read: {
      question: 'Wie konnten beide Interessenten eine Zusage erhalten?',
      choices: ['Die Kursleiterin hatte die Teilnehmerzahl erhöht.', 'Die Bestätigung wurde versehentlich zweimal an dieselbe Person geschickt.', 'Beide Anfragen konnten vor dem ersten Abbuchen noch einen freien Platz sehen.'],
      correct: 2,
      why: 'Zwischen Prüfung und Änderung liegt eine Lücke. Beide Anfragen können die Prüfung bestehen, bevor eine davon den Bestand ändert.',
    },
    listening: 'Wir sollten auch an die Warteliste denken. Wenn beim Buchen kein Platz mehr frei ist, würde ich den Leuten direkt anbieten, sich einzutragen. Automatisch aufnehmen möchte ich sie aber auf keinen Fall. Manche können mit einer kurzfristigen Zusage gar nichts anfangen. Die entscheiden lieber selbst, ob sich das Warten lohnt.',
    listen: {
      question: 'Was wünscht sich die Kursleiterin für Personen, die leer ausgehen?',
      choices: ['Eine automatische Aufnahme in die Warteliste', 'Die Möglichkeit, sich selbst für die Warteliste zu entscheiden', 'Eine feste Zusage für den nächsten Kurs'],
      correct: 1,
      why: 'Die Warteliste soll angeboten werden. Die Betroffenen sollen ausdrücklich selbst entscheiden können.',
    },
    lab: {
      code: `UPDATE kurs
SET frei = frei - 1
WHERE id = 42 AND frei > 0;`,
      question: 'Kurs 42 hat einen freien Platz. Dasselbe SQL-Statement läuft zweimal erfolgreich nacheinander. Wie viele Zeilen ändert der zweite Aufruf?',
      choices: ['Keine Zeile', 'Eine Zeile', 'Zwei Zeilen'],
      correct: 0,
      why: 'Nach dem ersten Aufruf ist frei gleich 0. Die Bedingung trifft beim zweiten Mal nicht mehr zu. Die Anwendung muss die Zahl der geänderten Zeilen auswerten und darf erst nach erfolgreichem Abschluss der Buchung zusagen.',
    },
    grammar: {
      sentence: 'Wenn wir die Zahl der geänderten Zeilen geprüft ___, hätten wir den zweiten Versuch erkannt.',
      answers: ['hätten'],
      hint: 'Bilde einen irrealen Bedingungssatz in der Vergangenheit mit „wir“.',
      why: '„Prüfen“ bildet das Perfekt mit „haben“. Im irrealen Bedingungssatz steht die Form „hätten“ hinter dem Partizip „geprüft“.',
    },
    words: [
      { de: 'die Verfügbarkeit', en: 'the availability', example: 'Beim Buchen prüfen wir die Verfügbarkeit erneut.' },
      { de: 'eine Zusage erhalten', en: 'to receive a confirmation', example: 'Für den Kurs habe ich gestern eine Zusage erhalten.' },
      { de: 'einen Platz vergeben', en: 'to allocate a place', example: 'Wir dürfen den letzten Platz nur einmal vergeben.' },
      { de: 'leer ausgehen', en: 'to miss out', example: 'Trotz des frühen Anrufs ging ich leer aus.' },
      { de: 'sich eintragen', en: 'to sign up', example: 'Sie können sich auf der Warteliste eintragen.' },
      { de: 'kurzfristig', en: 'at short notice', example: 'Kurzfristig ist noch ein Platz frei geworden.' },
    ],
    writing: {
      task: 'Formuliere die Meldung für jemanden, der gerade den letzten Platz verpasst hat. Bleib freundlich und verbindlich.',
      check: ['Die veränderte Verfügbarkeit erklären', 'Den Buchungsstatus eindeutig nennen', 'Die Warteliste als freiwillige Alternative anbieten'],
      model: 'Leider wurde der letzte Platz in der Zwischenzeit vergeben. Ihre Buchung ist deshalb nicht zustande gekommen. Falls Ihnen auch eine kurzfristige Zusage hilft, können Sie sich gern auf der Warteliste eintragen. Wir melden uns dann, sobald ein Platz für Sie frei wird.',
    },
    speaking: {
      task: 'Erkläre der Kursleiterin ohne SQL-Fachbegriffe, weshalb eine aktuellere Anzeige das Problem allein nicht löst.',
      check: ['Zwei gleichzeitige Buchungen veranschaulichen', 'Die Grenze der Anzeige erklären', 'Den Zeitpunkt der Zusage festlegen'],
      model: 'Stellen Sie sich vor, zwei Leute schauen genau im selben Augenblick auf den Kursplan. Selbst eine ganz frische Anzeige zeigt beiden noch den letzten Platz. Deshalb prüfen wir direkt bei der Vergabe, ob er noch frei ist. Erst wenn die Buchung geklappt hat, verschicken wir die Zusage.',
    },
  },
  {
    id: 'code-07',
    track: 'code',
    title: 'Messen statt raten',
    intro: 'Bewerte einen Geschwindigkeitsvergleich und verteidige die Reihenfolge der Ergebnisse.',
    reading: 'Vor dem Versand eines Rundbriefs gleicht ein Python-Skript jede Empfängernummer mit einer langen Sperrliste ab. Beim letzten Lauf dauerte allein dieser Schritt acht Minuten. Ein Kollege schlägt vor, die gesperrten Nummern einmalig in einer Menge abzulegen, damit das Skript beim Nachschlagen nicht jedes Mal die ganze Liste durchsuchen muss. In seinem ersten Vergleich hat er die Menge schon vor Beginn der Zeitmessung aufgebaut. Die Teamleiterin möchte wissen, wie lange der gesamte Abgleich einschließlich der Vorbereitung dauert. Außerdem müssen Reihenfolge und Anzahl der freigegebenen Einträge unverändert bleiben, weil das nächste Programm sie Zeile für Zeile mit einer zweiten Datei zusammenführt.',
    read: {
      question: 'Was fehlt der Teamleiterin für einen fairen Zeitvergleich?',
      choices: ['Die Zustellzeit des Rundbriefs', 'Die Dauer des Zusammenführens beider Dateien', 'Die Zeit für den Aufbau der Menge'],
      correct: 2,
      why: 'Die Vorbereitung gehört zum Abgleich. Wer erst danach die Uhr startet, lässt einen Teil des tatsächlichen Aufwands weg.',
    },
    listening: 'Mit den acht Minuten wäre ich vorsichtig. Gestern lief nebenher noch die Datensicherung, und heute hatten wir den Rechner für uns allein. Können wir beide Varianten noch mal auf derselben Maschine mit derselben Datei laufen lassen? Am besten mehrmals hintereinander. Dann sehen wir auch, wie stark die Zeiten von Lauf zu Lauf schwanken.',
    listen: {
      question: 'Was erschwert den Vergleich der bisherigen Messungen?',
      choices: ['Der Rechner war unterschiedlich stark ausgelastet.', 'Die Empfängernummern waren unterschiedlich sortiert.', 'Eine Variante wurde nur auf Papier durchgespielt.'],
      correct: 0,
      why: 'Die Datensicherung beanspruchte den Rechner während eines Laufs zusätzlich. Das kann die gemessene Dauer beeinflussen.',
    },
    lab: {
      code: `recipients = [8, 3, 8, 5, 2]
blocked = set([3, 5, 5])
allowed = [n for n in recipients if n not in blocked]
print(allowed)`,
      question: 'Welche Nummern liefert das Python-Skript in welcher Reihenfolge?',
      choices: ['[8, 8, 2]', '[8, 2]', '[2, 8, 8]'],
      correct: 0,
      why: 'Die Menge dient nur zum Nachschlagen. Die Schleife durchläuft die ursprüngliche Liste und übernimmt beide Vorkommen der 8 in ihrer ursprünglichen Reihenfolge.',
    },
    grammar: {
      sentence: 'Wir nutzen eine Menge, ___ die gesperrten Nummern schneller nachschlagen zu können.',
      answers: ['um'],
      hint: 'Ergänze die Infinitivkonstruktion, die den Zweck der Änderung angibt.',
      why: 'Mit „um … zu“ lässt sich ein Ziel ausdrücken, wenn dieselben Personen handeln. Beim Modalverb steht „zu“ vor „können“.',
    },
    words: [
      { de: 'etwas mit etwas abgleichen', en: 'to check something against something else', example: 'Wir gleichen die Nummern mit der Sperrliste ab.' },
      { de: 'der Aufwand', en: 'the effort or overhead', example: 'Wie hoch ist der Aufwand für die Vorbereitung?' },
      { de: 'etwas nachschlagen', en: 'to look something up', example: 'Jede Nummer wird nur einmal nachgeschlagen.' },
      { de: 'einschließlich der Vorbereitung', en: 'including preparation', example: 'Der Lauf dauerte einschließlich der Vorbereitung zwei Minuten.' },
      { de: 'ausgelastet sein', en: 'to be busy or running at capacity', example: 'Während der Sicherung war der Rechner stark ausgelastet.' },
      { de: 'von Lauf zu Lauf schwanken', en: 'to vary from run to run', example: 'Die Messwerte schwanken von Lauf zu Lauf.' },
    ],
    writing: {
      task: 'Entwirf einen kurzen Versuchsplan, mit dem sich das alte und das neue Skript vergleichen lassen.',
      check: ['Gleiche Ausgangsbedingungen festlegen', 'Die Vorbereitung einbeziehen', 'Die Ergebnisse inhaltlich vergleichen'],
      model: 'Beide Varianten laufen mehrmals auf demselben Rechner mit derselben Eingabedatei. Währenddessen pausiert die Datensicherung. Wir starten die Uhr jeweils vor der Vorbereitung und stoppen sie nach dem Abgleich. Abschließend vergleichen wir beide Ausgabedateien Zeile für Zeile, damit uns auch fehlende oder vertauschte Einträge auffallen.',
    },
    speaking: {
      task: 'Ein Kollege möchte auch die Empfängerliste in eine Menge umwandeln. Erkläre ihm, was dabei verloren gehen könnte.',
      check: ['Den Nutzen für die Sperrliste erklären', 'Eine doppelte Nummer als Beispiel nennen', 'Die Folge für die nächste Verarbeitung erläutern'],
      model: 'Für die Sperrliste ist eine Menge praktisch. Da interessiert uns nur, ob eine Nummer gesperrt ist. Kommt aber die Acht bei den Empfängern zweimal vor, würde sie in einer Menge nur einmal stehen. Uns würde anschließend eine Zeile fehlen, und die Zuordnung zur zweiten Datei könnte durcheinandergeraten.',
    },
  },
  {
    id: 'code-08',
    track: 'code',
    title: 'Eine Momentaufnahme',
    intro: 'Erkläre, wann C# eine LINQ-Abfrage auswertet und wie man einen früheren Stand festhält.',
    reading: 'Jeden Morgen verschickt die Werkstatt eine Liste aller offenen Reparaturaufträge an die Schichtleitung. Die Liste soll genau den Stand bei Schichtbeginn wiedergeben. Dafür bereitet ein Dienst um Punkt neun eine LINQ-Abfrage über eine Liste im Arbeitsspeicher vor. Anschließend erstellt derselbe Dienst eine Zusammenfassung, nimmt weitere Aufträge in die Liste auf und schreibt erst danach die gefilterten Auftragsnummern in eine Datei. In der Datei von heute taucht ein Fahrrad auf, das erst um fünf nach neun abgegeben wurde. Der Zeitstempel im Dateinamen stimmt. Bei der Fehlersuche stellt sich nun die Frage, wann der Dienst die Auftragsnummern tatsächlich aus der Liste liest.',
    read: {
      question: 'Was ist laut Werkstatt für den Inhalt der Datei ausschlaggebend?',
      choices: ['Welche Aufträge um neun Uhr offen waren', 'Welche Aufträge beim Speichern der Datei offen waren', 'Welche Aufträge im Laufe der Schicht hinzukamen'],
      correct: 0,
      why: 'Die Schichtleitung braucht eine Momentaufnahme bei Schichtbeginn. Ein späterer Schreibvorgang darf den Inhalt nicht mehr verändern.',
    },
    listening: 'Bevor wir jetzt sämtliche Auftragsdaten kopieren, lass uns noch mal überlegen, was die Schichtleitung wirklich braucht. Ich hab eben nachgefragt. Die Nummern reichen völlig aus. Die Namen und die genauen Beschreibungen schaut sich die Kollegin bei Bedarf im System an. Wir könnten also gleich zu Beginn nur die passenden Nummern in einer eigenen Liste festhalten.',
    listen: {
      question: 'Was empfiehlt die Kollegin nach ihrer Rückfrage?',
      choices: ['Alle Auftragsdaten in die Datei schreiben', 'Die Abfrage erst nach der Zusammenfassung festlegen', 'Nur die benötigten Nummern gleich zu Beginn sammeln'],
      correct: 2,
      why: 'Die Schichtleitung kann Einzelheiten später nachsehen. Eine eigene Liste der Nummern reicht für den vereinbarten Zweck aus.',
    },
    lab: {
      code: `var ids = new List<int> { 2, 3, 4 };
var query = ids.Where(id => id % 2 == 0);
var snapshot = query.ToList();
ids.Add(6);

Console.WriteLine(query.Count());
Console.WriteLine(snapshot.Count);`,
      question: 'Welche Zahlen gibt dieses C#-Programm der Reihe nach aus?',
      choices: ['2 und 2', '3 und 3', '3 und 2'],
      correct: 2,
      why: 'Where beschreibt zunächst nur den Filter. ToList sammelt sofort die Werte 2 und 4. Das spätere Count() wertet die Abfrage erneut aus und findet zusätzlich die 6.',
    },
    grammar: {
      sentence: 'Erst nachdem der Dienst weitere Aufträge aufgenommen ___, schrieb er die Datei.',
      answers: ['hatte'],
      hint: 'Drücke die frühere Handlung im Plusquamperfekt aus.',
      why: 'Das Schreiben steht im Präteritum. Die Aufnahme der Aufträge lag noch weiter zurück. Dafür steht im Nebensatz „aufgenommen hatte“.',
    },
    words: [
      { de: 'die Momentaufnahme', en: 'the snapshot', example: 'Eine Momentaufnahme zeigt den Stand um neun Uhr.' },
      { de: 'den Stand wiedergeben', en: 'to reflect the state at a given time', example: 'Die Datei gibt den Stand bei Schichtbeginn wieder.' },
      { de: 'im Arbeitsspeicher', en: 'in memory', example: 'Die Liste liegt im Arbeitsspeicher.' },
      { de: 'erst im Nachhinein', en: 'only in retrospect', example: 'Der Unterschied fiel uns erst im Nachhinein auf.' },
      { de: 'bei Bedarf', en: 'if needed', example: 'Die Beschreibung lässt sich bei Bedarf nachsehen.' },
      { de: 'etwas festhalten', en: 'to record or capture something', example: 'Wir halten die Nummern in einer eigenen Liste fest.' },
    ],
    writing: {
      task: 'Dokumentiere für das Entwicklungsteam, an welcher Stelle die Nummern gesammelt werden sollen und warum.',
      check: ['Den maßgeblichen Zeitpunkt nennen', 'Das verzögerte Auslesen erläutern', 'Eine konkrete Änderung in C# vorschlagen'],
      model: 'Die Datei muss den Stand um neun Uhr wiedergeben. Bisher legen wir zu diesem Zeitpunkt nur den Filter fest. Da die Liste erst beim Schreiben ausgelesen wird, gelangen spätere Aufträge in die Datei. Wir sollten direkt bei Schichtbeginn die gefilterten Nummern mit ToList() sammeln und anschließend diese Kopie verwenden.',
    },
    speaking: {
      task: 'Erkläre der Schichtleitung ohne Programmierbegriffe, weshalb das später abgegebene Fahrrad auf der Liste stand.',
      check: ['Das Fahrrad als Beispiel aufgreifen', 'Zwei Zeitpunkte unterscheiden', 'Die geplante Lösung verständlich machen'],
      model: 'Um neun haben wir bisher nur festgelegt, welche Art von Aufträgen auf die Liste gehört. Tatsächlich abgeschrieben haben wir die Nummern erst ein paar Minuten später. Da war der Auftrag für das Fahrrad von fünf nach neun schon dabei. Künftig halten wir alle Nummern um Punkt neun fest, auch wenn wir die Datei erst später verschicken.',
    },
  },
  {
    id: 'code-09',
    track: 'code',
    title: 'Die nächste Seite',
    intro: 'Lege für ein Archiv eine eindeutige Sortierung fest und prüfe den Übergang zwischen zwei Seiten.',
    reading: 'Das Stadtarchiv veröffentlicht jeden Monat mehrere digitalisierte Briefe auf einmal. Alle Briefe eines solchen Pakets tragen denselben Veröffentlichungstag. Auf der Website stehen die jüngsten Veröffentlichungen oben. Nach jeweils zwanzig Einträgen können Besucher weitere Briefe laden. Bisher fordert der Browser beim Nachladen nur Briefe an, deren Datum vor dem letzten sichtbaren Datum liegt. Enthält ein Paket mehr als zwanzig Briefe, kann auf diese Weise ein Teil davon unerreichbar bleiben. Die Archivarin möchte die gewohnte Reihenfolge nach Datum beibehalten. Für Briefe vom selben Tag hat sie nichts dagegen, wenn die jeweils höhere, eindeutig vergebene Archivnummer zuerst erscheint.',
    read: {
      question: 'Wann können Briefe im bisherigen Verfahren übergangen werden?',
      choices: ['Wenn eine Seite weniger als zwanzig Briefe enthält', 'Wenn sich Briefe desselben Tages über eine Seitengrenze verteilen', 'Wenn die Archivnummern ohne Lücken vergeben wurden'],
      correct: 1,
      why: 'Ein Filter auf frühere Tage überspringt alle noch ungelesenen Briefe mit demselben Datum wie der letzte sichtbare Brief.',
    },
    listening: 'Ich hab für den Test ein kleines Paket mit sechs Briefen angelegt. Zeigen wir ausnahmsweise nur zwei pro Seite an, dann müssen wir zweimal nachladen. Mir ist wichtig, dass wir am Ende wirklich alle sechs Nummern vergleichen. Wenn ein Brief doppelt auftaucht und dafür ein anderer fehlt, stimmt die Gesamtzahl ja trotzdem.',
    listen: {
      question: 'Warum genügt es nicht, am Ende sechs Einträge zu zählen?',
      choices: ['Die Testseite zeigt immer nur einen Brief.', 'Die Zahl der Briefe ändert sich während des Tests.', 'Eine doppelte Nummer könnte eine fehlende verdecken.'],
      correct: 2,
      why: 'Auch bei der richtigen Gesamtzahl kann die Liste unvollständig sein. Ein Vergleich der einzelnen Nummern deckt das auf.',
    },
    lab: {
      code: `SELECT nr, tag
FROM brief
WHERE tag < '2026-03-10'
   OR (tag = '2026-03-10' AND nr < 8)
ORDER BY tag DESC, nr DESC
LIMIT 2;`,
      question: 'Am 10. März gibt es die Nummern 9, 8 und 7, am 9. März die Nummern 6 und 5. Welche Nummern liefert diese SQL-Abfrage?',
      choices: ['7 und 6', '8 und 7', '6 und 5'],
      correct: 0,
      why: 'Nummer 8 ist der letzte bereits sichtbare Brief. Vom selben Tag bleibt nur die 7 übrig. Danach folgt vom Vortag zuerst die 6.',
    },
    grammar: {
      sentence: 'Wir suchen die Briefe, ___ Veröffentlichungsdatum mit dem des letzten Eintrags übereinstimmt.',
      answers: ['deren'],
      hint: 'Das Relativpronomen drückt Zugehörigkeit aus und bezieht sich auf ein Wort im Plural.',
      why: '„Deren“ ist hier der Genitiv Plural des Relativpronomens. Das Datum gehört zu den Briefen. Beim Singular „der Brief“ hieße es „dessen“.',
    },
    words: [
      { de: 'die Reihenfolge beibehalten', en: 'to keep the order', example: 'Das Archiv möchte die bisherige Reihenfolge beibehalten.' },
      { de: 'eindeutig vergeben', en: 'to assign uniquely', example: 'Jede Archivnummer wird eindeutig vergeben.' },
      { de: 'weitere Einträge nachladen', en: 'to load additional entries', example: 'Beim Scrollen laden wir weitere Einträge nach.' },
      { de: 'etwas übergehen', en: 'to skip or overlook something', example: 'Beim Seitenwechsel wurden zwei Briefe übergangen.' },
      { de: 'ausnahmsweise', en: 'as an exception', example: 'Heute zeigen wir ausnahmsweise nur zwei Treffer an.' },
      { de: 'mit etwas übereinstimmen', en: 'to match something', example: 'Das Datum stimmt mit dem Eintrag im Katalog überein.' },
    ],
    writing: {
      task: 'Halte als Abnahmekriterien fest, wie sich das Archiv beim Nachladen von Briefen verhalten muss.',
      check: ['Beide Sortiermerkmale nennen', 'Den Übergang innerhalb eines Tages beschreiben', 'Vollständigkeit und Eindeutigkeit fordern'],
      model: 'Die jüngsten Briefe erscheinen zuerst. Bei gleichem Datum steht die höhere Archivnummer weiter oben. Endet eine Seite mitten in einem Paket, beginnt die nächste Seite mit den übrigen Briefen desselben Tages. Bei unverändertem Bestand muss jede Archivnummer genau einmal in der vollständigen Ergebnisliste vorkommen.',
    },
    speaking: {
      task: 'Schlage der Archivarin eine Lösung für die fehlenden Briefe vor. Nutze das Beispiel mit der Nummer acht.',
      check: ['Die Ursache ohne Fachbegriffe erklären', 'Datum und Nummer verbinden', 'Ein konkretes Beispiel durchspielen'],
      model: 'Bisher haben wir uns nur den Tag des letzten Briefs gemerkt und dann gleich beim Vortag weitergemacht. Jetzt merken wir uns zusätzlich die Nummer. Wenn Sie etwa bei Nummer acht aufhören, zeigen wir Ihnen zuerst noch die Sieben vom selben Tag. Erst danach geht es mit den älteren Briefen weiter.',
    },
  },
  {
    id: 'code-10',
    track: 'code',
    title: 'Zweimal Müller',
    intro: 'Unterscheide sichtbare Schreibweisen von ihrer technischen Darstellung und erkläre die Folgen für eine Namenssuche.',
    reading: 'Nach dem Umzug einer Bibliothek in ein neues Verwaltungssystem meldet sich eine Leserin am Schalter. Auf ihrem Ausweis steht „Müller“, und genau so erscheint der Name auch im Katalog. Trotzdem liefert die Eingabe über die Tastatur keinen Treffer. Kopiert die Mitarbeiterin den Namen dagegen direkt aus dem alten Datensatz, findet sie das Konto sofort. Beim Vergleich der Zeichen zeigt sich ein Unterschied. In einer Datei ist das ü als einzelnes Zeichen gespeichert, in der anderen als u mit einem nachfolgenden Zeichen für die beiden Punkte. Die Bibliothek möchte solche Varianten bei der Suche gleich behandeln, die ursprüngliche Schreibweise in den Datensätzen aber bewahren.',
    read: {
      question: 'Welche Lösung entspricht dem Wunsch der Bibliothek?',
      choices: ['Beide Namen für den Vergleich vereinheitlichen und die Originale behalten', 'Alle Umlaute in den gespeicherten Namen durch einfache Vokale ersetzen', 'Die Suche künftig nur noch über kopierte Namen erlauben'],
      correct: 0,
      why: 'Für die Suche genügt eine gemeinsame Darstellung der Vergleichswerte. Die gespeicherten Originale können dabei unverändert bleiben.',
    },
    listening: 'Eine Sache noch, bevor wir das morgen vorführen. Bitte nimm auch den Namen Muller ohne die beiden Punkte in unseren Test auf. Das ist schließlich ein eigener Familienname. Wir wollen nur die zwei Darstellungen desselben Umlauts zusammenbringen. Ob wir irgendwann zusätzlich nach ähnlich klingenden Namen suchen, besprechen wir lieber gesondert.',
    listen: {
      question: 'Welcher zusätzliche Test ist vor der Vorführung gewünscht?',
      choices: ['Müller und Mueller sollen immer denselben Treffer liefern.', 'Muller ohne Umlaut soll von Müller unterscheidbar bleiben.', 'Alle ähnlich klingenden Namen sollen gemeinsam erscheinen.'],
      correct: 1,
      why: 'Die Vereinbarung betrifft allein die technische Darstellung des Umlauts. Die Suche nach ähnlichen Namen wäre eine andere Funktion.',
    },
    lab: {
      code: `from unicodedata import normalize

a = "Müller"
b = "Mu\\u0308ller"
print(a == b)
print(normalize("NFC", a) == normalize("NFC", b))`,
      question: 'Was ergibt der direkte Vergleich in Python und was ergibt der Vergleich nach der Normalisierung?',
      choices: ['Beide Vergleiche ergeben True.', 'Zuerst False, dann True.', 'Beide Vergleiche ergeben False.'],
      correct: 1,
      why: 'Die ursprünglichen Zeichenfolgen sind verschieden. NFC führt das u und das kombinierende Zeichen für die Punkte hier zum gleichen ü zusammen, das bereits in a steht.',
    },
    grammar: {
      sentence: 'Die Suche soll auch bei unterschiedlich ___ Umlauten funktionieren.',
      answers: ['gespeicherten'],
      hint: 'Verwende das Partizip II von „speichern“ wie ein Adjektiv. Beachte den Kasus nach „bei“.',
      why: '„Bei“ verlangt den Dativ. Das als Adjektiv verwendete Partizip erhält im Dativ Plural die Endung „-en“, hier also „gespeicherten“.',
    },
    words: [
      { de: 'der Datensatz', en: 'the data record', example: 'Der alte Datensatz enthält noch die ursprüngliche Adresse.' },
      { de: 'die Schreibweise', en: 'the spelling', example: 'Bitte überprüfen Sie die Schreibweise Ihres Namens.' },
      { de: 'etwas vereinheitlichen', en: 'to standardize something', example: 'Für den Vergleich vereinheitlichen wir die Darstellung.' },
      { de: 'etwas bewahren', en: 'to preserve something', example: 'Wir bewahren den Namen in seiner ursprünglichen Form.' },
      { de: 'die Zeichenfolge', en: 'the character sequence', example: 'Beide Zeichenfolgen sehen auf dem Bildschirm gleich aus.' },
      { de: 'etwas gesondert besprechen', en: 'to discuss something separately', example: 'Die Suche nach ähnlichen Namen besprechen wir gesondert.' },
    ],
    writing: {
      task: 'Schreibe der Bibliothek eine kurze Antwort auf die Meldung zur Namenssuche.',
      check: ['Die überraschende Ursache verständlich machen', 'Den Umgang mit Originaldaten erklären', 'Die Grenze der Änderung nennen'],
      model: 'Guten Tag,\n\nder Umlaut in „Müller“ kann im Computer auf zwei verschiedene Arten gespeichert sein, obwohl er gleich aussieht. Wir werden beide Formen bei der Suche gleich behandeln. Die Namen in Ihren Datensätzen bleiben unverändert. „Muller“ ohne Umlaut bleibt weiterhin ein eigener Suchbegriff. Vielen Dank für Ihren Hinweis!',
    },
    speaking: {
      task: 'Führe einer Kollegin mündlich vor, wie sie die korrigierte Suche prüfen kann.',
      check: ['Zwei Eingabewege vergleichen', 'Das erwartete Suchergebnis nennen', 'Einen Gegenfall prüfen'],
      model: 'Tipp zuerst Müller mit ü ein und merk dir die Kontonummer. Jetzt kopierst du den Namen aus dem alten Datensatz und suchst noch einmal. Beide Male sollte dasselbe Konto erscheinen. Probier dann bitte noch Muller ohne die Punkte aus. Damit solltest du das Konto von Frau Müller nicht finden.',
    },
  },
  {
    id: 'code-11',
    track: 'code',
    title: 'Leer oder fehlgeschlagen?',
    intro: 'Entwirf mit dem Support eindeutige Meldungen für verschiedene Zustände einer Anwendung.',
    reading: 'In einer App für Paketboten steht morgens gelegentlich „Heute keine Touren“, obwohl längst Aufträge vorliegen. Die Ursache ist eine fehlgeschlagene Verbindung zur Zentrale. Bisher prüft die Oberfläche lediglich, ob die Liste der Touren leer ist. Unmittelbar nach dem Start, nach einem Verbindungsfehler und nach einer erfolgreichen Antwort ohne Aufträge sieht diese Liste gleich aus. Der Support erhält deshalb jeden Montag mehrere Anrufe. Im Entwicklungsteam steht zur Diskussion, den Zustand der Anfrage ausdrücklich zu speichern. Nur wenn die Zentrale erfolgreich geantwortet hat und dabei keine Aufträge gemeldet wurden, darf die App einen freien Tag in Aussicht stellen.',
    read: {
      question: 'Wann ist die Meldung „Heute keine Touren“ gerechtfertigt?',
      choices: ['Sobald nach dem Start eine leere Liste vorliegt', 'Wenn die Verbindung zur Zentrale abbricht', 'Wenn die Zentrale erfolgreich eine leere Liste geliefert hat'],
      correct: 2,
      why: 'Eine leere Liste allein gibt keine Auskunft über den Stand der Anfrage. Erst die erfolgreiche Antwort bestätigt, dass keine Touren vorliegen.',
    },
    listening: 'Der neue Hinweis ist schon viel besser. Nur das Wort Netzwerkfehler hilft den Fahrern unterwegs wenig. Könnten wir gleich dazuschreiben, was sie als Nächstes tun können? Ich denke da an eine Schaltfläche, mit der sie die Touren noch einmal abrufen. Dann müssen sie bei schlechtem Empfang nicht jedes Mal die ganze App schließen.',
    listen: {
      question: 'Welche Ergänzung schlägt der Support vor?',
      choices: ['Eine ausführlichere technische Fehlernummer', 'Eine Möglichkeit, die Anfrage direkt zu wiederholen', 'Einen automatischen Neustart der gesamten App'],
      correct: 1,
      why: 'Die Fahrer sollen die Touren direkt erneut abrufen können. Dafür soll eine Schaltfläche zur Verfügung stehen.',
    },
    lab: {
      code: `type State =
  | { kind: "loading" }
  | { kind: "error", message: string }
  | { kind: "ready", routes: string[] }

function label(state: State) {
  if (state.kind === "loading") return "Lädt …"
  if (state.kind === "error") return state.message
  return state.routes.length ? "Touren" : "Heute keine Touren"
}`,
      question: 'Weshalb erlaubt TypeScript in der letzten Zeile der Funktion den Zugriff auf routes?',
      choices: ['Jeder Zustand erhält automatisch eine leere Liste.', 'TypeScript ergänzt die Liste beim Aufruf von label.', 'Beide Zustände ohne routes haben die Funktion schon verlassen.'],
      correct: 2,
      why: 'Anhand von kind kann TypeScript die Varianten unterscheiden. Nach den beiden frühen Rückgaben bleibt nur die Variante ready übrig, in der routes vorhanden ist.',
    },
    grammar: {
      sentence: 'Die App zeigt „Heute keine Touren“ an, ___ die Verbindung fehlgeschlagen ist.',
      answers: ['obwohl', 'obgleich', 'obschon', 'wenngleich'],
      hint: 'Gesucht ist eine Konjunktion für einen unerwarteten Gegensatz. Der Nebensatz räumt einen Umstand ein.',
      why: '„Obwohl“ leitet einen konzessiven Nebensatz ein. Die Anzeige widerspricht der Erwartung, dass man ohne Verbindung keine verlässliche Auskunft bekommt.',
    },
    words: [
      { de: 'fehlschlagen', en: 'to fail', example: 'Der erste Versuch ist fehlgeschlagen.' },
      { de: 'vorliegen', en: 'to be available', example: 'Sobald neue Aufträge vorliegen, erscheint ein Hinweis.' },
      { de: 'etwas in Aussicht stellen', en: 'to hold out the prospect of something', example: 'Die Meldung stellt einen freien Tag in Aussicht.' },
      { de: 'der Empfang', en: 'the signal reception', example: 'Im Hof ist der Empfang besonders schlecht.' },
      { de: 'etwas erneut abrufen', en: 'to fetch something again', example: 'Sie können die Touren jederzeit erneut abrufen.' },
      { de: 'verlässlich', en: 'reliable', example: 'Ohne Antwort haben wir keine verlässlichen Informationen.' },
    ],
    writing: {
      task: 'Verfasse drei kurze Texte für die App, jeweils einen während des Ladens, bei einer Störung und bei einem bestätigten leeren Ergebnis.',
      check: ['Das laufende Laden erkennbar machen', 'Bei einer Störung eine Handlung anbieten', 'Nur im Erfolgsfall eine leere Tourenliste bestätigen'],
      model: 'Wir rufen Ihre Touren ab. Bitte warten Sie einen Moment.\n\nDie Zentrale ist gerade nicht erreichbar. Prüfen Sie bitte Ihren Empfang und tippen Sie auf „Erneut versuchen“.\n\nIhre Tourenliste ist aktuell. Für heute sind Ihnen keine Touren zugeteilt.',
    },
    speaking: {
      task: 'Erkläre dem Support, wie sich die geänderte App bei schlechtem Empfang verhält.',
      check: ['Die frühere Verwechslung erklären', 'Die neue Meldung beschreiben', 'Den nächsten Schritt für die Fahrer nennen'],
      model: 'Bisher sah eine unterbrochene Verbindung genauso aus wie eine erfolgreiche Antwort ohne Touren. Das war missverständlich. Wenn der Empfang jetzt ausfällt, zeigen wir eine Störung an. Sobald die Fahrer wieder Empfang haben, können sie direkt auf „Erneut versuchen“ tippen. Dazu müssen sie die App nicht mehr schließen.',
    },
  },
  {
    id: 'code-12',
    track: 'code',
    title: 'Der strittige Cent',
    intro: 'Kläre eine Rundungsregel mit der Buchhaltung und halte sie als überprüfbare Vereinbarung fest.',
    reading: 'Ein Copyshop berechnet für einen bestimmten Auftrag vor der Rundung einen Betrag von 2,345 Euro. Auf dem alten Kassenbon stehen 2,35 Euro, in der Vorschau des neuen Programms dagegen 2,34 Euro. Die Buchhalterin bittet um eine Erklärung, bevor sie weitere Beispielfälle prüft. Das Team hat für die Berechnung in C# bereits den Zahlentyp decimal gewählt. Offen ist jedoch, wie mit Beträgen umzugehen ist, die genau in der Mitte zwischen zwei Centwerten liegen. Für diesen Tarif hat der Betrieb vereinbart, bei positiven Beträgen in solchen Fällen immer den höheren Centwert zu nehmen. Die Regel für spätere Gutschriften wird getrennt festgelegt.',
    read: {
      question: 'Welche Entscheidung hat der Copyshop für diesen Tarif bereits getroffen?',
      choices: ['Alle Beträge werden grundsätzlich aufgerundet.', 'Bei positiven Beträgen genau auf der Hälfte gilt der höhere Centwert.', 'Für Gutschriften gilt immer der niedrigere Centwert.'],
      correct: 1,
      why: 'Die Vereinbarung betrifft positive Beträge genau zwischen zwei Centwerten. Außerhalb dieser Mitte gilt die gewöhnliche Rundung zum näheren Wert.',
    },
    listening: 'Probier bitte auch einen Betrag aus, bei dem sich die beiden Verfahren einig sind. Sonst merken wir am Ende gar nicht, dass die neue Funktion grundsätzlich aufrundet. Ich würde einmal knapp unter der Mitte anfangen, dann den genauen Grenzfall prüfen und zum Schluss noch einen Betrag knapp darüber nehmen. Die drei Belege hätte ich gern nebeneinander.',
    listen: {
      question: 'Warum möchte die Buchhalterin zusätzlich einen Betrag knapp unter der Mitte prüfen?',
      choices: ['Um versehentliches Aufrunden aller Beträge zu entdecken', 'Um den Tarif für Gutschriften festzulegen', 'Um die Zahl der Belege zu verringern'],
      correct: 0,
      why: 'Knapp unter der Mitte muss zum niedrigeren Centwert gerundet werden. So fällt eine Funktion auf, die unabhängig vom Abstand immer aufrundet.',
    },
    lab: {
      code: `decimal amount = 2.345m;
var a = Math.Round(amount, 2, MidpointRounding.ToEven);
var b = Math.Round(amount, 2, MidpointRounding.AwayFromZero);
Console.WriteLine(a);
Console.WriteLine(b);`,
      question: 'Welche Beträge berechnet C# für a und b?',
      choices: ['Beide Male 2,35', 'Für a 2,34 und für b 2,35', 'Für a 2,35 und für b 2,34'],
      correct: 1,
      why: 'Der Wert liegt genau in der Mitte. ToEven wählt den Nachbarn mit gerader letzter Ziffer, hier die 4. AwayFromZero wählt in diesem Fall den größeren Abstand zu null, also 2,35.',
    },
    grammar: {
      sentence: 'Bei einem ___ Betrag genau zwischen zwei Centwerten wählen wir den höheren Wert.',
      answers: ['positiven'],
      hint: 'Setze das Adjektiv „positiv“ mit der passenden Endung ein.',
      why: 'Nach „bei“ steht der Dativ. Hinter „einem“ trägt das Adjektiv im Dativ Singular die Endung „-en“.',
    },
    words: [
      { de: 'der Kassenbon', en: 'the till receipt', example: 'Auf dem Kassenbon steht ein anderer Betrag.' },
      { de: 'auf zwei Stellen runden', en: 'to round to two decimal places', example: 'Wir runden den Endbetrag auf zwei Stellen nach dem Komma.' },
      { de: 'die Gutschrift', en: 'the credit note', example: 'Für die Gutschrift brauchen wir noch eine eigene Regel.' },
      { de: 'der Grenzfall', en: 'the boundary case', example: 'Mit diesem Betrag prüfen wir den Grenzfall.' },
      { de: 'knapp unter der Grenze liegen', en: 'to fall just below the threshold', example: 'Der erste Messwert liegt knapp unter der Grenze.' },
      { de: 'sich einig sein', en: 'to be in agreement', example: 'Bei der Rundung positiver Beträge sind wir uns einig.' },
    ],
    writing: {
      task: 'Schreibe der Buchhalterin eine Testnotiz für die Beträge 2,344 Euro, 2,345 Euro und 2,346 Euro.',
      check: ['Drei korrekte Ergebnisse angeben', 'Den Grenzfall begründen', 'Die noch offene Frage abgrenzen'],
      model: 'Für den vereinbarten Tarif erwarten wir bei 2,344 Euro einen Endbetrag von 2,34 Euro. Sowohl 2,345 als auch 2,346 Euro ergeben 2,35 Euro. Der mittlere Betrag liegt genau zwischen zwei Centwerten. Hier wählen wir wie vereinbart den höheren Wert. Wie wir bei Gutschriften vorgehen, ist noch offen.',
    },
    speaking: {
      task: 'Erkläre dem Inhaber, wie zwei Programme trotz derselben Ausgangszahl auf unterschiedliche Endbeträge kommen.',
      check: ['Die genaue Mitte veranschaulichen', 'Beide Rundungsregeln gegenüberstellen', 'Die Änderung für den Tarif nennen'],
      model: 'Der Betrag liegt genau in der Mitte zwischen 2,34 und 2,35 Euro. Die Vorschau wählt in so einem Fall die gerade Centzahl, also 2,34 Euro. Ihre bisherige Kasse rundet bei positiven Beträgen in der Mitte auf. Diese Regel übernehmen wir für den Tarif, sodass auch die Vorschau 2,35 Euro anzeigt.',
    },
  },
]
