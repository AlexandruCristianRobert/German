import type { YamlTask } from '../yamlTypes'

export const yamlTasks: YamlTask[] = [
  {
    kind: 'trigger',
    id: 'branch-filter',
    title: 'Vor der Inventur',
    lesson: 'azure-01',
    mission: 'Kurz vor der Inventur gerät die Lagerverwaltung mit den Prüfungen in Rückstand. Starte die Bestandsprüfung bei jedem Push auf main und auf alle Branches unter release/. Alle anderen Branches sollen außen vor bleiben.',
    script: './bestand.sh',
    starter: `trigger:
  - main
  - develop
steps:
  - script: ./bestand.sh`,
    solution: `trigger:
  - main
  - 'release/*'
steps:
  - script: ./bestand.sh`,
    hint: 'Die kurze Liste unter trigger enthält erlaubte Branches. Mit einem Stern hinter dem Schrägstrich erfasst du unterschiedliche Versionsnamen.',
    why: 'Die Liste enthält zwei Alternativen. main ist ein exakter Name. Bei release/* muss der Name mit release/ beginnen. Deshalb löst etwa release/sommer die Prüfung aus, release-notizen dagegen nicht.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/yaml-schema/trigger?view=azure-pipelines',
    cases: [
      { branch: 'main', files: ['lager/bestand.py'], expected: true },
      { branch: 'develop', files: ['lager/bestand.py'], expected: false },
      { branch: 'release/sommer', files: ['lager/bestand.py'], expected: true },
      { branch: 'release/herbst', files: ['doku/inventur.md'], expected: true },
      { branch: 'release-notizen', files: ['doku/inventur.md'], expected: false },
      { branch: 'feature/release', files: ['lager/bestand.py'], expected: false },
      { branch: 'main-alt', files: ['lager/bestand.py'], expected: false },
      { branch: 'release', files: ['README.md'], expected: false },
      { branch: 'release/1.2', files: ['README.md'], expected: true },
    ],
    german: {
      prompt: 'Formuliere die Voraussetzung für den Start der Bestandsprüfung. Beginne mit „Nur wenn“ und verwende „anlaufen“.',
      parts: ['Nur wenn der Branch', 'zum Filter', 'passt,', 'läuft die Bestandsprüfung', 'an.'],
      why: 'Im wenn-Satz steht „passt“ am Ende. Der ganze Nebensatz besetzt die erste Stelle, deshalb folgt gleich „läuft“. Die Vorsilbe „an“ schließt den Hauptsatz ab.',
      followUp: 'Ein Kollege hat auf develop eine Korrektur vorgenommen und wartet auf die Prüfung. Erkläre ihm im Teamchat, wann sie automatisch startet.',
      model: 'Auf develop startet die Bestandsprüfung nicht mehr automatisch. Sobald deine Korrektur auf main oder einem Branch unter release/ ankommt, läuft sie an.',
    },
  },
  {
    kind: 'trigger',
    id: 'path-filter',
    title: 'Die digitale Ausstellung',
    lesson: 'azure-01',
    mission: 'Im Stadtmuseum fehlen neue Bilder in der Vorschau. Auf main soll jede Änderung im Ordner bilder samt Unterordnern die Vorschau neu erzeugen. Das gilt auch für die Datei katalog.json im Stammverzeichnis. Andere Dateien und andere Branches zählen nicht.',
    script: './galerie.sh',
    starter: `trigger:
  branches:
    include: [main]
  paths:
    include:
      - fotos/**
steps:
  - script: ./galerie.sh`,
    solution: `trigger:
  branches:
    include: [main]
  paths:
    include:
      - bilder/**
      - katalog.json
steps:
  - script: ./galerie.sh`,
    hint: 'Behalte den Branchfilter bei. Unter paths kannst du ein Muster für einen ganzen Verzeichnisbaum und einen einzelnen Dateinamen nebeneinander eintragen.',
    why: 'Der Pfad beginnt am Stammverzeichnis des Repositorys. bilder/** erfasst auch Dateien in tieferen Ordnern. katalog.json trifft nur die Datei ganz oben. Auf main genügt ein Treffer in dieser Liste.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops',
    cases: [
      { branch: 'main', files: ['bilder/halle.jpg'], expected: true },
      { branch: 'main', files: ['bilder/archiv/winter/hof.png'], expected: true },
      { branch: 'main', files: ['katalog.json'], expected: true },
      { branch: 'main', files: ['entwurf/katalog.json'], expected: false },
      { branch: 'main', files: ['fotos/halle.jpg'], expected: false },
      { branch: 'main', files: ['bilder-alt/hof.png'], expected: false },
      { branch: 'main', files: ['katalog.md'], expected: false },
      { branch: 'feature/farben', files: ['bilder/halle.jpg'], expected: false },
      { branch: 'develop', files: ['katalog.json'], expected: false },
      { branch: 'release/1.2', files: ['bilder/halle.jpg'], expected: false },
      { branch: 'main', files: ['bilder/saal.jpg'], expected: true },
    ],
    german: {
      prompt: 'Begründe mit „weil“ und dem Perfekt, warum eine Änderung an der Datei anleitung.md im Stammverzeichnis die Vorschau unverändert lässt. Beginne mit „Die Vorschau“.',
      parts: ['Die Vorschau', 'bleibt unverändert,', 'weil sich', 'nur die Anleitung', 'geändert hat.'],
      why: 'Im Nebensatz mit „weil“ steht das Hilfsverb „hat“ hinter dem Partizip „geändert“. Das Reflexivpronomen „sich“ kann vor dem Subjekt „die Anleitung“ stehen.',
      followUp: 'Eine Kuratorin hat entwurf/katalog.json auf main geändert. Erkläre ihr ohne Fachjargon, warum die Vorschau gleich aussieht und wo die Änderung hingehört.',
      model: 'Die Datei im Entwurfsordner wird bei der Vorschau nicht berücksichtigt. Bitte übertrage die Änderung in die Datei katalog.json auf der obersten Ebene.',
    },
  },
  {
    kind: 'trigger',
    id: 'mixed-push',
    title: 'Fahrplan und Hilfe',
    lesson: 'azure-01',
    mission: 'Der Verkehrsverbund prüft Fahrpläne auf main und allen Branches unter release/ außer release/archiv. Ein Push soll die Prüfung auslösen, sobald mindestens eine Datei unter plan/ außerhalb von plan/hilfe/ betroffen ist. Das gilt auch bei gleichzeitigen Änderungen an der Hilfe.',
    script: './fahrplan.sh',
    starter: `trigger:
  branches:
    include: [main, 'release/*']
  paths:
    include:
      - plan/**
steps:
  - script: ./fahrplan.sh`,
    solution: `trigger:
  branches:
    include: [main, 'release/*']
    exclude: [release/archiv]
  paths:
    include:
      - plan/**
    exclude:
      - plan/hilfe/**
steps:
  - script: ./fahrplan.sh`,
    hint: 'Die beiden Ausnahmen gehören auf verschiedene Ebenen. Ergänze jeweils neben include eine Liste unter exclude. Prüfe danach einen Push mit zwei Dateien.',
    why: 'Der ausgeschlossene Branch scheidet für den ganzen Push aus. Der Pfadfilter wird dagegen auf jede geänderte Datei angewendet. Auf einem erlaubten Branch genügt eine passende Fahrplandatei, selbst wenn eine zweite Datei zur Hilfe gehört.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops',
    cases: [
      { branch: 'main', files: ['plan/linien.csv'], expected: true },
      { branch: 'release/winter', files: ['plan/bus/nacht.csv'], expected: true },
      { branch: 'release/archiv', files: ['plan/bus/nacht.csv'], expected: false },
      { branch: 'feature/nacht', files: ['plan/linien.csv'], expected: false },
      { branch: 'main', files: ['plan/hilfe/einstieg.md'], expected: false },
      { branch: 'release/sommer', files: ['plan/hilfe/bus/lesen.md', 'plan/bus/tag.csv'], expected: true },
      { branch: 'main', files: ['plan/hilfe/bus/lesen.md', 'notizen.md'], expected: false },
      { branch: 'main', files: ['plan-alt/linien.csv'], expected: false },
      { branch: 'main', files: ['plan/linien.csv', 'plan/hilfe/einstieg.md'], expected: true },
      { branch: 'develop', files: ['plan/linien.csv'], expected: false },
      { branch: 'main', files: ['plan/bahn/abend.csv'], expected: true },
    ],
    german: {
      prompt: 'Auf main wurden die Fahrplandatei und eine Hilfeseite gemeinsam geändert. Beginne mit „Obwohl“ und erkläre, dass der Push die Prüfung auslöst.',
      parts: ['Obwohl der Push', 'auch eine Hilfeseite', 'enthält,', 'löst er', 'die Prüfung aus.'],
      why: '„Obwohl“ räumt einen scheinbaren Einwand ein. Nach dem vorangestellten Nebensatz folgt „löst“ vor dem Pronomen „er“, das sich auf den Push bezieht.',
      followUp: 'Deine Kollegin will die Änderungen an Fahrplan und Hilfe auf main getrennt einreichen. Erkläre, ob das für die Prüfung nötig ist. Nenne auch einen Fall ohne Prüfung.',
      model: 'Du kannst beide Änderungen zusammen einreichen. Die Fahrplandatei reicht aus, um die Prüfung zu starten. Änderst du nur die Hilfe, bleibt die Prüfung aus.',
    },
  },
  {
    kind: 'jobs',
    id: 'parallel',
    title: 'Barrierefreie Vorschau',
    lesson: 'azure-05',
    mission: 'Die Stadtbibliothek testet ihre neue Webseite. Die Aufträge Kontrast und Tastatur prüfen unabhängig voneinander die Farben und die Bedienung. Lass beide sofort beginnen. Starte den Auftrag Vorschau erst, wenn beide Prüfungen erfolgreich abgeschlossen sind.',
    jobs: { Kontrast: './kontrast.sh', Tastatur: './tastatur.sh', Vorschau: './vorschau.sh' },
    starter: `jobs:
  - job: Kontrast
    steps:
      - script: ./kontrast.sh
  - job: Tastatur
    dependsOn: Kontrast
    steps:
      - script: ./tastatur.sh
  - job: Vorschau
    dependsOn: Tastatur
    steps:
      - script: ./vorschau.sh`,
    solution: `jobs:
  - job: Kontrast
    steps:
      - script: ./kontrast.sh
  - job: Tastatur
    steps:
      - script: ./tastatur.sh
  - job: Vorschau
    dependsOn: [Kontrast, Tastatur]
    steps:
      - script: ./vorschau.sh`,
    hint: 'Welche Aufträge kommen ohne Vorbedingung aus? Gib nur beim wartenden Auftrag unter dependsOn eine Liste mit beiden Namen an.',
    why: 'Ohne Abhängigkeit können beide Prüfungen bei ausreichender Kapazität gleichzeitig starten. Vorschau wartet auf beide Erfolge. Bei vier und sieben Minuten Laufzeit beginnt die Vorschau also nach sieben Minuten.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/process/phases?view=azure-devops',
    cases: [
      { minutes: { Kontrast: 4, Tastatur: 7, Vorschau: 2 }, watch: 'Kontrast', expected: 0 },
      { minutes: { Kontrast: 4, Tastatur: 7, Vorschau: 2 }, watch: 'Tastatur', expected: 0 },
      { minutes: { Kontrast: 4, Tastatur: 7, Vorschau: 2 }, watch: 'Vorschau', expected: 7 },
      { minutes: { Kontrast: 8, Tastatur: 3, Vorschau: 2 }, watch: 'Vorschau', expected: 8 },
      { minutes: { Kontrast: 5, Tastatur: 5, Vorschau: 3 }, watch: 'Vorschau', expected: 5 },
      { minutes: { Kontrast: 4, Tastatur: 7, Vorschau: 2 }, fail: 'Kontrast', watch: 'Vorschau', expected: null },
      { minutes: { Kontrast: 8, Tastatur: 3, Vorschau: 2 }, fail: 'Tastatur', watch: 'Vorschau', expected: null },
    ],
    german: {
      prompt: 'Beginne mit „Die Vorschau“ und formuliere die Freigaberegel im Passiv mit „dürfen“. Schließe die Bedingung mit „wenn“ an.',
      parts: ['Die Vorschau', 'darf erst', 'erstellt werden,', 'wenn beide Prüfungen', 'bestanden sind.'],
      why: 'Im Passiv mit Modalverb wird „darf“ gebeugt. Das Partizip „erstellt“ und der Infinitiv „werden“ stehen zusammen am Ende des Hauptsatzes.',
      followUp: 'Die Projektleitung rechnet bei vier und sieben Minuten Prüfzeit mit elf Minuten Wartezeit. Korrigiere die Schätzung höflich und nenne eine Voraussetzung.',
      model: 'Wir könnten schon nach sieben Minuten mit der Vorschau beginnen, sofern beide Prüfungen gleichzeitig starten und erfolgreich sind. Die kürzere läuft dann neben der längeren.',
    },
  },
  {
    kind: 'jobs',
    id: 'chain',
    title: 'Umzug des Bibliothekskatalogs',
    lesson: 'azure-05',
    mission: 'Beim Probelauf befüllt der Auftrag Import eine gemeinsame Testdatenbank. Unmittelbar nach erfolgreichem Import sollen Konten und Titel parallel die Daten prüfen. Der Auftrag Bericht darf erst nach beiden erfolgreichen Prüfungen starten. Scheitert der Import, entfallen alle drei Folgeaufträge.',
    jobs: { Import: './import.sh', Konten: './konten.sh', Titel: './titel.sh', Bericht: './bericht.sh' },
    starter: `jobs:
  - job: Import
    steps:
      - script: ./import.sh
  - job: Konten
    dependsOn: Import
    steps:
      - script: ./konten.sh
  - job: Titel
    steps:
      - script: ./titel.sh
  - job: Bericht
    dependsOn: Titel
    condition: always()
    steps:
      - script: ./bericht.sh`,
    solution: `jobs:
  - job: Import
    steps:
      - script: ./import.sh
  - job: Konten
    dependsOn: Import
    steps:
      - script: ./konten.sh
  - job: Titel
    dependsOn: Import
    steps:
      - script: ./titel.sh
  - job: Bericht
    dependsOn: [Konten, Titel]
    steps:
      - script: ./bericht.sh`,
    hint: 'Beide Prüfungen brauchen denselben Vorgänger. Prüfe beim Bericht außer den Abhängigkeiten auch die Bedingung. Ohne eigene condition gilt der Erfolgsfall.',
    why: 'Zuerst läuft nur der Import. Danach können beide Prüfungen gleichzeitig auf die Testdatenbank zugreifen. Die Startzeit des Berichts ergibt sich aus der Importdauer plus der längeren Prüfzeit. Die Standardbedingung succeeded() verlangt den Erfolg der Vorgänger.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/process/phases?view=azure-devops',
    cases: [
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, watch: 'Import', expected: 0 },
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, watch: 'Konten', expected: 3 },
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, watch: 'Titel', expected: 3 },
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, watch: 'Bericht', expected: 9 },
      { minutes: { Import: 5, Konten: 2, Titel: 7, Bericht: 1 }, watch: 'Bericht', expected: 12 },
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, fail: 'Import', watch: 'Konten', expected: null },
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, fail: 'Import', watch: 'Titel', expected: null },
      { minutes: { Import: 3, Konten: 6, Titel: 2, Bericht: 1 }, fail: 'Konten', watch: 'Bericht', expected: null },
      { minutes: { Import: 5, Konten: 2, Titel: 7, Bericht: 1 }, fail: 'Titel', watch: 'Bericht', expected: null },
    ],
    german: {
      prompt: 'Berichte von einem erfolgreichen Probelauf. Beginne mit „Nachdem“, setze den Import ins Plusquamperfekt und den Beginn der Prüfungen ins Präteritum.',
      parts: ['Nachdem der Import', 'erfolgreich abgeschlossen', 'worden war,', 'begannen beide Prüfungen', 'gleichzeitig.'],
      why: '„Abgeschlossen worden war“ ist das Plusquamperfekt im Passiv. Es bezeichnet den früheren Vorgang. „Begannen“ im Präteritum nennt das spätere Ereignis.',
      followUp: 'Die Bibliotheksleitung vermisst nach einem fehlgeschlagenen Import den Bericht. Erkläre den Zusammenhang und kündige den nächsten Schritt an.',
      model: 'Da der Import fehlgeschlagen ist, konnten wir weder die Konten noch die Titel prüfen. Deshalb liegt noch kein Bericht vor. Wir klären die Ursache und wiederholen anschließend den Import.',
    },
  },
  {
    kind: 'jobs',
    id: 'diagnostics',
    title: 'Ein Alarm zu viel',
    lesson: 'azure-06',
    mission: 'Beim Filmarchiv starten Suche und Export gleichzeitig. Erst wenn beide Tests beendet sind, soll Protokoll immer laufen und Alarm nur dann, wenn mindestens ein Test fehlgeschlagen ist. Die beiden Folgeaufträge sollen unabhängig voneinander starten. Ein Fehler im Protokoll allein darf keinen Alarm auslösen.',
    jobs: { Suche: './suche.sh', Export: './export.sh', Protokoll: './protokoll.sh', Alarm: './alarm.sh' },
    starter: `jobs:
  - job: Suche
    steps:
      - script: ./suche.sh
  - job: Export
    steps:
      - script: ./export.sh
  - job: Protokoll
    dependsOn: Suche
    steps:
      - script: ./protokoll.sh
  - job: Alarm
    dependsOn: [Suche, Export]
    condition: always()
    steps:
      - script: ./alarm.sh`,
    solution: `jobs:
  - job: Suche
    steps:
      - script: ./suche.sh
  - job: Export
    steps:
      - script: ./export.sh
  - job: Protokoll
    dependsOn: [Suche, Export]
    condition: always()
    steps:
      - script: ./protokoll.sh
  - job: Alarm
    dependsOn: [Suche, Export]
    condition: failed()
    steps:
      - script: ./alarm.sh`,
    hint: 'Trenne zwei Fragen. Auf welche Aufträge wartet jeder Folgeauftrag mit dependsOn? Welche Ergebnisse erlauben den Start mit condition? Vergleiche always() und failed().',
    why: 'Beide Folgeaufträge warten auf Suche und Export. Mit always() läuft Protokoll unabhängig vom Testergebnis. failed() lässt Alarm nur bei einem Fehler in seinen Abhängigkeiten starten. Protokoll gehört nicht dazu.',
    source: 'https://learn.microsoft.com/de-de/azure/devops/pipelines/process/conditions?view=azure-devops',
    cases: [
      { minutes: { Suche: 2, Export: 7, Protokoll: 3, Alarm: 1 }, watch: 'Suche', expected: 0 },
      { minutes: { Suche: 2, Export: 7, Protokoll: 3, Alarm: 1 }, watch: 'Export', expected: 0 },
      { minutes: { Suche: 2, Export: 7, Protokoll: 3, Alarm: 1 }, watch: 'Protokoll', expected: 7 },
      { minutes: { Suche: 2, Export: 7, Protokoll: 3, Alarm: 1 }, watch: 'Alarm', expected: null },
      { minutes: { Suche: 2, Export: 7, Protokoll: 3, Alarm: 1 }, fail: 'Suche', watch: 'Protokoll', expected: 7 },
      { minutes: { Suche: 2, Export: 7, Protokoll: 3, Alarm: 1 }, fail: 'Suche', watch: 'Alarm', expected: 7 },
      { minutes: { Suche: 8, Export: 3, Protokoll: 2, Alarm: 1 }, fail: 'Export', watch: 'Protokoll', expected: 8 },
      { minutes: { Suche: 8, Export: 3, Protokoll: 2, Alarm: 1 }, fail: 'Export', watch: 'Alarm', expected: 8 },
      { minutes: { Suche: 5, Export: 4, Protokoll: 2, Alarm: 1 }, fail: 'Protokoll', watch: 'Alarm', expected: null },
    ],
    german: {
      prompt: 'Beginne mit „Unabhängig davon“ und verwende einen ob-Satz. Sage im Passiv, dass jeder Lauf protokolliert wird.',
      parts: ['Unabhängig davon,', 'ob ein Test', 'fehlschlägt,', 'wird jeder Lauf', 'protokolliert.'],
      why: '„Davon“ verweist auf die offene Frage im ob-Satz. Das trennbare Verb „fehlschlagen“ bleibt dort zusammen. Im Hauptsatz bilden „wird“ und „protokolliert“ das Passiv.',
      followUp: 'Die Suche schlägt nach zwei Minuten fehl, der Export dauert insgesamt sieben Minuten. Erkläre dem Bereitschaftsdienst, warum der Alarm erst später kommt und was dann noch passiert.',
      model: 'Der Alarm wartet auch auf das Ende des Exports. Deshalb beginnt die Benachrichtigung erst nach sieben Minuten. Gleichzeitig wird der Lauf protokolliert, obwohl die Suche fehlgeschlagen ist.',
    },
  },
]
