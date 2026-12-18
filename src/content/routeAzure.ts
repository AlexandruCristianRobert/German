import type { Chapter } from "../routeTypes"

export const routeAzure: Chapter[] = [
  {
    id: 'azure-1',
    title: 'Warum läuft kein Test?',
    goal: 'Du schilderst eine ausgebliebene Prüfung, fragst nach der Ursache und bittest eine Kollegin um eine Gegenprobe.',
    phrase: 'Könntest du bitte nachsehen, ob meine Änderung eine Prüfung ausgelöst hat?',
    steps: [
      {
        path: 'drill/azure-01/reading',
        title: 'Leas Änderungen vergleichen',
        tip: 'Was hat Lea am Montag geändert, was am Dienstag? Ordne jedem Tag die Meldung zu, die du an ihrer Stelle erwartet hättest.',
      },
      {
        path: 'drill/azure-01/words',
        title: 'Den Wortschatz für die Fehlersuche üben',
        tip: 'Bilde mit zwei Ausdrücken eine kurze Nachricht an Lea. Sprich sie laut aus und achte darauf, wo die trennbaren Verben stehen.',
      },
      {
        path: 'yaml/path-filter',
        title: 'Die Vorschau im Museum wieder in Gang bringen',
        tip: 'Vergleiche die vollständigen Dateipfade. Erkläre der Kuratorin anschließend in Alltagssprache, wann sich die Vorschau ändert.',
      },
      {
        path: 'dialog/azure-01/a',
        title: 'Bei der Testerin nachfragen',
        tip: 'Beschreibe zuerst, was du beobachtet hast. Formuliere deine Bitte am Ende so konkret, dass die Testerin gleich loslegen kann.',
      },
    ],
  },
  {
    id: 'azure-2',
    title: 'Eine Korrektur mit Folgen',
    goal: 'Du erklärst, welche Änderung du zurücknehmen willst, und gehst auf einen Einwand aus dem Kundenservice ein.',
    phrase: 'Das ginge grundsätzlich. Allerdings müssten wir vorher klären, was dann mit den späteren Änderungen passiert.',
    steps: [
      {
        path: 'drill/azure-04/reading',
        title: 'Den Fehler im Buchungssystem eingrenzen',
        tip: 'Rekonstruiere die Reihenfolge. Wann wurde die Berechnung geändert? Was haben die anderen Teams seither bearbeitet?',
      },
      {
        path: 'git/ruecknahme',
        title: 'Die Platzberechnung in Git berichtigen',
        tip: 'Lies den Verlauf, bevor du eingreifst. Prüfe danach, ob du der nächsten Schicht für beide Hilfeseiten Entwarnung geben kannst.',
      },
      {
        path: 'drill/azure-04/listening',
        title: 'Die offene Prüfung heraushören',
        tip: 'Skizziere die Buchung der Familie vor und nach der gewünschten Änderung. Was genau soll das Team noch überprüfen?',
      },
      {
        path: 'dialog/azure-04/b',
        title: 'Eine doppelte Erstattung besprechen',
        tip: 'Übertrage dein Vorgehen auf den Onlineshop. Greife den Vorschlag des Kundenberaters auf und verteile die offenen Aufgaben am Schluss.',
      },
    ],
  },
  {
    id: 'azure-3',
    title: 'Lohnen sich parallele Aufträge?',
    goal: 'Du unterscheidest Wartezeit und Laufzeit und überzeugst die Teamleitung mit einem Vorschlag für einen befristeten Versuch.',
    phrase: 'Könnten wir das probeweise so einrichten und anschließend gemeinsam auswerten, wie viel Zeit wir gewinnen?',
    steps: [
      {
        path: 'drill/azure-05/reading',
        title: 'Den Engpass der Lernplattform suchen',
        tip: 'Zeichne für Deniz drei Kästchen, eines pro Auftrag. Wo müsste er im Verlauf nachsehen, um die verlorenen Minuten zu finden?',
      },
      {
        path: 'radio/prueflauf',
        title: 'Bens und Noras Argumente abwägen',
        tip: 'Notiere beim Hören zu jeder Zeitangabe, worauf sie sich bezieht. Welche Beobachtung würdest du vor einer Buchung noch absichern?',
      },
      {
        path: 'yaml/parallel',
        title: 'Die Wartezeit bis zur Vorschau schätzen',
        tip: 'Zeichne die Prüfungen der Bibliothek auf einer Zeitachse ein. Vergleiche deine Schätzung mit dem simulierten Start der Vorschau.',
      },
      {
        path: 'drill/azure-05/writing',
        title: 'Der Teamleitung einen Versuch vorschlagen',
        tip: 'Kehre zu Deniz zurück. Begründe deine Bitte, grenze den Zeitraum ein und erkläre, woran die Leitung den Nutzen erkennen könnte.',
      },
    ],
  },
  {
    id: 'azure-4',
    title: 'Freigabe unter Zeitdruck',
    goal: 'Du erklärst der Leitung, was bestandene Tests belegen, und nennst Bedingungen für eine Freigabe unter Zeitdruck.',
    phrase: 'Auch wenn die Zeit drängt, würde ich die Änderung erst freigeben, wenn wir diesen Punkt geklärt haben.',
    steps: [
      {
        path: 'lesen/freigabe',
        title: 'Die Freigabe am Theater nachvollziehen',
        tip: 'Achte darauf, wer wann welchen Beleg verlangt. Wähle für deine Übergabe die Einzelheiten aus, die der nächsten Schicht helfen.',
      },
      {
        path: 'sql/build-pruefung',
        title: 'Grüne Builds auf Testnachweise prüfen',
        tip: 'Nimm dir vor der SQL-Abfrage einen Build mit mehreren Testergebnissen vor. Entscheide von Hand, ob er auf die Meldeliste gehört.',
      },
      {
        path: 'grammatik/azure-satz-1',
        title: 'Einen Vorbehalt richtig formulieren',
        tip: 'Lies die Aussage zur Freigabe laut. Welche Tatsache räumst du ein und was beschließt du trotzdem?',
      },
      {
        path: 'vortrag/freigabe',
        title: 'Vor dem Wochenende eine Empfehlung geben',
        tip: 'Stelle der Leitung zwei Wege für die Rechnungskorrektur vor. Greife in deiner Antwort auf die Rückfrage ein konkretes Risiko auf.',
      },
    ],
  },
  {
    id: 'azure-5',
    title: 'Eine neue Version sicher einführen',
    goal: 'Du begründest die Wahl einer Version und legst fest, wann du eine Einführung fortsetzen oder unterbrechen würdest.',
    phrase: 'Bevor wir den Kreis der Nutzer erweitern, sollten wir festlegen, bei welcher Verzögerung wir eingreifen.',
    steps: [
      {
        path: 'lesen/paket',
        title: 'Die Panne in der Packhalle rekonstruieren',
        tip: 'Trenne im Rundbrief die erste Vermutung von den späteren Befunden. Welche Kontrolle würdest du der Schichtleitung besonders ans Herz legen?',
      },
      {
        path: 'js/pakete',
        title: 'Die passende Bibliotheksversion auswählen',
        tip: 'Bilde ein eigenes Paar ähnlich aussehender Versionsnummern. Sage das Ergebnis voraus, bevor du deine Funktion damit prüfst.',
      },
      {
        path: 'drill/azure-09/listening',
        title: 'Beim Stadtlauf auf die Empfehlung achten',
        tip: 'Hör genau hin, wenn die Sprecherin zwischen der Anzeige auf dem Handy und den Ergebnissen der Zeitmessung wechselt.',
      },
      {
        path: 'vortrag/einfuehrung',
        title: 'Einen Plan für die neue Shopsuche vorstellen',
        tip: 'Wäge eine sofortige Einführung gegen eine schrittweise ab. Formuliere für den Betrieb ein Kriterium, das sich im Alltag überprüfen lässt.',
      },
    ],
  },
  {
    id: 'azure-6',
    title: 'Ein Anruf mitten in der Nacht',
    goal: 'Du setzt die Zahl der Fehler ins Verhältnis zur Zahl der Anfragen und verteidigst eine Alarmregel anhand von Beispielen.',
    phrase: 'Eine Meldung ist für mich dann ein Grund zum Eingreifen, wenn der Fehler bei weiteren Bestellungen auftritt.',
    steps: [
      {
        path: 'radio/fehlalarm',
        title: 'Drei nächtliche Meldungen auseinanderhalten',
        tip: 'Ziehe für jeden Anruf eine eigene Zeile. Halte fest, was Jan und Jule zu diesem Zeitpunkt wissen und was sie erst später erfahren.',
      },
      {
        path: 'js/quote',
        title: 'Die Fehlerquote über mehrere Zeitfenster prüfen',
        tip: 'Wähle ein Beispiel mit zwei Zeitfenstern. Erhöhe nur die Zahl der Anfragen im zweiten Fenster und schätze, wie sich die Gesamtquote verändert.',
      },
      {
        path: 'yaml/diagnostics',
        title: 'Den Zeitpunkt des Alarms im Filmarchiv erklären',
        tip: 'Verfolge Suche und Export getrennt. Erkläre der Bereitschaft, welche Ergebnisse zum Zeitpunkt der ersten Fehlermeldung schon vorliegen.',
      },
      {
        path: 'vortrag/alarm',
        title: 'Dem Bereitschaftsdienst eine Alarmregel empfehlen',
        tip: 'Erprobe deinen Vorschlag gedanklich an zwei Nächten mit unterschiedlich vielen Bestellungen. Wann könnte dir ein Ausfall entgehen?',
      },
    ],
  },
]
