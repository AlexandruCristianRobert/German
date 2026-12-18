import type { Chapter } from "../routeTypes"

export const routeCode: Chapter[] = [
  {
    id: 'code-1',
    title: 'Ein höflicher Einwand im Code-Review',
    goal: 'Du schilderst einen Preisfehler so, dass eine Kollegin ihn nachstellen kann, und bittest sie um einen gezielten Test.',
    phrase: 'Mir ist beim Testen etwas aufgefallen. Hättest du kurz Zeit, dir diesen Fall mit mir anzusehen?',
    steps: [
      {
        path: 'drill/code-01/reading',
        title: 'Den Preissprung an der Kasse untersuchen',
        tip: 'Vergleiche die Bestellung im Warenkorb mit dem bisherigen Test. Welche Angabe würdest du in deinem Fehlerbericht hervorheben?',
      },
      {
        path: 'sql/versand-preis',
        title: 'Die Portoregel in SQL überprüfen',
        tip: 'Rechne für je ein Paket mit und ohne Preisangabe das Porto von Hand aus. Vergleiche erst danach deine Beträge mit der Abfrage.',
      },
      {
        path: 'grammatik/code-konjunktiv-1',
        title: 'Das ganze Team um eine Prüfung bitten',
        tip: 'Sprich die Bitte vor der Freigabe laut aus. Achte beim Wechsel von der vertrauten zur förmlichen Anrede auf die Verbform.',
      },
      {
        path: 'dialog/code-01/a',
        title: 'Als Tester bei den Versandkosten nachhaken',
        tip: 'Beginne mit deiner Beobachtung. Mach beim Erklären des Tests deutlich, wo deine Vermutung über die Ursache anfängt.',
      },
    ],
  },
  {
    id: 'code-2',
    title: 'Was die Tourenliste verrät',
    goal: 'Du klärst widersprüchliche Angaben mit der Disposition und schreibst kurze Meldungen für Fahrer mit schlechtem Empfang.',
    phrase: 'Die Liste ist zwar leer, aber daraus lässt sich noch nicht schließen, dass heute keine Aufträge vorliegen.',
    steps: [
      {
        path: 'dialog/code-11/b',
        title: 'Als Disponentin den Anrufen nachgehen',
        tip: 'Stelle der Meldung auf dem Bildschirm gegenüber, was du am Vorabend erledigt hast. Lass dir am Ende die Vereinbarung bestätigen.',
      },
      {
        path: 'js/status',
        title: 'Den Tourenstatus in JavaScript ermitteln',
        tip: 'Prüfe besonders den Fall, dass alte Touren und eine neue Fehlermeldung zugleich vorliegen. Welche Auskunft ist dann verlässlich?',
      },
      {
        path: 'drill/code-11/listening',
        title: 'Den Verbesserungsvorschlag des Supports erfassen',
        tip: 'Achte darauf, wie der Support die neue Meldung aus Sicht der Fahrer beurteilt. Was fehlt ihnen unterwegs noch?',
      },
      {
        path: 'drill/code-11/writing',
        title: 'Drei Meldungen für die Touren-App schreiben',
        tip: 'Lies jede Meldung einzeln, als würdest du gerade deine Schicht beginnen. Weißt du, was los ist und ob du etwas tun musst?',
      },
    ],
  },
  {
    id: 'code-3',
    title: 'Was nach dem Klick noch läuft',
    goal: 'Du beschreibst einen Ablauf in der richtigen Reihenfolge und begründest, wann das Portal einen Abbruch bestätigen darf.',
    phrase: 'Solange der Vorgang noch läuft, sollten wir deutlich machen, welche Angaben vorläufig sind.',
    steps: [
      {
        path: 'radio/wartezeit',
        title: 'Die Wartezeit aus Fahrgastsicht beurteilen',
        tip: 'Achte darauf, weshalb die Reisende beinahe den Bus gewählt hätte. Was war zu diesem Zeitpunkt noch offen?',
      },
      {
        path: 'drill/code-04/lab',
        title: 'Einen Abbruch im C#-Code nachverfolgen',
        tip: 'Wechsle vom Fahrplan zum Adressimport. Geh Block für Block durch und notiere, wann das Programm auf den Klick reagieren kann.',
      },
      {
        path: 'git/vereinen',
        title: 'Abbruch und Zähler in Git zusammenführen',
        tip: 'Vergleiche die beiden Entwicklungszweige. Erkläre dem Produktteam, wozu die Sachbearbeiterin beide Änderungen braucht.',
      },
      {
        path: 'drill/code-04/speaking',
        title: 'Zwei Meldungen im Produktteam begründen',
        tip: 'Nimm einen Klick mitten im Speichern als Beispiel. Verbinde die beiden Zeitpunkte mit „solange“ und „sobald“.',
      },
    ],
  },
  {
    id: 'code-4',
    title: 'Eine Preisformel verständlich machen',
    goal: 'Du erklärst einen Cent Unterschied an einem Zahlenbeispiel und schlägst vor, wie sich eine Preisformel sicher überarbeiten lässt.',
    phrase: 'An diesem Beispiel sieht man, wie sehr es darauf ankommt, in welcher Reihenfolge wir rechnen.',
    steps: [
      {
        path: 'drill/code-12/reading',
        title: 'Die Tarifregel des Copyshops eingrenzen',
        tip: 'Trenne beim Lesen die bereits getroffene Vereinbarung von der offenen Frage. Für welche Beträge gilt die vereinbarte Rundungsregel?',
      },
      {
        path: 'drill/code-12/lab',
        title: 'Zwei Rundungsverfahren in C# vergleichen',
        tip: 'Schreib die beiden benachbarten Centbeträge auf. Erkläre für jedes Verfahren, welche Eigenschaft bei Gleichstand entscheidet.',
      },
      {
        path: 'js/rabatt',
        title: 'Den Rabatt für zwei Posten nachrechnen',
        tip: 'Rechne den Beleg mit zwei gleichen Preisen auf zwei Arten durch. Halte für die Buchhaltung fest, an welcher Stelle sich die Ergebnisse trennen.',
      },
      {
        path: 'vortrag/lesbar',
        title: 'Eine klarere Fahrpreisberechnung vorstellen',
        tip: 'Zeig an einer Gruppenfahrt mit Fahrrädern, wo ein Missverständnis entstehen kann. Wäge zwei Erklärungsmöglichkeiten ab und nenne einen Test.',
      },
    ],
  },
  {
    id: 'code-5',
    title: 'Die Generalprobe fürs Kino',
    goal: 'Du unterscheidest Anzeige und tatsächliche Buchung und verteidigst vor dem Projektteam deine Auswahl an Tests.',
    phrase: 'Angesichts der knappen Zeit würde ich zuerst den Fall prüfen, der bei der Vorführung am meisten schaden könnte.',
    steps: [
      {
        path: 'drill/code-03/reading',
        title: 'Den Auftrag der Kinoleitung klären',
        tip: 'Überlege, welche Entscheidung die Leitung montags treffen muss. Welche Lücke im Bericht erschwert ihr diese Entscheidung?',
      },
      {
        path: 'sql/kino-belegung',
        title: 'Die Belegung nach Stornierungen prüfen',
        tip: 'Vergleiche einen Saal ohne Buchungen mit einem, in dem alle Karten storniert wurden. Prüfe, ob beide Säle mit den richtigen Zahlen erscheinen.',
      },
      {
        path: 'drill/code-06/reading',
        title: 'Zwei Zusagen für den letzten Platz erklären',
        tip: 'Spiele die Buchung des Töpferkurses aus Sicht beider Interessenten durch. Wo könnte beim Kartenverkauf im Kino dasselbe Problem auftreten?',
      },
      {
        path: 'vortrag/testen',
        title: 'Eine halbe Stunde für den Kinotest einteilen',
        tip: 'Ordne deine Prüfungen nach dem Risiko für die Vorführung. Begründe auch, welche Prüfung du weglässt und was du bei einem Fehlschlag tun würdest.',
      },
    ],
  },
  {
    id: 'code-6',
    title: 'Ein Termin für den Vereinsvorstand',
    goal: 'Du benennst Risiken beim Datenimport, vergleichst zwei Zeitpläne und sagst dem Verein einen überprüfbaren nächsten Schritt zu.',
    phrase: 'Ob wir den Termin halten können, hängt davon ab, wie stark die übrigen Listen von Ihrem Beispiel abweichen.',
    steps: [
      {
        path: 'radio/namen',
        title: 'Zwei Chormitglieder auseinanderhalten',
        tip: 'Achte auf die Wünsche für Namensschilder und Suche. Erkläre anschließend, woran du zwei Mitglieder zuverlässig unterscheiden würdest.',
      },
      {
        path: 'lesen/datenimport',
        title: 'Den fehlenden Umschlägen nachgehen',
        tip: 'Rekonstruiere den Weg einer Mitgliedsnummer vom Antrag bis zum Versand. Welche Kontrolle würdest du dem Vorstand empfehlen?',
      },
      {
        path: 'js/doppelt',
        title: 'Die Reihenfolge beim Rundbrief sichern',
        tip: 'Diesmal ist jede Empfängernummer eine positive ganze Zahl. Erkläre an einer doppelten Anmeldung, warum es auf die Reihenfolge ankommt.',
      },
      {
        path: 'vortrag/planung',
        title: 'Mit dem Verein einen Zeitplan aushandeln',
        tip: 'Nutze ein Risiko aus dem Rückblick als Beispiel für eine offene Frage. Trenne im Gespräch deine Schätzung von deiner verbindlichen Zusage.',
      },
    ],
  },
]
