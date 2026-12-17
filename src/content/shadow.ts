export type ShadowLesson = {
  lines: [string, string, string]
  focus: string
  tip: string
  transfer: string
}

export const shadow: Record<string, ShadowLesson> = {
  'alltag-01': {
    lines: [
      'Sag mal, wohnst du schon länger hier?',
      'Mir ist gleich aufgefallen, wie grün es am Kanal ist.',
      'Wo kann man denn hier in Ruhe einen Kaffee trinken?',
    ],
    focus: 'in Ruhe',
    tip: 'Gib „Ruhe“ ein bisschen Zeit. So hört man, was dir bei der Wahl des Ortes wichtig ist.',
    transfer: 'Frag frei nach einem ruhigen Platz zum Lesen.',
  },
  'alltag-02': {
    lines: [
      'Am Donnerstag muss ich leider schon um elf los.',
      'Könnten Sie die Hocker vielleicht bei meiner Nachbarin abholen?',
      'Was müsste ich ihr dafür mitgeben?',
    ],
    focus: 'schon um elf',
    tip: 'Zieh „schon um“ leicht zusammen und betone „elf“. So bleibt die knappe Zeit im Ohr.',
    transfer: 'Vereinbare ohne Vorlage eine Abholung bei deinem Bruder.',
  },
  'alltag-03': {
    lines: [
      'Ich freue mich jeden Mittwoch auf euren Gesang.',
      'Nur vom Stühlerücken wird die Kleine manchmal wach.',
      'Könntet ihr die Stühle nach der Probe einfach stehen lassen?',
    ],
    focus: 'Stühlerücken',
    tip: 'Hebe „Stühle“ in „Stühlerücken“ hervor. Damit benennst du freundlich, welches Geräusch stört.',
    transfer: 'Bitte frei darum, die Stühle einzeln wegzutragen.',
  },
  'alltag-04': {
    lines: [
      'Fast hätten wir eure Trauung verpasst!',
      'Zum Glück hat uns die Fähre noch rechtzeitig ans Ziel gebracht.',
      'Lasst uns auf das Brautpaar und die gute Überfahrt anstoßen!',
    ],
    focus: 'die Fähre',
    tip: 'Mach nach „Zum Glück“ eine kleine Pause und heb „Fähre“ hervor. So wirkt die Auflösung überraschender.',
    transfer: 'Erzähl die Geschichte frei mit einem Fischerboot als Rettung.',
  },
  'alltag-05': {
    lines: [
      'Stimmt, das ständige Klingeln geht mir auch auf die Nerven.',
      'Ich müsste heute allerdings für meinen Vater erreichbar bleiben.',
      'Wollen wir die Geräte versuchsweise auf lautlos stellen?',
    ],
    focus: 'allerdings',
    tip: 'Setz auf „allerdings“ einen leichten Akzent. So kündigst du deinen Einwand an, ohne schroff zu wirken.',
    transfer: 'Erkläre frei, dass du auf einen wichtigen Rückruf wartest.',
  },
  'alltag-06': {
    lines: [
      'Du erfährst erst kurz vorher, welches Stück gespielt wird.',
      'Bei deinen wechselnden Schichten wären mir die festen Termine zu heikel.',
      'Frag doch mal, wer dir zur Not eine Karte abnehmen würde.',
    ],
    focus: 'die festen Termine',
    tip: 'Hebe „festen“ etwas stärker hervor als „Termine“. So wird der Gegensatz zu den wechselnden Schichten hörbar.',
    transfer: 'Berate deinen Freund frei, wenn er nur sonntags Zeit hat.',
  },
  'alltag-07': {
    lines: [
      'Endlich kann ich mein Rad vor der Markthalle anschließen.',
      'Für schwere Einkäufe braucht man allerdings eine Lademöglichkeit.',
      'Könnten wir dafür nachmittags die Lieferzone öffnen?',
    ],
    focus: 'nachmittags',
    tip: 'Betone die erste Silbe von „nachmittags“ etwas deutlicher. Die Uhrzeit ist der Schlüssel zu deinem Kompromiss.',
    transfer: 'Schlag frei eine Lösung für den frühen Morgen vor.',
  },
  'alltag-08': {
    lines: [
      'Entschuldige, ich dachte, du hättest für Samstag schon zugesagt.',
      'Sagst du mir morgen Bescheid, ob der Bus noch fährt?',
      'Zur Not komme ich selbst zum Abschließen vorbei.',
    ],
    focus: 'ich selbst',
    tip: 'Sprich „ich“ leicht und leg das Gewicht auf „selbst“. So klingt dein Ersatzangebot verbindlich.',
    transfer: 'Bitte frei um eine Rückmeldung bis Freitagmittag.',
  },
  'alltag-09': {
    lines: [
      'Danke, dass Sie mir beim Preis entgegenkommen.',
      'Die Reparatur könnte allerdings ziemlich teuer werden.',
      'Für siebzig Euro würde ich die Kamera sofort mitnehmen.',
    ],
    focus: 'siebzig Euro',
    tip: 'Lass „siebzig Euro“ als Einheit stehen. Eine kurze Pause danach gibt deinem Angebot Gewicht.',
    transfer: 'Mach ohne Vorlage ein Gegenangebot mit einem anderen Preis.',
  },
  'alltag-10': {
    lines: [
      'Es tut mir leid, dass ich euch gleich verdächtigt habe.',
      'Das Schild am Gartentor hatte ich völlig vergessen.',
      'Künftig frage ich erst nach, bevor ich jemanden beschuldige.',
    ],
    focus: 'erst nach',
    tip: 'Gib „erst“ einen Akzent und pausiere kurz vor „bevor“. So hört man die neue Reihenfolge.',
    transfer: 'Entschuldige dich frei für einen voreiligen Vorwurf wegen der Erdbeeren.',
  },
  'alltag-11': {
    lines: [
      'Früher quietschte das Gartentor bei jedem Besuch meiner Oma.',
      'Dann rannte ich ans Fenster und winkte ihr zu.',
      'Noch heute muss ich dabei schmunzeln.',
    ],
    focus: 'bei jedem Besuch',
    tip: 'Hebe „jedem“ leicht hervor. So klingt an, wie vertraut dir das Geräusch war.',
    transfer: 'Erzähl frei von einem anderen Geräusch aus deiner Kindheit.',
  },
  'alltag-12': {
    lines: [
      'Du hast recht, ständiges Verhandeln wäre mühsam.',
      'Bei einer Stunde Anfahrt lohnt sich eine kurze Absprache aber schon.',
      'Das ließe sich doch gleich am Telefon klären.',
    ],
    focus: 'einer Stunde Anfahrt',
    tip: 'Sprich die Zeitangabe in einem Zug und betone „Stunde“. Dein Beispiel bekommt so mehr Gewicht.',
    transfer: 'Verteidige deinen Vorschlag frei am Beispiel der Vorbereitungszeit.',
  },
  'code-01': {
    lines: [
      'Mit der Freigabe würde ich noch warten.',
      'Bei kostenlosem Versand berechnen wir gerade fünf Euro zu viel.',
      'Prüfen wir nach der Korrektur auch den Fall ohne Preisangabe?',
    ],
    focus: 'fünf Euro zu viel',
    tip: 'Fasse den Betrag zusammen und setz einen zweiten Akzent auf „viel“. So hört man die Auswirkung des Fehlers.',
    transfer: 'Begründe die Verzögerung frei mit einem anderen Betrag.',
  },
  'code-02': {
    lines: [
      'An die Datenbank hatte ich zuerst auch gedacht.',
      'Der Fehler tritt aber sogar ohne Verbindung auf.',
      'Lass uns bei jedem Aufruf ohne Vorlage eine neue Liste anlegen.',
    ],
    focus: 'ohne Verbindung',
    tip: 'Betone „ohne“ und lass die Stimme bei „auf“ sinken. So klingt deine Gegenprobe überzeugend.',
    transfer: 'Beim ersten Aufruf packst du eine Lampe ein, beim zweiten eine Jacke. Erkläre, was bei einer gemeinsam genutzten Liste nach dem zweiten Aufruf darin steht.',
  },
  'code-03': {
    lines: [
      'Für Saal vier wurde die einzige Buchung storniert.',
      'Trotzdem bleibt in unserer Übersicht eine Zeile stehen.',
      'Zählen wir nur die vorhandenen Buchungsnummern, kommen wir auf null.',
    ],
    focus: 'eine Zeile',
    tip: 'Gib „eine“ etwas mehr Gewicht und betone im letzten Satz „null“. So hört man den Unterschied zwischen Zeilen und Buchungen.',
    transfer: 'Erkläre frei, was bei zwei aktiven Buchungen gezählt wird.',
  },
  'code-04': {
    lines: [
      'Nach dem Klick bestätigen wir zunächst nur den Abbruchwunsch.',
      'Möglicherweise wird gerade noch ein ganzer Block gespeichert.',
      'Die endgültige Anzahl zeigen wir deshalb erst nach der Rückmeldung an.',
    ],
    focus: 'zunächst nur',
    tip: 'Lass „zunächst nur“ eng zusammenklingen. Damit grenzt du die erste Meldung vom endgültigen Ergebnis ab.',
    transfer: 'Erkläre frei, was bei einer verspäteten Rückmeldung angezeigt wird.',
  },
  'code-05': {
    lines: [
      'Länger zu warten spart uns sicher einige Anfragen.',
      'Trotzdem kann die ältere Antwort zuletzt eintreffen.',
      'Ich würde jede Suche nummerieren und nur das neueste Ergebnis anzeigen.',
    ],
    focus: 'ältere Antwort',
    tip: 'Leg den Akzent auf „ältere“ und lass „zuletzt“ deutlich folgen. Damit machst du die vertauschte Reihenfolge hörbar.',
    transfer: 'Erkläre das Problem frei am Beispiel zweier Städtenamen.',
  },
  'code-06': {
    lines: [
      'Stellen Sie sich vor, zwei Leute öffnen im selben Augenblick den Kursplan.',
      'Beide sehen noch den letzten freien Platz.',
      'Deshalb bestätigen wir erst, wenn die Buchung wirklich geklappt hat.',
    ],
    focus: 'im selben Augenblick',
    tip: 'Heb „selben“ hervor und halte die Wendung zusammen. Die Gleichzeitigkeit erklärt das Problem.',
    transfer: 'Erkläre den Fall frei anhand des letzten freien Kinoplatzes.',
  },
  'code-07': {
    lines: [
      'Für die gesperrten Nummern finde ich deinen Vorschlag gut.',
      'Bei den Empfängern kann dieselbe Nummer aber zweimal vorkommen.',
      'In einer Menge ginge uns dann ein Eintrag verloren.',
    ],
    focus: 'zweimal',
    tip: 'Betone „zwei“ in „zweimal“ und lass „vorkommen“ ruhiger ausklingen. So fällt die entscheidende Zahl auf.',
    transfer: 'Erkläre frei, was bei drei gleichen Einträgen verloren geht.',
  },
  'code-08': {
    lines: [
      'Um neun steht bisher nur fest, welche Aufträge wir suchen.',
      'Beim späteren Abschreiben war das Fahrrad schon dabei.',
      'Künftig halten wir die Nummern gleich zu Schichtbeginn fest.',
    ],
    focus: 'gleich zu Schichtbeginn',
    tip: 'Gib „gleich“ einen kleinen Impuls und sprich bis „Schichtbeginn“ weiter. So wird der neue Zeitpunkt deutlich.',
    transfer: 'Erkläre die Änderung frei für eine Schicht ab sieben Uhr.',
  },
  'code-09': {
    lines: [
      'Nehmen wir an, Sie hören bei Brief Nummer acht auf.',
      'Dann zeigen wir Ihnen zuerst die Sieben vom selben Tag.',
      'Erst danach geht es mit den älteren Briefen weiter.',
    ],
    focus: 'Erst danach',
    tip: 'Setz „Erst danach“ als kleine Einheit an den Satzanfang. Das macht den Wechsel zum Vortag nachvollziehbar.',
    transfer: 'Beschreibe frei den Seitenwechsel nach Brief Nummer zwölf.',
  },
  'code-10': {
    lines: [
      'Tipp zuerst Müller ein und kopiere den Namen dann aus dem alten Eintrag.',
      'Bei beiden Suchläufen sollte dasselbe Konto erscheinen.',
      'Lass zur Kontrolle beim dritten Versuch die beiden Punkte weg.',
    ],
    focus: 'dasselbe Konto',
    tip: 'Hebe „dasselbe“ leicht hervor. Damit wissen die Zuhörenden, worauf sie beim Vergleich achten sollen.',
    transfer: 'Gib die Prüfschritte frei für den Namen König an.',
  },
  'code-11': {
    lines: [
      'Bisher sah ein Verbindungsfehler wie eine leere Tourenliste aus.',
      'Jetzt weisen wir ausdrücklich auf den fehlenden Empfang hin.',
      'Sobald das Netz zurück ist, können die Fahrer den Abruf wiederholen.',
    ],
    focus: 'fehlenden Empfang',
    tip: 'Sprich „fehlenden Empfang“ zusammen und setz den stärkeren Akzent auf „Empfang“. So benennst du die eigentliche Störung.',
    transfer: 'Sprich die Erklärung frei als direkte Nachricht an eine Fahrerin.',
  },
  'code-12': {
    lines: [
      'Der Betrag liegt genau zwischen zwei Centwerten.',
      'Ihre Kasse rundet hier auf, die Vorschau wählt den geraden Wert.',
      'Wir übernehmen für diesen Tarif die Regel Ihrer Kasse.',
    ],
    focus: 'den geraden Wert',
    tip: 'Mach nach „auf“ eine kurze Pause und hebe dann „geraden“ hervor. Damit trennst du die beiden Rundungsregeln.',
    transfer: 'Erkläre frei, welche Regel für Gutschriften noch offen ist.',
  },
  'azure-01': {
    lines: [
      'An eine Überlastung hatte ich auch schon gedacht.',
      'Dann müsste aber ein Auftrag in der Warteschlange stehen.',
      'Schauen wir uns doch den Pfad zur Bibliothek noch einmal an.',
    ],
    focus: 'in der Warteschlange',
    tip: 'Sprich „in der“ leicht und gib „Warteschlange“ mehr Raum. So lenkst du den Blick auf die entscheidende Stelle.',
    transfer: 'Schlag frei eine kleine Änderung zur Probe vor.',
  },
  'azure-02': {
    lines: [
      'Öffne zuerst die Aufgabe zur Verlängerung der Leihfrist.',
      'Über die Verknüpfung findest du die Korrektur samt Prüfungen.',
      'Ob sie schon im Einsatz ist, siehst du im Bereitstellungsprotokoll.',
    ],
    focus: 'schon im Einsatz',
    tip: 'Betone „Einsatz“ und pausiere nach „ist“. So unterscheidest du den laufenden Betrieb von der fertigen Änderung.',
    transfer: 'Formuliere die Anleitung für eine Korrektur am Buchungssystem in eigenen Worten.',
  },
  'azure-03': {
    lines: [
      'Ich verstehe schon, dass die zweite Prüfung Zeit kostet.',
      'Eine einzige Zeile kann aber das Ankunftsdatum aller Nachtzüge verändern.',
      'Könnten wir uns beim zweiten Durchgang auf die Änderung konzentrieren?',
    ],
    focus: 'Eine einzige Zeile',
    tip: 'Sprich „einzige“ etwas langsamer und setz später einen Akzent auf „aller“. So hört man die Tragweite der kleinen Änderung.',
    transfer: 'Begründe die zweite Prüfung frei mit dem Jahreswechsel.',
  },
  'azure-04': {
    lines: [
      'Beim Stand von gestern würden uns die neuen Hilfeseiten fehlen.',
      'Ich würde lieber gezielt die fehlerhafte Berechnung zurücknehmen.',
      'Danach prüfen wir noch einmal, wie viele Plätze frei werden.',
    ],
    focus: 'gezielt',
    tip: 'Setz einen Akzent auf die zweite Silbe von „gezielt“. So betonst du, wie eng du den Eingriff begrenzen willst.',
    transfer: 'Erkläre frei, wie du die Stornierung eines einzelnen Platzes prüfst.',
  },
  'azure-05': {
    lines: [
      'Beide Prüfungen können unabhängig voneinander laufen.',
      'Dafür brauchen wir allerdings genügend freie Kapazität.',
      'Mit dem Verpacken warten wir, bis beide erfolgreich abgeschlossen sind.',
    ],
    focus: 'beide erfolgreich',
    tip: 'Gib „beide“ und „erfolgreich“ je einen Akzent. So hört man die zwei Voraussetzungen fürs Verpacken.',
    transfer: 'Beschreibe frei den Ablauf, wenn eine Prüfung fehlschlägt.',
  },
  'azure-06': {
    lines: [
      'Die Anzeige war grün, obwohl drei Prüfungen fehlgeschlagen sind.',
      'Beim Übertragen der Daten erhalten wir leider eine leere Datei.',
      'Ich würde die Vorführung verschieben, bis die Ausgabe wieder funktioniert.',
    ],
    focus: 'eine leere Datei',
    tip: 'Lass „eine“ leicht mitlaufen und betone „leere“. So wird die Folge für die Vorführung greifbar.',
    transfer: 'Schlag frei eine Uhrzeit für die nächste Entscheidung vor.',
  },
  'azure-07': {
    lines: [
      'Beim zweiten Durchlauf kam damals ein neuerer Baustein dazu.',
      'Bei unserer Partnerfirma stimmten plötzlich die Feiertage nicht mehr.',
      'Jetzt geben wir genau die Fassung frei, die wir geprüft haben.',
    ],
    focus: 'genau die Fassung',
    tip: 'Leg etwas Gewicht auf „genau“ und pausiere kurz nach „frei“. Der Relativsatz benennt dann die entscheidende Eigenschaft.',
    transfer: 'Erkläre das Risiko frei am Beispiel verschobener Ferientermine.',
  },
  'azure-08': {
    lines: [
      'Mit der aktuellen Fassung können wir die Zeitung nicht verschicken.',
      'Da ich den Lauf selbst gestartet habe, brauche ich deine Freigabe.',
      'Könntest du dir die Korrektur ausnahmsweise gleich ansehen?',
    ],
    focus: 'ausnahmsweise',
    tip: 'Nimm bei „ausnahmsweise“ etwas Tempo heraus. Damit zeigst du, dass dir die ungewöhnliche Bitte bewusst ist.',
    transfer: 'Bitte frei um eine Prüfung vor der Mittagspause.',
  },
  'azure-09': {
    lines: [
      'Beim Rückwechsel tauschen wir nur die Anwendung aus.',
      'Ihre Ergebnisse bleiben in derselben Datenbank gespeichert.',
      'Auch die frühere Fassung kann die neuen Zeiten anzeigen.',
    ],
    focus: 'nur die Anwendung',
    tip: 'Betone „nur“ und im nächsten Satz „Ergebnisse“. Damit machst du deutlich, was beim Wechsel erhalten bleibt.',
    transfer: 'Erkläre den Rückwechsel frei anhand der gerade eingegangenen Bestzeiten.',
  },
  'azure-10': {
    lines: [
      'Ich verstehe Ihre Sorge so kurz vor Redaktionsschluss.',
      'Durch die Vorschau hat sich am Zugang zu Ihren Bildern nichts geändert.',
      'Ich kläre das ab und rufe Sie spätestens um zwei zurück.',
    ],
    focus: 'spätestens um zwei',
    tip: 'Sprich die Uhrzeit ruhig und deutlich aus. Wenn du „spätestens“ betonst, klingt deine Zusage besonders verbindlich.',
    transfer: 'Vereinbare ohne Vorlage einen Rückruf für morgen Vormittag.',
  },
  'azure-11': {
    lines: [
      'Mit deinem Ausweis zeigst du am Empfang, wer du bist.',
      'Welche Türen aufgehen, hängt von deinen Berechtigungen ab.',
      'Genauso regelt bei uns die zugewiesene Rolle den Zugriff.',
    ],
    focus: 'Welche Türen',
    tip: 'Hebe „welche“ hervor und mach nach „aufgehen“ kurz Pause. So wechselst du von der Person zu ihren Rechten.',
    transfer: 'Erkläre den Unterschied frei mit einer Eintrittskarte fürs Theater.',
  },
  'azure-12': {
    lines: [
      'Ich würde ungern alle Werte ins Protokoll schreiben.',
      'Könnten wir zuerst die ausgewählten Namen vergleichen?',
      'Danach halten wir nur fest, ob der Testversand geklappt hat.',
    ],
    focus: 'nur',
    tip: 'Betone „nur“ und pausiere vor „ob“. So hebst du hervor, wie wenig im Protokoll stehen soll.',
    transfer: 'Schlag frei vor, stattdessen die Nummer des Laufs zu notieren.',
  },
  'azure-13': {
    lines: [
      'Sie haben recht, bis zur Lieferung dauert es inzwischen länger.',
      'Die Bearbeitung selbst dauert im Schnitt genauso lange wie früher.',
      'Wir prüfen jetzt, wie viel Zeit bis zum Arbeitsbeginn vergeht.',
    ],
    focus: 'Die Bearbeitung selbst',
    tip: 'Hebe „selbst“ hervor. Damit grenzt du die eigentliche Arbeit von der gesamten Wartezeit ab.',
    transfer: 'Erkläre frei, warum du den Zeitpunkt der letzten Rückfrage brauchst.',
  },
  'azure-14': {
    lines: [
      'Vielleicht häuften sich die Fehler direkt nach dem Gutscheinversand.',
      'Ich würde die Fehlerquote für jeweils fünf Minuten berechnen.',
      'Wisst ihr noch, wann die ersten Beschwerden eingingen?',
    ],
    focus: 'jeweils fünf Minuten',
    tip: 'Sprich „jeweils fünf Minuten“ als kleine Gruppe und betone „fünf“. So wird die vorgeschlagene Einteilung klar.',
    transfer: 'Bitte frei um die genauen Uhrzeiten der letzten Beschwerden.',
  },
  'azure-15': {
    lines: [
      'Ich habe die Einträge anhand der gemeinsamen Vorgangskennung herausgesucht.',
      'Beim Aufruf des Sitzplandienstes ging die meiste Zeit verloren.',
      'Woran das lag, müssen wir allerdings noch herausfinden.',
    ],
    focus: 'Woran das lag',
    tip: 'Setz auf „woran“ einen Akzent und mach am Komma kurz Pause. So bleibt klar, dass die Ursache noch offen ist.',
    transfer: 'Berichte frei von einem langsamen Aufruf beim Bezahlen.',
  },
}
