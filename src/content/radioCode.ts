import type { Broadcast } from '../radioTypes'

export const radioCode: Broadcast[] = [
  {
    id: 'paararbeit',
    title: 'Zwei Hände an der Kaffeetasse',
    intro: 'Nach seiner ersten Woche im Kassenteam bespricht Emil mit Sonja, wie sie gemeinsam programmieren.',
    speakers: ['Emil, neuer Entwickler', 'Sonja, Entwicklerin und Mentorin'],
    turns: [
      'Sonja, am Montag hab ich jede Zeile verstanden, die du geschrieben hast. Dachte ich jedenfalls. Als ich am Dienstag allein vor dem Rechner saß, wusste ich nicht mal, wie ich den Test starten sollte.',
      'Da war ich wohl etwas voreilig. Kaum hast du angefangen, die richtige Datei zu suchen, hatte ich schon die Maus in der Hand. Ich wollte dir die ganze Sucherei ersparen.',
      'Gestern hast du dann beide Hände um deine Kaffeetasse gelegt. Das ist mir richtig aufgefallen. Und während ich dir laut erklärt habe, wie man den Gutschein zweimal einlösen konnte, hab ich selbst gemerkt, dass ich in der falschen Datei war.',
      'Dabei war mein Kaffee längst kalt. Ich musste mich wirklich zurückhalten. Woran merke ich denn, ob du gerade nachdenkst oder ob du ohne einen Tipp nicht weiterkommst?',
      'Von außen sieht das wahrscheinlich ziemlich ähnlich aus. Wenn du mir gleich die Lösung verrätst, weiß ich hinterher oft gar nicht, wie du draufgekommen bist.',
      'Dann machen wir es morgen so. Du bedienst den Rechner und sagst Bescheid, sobald du Hilfe möchtest. Ich stelle dir erst mal eine Frage. Zum Schluss probierst du allein einen ähnlichen Fall aus.',
    ],
    questions: [
      {
        prompt: 'Wie wollen die beiden morgen zusammenarbeiten?',
        options: [
          'Sonja führt den ersten Fall vor und Emil wiederholt ihn anschließend allein.',
          'Emil übernimmt die Tastatur und entscheidet selbst, wann er Unterstützung braucht.',
          'Emil arbeitet zunächst allein und bespricht erst am Ende seine Fragen mit Sonja.',
        ],
        correct: 1, turn: 5,
        why: 'Emil soll sich melden, sobald er Hilfe braucht. Erst den ähnlichen Fall am Schluss bearbeitet er allein.',
      },
      {
        prompt: 'Was fiel Emil auf, als er das Problem mit dem Gutschein erklärte?',
        options: [
          'Er suchte an der falschen Stelle im Programm.',
          'Er hatte den Test versehentlich zweimal gestartet.',
          'Er hatte eine Zeile von Sonja falsch verstanden.',
        ],
        correct: 0, turn: 2,
        why: 'Beim Erklären bemerkte Emil, dass er die falsche Datei geöffnet hatte. Zweimal einlösen ließ sich der Gutschein, vom doppelten Start eines Tests war keine Rede.',
      },
      {
        prompt: 'Warum griff Sonja anfangs so schnell zur Maus?',
        options: [
          'Sie traute Emil die Aufgabe noch nicht zu.',
          'Sie wollte herausfinden, wie aufmerksam Emil zusah.',
          'Sie wollte Emil eine mühsame Suche abnehmen.',
        ],
        correct: 2, turn: 1,
        why: 'Sonja wollte ihm die Sucherei ersparen. Damit beschreibt sie eine gut gemeinte Hilfe und äußert keine Zweifel an seinen Fähigkeiten.',
      },
    ],
    task: 'Würdest du bei der Einarbeitung einen Fehler sofort zeigen oder die neue Person erst selbst suchen lassen? Begründe deine Position auf Deutsch in 25 bis 50 Wörtern mit einem konkreten Beispiel.',
    model: 'Solange keine echten Kundendaten betroffen sind, würde ich die neue Kollegin erst selbst suchen lassen. Wer einmal den Weg von der Fehlermeldung zur richtigen Datei gefunden hat, kommt beim nächsten Mal leichter allein zurecht.',
  },
  {
    id: 'wartezeit',
    title: 'Wie lang sind sechs Sekunden?',
    intro: 'Jan vom Fahrgastservice und Nora aus der Entwicklung werten Rückmeldungen zur neuen Fahrplanauskunft aus.',
    speakers: ['Jan, Mitarbeiter im Fahrgastservice', 'Nora, Entwicklerin der Fahrplan-App'],
    turns: [
      'Nora, habt ihr neue Rechner angeschafft? Seit Dienstag schreiben uns die Fahrgäste, wie flott die Auskunft plötzlich ist. Dabei hieß es doch, für neue Geräte sei dieses Jahr kein Geld mehr da.',
      'Wir haben immer noch dieselben Rechner. Was sich geändert hat, ist die Anzeige. Früher haben wir sämtliche Verbindungen gesammelt und dann die ganze Liste angezeigt. Jetzt erscheint jeder Vorschlag, sobald er fertig ist.',
      'Ach, deshalb! Eine Frau hat mir erzählt, sie hätte beinahe den Bus genommen, der ganz oben stand. Erst als sie schon das Handy wegstecken wollte, erschien ein Zug, mit dem sie eine halbe Stunde früher angekommen wäre.',
      'Das passt zu unseren Messungen. Von der Anfrage bis zum letzten Vorschlag vergehen im Schnitt sechs Sekunden, genau wie vorher. Wir haben bloß unterschätzt, wie schnell sich jemand für das erste Angebot entscheidet.',
      'Ich würde ungern zur alten Anzeige zurückkehren. Seit die Leute gleich etwas sehen, tippen sie viel seltener ein zweites Mal auf die Suche. Das war vorher gerade am Bahnhof ein ewiges Ärgernis.',
      'Dann lassen wir die Vorschläge einzeln erscheinen. Wir schreiben aber gut sichtbar darüber, dass die Suche noch läuft. Erst wenn die Liste vollständig ist, heben wir die schnellste Verbindung farbig hervor.',
    ],
    questions: [
      {
        prompt: 'Wie will Nora die Anzeige künftig gestalten?',
        options: [
          'Die Liste erscheint auf einmal und die schnellste Verbindung steht oben.',
          'Die erste Verbindung wird sofort farbig markiert und gegebenenfalls ersetzt.',
          'Frühe Vorschläge bleiben sichtbar und die Suche wird als laufend gekennzeichnet.',
        ],
        correct: 2, turn: 5,
        why: 'Ein Hinweis soll die laufende Suche kenntlich machen. Eine farbige Markierung gibt es erst, wenn alle Verbindungen vorliegen.',
      },
      {
        prompt: 'Welcher Zeitraum beträgt durchschnittlich sechs Sekunden?',
        options: [
          'Die Zeit zwischen der Anfrage und dem ersten sichtbaren Vorschlag.',
          'Die Zeit zwischen der Anfrage und dem letzten verfügbaren Vorschlag.',
          'Die Zeit zwischen dem ersten Vorschlag und der Auswahl einer Verbindung.',
        ],
        correct: 1, turn: 3,
        why: 'Die Messung endet mit dem letzten Vorschlag. Wann sich ein Fahrgast entscheidet, ist eine andere Frage.',
      },
      {
        prompt: 'Was spricht aus Jans Sicht dafür, einzelne Ergebnisse sofort anzuzeigen?',
        options: [
          'Die Fahrgäste starten seltener dieselbe Suche noch einmal.',
          'Die Fahrgäste erkennen schneller, welche Verbindung am günstigsten ist.',
          'Die Fahrgäste warten inzwischen häufiger alle Ergebnisse ab.',
        ],
        correct: 0, turn: 4,
        why: 'Jan schätzt, dass weniger Leute erneut auf die Suche tippen. Ob sie die vollständige Liste abwarten, lässt sich daraus nicht ableiten.',
      },
    ],
    task: 'Soll eine Fahrplanauskunft den ersten Treffer sofort zeigen oder auf die vollständige Liste warten? Beziehe auf Deutsch in 25 bis 50 Wörtern Stellung und begründe deine Wahl mit einer konkreten Situation.',
    model: 'Am Bahnsteig würde ich lieber sofort eine mögliche Verbindung sehen. Selbst wenn später noch ein schnellerer Zug auftaucht, kann ich schon prüfen, ob ich den vorgeschlagenen Umstieg mit meinem Gepäck überhaupt schaffe.',
  },
  {
    id: 'namen',
    title: 'Wie oft singt Jörg im Chor?',
    intro: 'Chorleiter Bastian und Entwicklerin Aylin gehen vor einem Konzert das neue Mitgliederverzeichnis durch.',
    speakers: ['Bastian, Chorleiter', 'Aylin, Softwareentwicklerin'],
    turns: [
      'Aylin, ich wollte gerade die Namensschilder für Samstag drucken. Jetzt hab ich bei den Tenören zweimal Jörg Böhm auf der Liste. Hast du die Anmeldungen vielleicht doppelt eingelesen?',
      'Schau mal genau hin. Der eine schreibt seinen Nachnamen mit einem Umlaut, der andere mit O und E. Beide wohnen sogar in derselben Straße. Ich hätte die Einträge gestern fast zusammengelegt.',
      'Ach, der neue Jörg aus dem Nachbarort ist inzwischen umgezogen! Die beiden standen gestern bei der Probe direkt nebeneinander. Jetzt weiß ich auch wieder, warum alle gelacht haben, als ich nur den Jörg nach vorne gebeten habe.',
      'Dann wäre das geklärt. Aber wie halten wir es mit der Schreibweise? Am Telefon wissen die wenigsten, welchen Namen sie eintippen müssen. Und du wolltest doch für die Schilder alle Umlaute ausschreiben lassen.',
      'Das wollte ich tatsächlich. Bis mir eine Sängerin erzählt hat, dass sie seit der Schulzeit auf jeder Urkunde ihren Namen berichtigen lassen muss. So was möchte ich ihr bei uns ersparen.',
      'Gut, dann drucken wir die Namen genau wie auf der jeweiligen Anmeldung. Bei der Suche findet man mit beiden Schreibweisen beide Sänger. Im Verzeichnis sortiere ich sie direkt untereinander, damit man ihre Mitgliedsnummern leichter vergleichen kann.',
    ],
    questions: [
      {
        prompt: 'Welche Lösung schlägt Aylin am Ende für die beiden Sänger vor?',
        options: [
          'Die Schilder erhalten dieselbe Schreibweise und die Suche unterscheidet beide Varianten.',
          'Die Schilder behalten die jeweilige Schreibweise und die Suche zeigt beide Personen an.',
          'Die Schilder behalten die jeweilige Schreibweise und die Suche verlangt die Mitgliedsnummer.',
        ],
        correct: 1, turn: 5,
        why: 'Die Anmeldung bestimmt den Aufdruck. Die Mitgliedsnummern lassen sich in der Liste vergleichen, sind aber für die Suche nicht erforderlich.',
      },
      {
        prompt: 'Was ließ Aylin zunächst vermuten, dass beide Einträge zu derselben Person gehören könnten?',
        options: [
          'Beide Anmeldungen trugen dieselbe Mitgliedsnummer.',
          'Beide Sänger waren gerade aus dem Nachbarort zugezogen.',
          'Beide Sänger hatten eine Anschrift in derselben Straße.',
        ],
        correct: 2, turn: 1,
        why: 'Aylin nennt die gemeinsame Straße als zusätzliche auffällige Übereinstimmung. Von identischen Mitgliedsnummern spricht sie nicht.',
      },
      {
        prompt: 'Weshalb hat Bastian seine Meinung zu den Namensschildern geändert?',
        options: [
          'Er möchte einem Chormitglied wiederholte Korrekturen des eigenen Namens ersparen.',
          'Er möchte die beiden Tenöre an der Schreibweise ihrer Nachnamen unterscheiden können.',
          'Er möchte die telefonische Auskunft über die Mitglieder vereinfachen.',
        ],
        correct: 0, turn: 4,
        why: 'Die Erfahrung einer Sängerin mit falsch ausgestellten Urkunden hat Bastian umgestimmt. Die Schwierigkeiten am Telefon betreffen die Suche.',
      },
    ],
    task: 'Sollte die Suche in einem Mitgliederverzeichnis ähnliche Namen gemeinsam anzeigen oder nur genaue Treffer liefern? Begründe deine Position auf Deutsch in 25 bis 50 Wörtern mit einer konkreten Folge für die Nutzer.',
    model: 'Ich würde ähnliche Namen gemeinsam anzeigen, sofern die Unterschiede deutlich markiert sind. So findet die Mitarbeiterin am Telefon auch bei unklarer Schreibweise das richtige Mitglied und kann vor einer Änderung gezielt nach der Mitgliedsnummer fragen.',
  },
]
