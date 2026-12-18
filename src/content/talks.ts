import type { Track } from '../types'

export interface Talk {
  id:string
  track:Track
  title:string
  audience:string
  situation:string
  steps:[string,string,string,string]
  starters:[string,string,string,string]
  questions:[string,string]
  model:string
  answers:[string,string]
}

export const talks:Talk[]=[
  {
    id:'platz',
    track:'alltag',
    title:'Ein Platz für alle',
    audience:'Bürgerversammlung',
    situation:'Auf dem Platz vor der Bücherei stehen sechs Autos. Der Stadtteil darf die Fläche für einen Sommer anders nutzen. Die Geschäfte brauchen morgens Platz für Lieferungen.',
    steps:[
      'Wem fehlt aus deiner Sicht Platz vor der Bücherei?',
      'Welche zwei Nutzungen kannst du dir für den Sommer vorstellen?',
      'Wie würdest du die Interessen der Geschäfte berücksichtigen?',
      'Welchen Versuch empfiehlst du und wie wertest du ihn aus?',
    ],
    starters:[
      'Wer vor der Bücherei auf jemanden wartet, …',
      'Neben einer Fläche zum Spielen käme auch …',
      'Den Geschäften wäre schon geholfen, wenn …',
      'Nach dem ersten Monat sollten wir prüfen, ob …',
    ],
    questions:[
      'Wo sollen Menschen aussteigen, die nur ein paar Schritte zu Fuß gehen können?',
      'Was würden Sie ändern, wenn die Geschäfte auch am Nachmittag Lieferungen erwarten?',
    ],
    model:'Haben Sie schon einmal vor unserer Bücherei auf jemanden gewartet? Gestern sah ich dort einen älteren Herrn, der sich auf eine Fensterbank setzen musste. Auf dem ganzen Platz gibt es keine einzige Bank. Eine Mutter, die gerade mit ihren Kindern aus der Bücherei kam, wollte ihm helfen. Aber wohin sollte sie ihn führen? Das nächste Café ist zwei Straßen weiter. Diesen Sommer könnten wir dort, wo heute sechs Autos stehen, entweder eine kleine Spielfläche einrichten oder einen schattigen Treffpunkt schaffen. Für die Spielfläche spricht, dass es im Viertel viele Familien gibt. Gerade die Kleinen hätten sicher ihren Spaß daran, mit Kreide Straßen auf den Boden zu malen. Von Tischen und Bänken hätten allerdings auch diejenigen etwas, die einfach in Ruhe Zeitung lesen möchten. Warum geben wir den Kindern also nicht eine eigene Ecke an einem der Tische? Aus der Bücherei könnten sie sich ein Spiel ausleihen und gleich draußen loslegen. Damit die Geschäfte weiterhin ihre Ware bekommen, würde ich den vorderen Teil bis zehn Uhr für Lieferungen freihalten. Danach könnten wir dort Klappstühle aufstellen. Die Buchhändlerin hat schon angeboten, sie abends wieder hereinzuholen. Mein Vorschlag wäre, vier Wochen lang den Treffpunkt auszuprobieren. In dieser Zeit legen wir an der Ausleihe einen kleinen Plan des Platzes aus. Darauf kann jeder einzeichnen, wo es eng wurde oder noch ein Sitzplatz fehlt. Anschließend besprechen wir mit den Geschäften und den Besuchern, was sich bewährt hat und was wir für den restlichen Sommer ändern sollten.',
    answers:[
      'Direkt neben dem Eingang würde ich eine kurze Haltezone vorsehen. Dort könnten Fahrgäste den ganzen Tag über einsteigen und aussteigen. Dafür würde ich auf einen Tisch verzichten, zumal der Weg zur Tür ohnehin frei bleiben muss.',
      'Dann würde ich mit den Geschäften ein zweites Zeitfenster vereinbaren. Wäre das zum Beispiel von zwei bis drei, könnten wir die Klappstühle in dieser Stunde an die Seite stellen. Die festen Bänke blieben weiterhin zugänglich.',
    ],
  },
  {
    id:'tausch',
    track:'alltag',
    title:'Eine Stunde gegen eine Stunde',
    audience:'Nachbarschaftsverein',
    situation:'Euer Verein möchte Hilfe beim Einkaufen, Nähen oder Reparieren vermitteln. Bislang kommt ein Tausch nur zustande, wenn zwei Personen einander direkt helfen können.',
    steps:[
      'An welchem Beispiel zeigst du die Grenze des direkten Tauschs?',
      'Wie könnte man deiner Meinung nach Hilfe anders verrechnen?',
      'Welchen Einwand gegen gleiche Zeitwerte nimmst du ernst?',
      'Welche Regel schlägst du für den ersten Monat vor?',
    ],
    starters:[
      'Stellt euch vor, jemand könnte …',
      'Statt auf einen passenden Tausch zu warten, könnten wir …',
      'Ich kann den Einwand verstehen, dass …',
      'Für den Anfang würde ich vereinbaren, dass …',
    ],
    questions:[
      'Wie kann ich Hilfe bekommen, wenn ich selbst noch keine Stunde angespart habe?',
      'Wie würdet ihr verhindern, dass am Ende immer dieselben Leute die unbeliebten Aufgaben übernehmen?',
    ],
    model:'Ich kann Hosen kürzen und bräuchte dringend jemanden, der mein Fahrrad repariert. Unser Nachbar könnte das, trägt aber seit Jahren nur kurze Hosen. Damit wäre unser Tausch schon gescheitert. Dabei steht am schwarzen Brett im Hausflur seit zwei Wochen ein Zettel von einer Nachbarin, die jemanden zum Nähen sucht. Sie könnte im Gegenzug die schweren Einkäufe für den Mann mit der Fahrradwerkstatt erledigen. Eigentlich hätte also jeder etwas davon, wenn wir die drei Angebote zusammenbringen würden. Was haltet ihr davon, die geleisteten Stunden in einem gemeinsamen Heft festzuhalten? Wer eine Stunde hilft, bekommt eine Stunde gutgeschrieben und kann sie später bei einem anderen Mitglied einlösen. Beim nächsten Treffen bestätigen beide mit ihrer Unterschrift, wie lange die Arbeit gedauert hat. Ich weiß, was einige von euch jetzt denken. Wer jahrelang gelernt hat, Fahrräder zu reparieren, möchte vielleicht für seine Zeit mehr bekommen als jemand, der eine Einkaufstasche trägt. Den Einwand kann ich verstehen. Andererseits bedeutet gerade der Einkauf für jemanden, der im vierten Stock ohne Aufzug wohnt, eine enorme Erleichterung. Ich würde deshalb jede Stunde gleich bewerten. Die Kosten für Ersatzteile sollten wir vorher absprechen und getrennt abrechnen. Lasst uns für den ersten Monat zehn Freiwillige suchen. Ich würde das Heft beim wöchentlichen Treffen mitbringen und die Einträge mit euch durchgehen. Am Ende schauen wir gemeinsam nach, welche Angebote besonders gefragt waren und welche Anfragen offen geblieben sind. Dann wissen wir auch, wen wir noch für unseren Verein gewinnen könnten.',
    answers:[
      'Jedes Mitglied dürfte zunächst eine Stunde im Minus sein. Danach könnte es zum Beispiel nach dem nächsten Vereinsabend beim Aufräumen helfen. So müsste niemand erst wochenlang darauf warten, dass jemand genau seine Hilfe braucht.',
      'Wir könnten vor jedem Treffen nachsehen, welche Aufgaben noch offen sind. Wer gerade viel Hilfe bekommt, könnte sich zuerst eine davon aussuchen. Mir wäre aber wichtig, dass niemand Arbeiten übernehmen muss, denen er sich nicht gewachsen fühlt.',
    ],
  },
  {
    id:'ruhe',
    track:'alltag',
    title:'Üben im hellhörigen Haus',
    audience:'Hausversammlung',
    situation:'In eurem Haus übt eine Schülerin nachmittags Klavier. Ein Nachbar schläft nach der Nachtschicht oft bis zum frühen Abend. Ihr sucht eine freiwillige Vereinbarung.',
    steps:[
      'Wie beschreibst du den Konflikt, ohne jemandem die Schuld zu geben?',
      'Welche festen und flexiblen Zeiten könntest du anbieten?',
      'Welche Schwierigkeiten siehst du bei wechselnden Schichten?',
      'Worauf würdest du dich für die nächsten Wochen einigen?',
    ],
    starters:[
      'So unterschiedlich die Tagesabläufe auch sind, …',
      'Denkbar wäre ein fester Zeitraum, aber auch …',
      'An Tagen nach einer Nachtschicht dürfte es schwierig sein, …',
      'Wenn beide Seiten einverstanden sind, würde ich …',
    ],
    questions:[
      'Was schlagen Sie vor, wenn sich der Dienstplan erst am selben Tag ändert?',
      'Wie ließe sich vermeiden, dass die Schülerin vor jedem Üben um Erlaubnis bitten muss?',
    ],
    model:'Als ich gestern im Treppenhaus stand, konnte ich jedes einzelne Klavierstück mitsummen. Da wurde mir klar, wie gut man die Musik wohl im Schlafzimmer nebenan hört. Die Schülerin möchte sich auf ihr Konzert vorbereiten, und unser Nachbar braucht nach der Arbeit seinen Schlaf. Beides leuchtet mir ein. Ich würde deshalb gern mit Ihnen überlegen, wie sich die beiden ihren Alltag ein bisschen leichter machen können. Am einfachsten wäre es wohl, jeden Nachmittag von vier bis halb fünf zu üben. Dann hätte die Schülerin nach der Schule genug Zeit zum Essen und könnte anschließend noch zum Sport gehen. Unser Nachbar schläft nach einer Nachtschicht aber manchmal bis sechs. Wer schon einmal mitten aus dem Schlaf gerissen wurde, weiß, wie schwer es sein kann, danach wieder einzuschlafen. Wir könnten die Uhrzeit natürlich jeden Tag neu vereinbaren. Nur müsste die Familie dann womöglich den halben Nachmittag auf eine Nachricht warten. Ich schlage deshalb zwei feste Zeiten zur Wahl vor. Normalerweise beginnt die halbe Stunde um vier, nach einer Nachtschicht um sechs. Nehmen wir an, der Nachbar kommt am Dienstag und am Mittwoch morgens von der Arbeit. Dann würde die Schülerin an diesen beiden Tagen zuerst ihre Hausaufgaben machen und später spielen. Sonntags könnten die beiden kurz besprechen, an welchen Tagen die spätere Zeit gilt. Wenn Sie einverstanden sind, versuchen wir das bis zum Konzert. Danach möchte ich von beiden hören, ob sie ihre Woche besser planen konnten und ob der Nachbar genug Schlaf bekommen hat.',
    answers:[
      'Bei einer kurzfristigen Änderung könnte der Nachbar der Familie eine Nachricht schicken und um die spätere Zeit bitten. Zur Sicherheit würde ich schon jetzt bei der Musikschule nachfragen, ob für solche Fälle ein Übungsraum zur Verfügung steht.',
      'Ich würde die vereinbarten Zeiten für die ganze Woche in einen gemeinsamen Kalender eintragen. Ohne eine ausdrückliche Änderung gilt der Eintrag. So kann die Schülerin zur vereinbarten Zeit anfangen, ohne vorher beim Nachbarn zu klingeln.',
    ],
  },
  {
    id:'lesbar',
    track:'code',
    title:'Wer versteht die Rechnung?',
    audience:'Entwicklungsrunde',
    situation:'Eine einzige lange Formel berechnet den Preis für eine Zugfahrt. Neue Kollegen verwechseln dabei den Gruppenrabatt mit dem Zuschlag für Fahrräder. Das Ergebnis muss unverändert bleiben.',
    steps:[
      'Woran erkennst du, dass die Formel schwer verständlich ist?',
      'Wie könntest du die Berechnung auf zwei Arten erläutern?',
      'Wann hältst du zusätzliche Namen für hilfreich?',
      'Wie würdest du die Überarbeitung absichern?',
    ],
    starters:[
      'Bei der letzten Änderung ist uns aufgefallen, dass …',
      'Wir könnten entweder einen Kommentar ergänzen oder …',
      'Ein eigener Name lohnt sich vor allem dann, wenn …',
      'Bevor wir die Formel ersetzen, sollten wir …',
    ],
    questions:[
      'Woher wisst ihr, dass sich bei der Umstellung kein Preis verändert hat?',
      'Wann würdest du eine kurze Formel lieber stehen lassen, obwohl sie auf den ersten Blick kompliziert wirkt?',
    ],
    model:'Neulich sollte ich herausfinden, ob der Gruppenrabatt bei unseren Zugfahrten auch für Fahrräder gilt. Obwohl ich die Preisberechnung gut kenne, musste ich die Formel zweimal auf Papier durchrechnen. Zwei neue Kollegen kamen sogar zu unterschiedlichen Ergebnissen. Ich zeige euch kurz, wie das passieren konnte. Nehmen wir an, die Fahrkarten für eine Gruppe kosten zusammen hundert Euro. Für die Fahrräder kommen zwanzig Euro dazu. Wer jetzt auf die gesamte Summe zehn Prozent Rabatt gibt, landet bei hundertacht Euro. Unser Programm zieht den Rabatt aber vorher ab. Die Gruppe zahlt also neunzig Euro für die Fahrkarten und den vollen Zuschlag für die Fahrräder. Das macht hundertzehn Euro. Den Unterschied von zwei Euro kann man in unserer langen Formel leicht übersehen. Wie machen wir das deutlicher? Wir könnten über die Formel schreiben, in welcher Reihenfolge die Beträge berechnet werden. Das ginge schnell. Allerdings müssten wir den Kommentar bei jeder Änderung mitprüfen. Lieber würde ich den ermäßigten Fahrpreis und den Zuschlag getrennt berechnen und beiden Beträgen verständliche Namen geben. Dann sieht man beim Zusammenzählen sofort, worauf sich der Rabatt bezieht. Natürlich brauchen wir nicht für jede kleine Rechnung eine eigene Funktion. Hier geht es um zwei fachlich verschiedene Beträge. Bevor wir anfangen, sollten wir einige typische Buchungen samt Preisen festhalten und sie hinterher noch einmal durchspielen. Als ersten Test würde ich gleich die Gruppe mit den Fahrrädern aufnehmen. Wenn wir fertig sind, bitte ich die neuen Kollegen, uns die Rechnung noch einmal zu erklären.',
    answers:[
      'Mit ein paar Beispielen können wir das nicht für jede denkbare Fahrt garantieren. Deshalb würde ich zusätzlich die bisherige und die neue Berechnung für alle Kombinationen aus Gruppengröße und Fahrradzahl vergleichen, die unser Buchungssystem zulässt.',
      'Wenn die Formel genauso in den Tarifunterlagen steht, würde ich sie möglichst beibehalten. Dann kann die Fachabteilung beide Fassungen leichter vergleichen. Ein kurzer Hinweis auf die entsprechende Seite im Tarifheft wäre in diesem Fall hilfreicher.',
    ],
  },
  {
    id:'testen',
    track:'code',
    title:'Eine halbe Stunde zum Testen',
    audience:'Projektbesprechung',
    situation:'Kurz vor der Vorführung hat sich die Stornierung von Kinokarten geändert. Einmal blieb ein stornierter Sitz blockiert. Für die letzten Prüfungen bleiben euch dreißig Minuten.',
    steps:[
      'Welchen Ausfall möchtest du bei der Vorführung vermeiden?',
      'Was kannst du automatisch und was von Hand prüfen?',
      'Worauf würdest du aus Zeitgründen verzichten?',
      'Wie teilst du die halbe Stunde auf?',
    ],
    starters:[
      'Besonders unangenehm wäre es, wenn …',
      'Während sich die Berechnung automatisch prüfen lässt, …',
      'Angesichts der knappen Zeit würde ich …',
      'Die letzten Minuten würde ich dafür reservieren, …',
    ],
    questions:[
      'Was macht ihr, wenn die letzte Prüfung kurz vor der Vorführung fehlschlägt?',
      'Weshalb reicht es nicht aus, wenn der stornierte Sitz auf dem Bildschirm wieder frei aussieht?',
    ],
    model:'Stellt euch vor, wir stornieren vor Publikum eine Kinokarte, der Platz wird grün und trotzdem kann ihn niemand buchen. Genau das ist uns bei der Probe einmal passiert. Wir haben noch eine halbe Stunde, bevor die ersten Gäste kommen. Wie nutzen wir die Zeit am besten? Wir könnten uns an die beiden Geräte setzen und den ganzen Ablauf so oft wie möglich durchspielen. Das hätte den Vorteil, dass wir vielleicht herausfinden, unter welchen Umständen der Fehler auftritt. Allerdings haben wir bei der letzten Probe vor lauter Aufregung völlig vergessen zu prüfen, ob der richtige Betrag erstattet wurde. Dafür haben wir bereits automatische Tests. Ich würde sie gleich starten und die ersten zehn Minuten nutzen, um die Ergebnisse zu prüfen. Dabei interessiert mich besonders der Fall, dass jemand von drei Karten nur eine zurückgibt. Anschließend nehmen wir uns fünfzehn Minuten für einen eigenen Versuch. Ich buche den letzten freien Platz und storniere die Karte. Eine zweite Person versucht dann, denselben Platz an einem anderen Gerät zu kaufen. Bitte achtet darauf, wie viel Zeit zwischen diesen beiden Schritten vergeht. Falls es wieder hakt, kann uns das bei der Fehlersuche helfen. Auf den Vergleich verschiedener Bildschirmgrößen würde ich heute verzichten. Für die Vorführung verwenden wir ohnehin dieselben Geräte wie bei der Probe. Die übrigen fünf Minuten brauchen wir, um gemeinsam über die Vorführung zu entscheiden. Bis dahin möchte ich von euch wissen, ob sowohl die Erstattung als auch die erneute Buchung geklappt haben.',
    answers:[
      'Dann würde ich die Stornierung aus der Vorführung nehmen und den Grund offen ansprechen. Die übrigen Funktionen könnten wir zeigen, sofern sie unabhängig davon funktionieren. Den fehlgeschlagenen Versuch sollten wir gleich dokumentieren, damit wir ihn später nachstellen können.',
      'Die Anzeige könnte den Platz schon freigeben, während er im Buchungssystem noch reserviert ist. Erst wenn eine zweite Person den Sitz tatsächlich kaufen kann und eine Bestätigung erhält, haben wir den ganzen Ablauf geprüft.',
    ],
  },
  {
    id:'planung',
    track:'code',
    title:'Ein Termin mit Vorbehalt',
    audience:'Auftraggeber und Projektleitung',
    situation:'Ein Verein möchte seine Mitgliederdaten bis Monatsende in die neue Anwendung übernehmen. Eine Beispieldatei liegt vor. Wie stark die übrigen Dateien davon abweichen, ist offen.',
    steps:[
      'Welchen Teil des Aufwands kannst du schon abschätzen?',
      'Welche zwei Wege zur Terminplanung siehst du?',
      'Welche Annahme könnte deinen Zeitplan gefährden?',
      'Was möchtest du als nächsten Schritt verbindlich zusagen?',
    ],
    starters:[
      'Anhand der Beispieldatei können wir bereits …',
      'Wir könnten einen festen Termin nennen, sofern …',
      'Sollten die übrigen Dateien anders aufgebaut sein, …',
      'Was ich Ihnen heute verbindlich zusagen kann, ist …',
    ],
    questions:[
      'Was können Sie uns bis Monatsende liefern, falls die Zeit für die vollständige Übernahme nicht reicht?',
      'Warum sollen wir jetzt schon weitere Dateien heraussuchen, wenn Ihnen ein Beispiel vorliegt?',
    ],
    model:'Sie möchten die Mitgliederdaten Ihres Vereins bis Monatsende in die neue Anwendung übernehmen. Ich verstehe gut, dass Sie für die nächste Versammlung gern schon einen festen Termin hätten. Einen Teil des Aufwands können wir tatsächlich recht gut abschätzen. Anhand Ihrer Beispieldatei rechne ich mit etwa zwei Arbeitstagen, bis wir Namen und Anschriften zuverlässig einlesen können. Ob diese Lösung auch für die übrigen Abteilungen passt, hängt davon ab, wie sie ihre Listen führen. Steht die Hausnummer zum Beispiel mal neben der Straße und mal in einer eigenen Spalte, brauchen wir eine zusätzliche Regel. Schwieriger wird es, wenn zwei Einträge dieselbe Mitgliedsnummer tragen. Dann muss jemand aus dem Verein nachsehen, ob eine Person in zwei Abteilungen spielt oder ob die Nummer versehentlich doppelt vergeben wurde. Wir könnten nun vorsichtshalber eine ganze Woche als Reserve einplanen und Ihnen schon heute einen Termin nennen. Diese Zeit würde uns allerdings wenig helfen, falls die zuständigen Personen gerade im Urlaub sind. Ich würde deshalb gern mit einer kleinen Probe anfangen. Geben Sie uns bitte bis morgen zwei weitere Dateien mit erfundenen Mitgliedsdaten, möglichst aus verschiedenen Abteilungen. Wichtig ist, dass die Spalten genauso angeordnet sind wie im Original. Bis Freitag kann ich Ihnen dann zeigen, welche Felder sich schon zuverlässig übertragen lassen. Zu den übrigen bringe ich eine Liste mit konkreten Rückfragen mit. Auf dieser Grundlage entscheiden wir gemeinsam, ob wir den Termin zum Monatsende halten können und wer bis dahin welche Angaben prüft.',
    answers:[
      'Wir könnten zuerst die Daten der Abteilungen übernehmen, deren Listen bereits zum vereinbarten Aufbau passen. Für die übrigen würde ich Ihnen eine Übersicht der offenen Punkte liefern. Vorher müssten wir gemeinsam klären, ob der Verein vorübergehend mit zwei getrennten Beständen arbeiten kann.',
      'An Ihrer ersten Datei kann ich zeigen, dass sich genau diese Liste einlesen lässt. Die anderen Beispiele brauchen wir, um Unterschiede frühzeitig zu erkennen. Finden wir sie erst am letzten Tag, bleibt kaum Zeit für Rückfragen.',
    ],
  },
  {
    id:'einfuehrung',
    track:'azure',
    title:'Die neue Suche geht an den Start',
    audience:'Betrieb und Produktentwicklung',
    situation:'Die neue Suche eures in Azure betriebenen Shops steht bereit. Manche Suchanfragen dauern in der Testumgebung länger als bisher. Ihr könnt die Suche für einzelne Kundengruppen einschalten.',
    steps:[
      'Was erhoffst du dir von der neuen Suche?',
      'Wie würdest du eine sofortige und eine schrittweise Einführung vergleichen?',
      'Welche Beobachtung würde dich zum Eingreifen bewegen?',
      'Wann würdest du die Suche für weitere Kunden einschalten?',
    ],
    starters:[
      'Mit der neuen Suche sollen auch diejenigen …',
      'Für eine Einführung in kleinen Schritten spricht, dass …',
      'Ein Warnzeichen wäre für mich, wenn …',
      'Sobald genügend vergleichbare Anfragen vorliegen, …',
    ],
    questions:[
      'Wie stellt ihr sicher, dass die erste Gruppe auch schwierige Suchanfragen stellt?',
      'Was würdest du tun, wenn die Suche zwar länger dauert, aber mehr Menschen das passende Produkt finden?',
    ],
    model:'Wer in unserem Shop nach einer Regenjacke sucht und sich dabei vertippt, geht bisher oft leer aus. Die neue Suche soll solche Fehler ausgleichen. Ich habe das gestern selbst ausprobiert. Obwohl ich in der Mitte des Wortes einen Buchstaben ausgelassen hatte, bekam ich sofort eine ganze Reihe passender Jacken angezeigt. Als ich danach noch die Farbe und die Größe angab, dauerte es allerdings mehrere Sekunden, bis die ersten Bilder erschienen. Genau solche Wartezeiten haben wir im Test schon öfter beobachtet. Wie gehen wir damit um? Schalten wir die Suche gleich für alle ein, erfahren wir schnell, wie sie sich im Alltag bewährt. Außerdem müsste der Kundendienst dann nur eine einzige Fassung kennen. Dafür müssten im ungünstigsten Fall sämtliche Kunden warten. Mir wäre lieber, wir beginnen mit einer kleinen Gruppe und lassen die bisherige Suche für die übrigen Kunden weiterlaufen. Damit der Kundendienst bei Rückfragen weiß, was die jeweilige Person sieht, geben wir ihm einen kurzen Leitfaden mit Bildern an die Hand. In beiden Gruppen würde ich beobachten, wie lange die Antwort dauert und wie häufig die Suche ohne Treffer endet. Dabei sollten wir kurze und lange Anfragen getrennt betrachten. Ein guter Durchschnitt kann leicht darüber hinwegtäuschen, dass jemand mit einer genauen Vorstellung vom gewünschten Produkt besonders lange warten muss. Häufen sich diese Fälle, schalten wir die neue Suche vorerst wieder aus. Bleiben die Wartezeiten dagegen stabil und laufen weniger Suchen ins Leere, nehmen wir die nächste Gruppe dazu.',
    answers:[
      'Erzwingen können wir das natürlich nicht. Wir könnten aber auswerten, wie viele kurze und lange Anfragen in beiden Gruppen vorkamen. Fehlen uns noch schwierige Fälle, würde ich die Beobachtung verlängern und gezielt einige längere Suchbegriffe selbst ausprobieren.',
      'Das käme für mich darauf an, wie viel länger die Kunden warten müssen. Eine kleine Verzögerung würde ich in Kauf nehmen, sofern weniger Menschen die Suche abbrechen. Bei mehreren Sekunden Wartezeit würde ich erst die langsamen Anfragen untersuchen.',
    ],
  },
  {
    id:'alarm',
    track:'azure',
    title:'Wann lohnt sich ein Weckruf?',
    audience:'Bereitschaftsdienst',
    situation:'Die Überwachung in Azure meldet schon einzelne fehlgeschlagene Bestellungen nachts telefonisch. Häufig klappt der nächste Versuch. Einen echten Ausfall dürft ihr trotzdem nicht übersehen.',
    steps:[
      'Welche Folgen haben die vielen Anrufe aus deiner Sicht?',
      'Welche Meldungen würdest du sammeln und welche sofort weitergeben?',
      'Warum reicht dir eine feste Fehlerzahl allein nicht aus?',
      'Wie würdest du eine neue Alarmregel erproben?',
    ],
    starters:[
      'Nach mehreren unnötigen Anrufen besteht die Gefahr, dass …',
      'Bei einem einzelnen Fehler genügt es aus meiner Sicht, …',
      'Je weniger Bestellungen eingehen, desto …',
      'Bevor wir den Bereitschaftsdienst anders benachrichtigen, …',
    ],
    questions:[
      'Wie wollt ihr nachts einen vollständigen Ausfall erkennen, wenn kaum jemand bestellt?',
      'Wer entscheidet bei euch, ob ein nächtlicher Anruf im Nachhinein wirklich nötig war?',
    ],
    model:'In meiner letzten Nachtschicht hat das Telefon viermal geklingelt. Jedes Mal war eine Bestellung fehlgeschlagen, beim zweiten Versuch ging sie aber durch. Nach dem dritten Anruf war ich versucht, das Telefon einfach liegen zu lassen. Genau darin sehe ich die Gefahr. Wenn wir uns an solche Meldungen gewöhnen, nehmen wir den nächsten Anruf vielleicht weniger ernst, obwohl diesmal tatsächlich der ganze Shop stillsteht. Nun könnte man sagen, wir stellen die Anrufe nachts ganz ab und sehen morgens nach, was passiert ist. Für einen Kunden, der am nächsten Tag ein Geschenk abholen möchte, käme unsere Hilfe dann allerdings zu spät. Ich würde deshalb einzelne Fehler weiterhin aufzeichnen und morgens gemeinsam ansehen. Anrufen sollten wir, wenn innerhalb weniger Minuten ein erheblicher Teil der Bestellungen scheitert. Eine feste Zahl halte ich für wenig hilfreich. Fünf Fehler bei tausend Bestellungen haben ein anderes Gewicht als fünf Fehler bei sechs Versuchen. Allerdings schwankt auch der Anteil stark, wenn nachts wenig los ist. Deshalb würde ich die neue Regel zunächst eine Woche lang im Hintergrund mitlaufen lassen. In dieser Zeit bleibt der bisherige Bereitschaftsdienst unverändert. Nach jedem Anruf halten wir kurz fest, was vorgefallen ist und ob wir eingreifen mussten. Anschließend vergleichen wir die tatsächlichen Anrufe mit denen, die wir nach der neuen Regel erhalten hätten. Besonders genau würde ich mir die Fälle ansehen, in denen das Telefon nach der neuen Regel stumm geblieben wäre. Hätten wir dabei einen ernsten Vorfall verpasst, müssten wir die Regel nachbessern.',
    answers:[
      'Dafür würde ich regelmäßig eine Bestellung mit Testdaten durchspielen, ohne eine Zahlung oder Lieferung auszulösen. Scheitert auch die Wiederholung, sollte die Bereitschaft einen Anruf bekommen. So wären wir weniger davon abhängig, dass zufällig gerade jemand einkauft.',
      'Ich würde das am nächsten Morgen gemeinsam mit der Person klären, die den Anruf angenommen hat. Entscheidend wäre für mich, ob wir sofort etwas unternehmen mussten oder ob die Sache bis zum Morgen hätte warten können.',
    ],
  },
  {
    id:'freigabe',
    track:'azure',
    title:'Freigabe vor dem Wochenende',
    audience:'Leitung der Softwareentwicklung',
    situation:'Eine Korrektur für fehlerhafte Rechnungen steht in Azure Pipelines bereit. Alle automatischen Prüfungen waren erfolgreich. Die Person, die sonst die Freigabe erteilt, ist bis Montag abwesend.',
    steps:[
      'Warum hältst du die Korrektur für dringlich?',
      'Welche Möglichkeiten siehst du bis zur Rückkehr der zuständigen Person?',
      'Was lässt sich deiner Ansicht nach nur fachlich prüfen?',
      'Unter welchen Bedingungen würdest du die Veröffentlichung empfehlen?',
    ],
    starters:[
      'Mit jeder weiteren Rechnung, die …',
      'Wir könnten bis Montag warten oder …',
      'So gründlich die automatischen Prüfungen auch sind, …',
      'Ich würde der Veröffentlichung nur zustimmen, wenn …',
    ],
    questions:[
      'Wer übernimmt die Verantwortung, falls die Änderung am Wochenende neue Fehler verursacht?',
      'Wie würden Sie vorgehen, wenn heute keine befugte Vertretung mehr erreichbar wäre?',
    ],
    model:'Seit gestern fehlt auf manchen Rechnungen der vereinbarte Mengenrabatt. Eine Kundin hat uns heute Morgen darauf hingewiesen, dass sie für hundert Ordner genauso viel pro Stück zahlen soll wie für einen einzelnen. Sie hat die Rechnung zum Glück noch nicht bezahlt. Andere Kunden haben das möglicherweise schon getan. Mit jedem weiteren falschen Beleg wächst deshalb der Aufwand für die Buchhaltung. Die Korrektur ist fertig, und alle automatischen Prüfungen sind erfolgreich durchgelaufen. Wir könnten mit der Veröffentlichung warten, bis der für die Freigabe zuständige Kollege am Montag wieder da ist. Er kennt die Besonderheiten unserer Verträge und hat die letzte Änderung selbst begleitet. Andererseits werden am Wochenende weitere Rechnungen verschickt. Ich möchte Sie daher bitten, noch heute eine befugte Vertretung für die Freigabe zu benennen. Bevor sie entscheidet, würde ich gern einen Punkt mit der Buchhaltung klären. Was passiert, wenn wir von den hundert bestellten Ordnern zunächst nur vierzig liefern können? Ob die Kundin den Rabatt schon auf der ersten Rechnung erhält, hängt von der Vereinbarung im Vertrag ab. Unsere bisherigen Prüfungen decken nur vollständige Lieferungen ab. Ich empfehle Ihnen deshalb, diesen Fall mit der Buchhaltung durchzugehen und die vereinbarte Regel in einem zusätzlichen Test festzuhalten. Erst wenn auch dieser Test erfolgreich war und die Vertretung ausdrücklich zugestimmt hat, sollten wir die Änderung veröffentlichen. Außerdem sollten wir vorher festlegen, wer die ersten Rechnungen kontrolliert und die Änderung bei Bedarf zurücknimmt. Die bereits verschickten Belege müssen wir anschließend gesondert prüfen.',
    answers:[
      'Die Vertretung verantwortet die Entscheidung über die Freigabe. Für den laufenden Betrieb würde ich vorab eine konkrete Person aus der Bereitschaft benennen. Sie braucht die Befugnis, die Änderung zurückzunehmen, und eine erreichbare Ansprechperson in der Buchhaltung.',
      'In diesem Fall würde ich die Veröffentlichung verschieben. Ich würde die Buchhaltung bitten, Rechnungen mit Mengenrabatt bis Montag einzeln zu prüfen und fehlerhafte Belege zurückzuhalten. So könnten die übrigen Rechnungen wie gewohnt verschickt werden.',
    ],
  },
]

export const findTalk=(id?:string)=>talks.find(t=>t.id===id)
