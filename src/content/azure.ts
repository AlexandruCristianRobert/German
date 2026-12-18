import type { Lesson } from '../types'

export const azure: Lesson[] = [
  {
    id: 'azure-01',
    track: 'azure',
    title: 'Die CI-Pipeline',
    intro: 'Finde heraus, warum ein wichtiger Build ausblieb, und schlage eine gezielte Änderung vor.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops',
    reading: 'Am Montag korrigiert Lea einen Tippfehler in der Anleitung. Kurz darauf meldet Azure Pipelines, dass alle Tests bestanden sind. Als sie am Dienstag eine gemeinsame Bibliothek ändert, bleibt die Meldung aus. Beide Änderungen sind auf dem Hauptbranch angekommen. Im Protokoll findet Lea weder einen abgebrochenen noch einen wartenden Auftrag. Dann fällt ihr ein, dass das Team letzte Woche die Ordner umbenannt hat. Der Filter für die automatische Prüfung berücksichtigt immer noch das alte Verzeichnis der Bibliothek. Die Anleitung liegt dagegen im Ordner der Anwendung und löst bei jeder Kleinigkeit einen Build aus. Lea möchte beide Fälle in der nächsten Teambesprechung vorführen.',
    read: {
      question: 'Was erklärt die beiden Beobachtungen am besten?',
      choices: ['Die Tests der Bibliothek schlagen fehl.', 'Die hinterlegten Pfade passen nicht mehr zur Ordnerstruktur.', 'Die Änderungen stammen aus verschiedenen Branches.'],
      correct: 1,
      why: 'Der Filter erfasst die Anleitung im Anwendungsordner, übersieht aber den neuen Speicherort der Bibliothek. Deshalb gibt es am Dienstag gar keinen Auftrag.',
    },
    listening: 'Lea, ich hab gerade noch mal nachgesehen. Die Anleitung können wir morgen verschieben. Wichtiger wäre mir, dass du heute den Pfad zur Bibliothek ergänzt. Wenn du damit fertig bist, ändere ich dort probeweise eine Zeile. Kannst du mir kurz Bescheid geben, sobald die neue Regel auf dem Hauptbranch steht?',
    listen: {
      question: 'Was soll Lea unmittelbar nach der Änderung der Regel tun?',
      choices: ['Eine Zeile in der Bibliothek ändern', 'Die Anleitung verschieben', 'Ihrem Kollegen Bescheid geben'],
      correct: 2,
      why: 'Der Kollege übernimmt die Probe selbst und wartet auf Leas Nachricht. Die Anleitung hat bis morgen Zeit.',
    },
    lab: {
      code: `trigger:
  branches:
    include: [main]
  paths:
    include:
      - app/**
      - shared/**
    exclude:
      - app/docs/**`,
      question: 'Welcher einzelne Push löst mit diesem CI-Trigger in Azure DevOps Services einen Build aus?',
      choices: ['main mit shared/math.ts', 'main mit app/docs/start.md', 'feature/login mit app/login.ts'],
      correct: 0,
      why: 'Branch und Pfad müssen passen. Der Dokumentationsordner ist ausgeschlossen und der Feature-Branch steht nicht in der Liste.',
    },
    grammar: {
      sentence: 'Die Änderung löste keinen Build aus, ___ der Pfad falsch eingetragen war.',
      answers: ['weil', 'da'],
      hint: 'Leite mit einem Wort einen Nebensatz ein, der den Grund für das Ausbleiben des Builds nennt.',
      why: '„Weil“ und „da“ leiten einen kausalen Nebensatz ein. Das finite Verb „war“ steht am Ende. Nach „denn“ müsste es „denn der Pfad war …“ heißen.',
    },
    words: [
      { de: 'einen Build auslösen', en: 'to trigger a build', example: 'Welche Änderung hat diesen Build ausgelöst?' },
      { de: 'einen Ordner umbenennen', en: 'to rename a folder', example: 'Wir haben den Ordner letzte Woche umbenannt.' },
      { de: 'der bisherige Pfad', en: 'the previous path', example: 'Der bisherige Pfad zeigt ins Leere.' },
      { de: 'eine Datei ausschließen', en: 'to exclude a file', example: 'Wir möchten die Datei von der Prüfung ausschließen.' },
      { de: 'probeweise', en: 'as a trial', example: 'Ich habe probeweise eine Datei verschoben.' },
      { de: 'jemandem Bescheid geben', en: 'to let someone know', example: 'Gib mir bitte Bescheid, sobald der Build läuft.' },
    ],
    writing: {
      task: 'Verfasse eine kurze Fehlerbeschreibung für das Team. Erwähne beide Beobachtungen und schlage einen Test vor.',
      check: ['Die beiden Änderungen gegenüberstellen', 'Die Ursache benennen', 'Ein erwartetes Ergebnis formulieren'],
      model: 'Während die Korrektur der Anleitung einen Build ausgelöst hat, blieb die Prüfung der Bibliothek aus. Im Filter steht noch der alte Pfad. Ich würde ihn aktualisieren und den Dokumentationsordner ausschließen. Anschließend sollten wir je eine Datei pro Ordner ändern. Nur die Änderung der Bibliothek sollte einen Build starten.',
    },
    speaking: {
      task: 'Dein Kollege vermutet einen überlasteten Agenten. Erkläre ihm, was gegen diese Vermutung spricht.',
      check: ['Die Vermutung aufgreifen', 'Eine Beobachtung als Beleg nennen', 'Eine gemeinsame Probe vorschlagen'],
      model: 'Das mit dem Agenten hatte ich auch überlegt. Dann müsste aber wenigstens ein Auftrag in der Warteschlange stehen. Da ist nichts. Lass uns doch gemeinsam den Pfad prüfen und anschließend eine Kleinigkeit in der Bibliothek ändern. Dann sehen wir gleich, ob der Filter greift.',
    },
  },
  {
    id: 'azure-02',
    track: 'azure',
    title: 'Vom Ticket zum Code',
    intro: 'Zeige dem Support, wie sich eine Korrektur von Azure Boards bis GitHub verfolgen lässt.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/boards/github/link-to-from-github?view=azure-devops',
    reading: 'Die Stadtbibliothek meldet, dass sich ausgeliehene Bücher am letzten Tag der Leihfrist nicht verlängern lassen. Der Support legt in Azure Boards die Aufgabe 842 an. Zwei Tage später steht im Teamchat, der Fehler sei behoben. Doch am Ticket hängt kein einziger Hinweis auf die Änderung. Das GitHub-Repository ist bereits mit dem richtigen Projekt verbunden. Bei der Suche entdeckt Maren die Zeichenfolge AB#842 im Titel eines Pull Requests und ein zweites Mal in einem Kommentar darunter. Sie ergänzt die Kennung in der Beschreibung des Pull Requests. Nun kann der Support direkt vom Ticket aus zur Änderung springen und dort nachsehen, welche Fälle der neue Test abdeckt.',
    read: {
      question: 'Weshalb musste Maren die Kennung noch einmal eintragen?',
      choices: ['Titel und Kommentar erzeugten keine Verknüpfung zum Ticket.', 'Die Bibliothek hatte zwei verschiedene Aufgaben gemeldet.', 'Das Repository war noch mit dem falschen Projekt verbunden.'],
      correct: 0,
      why: 'Für die Verknüpfung zählt hier die Beschreibung des Pull Requests. Die beiden früheren Erwähnungen reichten dafür nicht aus.',
    },
    listening: 'Kurze Rückmeldung zu den Leihfristen. Ich sehe jetzt, was geändert wurde, danke dafür. Der Kunde fragt allerdings, ob er es heute schon ausprobieren kann. Im Ticket finde ich nur den Link zum Code. Könntet ihr bitte noch nachsehen, wann die Korrektur tatsächlich auf dem Server der Bibliothek angekommen ist?',
    listen: {
      question: 'Welche Information fehlt dem Support noch?',
      choices: ['Die Nummer des Tickets', 'Der Inhalt der Codeänderung', 'Der Zeitpunkt der Bereitstellung beim Kunden'],
      correct: 2,
      why: 'Der Support kann die Änderung sehen. Ob sie bereits beim Kunden läuft, lässt sich aus einem Link zum Code allein nicht ableiten.',
    },
    lab: {
      code: `GitHub · mit Azure Boards verbunden
Titel         Frist korrigiert AB#842
Beschreibung  Test für den letzten Tag ergänzt
Kommentar     Siehe auch AB#842`,
      question: 'Welche Ergänzung verknüpft diesen Pull Request mit der vorhandenen Aufgabe in Azure Boards?',
      choices: ['#842 im Titel', 'AB#842 in der Beschreibung', 'AB#842 als weiterer Kommentar'],
      correct: 1,
      why: 'In einem verbundenen Repository erkennt die Integration AB#842 in der Beschreibung des Pull Requests. Ein einfacher Verweis mit # gehört zur GitHub-Syntax.',
    },
    grammar: {
      sentence: 'Im Chat steht, der Fehler ___ inzwischen behoben.',
      answers: ['sei'],
      hint: 'Gib eine fremde Aussage in indirekter Rede wieder. Verwende den Konjunktiv I von „sein“.',
      why: '„Sei“ steht in der dritten Person Singular des Konjunktivs I. Damit gibst du eine Aussage wieder, ohne sie selbst zu bestätigen.',
    },
    words: [
      { de: 'die Leihfrist', en: 'the loan period', example: 'Die Leihfrist endet heute Abend.' },
      { de: 'eine Aufgabe anlegen', en: 'to create a work item', example: 'Legst du dazu bitte eine Aufgabe an?' },
      { de: 'etwas mit etwas verknüpfen', en: 'to link one thing to another', example: 'Wir verknüpfen das Ticket mit dem Pull Request.' },
      { de: 'die Nachvollziehbarkeit', en: 'traceability', example: 'Die Verknüpfung verbessert die Nachvollziehbarkeit.' },
      { de: 'einen Fall abdecken', en: 'to cover a case', example: 'Der Test deckt auch diesen Fall ab.' },
      { de: 'sich aus etwas ableiten lassen', en: 'to be inferable from something', example: 'Aus dem Datum lässt sich das nicht ableiten.' },
    ],
    writing: {
      task: 'Antworte der Bibliothek in einer höflichen E-Mail. Trenne den Stand der Entwicklung vom Stand der Bereitstellung.',
      check: ['Die Meldung aufgreifen', 'Den bestätigten Stand erklären', 'Einen Zeitpunkt für die Rückmeldung nennen'],
      model: 'Guten Tag, vielen Dank für Ihren Hinweis zur Verlängerung am letzten Tag der Leihfrist. Unser Entwicklungsteam hat den Fehler korrigiert und einen Test ergänzt. Wir prüfen derzeit, ob die neue Version bereits auf Ihrem Server läuft. Bis heute um 16 Uhr geben wir Ihnen Bescheid, wann Sie die Verlängerung erneut versuchen können.',
    },
    speaking: {
      task: 'Erkläre einer neuen Kollegin im Support, wie sie künftig eine Korrektur nachvollziehen kann.',
      check: ['Beim Ticket beginnen', 'Den Nutzen des Links erklären', 'Eine Grenze der Verknüpfung nennen'],
      model: 'Öffne zuerst die Aufgabe in Azure Boards. Über den verknüpften Pull Request kommst du direkt zu den Änderungen und den Tests. Du kannst also sehen, was wir geprüft haben. Ob die Korrektur schon beim Kunden angekommen ist, klärst du am besten anhand des Bereitstellungsprotokolls.',
    },
  },
  {
    id: 'azure-03',
    track: 'azure',
    title: 'Noch einmal prüfen',
    intro: 'Begründe im Review, weshalb eine frühere Zustimmung nach einem neuen Commit nicht mehr zählt.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/repos/git/branch-policies?view=azure-devops',
    reading: 'Im Team für die Fahrplanauskunft dürfen Änderungen am Hauptbranch erst nach zwei unabhängigen Zustimmungen übernommen werden. Gestern hatten Tom und Nele den neuen Export bereits geprüft. Kurz vor Feierabend fiel dem Autor auf, dass bei Nachtzügen das Ankunftsdatum fehlte. Er ergänzte die Berechnung und übertrug einen weiteren Commit auf seinen Branch. Heute Morgen ist der Build erfolgreich, trotzdem lässt sich der Pull Request in Azure Repos nicht abschließen. Seit einem Vorfall im Frühjahr setzt eine Branchrichtlinie bei neuen Änderungen am Quellbranch alle bisherigen Zustimmungen zurück. Tom schlägt vor, die Regel für kleine Korrekturen auszusetzen. Nele hält gerade die Datumsberechnung für besonders heikel.',
    read: {
      question: 'Was verhindert den Abschluss des Pull Requests?',
      choices: ['Ein fehlgeschlagener Test für Nachtzüge', 'Ein fehlendes Ankunftsdatum im aktuellen Stand', 'Die nachträgliche Änderung hat beide Zustimmungen ungültig gemacht.'],
      correct: 2,
      why: 'Die Korrektur ist bereits im Code und der Build ist erfolgreich. Die Regel verlangt nach dem neuen Commit erneut zwei Zustimmungen.',
    },
    listening: 'Tom, ich verstehe, dass dir das auf die Nerven geht. Aber denk mal an den Zug, der kurz vor Mitternacht abfährt und erst am nächsten Morgen ankommt. Ich übernehme die Prüfung für den Monatswechsel. Könntest du dir den Übergang von Dezember auf Januar vornehmen? Dann müssten wir eigentlich noch vor dem Mittagessen durch sein.',
    listen: {
      question: 'Welchen Sonderfall soll Tom übernehmen?',
      choices: ['Den Jahreswechsel', 'Einen gewöhnlichen Monatswechsel', 'Eine Fahrt ohne Datumswechsel'],
      correct: 0,
      why: 'Nele übernimmt den Monatswechsel und bittet Tom ausdrücklich um die Prüfung des Übergangs von Dezember auf Januar.',
    },
    lab: {
      code: `Azure Repos · main
Erforderliche Zustimmungen       2
Eigene Stimme des Autors zählt   nein
Bei neuem Push                   Zustimmungen zurücksetzen

09.00  Tom stimmt zu
09.10  Nele stimmt zu
09.15  Neuer Commit im Quellbranch
09.20  Nele stimmt erneut zu
09.22  Der Autor stimmt zu`,
      question: 'Wie viele gültige Zustimmungen fehlen um 09.23 Uhr noch?',
      choices: ['Keine', 'Eine', 'Zwei'],
      correct: 1,
      why: 'Nur Neles zweite Zustimmung gilt. Toms frühere Stimme wurde zurückgesetzt und der Autor kann sich selbst keine gültige Stimme geben.',
    },
    grammar: {
      sentence: 'Trotz des bereits ___ Builds brauchen wir zwei neue Zustimmungen.',
      answers: ['erfolgreichen'],
      hint: 'Setze das Adjektiv „erfolgreich“ nach dem bestimmten Artikel im Genitiv ein.',
      why: 'Nach „des“ hat das Adjektiv die schwache Endung „-en“. Am Nomen „Builds“ siehst du zusätzlich das Genitiv-s.',
    },
    words: [
      { de: 'die Zustimmung', en: 'approval', example: 'Eine Zustimmung fehlt uns noch.' },
      { de: 'etwas zurücksetzen', en: 'to reset something', example: 'Der neue Commit setzt die Stimmen zurück.' },
      { de: 'die Richtlinie', en: 'the policy', example: 'Die Richtlinie gilt für den Hauptbranch.' },
      { de: 'eine Regel aussetzen', en: 'to suspend a rule', example: 'Ich würde die Regel heute nicht aussetzen.' },
      { de: 'heikel', en: 'tricky or sensitive', example: 'Besonders heikel ist der Jahreswechsel.' },
      { de: 'sich etwas vornehmen', en: 'to tackle something', example: 'Ich nehme mir zuerst die Nachtzüge vor.' },
    ],
    writing: {
      task: 'Hinterlasse im Pull Request einen sachlichen Kommentar zur erneuten Prüfung.',
      check: ['Auf die frühere Zustimmung eingehen', 'Das neue Risiko erklären', 'Eine konkrete Prüfung erbitten'],
      model: 'Danke für eure gestrige Zustimmung. Inzwischen hat sich die Berechnung des Ankunftsdatums geändert. Gerade bei Fahrten über den Jahreswechsel könnte ein falsches Datum im Export landen. Könntet ihr deshalb den neuen Stand noch einmal prüfen und eure Zustimmung anschließend erneuern?',
    },
    speaking: {
      task: 'Reagiere in der Teambesprechung auf Toms Vorschlag, für kleine Änderungen eine Ausnahme zu machen.',
      check: ['Verständnis ausdrücken', 'Ein Gegenargument anführen', 'Einen Kompromiss anbieten'],
      model: 'Ich verstehe, dass die zweite Runde Zeit kostet. Aber auch eine einzige Zeile kann das Datum für alle Nachtzüge verändern. Wie wäre es, wenn wir die Regel beibehalten, uns bei der zweiten Runde aber gezielt auf die neuen Änderungen und ihre Folgen konzentrieren?',
    },
  },
  {
    id: 'azure-04',
    track: 'azure',
    title: 'Eine Änderung zurücknehmen',
    intro: 'Erkläre, wie eine fehlerhafte Änderung rückgängig wird, ohne die gemeinsame Git-Historie umzuschreiben.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/repos/git/undo?view=azure-devops',
    reading: 'Im Buchungssystem werden stornierte Plätze seit heute doppelt gezählt. Der Fehler lässt sich auf einen einzelnen Commit vom Vormittag zurückführen. Inzwischen haben zwei andere Teams auf demselben Branch weitergearbeitet. Ihre Änderungen betreffen ausschließlich die Hilfeseiten und sollen erhalten bleiben. Während der Besprechung fragt jemand, ob man den Branch einfach auf den Stand von gestern setzen könne. Die Bereitschaftsleiterin schlägt stattdessen vor, auf einem neuen Branch vom aktuellen Stand aus mit „git revert“ einen Gegencommit zu erstellen. So bleibt im Verlauf sichtbar, was genau zurückgenommen wurde. Vor der Bereitstellung soll ein Test zeigen, dass nach einer Stornierung wieder genau ein Platz frei wird.',
    read: {
      question: 'Welches Ziel spricht hier besonders für einen Gegencommit?',
      choices: ['Spätere Änderungen und die bisherige Historie sollen erhalten bleiben.', 'Die fehlerhafte Änderung soll aus der Historie verschwinden.', 'Alle Änderungen seit gestern sollen entfallen.'],
      correct: 0,
      why: 'Ein Revert ergänzt den Verlauf um einen neuen Commit. Die Änderungen an den Hilfeseiten und der ursprüngliche Commit bleiben nachvollziehbar.',
    },
    listening: 'Die Anzeige stimmt bei mir wieder. Wartet aber bitte mit der Freigabe, bis wir die Gruppenbuchungen geprüft haben. Ich hatte gerade eine Familie am Telefon, die nur einen von vier Plätzen stornieren wollte. Wenn das klappt und die drei anderen Plätze gebucht bleiben, können wir die Korrektur ausliefern.',
    listen: {
      question: 'Wovon hängt die Freigabe noch ab?',
      choices: ['Von der Bestätigung aller vier Fahrgäste', 'Von einer erfolgreichen Teilstornierung', 'Von einer Überarbeitung der Hilfeseiten'],
      correct: 1,
      why: 'Die Anruferin möchte einen einzelnen Platz zurückgeben. Die restliche Gruppenbuchung muss bestehen bleiben.',
    },
    lab: {
      code: `git log --oneline
bd78ead  Hilfe zur Abrechnung ergänzt
aba901f  Kontaktseite überarbeitet
149dbee  Freie Plätze neu berechnet
40f3bee  Druckansicht angepasst`,
      question: 'Welcher Befehl erzeugt bei konfliktfreiem Verlauf auf deinem Korrekturbranch den gewünschten Gegencommit?',
      choices: ['git show 149dbee', 'git revert bd78ead', 'git revert 149dbee'],
      correct: 2,
      why: '149dbee enthält die betroffene Berechnung. „git show“ zeigt die Änderung lediglich an und bd78ead betrifft die Hilfe.',
    },
    grammar: {
      sentence: 'Wenn wir den gesamten Branch zurückgesetzt hätten, ___ die beiden späteren Änderungen auf diesem Branch verloren gegangen.',
      answers: ['wären'],
      hint: 'Ergänze das Hilfsverb für eine nicht eingetretene Folge in der Vergangenheit. Achte auf den Plural.',
      why: 'Der Konjunktiv II der Vergangenheit von „verloren gehen“ wird mit „sein“ gebildet. Bei „die Änderungen“ heißt es „wären … verloren gegangen“.',
    },
    words: [
      { de: 'etwas rückgängig machen', en: 'to undo something', example: 'Wir machen nur die letzte Berechnung rückgängig.' },
      { de: 'sich auf etwas zurückführen lassen', en: 'to be traceable to something', example: 'Die Abweichung lässt sich auf einen Commit zurückführen.' },
      { de: 'auf einem Stand aufbauen', en: 'to build on a version', example: 'Die Änderungen bauen auf dem aktuellen Stand auf.' },
      { de: 'die Bereitschaft', en: 'on-call duty', example: 'Wer hat am Wochenende Bereitschaft?' },
      { de: 'die Teilstornierung', en: 'partial cancellation', example: 'Bei einer Teilstornierung bleiben die übrigen Plätze gebucht.' },
      { de: 'etwas ausliefern', en: 'to ship something', example: 'Wir liefern die Korrektur nach der Prüfung aus.' },
    ],
    writing: {
      task: 'Schreibe eine Übergabenotiz für die nächste Schicht. Halte den Fehler, die Korrektur und die offene Prüfung fest.',
      check: ['Die falsche Anzahl beschreiben', 'Den Gegencommit begründen', 'Eine Bedingung für die Freigabe nennen'],
      model: 'Nach einer Stornierung erschienen zwei freie Plätze statt eines einzigen. Wir haben die Änderung an der Berechnung mit einem Gegencommit zurückgenommen, damit die neueren Hilfeseiten erhalten bleiben. Bitte gebt die Korrektur erst frei, wenn nach einer Teilstornierung von vier Plätzen noch drei gebucht sind.',
    },
    speaking: {
      task: 'Ein Kollege möchte den Stand von gestern wiederherstellen. Begründe mündlich, warum du anders vorgehen würdest.',
      check: ['Eine Folge im Konjunktiv nennen', 'Den Umfang der Korrektur eingrenzen', 'Eine Kontrolle vorschlagen'],
      model: 'Wenn wir auf gestern zurückgingen, würden uns auf diesem Branch auch die neuen Hilfeseiten fehlen. Ich würde gezielt die Änderung an der Berechnung zurücknehmen. Dann könnten wir im Vergleich sehen, ob wirklich nur diese Stelle betroffen ist. Danach testen wir noch einmal die Stornierung.',
    },
  },
  {
    id: 'azure-05',
    track: 'azure',
    title: 'Parallel statt nacheinander',
    intro: 'Besprich mit dem Team, welche Aufträge gleichzeitig laufen dürfen und wann das tatsächlich Zeit spart.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/process/phases?view=azure-devops',
    reading: 'Die Pipeline für eine Lernplattform dauert jeden Morgen fast eine halbe Stunde. Zuerst wird der Quelltext geprüft, anschließend laufen die Modultests. Beide Aufträge verwenden denselben Stand aus dem Repository, tauschen aber keine Dateien aus. Erst der Auftrag zum Verpacken braucht zwei erfolgreiche Ergebnisse. Deniz entfernt die unnötige Abhängigkeit zwischen den ersten beiden Aufträgen. Am nächsten Tag ist die Pipeline trotzdem kaum schneller. Im Verlauf sieht er, dass ein Auftrag lange in der Warteschlange stand. Zwar sind zwei passende Agenten frei, der Organisation steht jedoch nur ein paralleler Auftrag zur Verfügung. Bevor das Team zusätzliche Kapazität beantragt, möchte es die Wartezeiten eine Woche lang messen.',
    read: {
      question: 'Was bremst die Pipeline nach der Änderung noch aus?',
      choices: ['Die Modultests benötigen Dateien aus dem ersten Auftrag.', 'Der Auftrag zum Verpacken startet zu früh.', 'Die Organisation kann nur einen Auftrag gleichzeitig ausführen.'],
      correct: 2,
      why: 'Zwei freie Agenten reichen allein nicht aus. Auch die Zahl der gleichzeitig zulässigen Aufträge muss zur gewünschten Ausführung passen.',
    },
    listening: 'Deniz, ich hab für kommenden Mittwoch einen Test mit zusätzlicher Kapazität organisiert. Lass bitte die beiden ersten Aufträge gleichzeitig starten. Beim Verpacken bleibt alles wie bisher. Mir reicht es, wenn du hinterher die Wartezeit und die reine Laufzeit getrennt aufschreibst. Sonst wissen wir am Ende wieder nicht, wo die Minuten geblieben sind.',
    listen: {
      question: 'Wie soll Deniz die Dauer des Versuchs dokumentieren?',
      choices: ['Wartezeit und Ausführungszeit separat erfassen', 'Nur die Zeit bis zum ersten Start messen', 'Nur die Dauer des Verpackens festhalten'],
      correct: 0,
      why: 'Die Kollegin möchte unterscheiden können, wie lange ein Auftrag wartet und wie lange er wirklich arbeitet.',
    },
    lab: {
      code: `jobs:
- job: Stil
  steps:
  - script: ./stil.sh        # 4 Minuten
- job: Tests
  steps:
  - script: ./tests.sh       # 9 Minuten
- job: Paket
  dependsOn: [Stil, Tests]
  steps:
  - script: ./paket.sh       # 3 Minuten`,
      question: 'Zwei Agenten und zwei parallele Aufträge stehen bereit. Wie lange dauert der erfolgreiche Lauf mindestens, wenn kein weiterer Zeitaufwand anfällt?',
      choices: ['12 Minuten', '16 Minuten', '9 Minuten'],
      correct: 0,
      why: 'Stil und Tests dürfen gleichzeitig beginnen. Nach dem längeren Auftrag mit neun Minuten kommen die drei Minuten zum Verpacken hinzu.',
    },
    grammar: {
      sentence: 'Der zweite Auftrag läuft parallel, sofern genügend Agenten zur Verfügung ___.',
      answers: ['stehen'],
      hint: 'Ergänze das Verb der festen Verbindung für „verfügbar sein“. Achte auf das Subjekt im Nebensatz.',
      why: 'Die feste Verbindung lautet „zur Verfügung stehen“. Das Subjekt „genügend Agenten“ ist Plural. Nach „sofern“ steht das finite Verb am Ende.',
    },
    words: [
      { de: 'die Warteschlange', en: 'the queue', example: 'Zwei Aufträge stehen noch in der Warteschlange.' },
      { de: 'auf etwas angewiesen sein', en: 'to depend on something', example: 'Das Team ist auf freie Agenten angewiesen.' },
      { de: 'die Laufzeit', en: 'the execution time', example: 'Die reine Laufzeit blieb gleich.' },
      { de: 'etwas ausbremsen', en: 'to slow something down', example: 'Die lange Wartezeit bremst die Entwicklung aus.' },
      { de: 'zur Verfügung stehen', en: 'to be available', example: 'Uns stehen zwei Agenten zur Verfügung.' },
      { de: 'zusätzliche Kapazität beantragen', en: 'to request additional capacity', example: 'Wir beantragen zusätzliche Kapazität für die Testphase.' },
    ],
    writing: {
      task: 'Schreibe die Anfrage, die Deniz vor der Zusage für Mittwoch gestellt hat. Bitte die Teamleitung um einen befristeten Versuch mit zwei parallelen Aufträgen.',
      check: ['Den Engpass erklären', 'Einen Zeitraum vorschlagen', 'Zwei Messwerte nennen'],
      model: 'Obwohl zwei Agenten bereitstehen, darf unsere Organisation derzeit nur einen Auftrag gleichzeitig ausführen. Könnten wir am Mittwoch versuchsweise einen zweiten parallelen Auftrag nutzen? Ich würde die Wartezeiten und die tatsächlichen Laufzeiten mit den Werten der Vorwoche vergleichen. So könnten wir den Nutzen vor einer dauerhaften Entscheidung beziffern.',
    },
    speaking: {
      task: 'Skizziere im Stand-up die neue Reihenfolge und erkläre, warum das Paket weiterhin warten muss.',
      check: ['Zwei unabhängige Aufgaben nennen', 'Die Abhängigkeit erklären', 'Die mögliche Zeitersparnis beziffern'],
      model: 'Die Stilprüfung und die Tests können nebeneinander laufen, weil sie nichts voneinander brauchen. Das Paket erstellen wir erst, wenn beides erfolgreich war. Bei vier und neun Minuten für die ersten Schritte sparen wir im besten Fall vier Minuten, sofern genügend Kapazität frei ist.',
    },
  },
  {
    id: 'azure-06',
    track: 'azure',
    title: 'Grün trotz Fehlern',
    intro: 'Prüfe, wie ein Build mit fehlgeschlagenen Tests erfolgreich enden konnte.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines',
    reading: 'Beim Frühstück sieht Selin die grüne Markierung neben dem nächtlichen Build und gibt den Stand für eine Vorführung frei. Erst während der Probe entdeckt sie, dass der Export leer bleibt. Im Testbericht stehen dazu bereits drei fehlgeschlagene Fälle. Das Skript, das die Tests ausführt, liefert selbst bei Fehlern den Rückgabewert null. Der anschließende Schritt „PublishTestResults“ veröffentlicht zwar den Bericht, ist aber mit den Standardeinstellungen eingerichtet. Damit führt ein fehlgeschlagener Test im Bericht allein noch nicht zum Fehlschlag dieses Schritts. Selin möchte künftig auch verhindern, dass ein Lauf ohne eine einzige Ergebnisdatei unbemerkt als erfolgreich gilt.',
    read: {
      question: 'Weshalb blieb der Build trotz der drei Fehler grün?',
      choices: ['Die erste Ergebnisdatei entstand erst nach der Vorführung.', 'Das Team hatte die drei Tests aus dem Bericht entfernt.', 'Weder das Skript noch der Veröffentlichungsschritt meldete einen Fehlschlag an die Pipeline.'],
      correct: 2,
      why: 'Das Skript gab null zurück. Die Veröffentlichung wertete die vorhandenen Testfehler mit den bisherigen Einstellungen ebenfalls nicht als Fehlschlag des Schritts.',
    },
    listening: 'Selin, bei meinem ersten Versuch war der Build tatsächlich rot, sobald ein Test fehlschlug. Dann habe ich den Pfad zur Ergebnisdatei absichtlich falsch geschrieben. Da lief der Schritt wieder durch, bloß mit einer Warnung. Ich nehme den zweiten Fall noch in unsere Abnahme auf, damit uns das nicht wieder passiert.',
    listen: {
      question: 'Welche Lücke hat der zweite Versuch gezeigt?',
      choices: ['Ein fehlgeschlagener Test wird doppelt gezählt.', 'Eine fehlende Ergebnisdatei führt nur zu einer Warnung.', 'Der Bericht wird am falschen Ort angezeigt.'],
      correct: 1,
      why: 'Der falsch geschriebene Pfad simuliert eine fehlende Ergebnisdatei. Anders als beim ersten Versuch endet dieser Schritt erfolgreich.',
    },
    lab: {
      code: `- task: PublishTestResults@2
  inputs:
    testResultsFormat: JUnit
    testResultsFiles: 'berichte/*.xml'
    failTaskOnFailedTests: true
    failTaskOnMissingResultsFile: false`,
      question: 'Welche zusätzliche Einstellung lässt den Schritt auch dann scheitern, wenn keine passende Datei existiert?',
      choices: ['mergeTestResults: true', 'publishRunAttachments: false', 'failTaskOnMissingResultsFile: true'],
      correct: 2,
      why: 'Fehler in vorhandenen Berichten und ganz fehlende Berichte werden getrennt behandelt. Für den zweiten Fall ist failTaskOnMissingResultsFile zuständig.',
    },
    grammar: {
      sentence: 'Der Bericht ist gestern automatisch veröffentlicht ___.',
      answers: ['worden'],
      hint: 'Vervollständige das Vorgangspassiv im Perfekt mit der passenden Form von „werden“.',
      why: 'Im Perfekt des Vorgangspassivs heißt es „ist veröffentlicht worden“. „Geworden“ steht dagegen bei einer Veränderung wie „Der Bericht ist länger geworden“.',
    },
    words: [
      { de: 'der Testbericht', en: 'the test report', example: 'Im Testbericht sind drei Fehler aufgeführt.' },
      { de: 'der Rückgabewert', en: 'the return value', example: 'Das Skript liefert den Rückgabewert null.' },
      { de: 'die Standardeinstellung', en: 'the default setting', example: 'Die Standardeinstellung reicht uns hier nicht aus.' },
      { de: 'absichtlich', en: 'deliberately', example: 'Sie hat den Pfad absichtlich falsch geschrieben.' },
      { de: 'unbemerkt bleiben', en: 'to go unnoticed', example: 'Der Defekt blieb eine Nacht lang unbemerkt.' },
      { de: 'die Abnahme', en: 'acceptance testing or sign-off', example: 'Für die Abnahme fehlen noch zwei Nachweise.' },
    ],
    writing: {
      task: 'Formuliere zwei überprüfbare Abnahmekriterien für die Veröffentlichung der Testergebnisse und beschreibe den Erfolgsfall.',
      check: ['Fehler im Bericht berücksichtigen', 'Fehlende Dateien berücksichtigen', 'Einen gültigen Bericht als Gegenprobe nennen'],
      model: 'Enthält der Bericht mindestens einen fehlgeschlagenen Test, muss der Schritt scheitern. Dasselbe gilt, falls unter dem angegebenen Pfad keine Ergebnisdatei liegt. Zur Gegenprobe veröffentlichen wir einen gültigen Bericht mit ausschließlich bestandenen Tests. Bei erfolgreicher Veröffentlichung soll der Schritt dann grün bleiben.',
    },
    speaking: {
      task: 'Erkläre der Produktverantwortlichen ohne Fachjargon, warum du die Vorführung verschieben möchtest.',
      check: ['Den Vorfall knapp schildern', 'Die Folge für die Vorführung nennen', 'Einen neuen Entscheidungspunkt anbieten'],
      model: 'Die grüne Anzeige hat uns leider getäuscht. Drei Prüfungen waren schon in der Nacht fehlgeschlagen und beim Export bekommen wir eine leere Datei. Ich würde die Vorführung verschieben, bis wir den Fehler behoben und den Export selbst überprüft haben. Um elf können wir gemeinsam neu entscheiden.',
    },
  },
  {
    id: 'azure-07',
    track: 'azure',
    title: 'Dasselbe Paket ausliefern',
    intro: 'Vereinbare einen Freigabeweg, bei dem die geprüfte Paketversion unverändert bleibt.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/artifacts/feeds/views?view=azure-devops',
    reading: 'Vor der Ferienzeit soll die neue Version der Kalenderbibliothek erscheinen. Bisher baute die Entwicklung ein Paket für die Abnahme und ein zweites für die Veröffentlichung. Beim letzten Mal enthielt das zweite Paket eine neuere Abhängigkeit. Ausgerechnet im Kalender einer Partnerfirma verrutschten daraufhin mehrere Feiertage. Das Team richtet nun in Azure Artifacts einen Feed mit getrennten Ansichten ein. Neue Versionen landen zunächst im Basisfeed und sind in der Ansicht @Local verfügbar. Die Partnerfirma bezieht ihre Pakete ausschließlich über @Release. Sobald die Abnahme erfolgreich ist, stuft das Team genau die geprüfte Version in diese Ansicht hoch. Ein weiterer Build entfällt.',
    read: {
      question: 'Welches Risiko soll das neue Verfahren verringern?',
      choices: ['Die Partnerfirma könnte vor der Abnahme Feiertage eintragen.', 'Beim erneuten Bauen könnte sich der Paketinhalt ändern.', 'Die Entwicklung könnte den Basisfeed nicht mehr lesen.'],
      correct: 1,
      why: 'Als das Team das Paket vor der letzten Veröffentlichung erneut baute, änderte sich eine Abhängigkeit. Durch das Hinzufügen derselben Version zu einer Ansicht bleibt das geprüfte Paket erhalten.',
    },
    listening: 'Ich habe mich gerade mit der Partnerfirma abgestimmt. Die Kolleginnen dort würden gern heute Nachmittag testen. Schickt ihnen bitte noch keinen Link zum gesamten Feed. Wir warten auf das Ergebnis der Abnahme und melden uns dann mit der genauen Versionsnummer. Wenn es knapp wird, reicht ihnen auch morgen früh.',
    listen: {
      question: 'Was ist der Partnerfirma wichtiger als ein Test noch heute?',
      choices: ['Zugriff auf sämtliche Paketversionen', 'Eine geprüfte Version mit eindeutiger Nummer', 'Ein neuer Build am frühen Morgen'],
      correct: 1,
      why: 'Die Partnerfirma kann bis morgen warten. Die Kolleginnen sollen erst nach der Abnahme erfahren, welche Version sie verwenden können.',
    },
    lab: {
      code: `Azure Artifacts · Kalender
Version   in @Local   in @Release   Abnahme
3.1.0     ja          ja            bestanden
3.1.1     ja          nein          bestanden
3.2.0     ja          nein          ausstehend`,
      question: 'Wie bekommt die Partnerfirma die neueste bereits geprüfte Version über ihre bisherige Ansicht?',
      choices: ['3.2.0 in @Release hochstufen', '3.1.1 direkt in @Release neu veröffentlichen', '3.1.1 in @Release hochstufen'],
      correct: 2,
      why: '3.1.1 ist die neueste geprüfte Version. Man veröffentlicht im Basisfeed und stuft vorhandene Versionen für weitere Ansichten hoch.',
    },
    grammar: {
      sentence: 'Wir liefern genau die von der Partnerfirma ___ Version aus.',
      answers: ['geprüfte'],
      hint: 'Verwende das Partizip II von „prüfen“ als Adjektiv im Akkusativ Singular.',
      why: '„Version“ ist feminin. Nach dem bestimmten Artikel „die“ erhält das Partizip „geprüft“ im Akkusativ Singular die Endung „-e“.',
    },
    words: [
      { de: 'eine Version hochstufen', en: 'to promote a version', example: 'Wir stufen die geprüfte Version für die Freigabe hoch.' },
      { de: 'die Abhängigkeit', en: 'the dependency', example: 'Das Paket enthält eine neue Abhängigkeit.' },
      { de: 'etwas über eine Quelle beziehen', en: 'to obtain something from a source', example: 'Wir beziehen Pakete über eine interne Quelle.' },
      { de: 'sich mit jemandem abstimmen', en: 'to coordinate with someone', example: 'Ich stimme mich mit der Partnerfirma ab.' },
      { de: 'ausstehen', en: 'to be pending', example: 'Eine Rückmeldung steht noch aus.' },
      { de: 'eine Frist einhalten', en: 'to meet a deadline', example: 'Ohne den zweiten Build können wir die Frist einhalten.' },
    ],
    writing: {
      task: 'Informiere die Partnerfirma nach erfolgter Freigabe von Version 3.1.1 über den Test.',
      check: ['Die genaue Version nennen', 'Die bisherige Bezugsquelle bestätigen', 'Um eine konkrete Rückmeldung bitten'],
      model: 'Guten Tag, die Kalenderbibliothek in Version 3.1.1 hat unsere Abnahme bestanden. Sie können sie ab sofort wie gewohnt über die Ansicht @Release beziehen. Bitte prüfen Sie insbesondere, ob die Feiertage nach dem Import auf dem richtigen Datum liegen. Eine kurze Rückmeldung bis morgen Mittag wäre für unsere Planung hilfreich.',
    },
    speaking: {
      task: 'Eine Kollegin fragt, warum ihr vor der Veröffentlichung nicht erneut baut. Erkläre das anhand des Vorfalls.',
      check: ['Auf den letzten Build eingehen', 'Die Konsequenz schildern', 'Das neue Vorgehen zusammenfassen'],
      model: 'Beim letzten Mal hat der zweite Build eine neuere Abhängigkeit übernommen. Dadurch stimmten bei der Partnerfirma die Feiertage nicht mehr, obwohl bei uns alles gepasst hatte. Jetzt schalten wir genau die Version für die Partnerfirma frei, die wir vorher geprüft haben. Dafür genügt es, die Version in die passende Ansicht hochzustufen.',
    },
  },
  {
    id: 'azure-08',
    track: 'azure',
    title: 'Wer darf freigeben?',
    intro: 'Lege fest, wer eine Bereitstellung genehmigt und wo diese Vorgabe in Azure Pipelines hinterlegt wird.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/process/approvals?view=azure-devops',
    reading: 'Die Redaktion einer Tageszeitung möchte kurz vor Redaktionsschluss keine unangekündigten Änderungen am Veröffentlichungssystem. Künftig soll eine Person aus dem Betrieb jeder Bereitstellung in der Produktionsumgebung ausdrücklich zustimmen. Wer die Ausführung selbst angestoßen hat, darf sie nicht genehmigen. Das Entwicklungsteam kann die YAML-Datei der Pipeline bearbeiten, soll diese Vorgabe aber nicht eigenständig ändern können. Deshalb richtet die zuständige Administratorin die Genehmigung in Azure Pipelines direkt an der Umgebung ein. Der Bereitstellungsauftrag verweist auf diese Umgebung. Bevor die zugehörige Phase beginnt, wartet die Pipeline auf die Prüfung. Für die Testumgebung bleibt das bisherige Verfahren bestehen.',
    read: {
      question: 'Warum wird die Genehmigung direkt an der Umgebung eingerichtet?',
      choices: ['Damit jede Testausführung künftig manuell startet.', 'Damit der Auslöser seine eigene Änderung genehmigen kann.', 'Damit Änderungen an der YAML-Datei allein die Prüfregel nicht ändern.'],
      correct: 2,
      why: 'Die Administratorin verwaltet die Prüfung an der geschützten Ressource. Wer nur den Pipelinecode bearbeiten darf, kann die dortige Regel nicht umstellen.',
    },
    listening: 'Ich habe die neue Fassung eben auf dem Testsystem ausprobiert. Von meiner Seite passt alles. Mit der Produktion müsst ihr allerdings noch warten. Die Kollegin vom Spätdienst übernimmt die Freigabe, sobald die letzte Ausgabe verschickt ist. Ruft sie bitte nur an, falls die neue Fassung noch vor dem Versand dringend gebraucht wird.',
    listen: {
      question: 'Unter welcher Bedingung soll das Team anrufen?',
      choices: ['Sobald die letzte Ausgabe verschickt wurde', 'Bei jedem abgeschlossenen Probelauf', 'Falls die Fassung schon vor dem Versand dringend nötig ist'],
      correct: 2,
      why: 'Die Freigabe nach dem Versand ist vereinbart. Nur ein dringender Bedarf vor diesem Zeitpunkt rechtfertigt den Anruf.',
    },
    lab: {
      code: `Umgebung Produktion
Genehmigungsberechtigt   Eva, Tim
Eigene Ausführung        nicht genehmigen
Erforderlich             eine zulässige Zustimmung

Pipeline
Ausgelöst von            Eva
Zielumgebung             Produktion
Testphase                erfolgreich`,
      question: 'Wer kann die ausstehende Genehmigung in diesem Fall erteilen?',
      choices: ['Tim', 'Eva oder Tim', 'Eva allein'],
      correct: 0,
      why: 'Eva gehört zwar zum berechtigten Personenkreis, hat diesen Lauf aber selbst ausgelöst. Die Testphase ersetzt die Genehmigung nicht.',
    },
    grammar: {
      sentence: 'Die Person, von ___ der Lauf angestoßen wurde, darf ihn nicht selbst freigeben.',
      answers: ['der', 'welcher'],
      hint: 'Ergänze das Relativpronomen nach der Präposition „von“. Das Bezugswort ist feminin.',
      why: '„Von“ verlangt den Dativ. Im Dativ Singular steht hier „der“ oder das förmlichere „welcher“.',
    },
    words: [
      { de: 'eine Ausführung anstoßen', en: 'to initiate a run', example: 'Eva hat die Ausführung angestoßen.' },
      { de: 'die Genehmigung einholen', en: 'to obtain approval', example: 'Vor dem Start holen wir die Genehmigung ein.' },
      { de: 'die Vorgabe einhalten', en: 'to comply with the requirement', example: 'Auch unter Zeitdruck halten wir die Vorgabe ein.' },
      { de: 'für etwas zuständig sein', en: 'to be responsible for something', example: 'Wer ist für die Freigabe zuständig?' },
      { de: 'die Bereitstellung', en: 'deployment', example: 'Die Bereitstellung wartet auf die Genehmigung.' },
      { de: 'der Redaktionsschluss', en: 'the editorial deadline', example: 'Kurz vor Redaktionsschluss ändern wir möglichst wenig.' },
    ],
    writing: {
      task: 'Formuliere für das interne Handbuch eine kurze Regel zur Freigabe der Produktionsumgebung.',
      check: ['Den Geltungsbereich abgrenzen', 'Die zuständige Rolle nennen', 'Die eigene Genehmigung ausschließen'],
      model: 'Für jede Bereitstellung in der Produktionsumgebung ist die Zustimmung einer dazu berechtigten Person aus dem Betrieb erforderlich. Wer den jeweiligen Lauf angestoßen hat, darf ihn nicht selbst genehmigen. Die zuständige Administratorin verwaltet die Prüfung an der Produktionsumgebung. Für das Testsystem gilt weiterhin das bisherige Verfahren.',
    },
    speaking: {
      task: 'Tim vertritt heute die Kollegin vom Spätdienst. Bitte ihn telefonisch um eine frühere Prüfung, weil die aktuelle Version den Versand blockiert.',
      check: ['Die Dringlichkeit begründen', 'Den Teststand nennen', 'Höflich um eine unabhängige Prüfung bitten'],
      model: 'Hallo Tim, hast du kurz Zeit? Mit der aktuellen Version können wir die heutige Ausgabe leider nicht verschicken. Die Korrektur hat auf dem Testsystem funktioniert. Da ich den Lauf selbst gestartet habe, brauche ich eine zweite Person. Könntest du dir den Stand bitte noch vor dem Versand ansehen und über die Freigabe entscheiden?',
    },
  },
  {
    id: 'azure-09',
    track: 'azure',
    title: 'Der Slotwechsel',
    intro: 'Plane für Azure App Service einen Wechsel mit Rückweg und erkläre, welche Daten davon unberührt bleiben.',
    source: 'https://learn.microsoft.com/de-de/azure/app-service/deploy-staging-slots',
    reading: 'Das Portal eines Sportvereins zeigt ab Samstag die Ergebnisse des Stadtlaufs an. Die neue Anwendung liegt bereits im Staging-Slot des Azure App Service. Nach einem Probelauf soll sie mit dem Produktionsslot getauscht werden. Anschließend steht die bisherige Anwendung im Staging-Slot für einen möglichen Rückwechsel bereit. Beide Versionen greifen auf dieselbe externe Ergebnisdatenbank zu. Ein Kollege schlägt vor, beim ersten Start der neuen Version eine Spalte zu entfernen, die nur die alte Anwendung liest. Die Teamleiterin verschiebt diesen Schritt. Ein erneuter Tausch würde zwar die frühere Anwendung zurückbringen, die entfernte Spalte jedoch nicht wiederherstellen.',
    read: {
      question: 'Weshalb bleibt die alte Spalte vorerst erhalten?',
      choices: ['Die alte Anwendung braucht sie bei einem möglichen Rückwechsel.', 'Sie verhindert den ersten Tausch der Slots.', 'Die neue Anwendung schreibt ausschließlich in diese Spalte.'],
      correct: 0,
      why: 'Die Datenbank wird beim Slotwechsel nicht zurückgesetzt. Die alte Anwendung muss während der Rückfallfrist mit dem vorhandenen Schema funktionieren.',
    },
    listening: 'Der erste Lauf ist durch und die Zeiten sind da. Auf dem Handy fehlt allerdings bei manchen Namen die Platzierung. Ich würde jetzt den alten Stand wieder nach vorn holen. Lasst die Daten bitte so, wie sie sind. Die Zeitmessung hat gerade bestätigt, dass sämtliche Ergebnisse vollständig eingegangen sind.',
    listen: {
      question: 'Was empfiehlt die Sprecherin angesichts des Anzeigeproblems?',
      choices: ['Zur alten Anwendung wechseln und die aktuellen Daten behalten', 'Die Ergebnisdaten von gestern einspielen', 'Die Zeitmessung wiederholen'],
      correct: 0,
      why: 'Die vollständigen Zeiten liegen bereits vor. Die Sprecherin will die Anwendung zurückwechseln und die gespeicherten Ergebnisse behalten.',
    },
    lab: {
      code: `Vor dem Tausch
Produktion       Version 4
Staging          Version 5
Datenbank        82 Ergebnisse

Nach dem Tausch
Weitere Eingänge 7 Ergebnisse
Dann erneuter Tausch derselben Slots`,
      question: 'Was ist nach dem zweiten Tausch zu erwarten, wenn es weder weitere Schreibvorgänge noch Bereitstellungen gibt?',
      choices: ['Version 4 mit 82 Ergebnissen', 'Version 4 mit 89 Ergebnissen', 'Version 5 mit 89 Ergebnissen'],
      correct: 1,
      why: 'Der zweite Tausch bringt Version 4 zurück. Die sieben neu eingegangenen Ergebnisse in der gemeinsamen externen Datenbank bleiben erhalten.',
    },
    grammar: {
      sentence: 'Die neue Version wird getestet, bevor die beiden Slots ___ werden.',
      answers: ['getauscht'],
      hint: 'Setze das Partizip II von „tauschen“ in den passiven Nebensatz ein.',
      why: 'Im passiven Nebensatz steht das Partizip „getauscht“ vor dem finiten Hilfsverb „werden“. Das Hilfsverb steht am Satzende.',
    },
    words: [
      { de: 'der Rückwechsel', en: 'the switch back', example: 'Der Rückwechsel dauerte nur wenige Minuten.' },
      { de: 'auf etwas zugreifen', en: 'to access something', example: 'Beide Anwendungen greifen auf dieselbe Datenbank zu.' },
      { de: 'etwas wiederherstellen', en: 'to restore something', example: 'Können wir die frühere Ansicht wiederherstellen?' },
      { de: 'eine Spalte entfernen', en: 'to remove a column', example: 'Wir entfernen die Spalte erst in der nächsten Version.' },
      { de: 'etwas verschieben', en: 'to postpone something', example: 'Wir verschieben das Löschen der Spalte auf Montag.' },
      { de: 'vollständig eingehen', en: 'to be received in full', example: 'Die Ergebnisse sind vollständig eingegangen.' },
    ],
    writing: {
      task: 'Verfasse eine kurze Anweisung für die Bereitschaft, falls nach dem Wechsel Platzierungen fehlen.',
      check: ['Die Datenlage prüfen lassen', 'Die Schritte für den Rückwechsel nennen', 'Eine Kontrolle nach dem Wechsel vorsehen'],
      model: 'Kläre zunächst mit der Zeitmessung, ob alle Ergebnisse eingegangen sind. Bei einem reinen Anzeigeproblem prüfe, ob im Staging-Slot noch die bisherige Version liegt, und tausche die Slots erneut. Lass die Datenbank unverändert. Kontrolliere anschließend auf dem Handy, ob die letzten Ergebnisse einschließlich der Platzierungen sichtbar sind.',
    },
    speaking: {
      task: 'Erkläre dem Vereinsvorstand, warum der Rückwechsel trotz neuer Ergebnisse möglich ist.',
      check: ['Anwendung und Daten trennen', 'Die gemeinsame Datenbank erklären', 'Eine Voraussetzung nennen'],
      model: 'Wir tauschen nur die Anwendung aus, mit der Sie die Ergebnisse sehen. Die Zeiten selbst liegen weiterhin in derselben Datenbank. Beide Versionen können darauf zugreifen. Solange wir die Daten so gespeichert lassen, dass auch die frühere Version sie versteht, kann sie die gerade eingegangenen Zeiten ebenfalls anzeigen.',
    },
  },
  {
    id: 'azure-10',
    track: 'azure',
    title: 'Vorschau mit Bicep',
    intro: 'Ordne eine unerwartete Änderung in der Infrastrukturvorschau ein und formuliere einen begründeten Einspruch.',
    source: 'https://learn.microsoft.com/de-de/azure/azure-resource-manager/bicep/deploy-what-if',
    reading: 'Für das neue Bildarchiv benötigt die Testumgebung ein weiteres Speicherkonto. Im Pull Request liegt eine Bicep-Datei, die den gewünschten Zustand der Infrastruktur beschreibt. Bevor die Änderung freigegeben wird, führt die Pipeline für die betroffene Ressourcengruppe eine What-if-Abfrage aus. Neben dem erwarteten neuen Konto erscheint in der Vorschau eine Änderung an der Netzwerkkonfiguration eines bestehenden Kontos. Die Redaktion befürchtet, ihre Bilder seien bereits nicht mehr erreichbar. Der Administrator beruhigt sie. Die Vorschau selbst verändert keine Ressourcen. Allerdings lässt sich ihr Ergebnis nicht in jedem Fall vollständig vorhersagen. Das Team vergleicht deshalb die verwendeten Parameter mit denen der letzten Bereitstellung.',
    read: {
      question: 'Welche Aussage über das bestehende Speicherkonto ist durch die Vorschau gedeckt?',
      choices: ['Die Redaktion hat den Zugriff bereits verloren.', 'Eine mögliche Änderung am Netzwerk verdient eine genauere Prüfung.', 'Die nächste Bereitstellung wird sicher scheitern.'],
      correct: 1,
      why: 'Die Vorschau weist auf eine Abweichung hin. Sie führt die Änderung nicht aus und garantiert auch kein bestimmtes Ergebnis der späteren Bereitstellung.',
    },
    listening: 'Ich glaube, wir haben die Ursache gefunden. Im Lauf von heute Morgen war die richtige Vorlage hinterlegt, aber die Parameter stammten aus der Schulungsumgebung. Ich starte gleich noch eine Vorschau mit den Testwerten. Bitte lass die Freigabe offen, bis du die beiden Ausgaben miteinander verglichen hast.',
    listen: {
      question: 'Was soll vor der Freigabe geschehen?',
      choices: ['Die beiden Vorschauen vergleichen', 'Die Bicep-Datei neu schreiben', 'Das Konto in der Schulungsumgebung anlegen'],
      correct: 0,
      why: 'Die Vorlage passt bereits. Die zweite Vorschau mit den passenden Parametern soll zeigen, ob die Abweichung bestehen bleibt.',
    },
    lab: {
      code: `az deployment group what-if \\
  --resource-group rg-archiv-test \\
  --template-file archiv.bicep \\
  --parameters @test.json`,
      question: 'Was bewirkt dieser Azure-CLI-Befehl bei gültigen Eingaben und ausreichenden Rechten?',
      choices: ['Er stellt die Vorlage bereit und setzt sie danach zurück.', 'Er führt die Änderungen nach einer Bestätigung aus.', 'Er ermittelt mögliche Änderungen für die Ressourcengruppe.'],
      correct: 2,
      why: '„group what-if“ liefert eine Vorschau für die angegebene Ressourcengruppe. Eine Bereitstellung mit vorgeschalteter Bestätigung wäre ein anderer Befehl.',
    },
    grammar: {
      sentence: 'Die Vorlage lässt sich prüfen, ___ die Ressourcen zu verändern.',
      answers: ['ohne'],
      hint: 'Ergänze die Infinitivkonstruktion für eine Handlung, die dabei ausbleibt.',
      why: '„Ohne … zu“ beschreibt eine ausbleibende Begleithandlung. Die Infinitivgruppe wird durch ein Komma abgetrennt.',
    },
    words: [
      { de: 'die Vorschau', en: 'the preview', example: 'Die Vorschau zeigt ein weiteres Konto.' },
      { de: 'der gewünschte Zustand', en: 'the desired state', example: 'Die Vorlage beschreibt den gewünschten Zustand.' },
      { de: 'die Ressourcengruppe', en: 'the resource group', example: 'Die Abfrage betrifft nur diese Ressourcengruppe.' },
      { de: 'eine Abweichung feststellen', en: 'to identify a discrepancy', example: 'Beim Vergleich haben wir eine Abweichung festgestellt.' },
      { de: 'einen Einspruch begründen', en: 'to justify an objection', example: 'Sie begründet ihren Einspruch mit der unerwarteten Änderung.' },
      { de: 'einer Sache nachgehen', en: 'to look into something', example: 'Wir gehen der Ursache noch heute nach.' },
    ],
    writing: {
      task: 'Bitte im Pull Request darum, die Freigabe zurückzustellen, bis die Netzwerkänderung geklärt ist.',
      check: ['Erwartung und Abweichung nennen', 'Den vorläufigen Charakter betonen', 'Eine konkrete Prüfung anregen'],
      model: 'Das neue Speicherkonto entspricht unserer Planung. Allerdings deutet die Vorschau auch auf eine Änderung am Netzwerk des bereits genutzten Kontos hin. Noch ist unklar, ob diese Änderung tatsächlich eintreten würde. Könntet ihr die Parameter mit den letzten Testwerten vergleichen und die Freigabe bis zur Klärung zurückstellen?',
    },
    speaking: {
      task: 'Beruhige die Redaktion am Telefon und vereinbare, wann sie wieder von dir hört.',
      check: ['Die Sorge ernst nehmen', 'Die Wirkung der Vorschau verständlich erklären', 'Einen Zeitpunkt für die Rückmeldung nennen'],
      model: 'Ich verstehe Ihre Sorge, gerade so kurz vor der nächsten Ausgabe. Wir haben bisher nur eine Vorschau aufgerufen. Dadurch hat sich am Zugang zu Ihren Bildern nichts geändert. Ich prüfe jetzt mit dem Team, warum die Meldung erschienen ist, und rufe Sie spätestens um 14 Uhr zurück.',
    },
  },
  {
    id: 'azure-11',
    track: 'azure',
    title: 'Anmeldung ohne Passwort',
    intro: 'Erkläre die Anmeldung von GitHub Actions bei Azure und grenze sie von den Zugriffsrechten ab.',
    source: 'https://learn.microsoft.com/de-de/azure/azure-functions/functions-how-to-github-actions',
    reading: 'Ausgerechnet am Tag der Monatsabrechnung kann der GitHub-Workflow eine Azure Function nicht mehr bereitstellen. Das bisher verwendete Clientgeheimnis ist abgelaufen. Für die nächste Version richtet das Team eine Vertrauensbeziehung zwischen einem festgelegten GitHub-Kontext und einer benutzerseitig zugewiesenen verwalteten Identität in Microsoft Entra ein. Der Bereitstellungsauftrag darf über OpenID Connect ein kurzlebiges Identitätstoken anfordern. Damit kann er sich bei Azure anmelden, ohne ein dauerhaftes Clientgeheimnis im Repository zu hinterlegen. Welche Ressourcen er anschließend ändern darf, hängt von den Azure-Rollenzuweisungen der Identität ab. Für die Abrechnung braucht der Auftrag lediglich Zugriff auf die betroffene Funktions-App.',
    read: {
      question: 'Was entscheidet nach erfolgreicher Anmeldung über die erlaubten Änderungen in Azure?',
      choices: ['Die Laufzeit des früheren Clientgeheimnisses', 'Die Rollen der Identität und deren Geltungsbereich', 'Der Name der Workflowdatei'],
      correct: 1,
      why: 'Die Anmeldung weist die Identität nach. Die Azure-Rollenzuweisungen legen fest, welche Aktionen diese Identität an welchen Ressourcen ausführen darf.',
    },
    listening: 'Die Anmeldung hat diesmal geklappt. Erst beim Veröffentlichen kam die Meldung, dass uns eine Berechtigung fehlt. Ich habe nachgesehen, auf welche App die Rolle beschränkt ist. Da steht noch die Testanwendung vom letzten Monat. Kannst du mit dem Betrieb klären, welche Rechte wir für die eigentliche Abrechnung brauchen?',
    listen: {
      question: 'Worauf deutet die Fehlermeldung im Zusammenhang mit der Beobachtung hin?',
      choices: ['Die Vertrauensbeziehung ist abgelaufen.', 'Die Rollenzuweisung gilt offenbar für die falsche Anwendung.', 'Das Repository ist nicht mehr lesbar.'],
      correct: 1,
      why: 'Die Anmeldung war erfolgreich. Erst die Aktion an der eigentlichen Anwendung scheitert und die Rolle gilt bislang nur für die Testanwendung.',
    },
    lab: {
      code: `jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write`,
      question: 'Was ermöglicht „id-token: write“ diesem GitHub-Actions-Auftrag?',
      choices: ['Ein OIDC-Token von GitHub anzufordern', 'Jede Ressource im Azure-Abonnement zu ändern', 'Änderungen in den Hauptbranch zu schreiben'],
      correct: 0,
      why: 'Diese Berechtigung erlaubt die Tokenanforderung. Für die Anmeldung braucht es noch die passende Vertrauensbeziehung und für Änderungen in Azure die erforderlichen Rollen.',
    },
    grammar: {
      sentence: 'Die Rolle gilt ausschließlich für die Anwendung, auf ___ der Auftrag zugreifen soll.',
      answers: ['die', 'welche'],
      hint: 'Ergänze das Relativpronomen. Welchen Fall verlangt „zugreifen auf“?',
      why: '„Auf etwas zugreifen“ verlangt den Akkusativ. Beim femininen Bezugswort „Anwendung“ heißt es „auf die“ oder förmlicher „auf welche“.',
    },
    words: [
      { de: 'die Vertrauensbeziehung', en: 'the trust relationship', example: 'Wir richten eine Vertrauensbeziehung für den Workflow ein.' },
      { de: 'ein Token anfordern', en: 'to request a token', example: 'Nur der letzte Auftrag darf ein Token anfordern.' },
      { de: 'ablaufen', en: 'to expire', example: 'Das bisherige Geheimnis ist gestern abgelaufen.' },
      { de: 'eine Rolle zuweisen', en: 'to assign a role', example: 'Der Betrieb weist der Identität eine passende Rolle zu.' },
      { de: 'der Geltungsbereich', en: 'the scope', example: 'Der Geltungsbereich umfasst nur die Testanwendung.' },
      { de: 'etwas auf etwas beschränken', en: 'to restrict something to something', example: 'Wir beschränken den Zugriff auf eine Anwendung.' },
    ],
    writing: {
      task: 'Bitte den Betrieb schriftlich um die Prüfung der Rollenzuweisung für die Abrechnung.',
      check: ['Die erfolgreiche Anmeldung erwähnen', 'Die betroffene Ressource benennen', 'Die angefragten Rechte eingrenzen'],
      model: 'Hallo zusammen, die Anmeldung über OpenID Connect funktioniert inzwischen. Bei der Bereitstellung der Funktions-App für die Abrechnung fehlt uns allerdings eine Berechtigung. Derzeit gilt die Rolle nur für die Testanwendung. Könntet ihr bitte prüfen, welche Rolle für diese Bereitstellung nötig ist, und den Zugriff auf die betroffene Funktions-App beschränken?',
    },
    speaking: {
      task: 'Erkläre einer Auszubildenden den Unterschied zwischen Anmeldung und Berechtigung mithilfe eines Alltagsbeispiels.',
      check: ['Ein anschauliches Beispiel wählen', 'Die Identität erklären', 'Den Zugriff auf einzelne Ressourcen übertragen'],
      model: 'Stell dir einen Dienstausweis vor. Am Empfang zeigst du damit, wer du bist. Das entspricht der Anmeldung. Ob du mit dem Ausweis auch ins Archiv kommst, hängt davon ab, welche Türen für dich freigeschaltet sind. In Azure regeln die zugewiesenen Rollen, was unsere Identität an einer bestimmten Anwendung tun darf.',
    },
  },
  {
    id: 'azure-12',
    track: 'azure',
    title: 'Wechsel im Schlüsseltresor',
    intro: 'Unterscheide bei einer mit Azure Key Vault verknüpften Variablengruppe zwischen neuen Werten und neuen Namen.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/library/link-variable-groups-to-key-vaults?view=azure-devops',
    reading: 'Jeden Monat wechselt der Betrieb die Zugangsdaten für einen Versanddienst. Eine Variablengruppe in Azure Pipelines ist mit Azure Key Vault verknüpft. Bei der Einrichtung hat das Team die Namen zweier Geheimnisse ausgewählt. Die zugehörigen Werte ruft die Pipeline zur Laufzeit aus dem Tresor ab. Im November ersetzte der Betrieb den Wert unter dem bisherigen Namen. Der nächste Lauf funktionierte ohne weitere Anpassung. Im Dezember legte er für einen zweiten Versanddienst ein zusätzliches Geheimnis unter einem neuen Namen an. Bei der ersten Lieferung fehlte die erwartete Variable. Die Verbindung zum Tresor war intakt, doch die Auswahl in der Gruppe enthielt weiterhin nur die beiden ursprünglichen Namen.',
    read: {
      question: 'Warum hatte der Wechsel im November weniger Aufwand verursacht?',
      choices: ['Der neue Wert gehörte zu einem bereits ausgewählten Namen.', 'Die Pipeline speicherte das Geheimnis dauerhaft im Quellcode.', 'Die Gruppe übernahm damals automatisch jeden neuen Namen.'],
      correct: 0,
      why: 'Die Gruppe verweist auf ausgewählte Namen und ruft deren aktuelle Werte ab. Einen zusätzlichen Namen muss das Team ausdrücklich in die Auswahl aufnehmen.',
    },
    listening: 'Ich habe den fehlenden Eintrag jetzt in der Gruppe ergänzt. Für die Übergabe brauche ich nur noch eine Bestätigung, dass der Testversand geklappt hat. Schick mir bitte die Nummer des Laufs und die Uhrzeit. Den Wert selbst möchte ich weder im Chat noch im Protokoll sehen.',
    listen: {
      question: 'Welche Angaben werden als Nachweis erbeten?',
      choices: ['Der neue Wert und der Name des Tresors', 'Ein Ausschnitt mit sämtlichen Umgebungsvariablen', 'Die Nummer und die Uhrzeit des erfolgreichen Testlaufs'],
      correct: 2,
      why: 'Die Sprecherin bittet um zwei Angaben zum Lauf. Der geheime Wert soll in keiner Nachricht und keinem Protokoll erscheinen.',
    },
    lab: {
      code: `Key Vault
  VersandNord    neue Version
  VersandSued    erstmals angelegt

Verknüpfte Variablengruppe
  Ausgewählte Namen   VersandNord

Beide Geheimnisse sind aktiviert und lesbar.`,
      question: 'Was erhält ein neuer Lauf allein über diese Gruppe, sofern die neue Version bereits verfügbar ist?',
      choices: ['Die aktuellen Werte beider Namen', 'Nur den aktuellen Wert von VersandNord', 'Nur den bisherigen Wert von VersandNord'],
      correct: 1,
      why: 'Die Pipeline ruft den aktuellen Wert des ausgewählten Namens ab. VersandSued muss erst der Auswahl in der Variablengruppe hinzugefügt werden.',
    },
    grammar: {
      sentence: 'Die neuen Namen müssen in die Gruppe aufgenommen ___.',
      answers: ['werden'],
      hint: 'Ergänze den Infinitiv des Hilfsverbs im Vorgangspassiv mit Modalverb.',
      why: 'Das Modalverb „müssen“ ist konjugiert. Am Ende steht der Infinitiv Passiv „aufgenommen werden“, also das Partizip II mit „werden“.',
    },
    words: [
      { de: 'der Schlüsseltresor', en: 'the key vault', example: 'Die Zugangsdaten liegen im Schlüsseltresor.' },
      { de: 'einen Wert abrufen', en: 'to retrieve a value', example: 'Die Pipeline ruft den Wert zur Laufzeit ab.' },
      { de: 'einen Eintrag ergänzen', en: 'to add an entry', example: 'Im Formular müssen wir noch einen Eintrag ergänzen.' },
      { de: 'der Nachweis', en: 'the evidence', example: 'Als Nachweis genügt die Nummer des Laufs.' },
      { de: 'vertraulich behandeln', en: 'to treat as confidential', example: 'Bitte behandle die Angaben vertraulich.' },
      { de: 'unverändert bleiben', en: 'to remain unchanged', example: 'Die Auswahl in der Gruppe ist unverändert geblieben.' },
    ],
    writing: {
      task: 'Schreibe eine kurze Anleitung für den nächsten Wechsel der Zugangsdaten.',
      check: ['Den Fall eines neuen Wertes erklären', 'Den Fall eines neuen Namens erklären', 'Einen Nachweis ohne geheime Daten verlangen'],
      model: 'Bleibt der ausgewählte Name gleich, ruft der nächste Lauf den aktuellen Wert aus dem Tresor ab. Kommt ein neuer Name hinzu, ergänzt ihn bitte auch in der verknüpften Variablengruppe. Führt danach einen Testversand durch und dokumentiert die Nummer und die Uhrzeit des erfolgreichen Laufs. Lasst die vertraulichen Werte dabei außen vor.',
    },
    speaking: {
      task: 'Ein Kollege möchte zur Fehlersuche alle Variablen ausgeben. Reagiere höflich und biete ein anderes Vorgehen an.',
      check: ['Das Anliegen anerkennen', 'Das Risiko benennen', 'Eine sichere Kontrolle vorschlagen'],
      model: 'Ich verstehe, dass du schnell wissen willst, ob die Variable angekommen ist. Wenn wir alles ausgeben, könnten aber vertrauliche Werte im Protokoll landen. Lass uns zuerst die ausgewählten Namen in der Gruppe vergleichen. Danach können wir den Testversand wiederholen und nur festhalten, ob er erfolgreich war.',
    },
  },
  {
    id: 'azure-13',
    track: 'azure',
    title: 'Wo bleibt die Zeit?',
    intro: 'Erkläre in der Retrospektive den Unterschied zwischen Durchlaufzeit und Zykluszeit in Azure Boards.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/report/dashboards/cycle-time-and-lead-time?view=azure-devops',
    reading: 'Im letzten Quartal warteten die Filialen immer länger auf kleine Anpassungen an ihrer Kassensoftware. Die Teamleitung vermutet zunächst, dass die Umsetzung mehr Zeit verschlingt als früher. Ein Blick auf die Zeitangaben in Azure Boards ergibt ein anderes Bild. Von der Erstellung einer Aufgabe bis zum Abschluss vergehen inzwischen im Mittel zwölf statt acht Tage. Vom ersten Wechsel in den Status „In Bearbeitung“ bis zum Abschluss sind es bei denselben Aufgaben weiterhin vier Tage. In der Retrospektive stellt sich heraus, dass die Filialen ihre Anfragen seit Kurzem im Voraus erfassen. Das Team möchte nun zusätzlich festhalten, ab wann alle Informationen für die Umsetzung vorliegen.',
    read: {
      question: 'Welche Schlussfolgerung ist für diese Aufgaben durch die Zahlen belegt?',
      choices: ['Die Umsetzung dauert im Mittel vier Tage länger.', 'Jede einzelne Anfrage liegt genau acht Tage unbearbeitet vor.', 'Vor dem ersten Bearbeitungsbeginn vergeht im Mittel mehr Zeit.'],
      correct: 2,
      why: 'Die mittlere Durchlaufzeit ist um vier Tage gestiegen, während die mittlere Zykluszeit gleich blieb. Die Differenz liegt vor der ersten Bearbeitung. Mittelwerte sagen nichts Genaues über den Einzelfall aus.',
    },
    listening: 'Ich würde ungern gleich eine zusätzliche Stelle beantragen. Lasst uns zwei Wochen lang bei jeder Anfrage vermerken, wann die Filiale die letzte offene Frage beantwortet hat. Wenn die Aufgaben danach immer noch lange liegen bleiben, sollten wir über unsere Planung sprechen. Vorher fehlt mir dafür die Grundlage.',
    listen: {
      question: 'Was möchte die Sprecherin zunächst herausfinden?',
      choices: ['Wie viele Mitarbeitende die Filialen beschäftigen', 'Wie viel eine zusätzliche Stelle kostet', 'Wie lange vollständige Anfragen noch auf Bearbeitung warten'],
      correct: 2,
      why: 'Der Zeitpunkt der letzten Antwort soll erkennen lassen, wie viel Wartezeit nach der Klärung offener Fragen verbleibt.',
    },
    lab: {
      code: `Azure Boards · Aufgabe 91
03. Mai, 10 Uhr    Erstellt
08. Mai, 10 Uhr    In Bearbeitung
11. Mai, 10 Uhr    Abgeschlossen

Keine weiteren Statuswechsel`,
      question: 'Welche Zeiten ergeben sich in vollen Kalendertagen für diese Aufgabe?',
      choices: ['Acht Tage Durchlaufzeit und fünf Tage Zykluszeit', 'Fünf Tage Durchlaufzeit und drei Tage Zykluszeit', 'Acht Tage Durchlaufzeit und drei Tage Zykluszeit'],
      correct: 2,
      why: 'Von der Erstellung am 3. bis zum Abschluss am 11. vergehen acht Tage. Für die Zykluszeit zählt erst der Abschnitt vom 8. bis zum 11. Mai.',
    },
    grammar: {
      sentence: 'Die Zeit bis zum Abschluss hat sich ___ vier Tage verlängert.',
      answers: ['um'],
      hint: 'Ergänze die Präposition für das Ausmaß einer Veränderung. Vier Tage sind hier die Differenz.',
      why: '„Um vier Tage“ nennt die Differenz. „Auf vier Tage“ würde dagegen den neuen Endwert bezeichnen.',
    },
    words: [
      { de: 'die Durchlaufzeit', en: 'lead time', example: 'Die Durchlaufzeit beginnt hier mit der Erstellung der Aufgabe.' },
      { de: 'die Zykluszeit', en: 'cycle time', example: 'Die Zykluszeit blieb im Mittel gleich.' },
      { de: 'im Voraus', en: 'in advance', example: 'Die Filialen melden ihren Bedarf im Voraus.' },
      { de: 'im Mittel', en: 'on average', example: 'Die Aufgaben warten im Mittel acht Tage.' },
      { de: 'eine Anfrage erfassen', en: 'to log a request', example: 'Wer hat die Anfrage im System erfasst?' },
      { de: 'eine Schlussfolgerung ziehen', en: 'to draw a conclusion', example: 'Welche Schlussfolgerung ziehen wir aus dem Vergleich?' },
    ],
    writing: {
      task: 'Fasse für die Teamleitung zusammen, was die beiden Kennzahlen zeigen und was noch untersucht werden sollte.',
      check: ['Zwei Kennzahlen vergleichen', 'Eine vorsichtige Deutung geben', 'Eine zusätzliche Angabe vorschlagen'],
      model: 'Die mittlere Durchlaufzeit stieg von acht auf zwölf Tage. Die Zykluszeit lag dagegen weiterhin bei vier Tagen. Die längere Dauer könnte damit zusammenhängen, dass die Filialen ihre Anfragen früher erfassen. Um die Wartezeit genauer einzuordnen, sollten wir zusätzlich vermerken, wann alle nötigen Angaben vorliegen.',
    },
    speaking: {
      task: 'Eine Filialleiterin meint, das Team arbeite langsamer. Antworte verständnisvoll und erkläre, was ihr als Nächstes untersucht.',
      check: ['Die längere Wartezeit anerkennen', 'Die Messpunkte in einfachen Worten erklären', 'Einen Zeitraum für die Untersuchung nennen'],
      model: 'Sie haben recht, von Ihrer ersten Meldung bis zur Lieferung dauert es inzwischen länger. Sobald wir mit einer Aufgabe anfangen, brauchen wir aber im Schnitt genauso lange wie früher. Wir möchten in den nächsten zwei Wochen prüfen, wie viel Zeit zwischen der letzten Rückfrage und dem Beginn der Arbeit vergeht.',
    },
  },
  {
    id: 'azure-14',
    track: 'azure',
    title: 'Fehler im Zeitverlauf',
    intro: 'Lies eine KQL-Abfrage für Azure Monitor und unterscheide Fehlerzahlen von Fehlerquoten.',
    source: 'https://learn.microsoft.com/de-de/kusto/query/summarize-operator?view=microsoft-fabric',
    reading: 'Seit dem Start einer Werbeaktion verzeichnet der Onlineshop deutlich mehr fehlgeschlagene Anfragen. In der ersten Viertelstunde waren es zwanzig, in der zweiten vierzig. Im Chat spricht bereits jemand von einer verdoppelten Fehlerquote. Jana öffnet den Log-Analytics-Arbeitsbereich und fragt die Anfragen aus Application Insights ab. Im ersten Zeitraum gingen insgesamt tausend Anfragen ein, im zweiten viertausend. Für diesen Vergleich wurde jede Anfrage genau einmal erfasst. Jana stellt die beiden Zahlenpaare nebeneinander und bittet den Kundendienst um weitere Beispiele. Trotz der niedrigeren Quote waren schließlich mehr Anfragen betroffen. Ob dahinter auch mehr einzelne Kundinnen und Kunden stecken, ist noch offen.',
    read: {
      question: 'Welche Aussage beschreibt die zweite Viertelstunde im Vergleich zur ersten korrekt?',
      choices: ['Die Zahl der betroffenen Personen hat sich sicher verdoppelt.', 'Die Fehlerquote hat sich halbiert, obwohl die Zahl der Fehler gestiegen ist.', 'Die Fehlerquote ist von einem auf zwei Prozent gestiegen.'],
      correct: 1,
      why: '20 von 1.000 ergeben zwei Prozent und 40 von 4.000 ein Prozent. Eine Person kann mehrere Anfragen stellen.',
    },
    listening: 'Jana, kannst du mir für die nächste Besprechung noch eine feinere Aufteilung mitbringen? Mir geht es vor allem um die fünf Minuten direkt nach dem Versand des Gutscheins. Vielleicht versteckt sich in der Viertelstunde eine kurze Spitze. Die Zahl der Anfragen insgesamt hätte ich gern gleich daneben.',
    listen: {
      question: 'Was soll Jana für die Besprechung ändern?',
      choices: ['Kürzere Zeitabschnitte mit der jeweiligen Gesamtzahl zeigen', 'Nur noch die Namen betroffener Personen auflisten', 'Die beiden Viertelstunden zu einer Summe zusammenfassen'],
      correct: 0,
      why: 'Eine kurze Spitze kann in einem langen Zeitraum untergehen. Die Gesamtzahl je Abschnitt hilft, die Fehler ins Verhältnis zu setzen.',
    },
    lab: {
      code: `AppRequests
| where TimeGenerated >= ago(1h)
| summarize Gesamt = count(),
    Fehler = countif(Success == false)
    by bin(TimeGenerated, 5m)
| order by TimeGenerated asc`,
      question: 'Was enthält eine Ergebniszeile dieser KQL-Abfrage im Log-Analytics-Arbeitsbereich?',
      choices: ['Die mittlere Antwortzeit je Benutzer', 'Die Anzahl aller und der fehlgeschlagenen Einträge eines Fünfminutenintervalls', 'Die prozentuale Fehlerquote der gesamten Stunde'],
      correct: 1,
      why: '„bin“ bündelt die Zeitstempel in Fünfminutenintervalle. „count“ zählt die Zeilen der Gruppe und „countif“ nur die Zeilen mit erfüllter Bedingung. Eine Quote wird hier noch nicht berechnet.',
    },
    grammar: {
      sentence: '___ sich die Zahl der Fehler verdoppelt hat, ist ihr Anteil gesunken.',
      answers: ['Obwohl', 'Obgleich', 'Obschon', 'Wenngleich'],
      hint: 'Leite den Nebensatz mit einer einteiligen konzessiven Konjunktion ein. Die zweite Beobachtung überrascht.',
      why: '„Obwohl“ leitet einen Nebensatz ein, dessen Aussage der Erwartung aus dem Hauptsatz entgegensteht. Das finite Verb „hat“ steht am Ende des Nebensatzes.',
    },
    words: [
      { de: 'die Fehlerquote', en: 'the error rate', example: 'Die Fehlerquote sank auf ein Prozent.' },
      { de: 'etwas ins Verhältnis setzen', en: 'to relate one quantity to another', example: 'Wir setzen die Fehler zur Gesamtzahl ins Verhältnis.' },
      { de: 'die Spitze', en: 'the spike', example: 'Kurz nach dem Versand gab es eine Spitze.' },
      { de: 'sich verdoppeln', en: 'to double', example: 'Die Zahl der Fehler hat sich verdoppelt.' },
      { de: 'auf etwas entfallen', en: 'to be attributable to something', example: 'Auf die ersten Minuten entfielen zehn Fehler.' },
      { de: 'der Zeitabschnitt', en: 'the time interval', example: 'Wir betrachten für jeden Zeitabschnitt beide Werte.' },
    ],
    writing: {
      task: 'Korrigiere im Teamchat die Aussage zur verdoppelten Fehlerquote, ohne die Beschwerden herunterzuspielen.',
      check: ['Die Zahlenpaare angeben', 'Beide Prozentwerte nennen', 'Eine offene Frage festhalten'],
      model: 'Die Zahl der fehlgeschlagenen Anfragen hat sich tatsächlich verdoppelt. Bei 20 von 1.000 und anschließend 40 von 4.000 ist die Quote aber von zwei auf ein Prozent gefallen. Die 40 Fehler nehmen wir trotzdem ernst. Noch wissen wir nicht, wie viele verschiedene Personen betroffen waren.',
    },
    speaking: {
      task: 'Schlage im Gespräch mit dem Kundendienst vor, wie ihr die Beschwerden zum Gutschein eingrenzen könnt.',
      check: ['Den Zeitpunkt des Versands aufgreifen', 'Eine feinere Auswertung vorschlagen', 'Um eine konkrete Angabe bitten'],
      model: 'Vielleicht gab es direkt nach dem Versand des Gutscheins eine kurze Spitze. Ich würde mir deshalb die Anfragen in Abschnitten von fünf Minuten ansehen und die Fehler mit der jeweiligen Gesamtzahl vergleichen. Könntet ihr mir sagen, zu welchen Uhrzeiten die ersten Beschwerden eingegangen sind?',
    },
  },
  {
    id: 'azure-15',
    track: 'azure',
    title: 'Eine Anfrage verfolgen',
    intro: 'Verfolge eine langsame Buchung über mehrere Dienste hinweg und formuliere eine überprüfbare Vermutung.',
    source: 'https://learn.microsoft.com/de-de/azure/azure-monitor/app/data-model-complete',
    reading: 'Beim Kauf einer Konzertkarte wartet eine Kundin fast acht Sekunden auf die Bestätigung. In derselben Sekunde gehen Hunderte weiterer Bestellungen ein. Eine Suche allein nach der Uhrzeit würde also zahlreiche fremde Vorgänge liefern. Im Log-Analytics-Arbeitsbereich findet Luis die passende Anfrage und kopiert deren OperationId. Diese Kennung verbindet die zugehörigen Telemetriedaten in Application Insights, sofern die beteiligten Dienste den Kontext weitergeben. Anhand der einzelnen Kennungen und der jeweiligen ParentId kann Luis zusätzlich erkennen, zu welchem übergeordneten Aufruf ein Eintrag gehört. Die längste sichtbare Wartezeit fällt beim Aufruf des Sitzplandienstes an. Warum dieser Aufruf so lange dauerte, ist damit noch nicht geklärt.',
    read: {
      question: 'Welchen Vorteil bietet die OperationId gegenüber einer Suche nur nach der Uhrzeit?',
      choices: ['Sie ordnet zusammengehörige Einträge auch bei vielen gleichzeitigen Bestellungen einem Vorgang zu.', 'Sie gibt unmittelbar die genaue Ursache der Verzögerung an.', 'Sie entspricht der Kundennummer und zeigt alle bisherigen Käufe.'],
      correct: 0,
      why: 'Die gemeinsame OperationId kennzeichnet einen Vorgang über mehrere Komponenten hinweg. Eine Uhrzeit kann dagegen zu vielen unabhängigen Vorgängen passen.',
    },
    listening: 'Luis, ich habe gerade drei schnelle Buchungen aus derselben Woche zum Vergleich herausgesucht. Bei allen dreien antwortet der Sitzplandienst in weniger als einer Sekunde. Was mir noch fehlt, ist ein zweiter langsamer Fall aus derselben Vorstellung. Könntest du den heraussuchen, bevor wir mit dem zuständigen Team sprechen?',
    listen: {
      question: 'Was braucht die Kollegin noch für den Vergleich?',
      choices: ['Drei weitere schnelle Buchungen für andere Konzerte', 'Eine weitere langsame Buchung für dieselbe Veranstaltung', 'Die Namen aller Personen im Saal'],
      correct: 1,
      why: 'Schnelle Beispiele liegen bereits vor. Ein zweiter langsamer Fall aus derselben Vorstellung könnte zeigen, ob sich das Muster wiederholt.',
    },
    lab: {
      code: `Auszug aus Application Insights in Log Analytics
OperationId   Id    ParentId   Name
k7            a1    –          Bestellung
k7            b2    a1         Sitzplan abrufen
r9            c3    –          Bestellung
k7            d4    b2         Plätze laden`,
      question: 'Welcher Eintrag ist dem Aufruf „Plätze laden“ unmittelbar übergeordnet?',
      choices: ['Der Sitzplanaufruf mit Id b2', 'Die Bestellung mit Id c3', 'Die Bestellung mit Id a1'],
      correct: 0,
      why: 'Die ParentId von d4 lautet b2. Die gemeinsame OperationId k7 zeigt den gesamten Zusammenhang, die ParentId dagegen die direkte Beziehung.',
    },
    grammar: {
      sentence: 'Der Aufruf, ___ die längste Wartezeit entfällt, führt zum Sitzplandienst.',
      answers: ['auf den', 'auf welchen'],
      hint: 'Ergänze Präposition und Relativpronomen passend zu „entfallen“. Das Bezugswort ist maskulin.',
      why: 'Eine Wartezeit „entfällt auf“ einen Aufruf. Die Präposition verlangt hier den Akkusativ, daher lautet die Verbindung „auf den“ oder förmlicher „auf welchen“.',
    },
    words: [
      { de: 'die Kennung', en: 'the identifier', example: 'Jeder Aufruf erhält eine eigene Kennung.' },
      { de: 'der übergeordnete Aufruf', en: 'the parent call', example: 'Über diese Angabe finden wir den übergeordneten Aufruf.' },
      { de: 'den Kontext weitergeben', en: 'to propagate the context', example: 'Alle beteiligten Dienste geben den Kontext weiter.' },
      { de: 'die Ursache eingrenzen', en: 'to narrow down the cause', example: 'Mit den Vergleichsdaten können wir die Ursache eingrenzen.' },
      { de: 'einen Verdacht erhärten', en: 'to strengthen a suspicion', example: 'Ein zweiter Fall könnte unseren Verdacht erhärten.' },
      { de: 'etwas offenlassen', en: 'to leave something unresolved', example: 'Der Bericht lässt die genaue Ursache offen.' },
    ],
    writing: {
      task: 'Schreibe dem Team des Sitzplandienstes eine kurze Anfrage, die Beobachtung und Vermutung klar trennt.',
      check: ['Die gemessene Wartezeit einordnen', 'Eine vorsichtige Vermutung äußern', 'Um einen gezielten Vergleich bitten'],
      model: 'Bei einer Buchung mit fast acht Sekunden Gesamtdauer entfiel der größte Teil der Wartezeit auf den Aufruf des Sitzplandienstes. Möglicherweise hängt die Verzögerung mit der ausgewählten Vorstellung zusammen. Könntet ihr die Aufrufe für diese Vorstellung mit drei schnellen Buchungen vergleichen? Wir suchen parallel nach einem weiteren langsamen Vorgang.',
    },
    speaking: {
      task: 'Erkläre einem neuen Teammitglied, wie du von einer langsamen Bestellung zum auffälligen Aufruf gelangt bist.',
      check: ['Die Grenze der Zeitsuche erläutern', 'Zwei Kennungen unterscheiden', 'Die offene Ursache benennen'],
      model: 'Zur selben Zeit liefen Hunderte von Bestellungen. Deshalb habe ich zuerst über die gemeinsame Vorgangskennung die passenden Einträge herausgesucht. Die ParentId zeigt dann, welcher Aufruf direkt zu welchem anderen gehört. So bin ich auf die lange Wartezeit beim Sitzplan gestoßen. Ob die Verzögerung im Dienst selbst entstand, wissen wir noch nicht.',
    },
  },
]
