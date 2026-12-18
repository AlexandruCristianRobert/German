import { incidents } from './content/incidents'
import { talks } from './content/talks'
import { jsTasks } from './content/javascript'
import { jsLessons } from './jsTypes'
import { broadcasts, radioLesson } from './content/radio'
import { gitTasks } from './content/git'
import { gitLessons, type GitId } from './gitTypes'
import { grammar, grammarNotes } from './content/grammar'
import { grammarTopics } from './grammarIndex'
import { lessons } from './content'
import type { Lesson, Track } from './types'

export type PracticeKind = 'lesen' | 'radio' | 'vortrag' | 'dialog' | 'shadow' | 'syntax' | 'grammatik' | 'dictation' | 'context' | 'writing'
  | 'einsatz' | 'sql' | 'js' | 'yaml' | 'git' | 'workshop' | 'pipelines'

export type PracticeItem = {
  id: string
  track: Track
  kind: PracticeKind
  title: string
  description: string
  href: string
  keywords: string
}

const activityTerms: Record<PracticeKind, string> = {
  lesen: 'Lesestudio Leseverstehen Artikel Text lesen hören Zusammenfassung',
  dialog: 'Dialogtraining Gespräch Rollenspiel Sprechen antworten',
  shadow: 'Sprechtraining Shadowing Nachsprechen Aussprache Betonung Hören',
  grammatik: 'Fehlersuche Grammatikfehler Korrektur Grammatik üben',
  syntax: 'Satzbau Grammatik Wortstellung Satzstellung Satzteile',
  dictation: 'Diktat Hörverstehen hören mitschreiben Rechtschreibung',
  context: 'Wörter im Satz Wortschatz Kontext Vokabeln Lückentext Ausdrücke Redemittel',
  writing: 'Schreiben Schreibaufgabe Textproduktion schriftlicher Ausdruck',
  einsatz:'Störungsanalyse Ablauf Daten Betrieb Störung untersuchen Übergabe Fehleranalyse Messwerte Beobachtung Vermutung',
  sql: 'SQL Labor SQLite Datenbank Abfrage SELECT',
  js: 'JavaScript Labor Code Testfälle Funktion Grenzfall Teamnachricht',
  vortrag:'Kurzvortrag Vortrag Präsentation Sprechen freie Rede Rückfrage Diskussion Argumentation',
  radio: 'Hörstudio Hörverstehen hören Gespräch Interview Radiobeitrag Notizen Haltung',
  git: 'Git Labor Branch Versionskontrolle Commit Verlauf Teamnachricht deutsch',
  yaml: 'YAML Werkstatt Azure Pipelines CI/CD Konfiguration Testfälle',
  workshop: 'Code Werkstatt Programmieren Tests Code Review',
  pipelines: 'Pipeline Labor Azure Pipelines CI/CD Simulation Testfälle',
}
const gitTerms:Record<GitId,string>={
  versand:'add restore staged Staging Index Arbeitskopie Versand',
  ticket:'switch add commit Ticket Frist Test',
  schnell:'merge ff-only review Freigabe Bahn',
  vereinen:'merge Konflikt Abbruch Import',
  ruecknahme:'revert Rollback Korrektur Buchung',
  hotfix:'cherry-pick Update Fehler Verbindung',
}
const trackTerms: Record<Track, string> = {
  alltag: 'Alltag',
  code: 'Programmieren Softwareentwicklung',
  azure: 'Azure DevOps AZ-400 AZ400',
}

function item(kind: PracticeKind, target: string, track: Track, title: string, description: string, terms: string): PracticeItem {
  const href = kind === 'context' ? '#words/context/' + target
    : kind === 'writing' ? '#drill/' + target + '/writing' : '#' + kind + '/' + target
  const keywords = [track, trackTerms[track], kind, activityTerms[kind], title, description, terms]
    .join(' ').normalize('NFC').toLocaleLowerCase('de').replace(/\s+/gu, ' ').trim()
  return { id: kind + ':' + target, track, kind, title, description, href, keywords }
}

// Index exercise labels and topic terms, never solutions or full texts.
// Tests compare these labels and targets with the corresponding exercise banks.
type Preview = [title: string, description: string]
type LessonPreviews = {
  terms: string
  syntax: [...Preview, grammar: string]
  dictation: Preview
  shadow: Preview
  writing: Preview
  context: string
}

const previews: Record<string, LessonPreviews> = {
  'alltag-01': {
    terms: 'Viertel Orientierung Nachbarn Rundgang Wegbeschreibung Kanal',
    syntax: ['Relativsatz mit Präposition', 'Beschreibe eine Abkürzung zum Kanal.', 'Relativpronomen Nebensatz Präposition Akkusativ Perfekt Temporalsatz'],
    dictation: ['Ein anderer Treffpunkt', 'Halte die geänderte Verabredung beim Stadtteilrundgang fest.'],
    shadow: ['Nachbarn ansprechen', 'Frag nach einem ruhigen Platz zum Lesen.'],
    writing: ['Vorschlag für den Rundgang', 'Schreib der Leitung des Rundgangs, wann und wo sich ein Besuch lohnt.'],
    context: 'Wege erklären und mit anderen ins Gespräch kommen.',
  },
  'alltag-02': {
    terms: 'Reklamation Beschwerde Bestellung Abholung Spedition Händler Möbel Rückgabe',
    syntax: ['Höfliche Bitte', 'Bitte um eine schriftliche Bestätigung zur Abholung.', 'Konjunktiv II Modalverb wenn-Satz dass-Satz Höflichkeit'],
    dictation: ['Anruf der Spedition', 'Schreib mit, was die Spedition zur Abholung der Möbel sagt.'],
    shadow: ['Abholung an einer anderen Adresse', 'Vereinbare am Telefon eine Abholung bei deinem Bruder.'],
    writing: ['Antwort an den Händler', 'Kläre in einer förmlichen Nachricht Termine, Verpackung und Rechnung.'],
    context: 'Eine Lieferung beanstanden und höflich nachfragen.',
  },
  'alltag-03': {
    terms: 'Lärm Innenhof Nachbarn Nachbarschaft Chor Kompromiss Beschwerde Ruhe',
    syntax: ['Absicht mit „um … zu“', 'Verbinde den Zeitpunkt des Aufräumens mit der Rücksicht auf Kinder.', 'Infinitivgruppe Finalsatz trennbares Verb Satzklammer'],
    dictation: ['Nach der Chorprobe', 'Hör genau hin, was den Vater am Abend stört.'],
    shadow: ['Eine Bitte an den Chor', 'Bitte darum, die Stühle nach der Probe einzeln wegzutragen.'],
    writing: ['Aushang im Hausflur', 'Erkläre als Chormitglied den neuen Ablauf und bitte um Rückmeldungen.'],
    context: 'Rücksicht zeigen und einen Kompromiss aushandeln.',
  },
  'alltag-04': {
    terms: 'Reise Anschluss Hochzeit Fähre Bus Zug Verspätung',
    syntax: ['Irreale Vergangenheit', 'Überlege, wie die Anreise zur Trauung hätte ausgehen können.', 'Konjunktiv II irreale Bedingung Konditionalsatz Vergangenheit'],
    dictation: ['Noch vor der Trauung', 'Schreib die Nachricht an die Hochzeitsgesellschaft mit.'],
    shadow: ['Mit dem Boot zur Hochzeit', 'Erzähle, wie ein Fischerboot die Anreise rettet.'],
    writing: ['Beitrag im Reiseblog', 'Ordne deine Reiseerlebnisse und gib anderen einen Tipp für die Strecke.'],
    context: 'Eine Panne schildern und Nachrichten weitergeben.',
  },
  'alltag-05': {
    terms: 'Handy Smartphone Spieleabend Anrufe erreichbar Rückruf Spielregeln Einwand',
    syntax: ['Einräumung mit „so sehr“', 'Drücke Ärger über das Klingeln und Verständnis für die Eltern aus.', 'Konzessivsatz Einräumung Nebensatz'],
    dictation: ['Ein Handy brummt', 'Erfasse die Zweifel an einer neuen Regel für den Spieleabend.'],
    shadow: ['Auf einen Rückruf warten', 'Erkläre, weshalb du heute Abend erreichbar bleiben möchtest.'],
    writing: ['Handyfreie Abende im Forum', 'Wäge im Forumsbeitrag einen Einwand ab und wirb für deine eigene Regel.'],
    context: 'Bedenken ausdrücken und Ausnahmen vereinbaren.',
  },
  'alltag-06': {
    terms: 'Theater Bühne Abonnement Abo Termin Dienstplan Barrierefreiheit Zugang',
    syntax: ['Möglichkeit mit „sich lassen“', 'Setze die festen Vorstellungstermine in Beziehung zum Dienstplan.', 'Konjunktiv II Bedingung Konditionalsatz Passiversatz'],
    dictation: ['Lohnt sich das Abo?', 'Schreib die Überlegungen zu einem Theaterangebot mit.'],
    shadow: ['Nur sonntags ins Theater', 'Berate einen Freund, der für Vorstellungen nur sonntags Zeit hat.'],
    writing: ['E-Mail an die Theaterkasse', 'Frag nach stufenlosem Zugang, benachbarten Plätzen und dem Gesamtpreis.'],
    context: 'Über ein Angebot nachdenken und Termine abwägen.',
  },
  'alltag-07': {
    terms: 'Verkehr Fahrrad Radweg Parkplätze Parkplatz Einzelhandel Umfrage Stadtpolitik',
    syntax: ['Verweis mit „davon“', 'Beschreibe einen möglichen Zusammenhang zwischen Haltestelle und Umsatz.', 'Indirekte Fragen ob-Satz Pronominaladverb davon'],
    dictation: ['Stimme aus dem Blumenladen', 'Notiere den Einwand einer Ladeninhaberin zu den Parkplätzen.'],
    shadow: ['Platz zum Einladen', 'Schlag vor, wie sich schwere Einkäufe am Morgen einladen lassen.'],
    writing: ['Leserbrief zum Radverkehr', 'Hinterfrage die Bilanz in der Lokalzeitung und schlage eine Frage für die Umfrage vor.'],
    context: 'Beobachtungen einordnen und Argumente prüfen.',
  },
  'alltag-08': {
    terms: 'Kino Ehrenamt Schichtplan Projektor Zusage Besprechung',
    syntax: ['Indirekte Rede', 'Gib die Aussage des Protokolls zur Ankündigung eines Kurzfilms wieder.', 'Konjunktiv I Nebensatz Passiv Modalverb'],
    dictation: ['Kannst du Samstag einspringen?', 'Halte fest, wie ein Teammitglied auf den Schichtplan reagiert.'],
    shadow: ['Eine Zusage einholen', 'Bitte um eine verbindliche Rückmeldung bis Freitagmittag.'],
    writing: ['Zusammenfassung fürs Kinoteam', 'Trenne für ein abwesendes Mitglied feste Zusagen von offenen Punkten.'],
    context: 'Termine abstimmen und Informationen weitergeben.',
  },
  'alltag-09': {
    terms: 'Kamera Preis Kauf Kleinanzeige Objektiv Verhandlung Reparatur Besichtigung',
    syntax: ['Rat mit „lassen“', 'Formuliere einen Rat vor dem Kauf der gebrauchten Kamera.', 'Konjunktiv II würde-Form Infinitiv Ratschlag'],
    dictation: ['Was gehört zum Angebot?', 'Schreib das Preisangebot der Verkäuferin mit.'],
    shadow: ['Ein Gegenangebot machen', 'Verhandle über den Preis der Kamera und nenne einen anderen Betrag.'],
    writing: ['Antwort auf die Kleinanzeige', 'Frag nach einem Foto und dem Zubehör und schlage einen Besichtigungstermin vor.'],
    context: 'Ein gebrauchtes Gerät prüfen und den Preis verhandeln.',
  },
  'alltag-10': {
    terms: 'Garten Gemeinschaftsgarten Ernte Tomaten Erdbeeren Gäste Vorwurf Konflikt',
    syntax: ['Eingeschobener Relativsatz', 'Ergänze die Beschreibung eines alten Schildes im Garten.', 'Relativpronomen Nebensatz Plusquamperfekt Infinitivgruppe'],
    dictation: ['Ein voreiliger Verdacht', 'Halte fest, was eine Teilnehmerin der Gartengruppe vorschlägt.'],
    shadow: ['Ein Vorwurf zu viel', 'Entschuldige dich für einen vorschnellen Vorwurf wegen der Erdbeeren.'],
    writing: ['Schild am Gartentor', 'Begrüße Gäste und erkläre, welche Ernte sie mitnehmen dürfen.'],
    context: 'Vermutungen äußern und Regeln für Gäste erklären.',
  },
  'alltag-11': {
    terms: 'Interview Redaktion Radio Podcast Privatsphäre Einwilligung Veröffentlichung Tonaufnahme',
    syntax: ['Bedingung mit „vorausgesetzt“', 'Nenne eine Bedingung für die Veröffentlichung eines Interviews.', 'Konditionalsatz Verbzweitstellung'],
    dictation: ['Ein Ausschnitt aus dem Interview', 'Schreib mit, welche Passage der Gast noch ändern möchte.'],
    shadow: ['Ein Geräusch aus der Kindheit', 'Erzähle von einem Klang, an den du dich besonders gut erinnerst.'],
    writing: ['Bitte an die Redaktion', 'Erlaube als Gast einen Ausschnitt und bitte um einen konkreten Schnitt.'],
    context: 'Grenzen setzen und eine Aufnahme zur Veröffentlichung freigeben.',
  },
  'alltag-12': {
    terms: 'Tauschring Zeitkonto Klavier Musik Unterricht Vorbereitung Aufwand Diskussion',
    syntax: ['Vergleich mit „je … desto“', 'Vergleiche den Zeitaufwand mit der Bedeutung einer frühen Absprache.', 'Proportionalsatz Komparativ Vergleich'],
    dictation: ['Mehr Zeit für die Notensuche', 'Erfasse die Bedenken zur nachträglichen Abrechnung einer Stunde.'],
    shadow: ['Wie viel Zeit zählt?', 'Begründe deine Regel am Beispiel der Vorbereitungszeit.'],
    writing: ['Diskussion im Tauschring', 'Vergleiche beide Positionen und erläutere deine Regel an einem Beispiel.'],
    context: 'Den Arbeitsaufwand einschätzen und Vereinbarungen treffen.',
  },
  'code-01': {
    terms: 'TypeScript Code Review Versand Preis Null Porto Warenkorb Kasse null undefined',
    syntax: ['Indirekte Entscheidungsfrage', 'Formuliere einen Prüfauftrag zu einer kostenlosen Lieferung.', 'Indirekte Frage ob-Satz Temporalsatz Modalverb Ratschlag'],
    dictation: ['Ein Test für den Versand', 'Notiere die Rückmeldung der Kollegin zur Versandfunktion.'],
    shadow: ['Die Freigabe verschieben', 'Begründe die Verzögerung mit einem anderen Betrag.'],
    writing: ['Kommentar im Code-Review', 'Mach der Kollegin einen konkreten Vorschlag zur Versandfunktion.'],
    context: 'Auf Fehler hinweisen und die Freigabe besprechen.',
  },
  'code-02': {
    terms: 'Python Funktion Argument Parameter Liste Standardwert Debugging Fehler Packliste',
    syntax: ['Ursache mit „daran liegen“', 'Erkläre, warum die Stirnlampe erneut auf der Liste steht.', 'Kausalsatz Pronominaladverb dass-Satz'],
    dictation: ['Ein weiterer Versuch', 'Schreib die Beobachtung zu zwei Funktionsaufrufen mit.'],
    shadow: ['Lampe und Jacke', 'Erkläre, was bei zwei Aufrufen mit derselben Packliste geschieht.'],
    writing: ['Fehlerticket für die Packliste', 'Beschreibe dem Kollegen, wie er den Fehler unabhängig nachstellen kann.'],
    context: 'Fehler eingrenzen und die Schritte nachvollziehbar darstellen.',
  },
  'code-03': {
    terms: 'SQL Join Datenbank Kino Bericht Reservierungen Statistik Auswertung Buchungen',
    syntax: ['Relativsatz im Perfekt', 'Beschreibe genauer, welche Säle im Bericht fehlen.', 'Passiv Perfekt Präposition Relativpronomen'],
    dictation: ['Die Vorschau fürs Kino', 'Hör genau hin, was vor der Sitzung noch korrigiert werden soll.'],
    shadow: ['Zwei aktive Buchungen', 'Erkläre die Zählweise der Auswertung anhand zweier Reservierungen.'],
    writing: ['E-Mail an die Kinoleitung', 'Bestätige, wie du die Anforderungen an den Bericht verstanden hast.'],
    context: 'Buchungen erläutern und Auswertungen besprechen.',
  },
  'code-04': {
    terms: 'C# CSharp .NET Datenimport Abbruch async CancellationToken Mitgliederportal Adressen',
    syntax: ['Passiv mit Modalverb', 'Grenze ein, was nach einer Abbruchanforderung noch zulässig ist.', 'Vorgangspassiv Temporalsatz sobald Satzklammer'],
    dictation: ['Rückmeldung beim Abbruch', 'Notiere die Vorschläge für die Anzeige während des Imports.'],
    shadow: ['Die Bestätigung steht noch aus', 'Erkläre, was bei einer verspäteten Rückmeldung angezeigt wird.'],
    writing: ['Hilfetext für das Portal', 'Erkläre den Mitgliedern in der Sie-Form, wie sie den Import abbrechen.'],
    context: 'Den Bearbeitungsstand eines Imports beschreiben.',
  },
  'code-05': {
    terms: 'TypeScript JavaScript asynchron Suche Race Condition Fahrplan Anfragen Berlin Bern',
    syntax: ['Unmittelbare Folge mit „kaum“', 'Bringe Eingabe und Anzeige der Suchergebnisse in eine zeitliche Folge.', 'Temporalsatz Plusquamperfekt Passiv'],
    dictation: ['Ein Suchfehler auf Bestellung', 'Schreib den Erfahrungsbericht aus dem Test der Ortssuche mit.'],
    shadow: ['Zwei Städte in der Suche', 'Erkläre an zwei Ortsnamen, wie die Treffer durcheinandergeraten.'],
    writing: ['Testfall für die Qualitätssicherung', 'Beschreibe einen wiederholbaren Test der Ortssuche für Berlin.'],
    context: 'Zeitliche Abläufe und konkurrierende Anfragen schildern.',
  },
  'code-06': {
    terms: 'SQL Update Transaktion Parallelität Buchung Platzvergabe Konkurrenz Warteliste',
    syntax: ['Verpasste Möglichkeit', 'Beschreibe, wie eine doppelte Zusage hätte verhindert werden können.', 'Konjunktiv II Vergangenheit Passiv Konditionalsatz'],
    dictation: ['Freiwillig auf die Warteliste?', 'Erfasse einen Vorschlag für den Umgang mit ausgebuchten Kursen.'],
    shadow: ['Der letzte Kinoplatz', 'Schildere den Konflikt bei zwei gleichzeitigen Buchungsversuchen.'],
    writing: ['Nachricht bei ausgebuchtem Kurs', 'Informiere die Person, die den letzten Platz knapp verpasst hat.'],
    context: 'Über freie Plätze, Zusagen und die Warteliste sprechen.',
  },
  'code-07': {
    terms: 'Python Performance Benchmark Laufzeit Set Menge Sperrliste Messung Reihenfolge',
    syntax: ['Verschachtelte Infinitivgruppen', 'Formuliere, welche Arbeitsschritte in den Zeitvergleich gehören.', 'Finalsatz um zu Modalverb Infinitiv mit zu'],
    dictation: ['Vergleich unter Vorbehalt', 'Schreib mit, welche Zweifel es an der Zeitmessung gibt.'],
    shadow: ['Drei gleiche Einträge', 'Erkläre am Beispiel von Wiederholungen, welche Information verloren geht.'],
    writing: ['Versuchsplan für zwei Skripte', 'Entwirf einen fairen Vergleich der alten und der neuen Variante.'],
    context: 'Messbedingungen und Schwankungen der Laufzeit besprechen.',
  },
  'code-08': {
    terms: 'C# CSharp .NET LINQ Abfrage Auswertung Werkstatt Schichtbeginn Snapshot',
    syntax: ['Gegensatz mit „sondern“', 'Stelle zwei mögliche Zeitpunkte für die Auftragsauswahl gegenüber.', 'Negation nicht sondern indirekte Frage'],
    dictation: ['Was braucht die Schichtleitung?', 'Notiere die Rückmeldung zum Umfang der Auftragsliste.'],
    shadow: ['Schichtbeginn um sieben', 'Erkläre, wie du den richtigen Stand der Aufträge festhältst.'],
    writing: ['Notiz für das Entwicklungsteam', 'Dokumentiere, wann die Auftragsnummern gesammelt werden sollen und warum.'],
    context: 'Über Daten im Speicher und den Stand einer Liste sprechen.',
  },
  'code-09': {
    terms: 'SQL Pagination Paginierung Sortierung Archiv Briefe Datum Seitenwechsel',
    syntax: ['Bedingung ohne „wenn“', 'Formuliere eine Sortierregel für Briefe mit demselben Datum.', 'Konditionalsatz Verberststellung Inversion'],
    dictation: ['Sechs Briefe im Test', 'Schreib die Anforderungen an den Test beim Nachladen mit.'],
    shadow: ['Weiter nach Brief zwölf', 'Erkläre den Seitenwechsel an einer bestimmten Briefnummer.'],
    writing: ['Abnahmekriterien fürs Archiv', 'Halte fest, was beim Nachladen weiterer Briefe gewährleistet sein muss.'],
    context: 'Eine Reihenfolge beschreiben und auf Vollständigkeit prüfen.',
  },
  'code-10': {
    terms: 'Python Unicode NFC Normalisierung Umlaute Müller Namenssuche Bibliothek Zeichenketten',
    syntax: ['Nebensatz mit „ohne dass“', 'Verbinde die Anforderung an die Suche mit dem Schutz der Originaldaten.', 'Modales Verhältnis Nebensatz Passiv Modalverb'],
    dictation: ['Ein Name ohne Umlaut', 'Notiere den zusätzlichen Testwunsch für die Namenssuche.'],
    shadow: ['Auf der Suche nach König', 'Erläutere die Prüfschritte für einen weiteren Namen mit Umlaut.'],
    writing: ['Antwort an die Bibliothek', 'Reagiere auf die Fehlermeldung zur Suche im Katalog.'],
    context: 'Die Schreibweise und Speicherung von Namen erklären.',
  },
  'code-11': {
    terms: 'TypeScript Zustände App Netzwerkfehler UX Support Fehlerbehandlung Zustellung Routen',
    syntax: ['Zeitliche Einschränkung', 'Grenze ein, wann die Anwendung einen freien Tag melden darf.', 'Temporalsatz wenn-Satz dass-Satz Perfekt'],
    dictation: ['Ein Hinweis für unterwegs', 'Schreib die Rückmeldung zur Fehlermeldung in der Tourenliste mit.'],
    shadow: ['Direkt an die Fahrerin', 'Erkläre einer Fahrerin, wie sie die Anzeige verstehen soll.'],
    writing: ['Drei Meldungen für die App', 'Schreibe kurze Hinweise zum Laden, zur Störung und zum leeren Ergebnis.'],
    context: 'Über Verbindungsprobleme und verlässliche Auskünfte sprechen.',
  },
  'code-12': {
    terms: 'C# CSharp .NET Decimal Rundung Cent Buchhaltung Rechnung Geld Gutschrift',
    syntax: ['Vorgabe mit „sein … zu“', 'Drücke eine verbindliche Regel für den Grenzfall beim Runden aus.', 'Passiversatz Infinitiv mit zu Konditionalsatz Verberststellung'],
    dictation: ['Drei Belege im Vergleich', 'Halte fest, wie die Rundung an der Kasse geprüft werden soll.'],
    shadow: ['Was gilt für Gutschriften?', 'Erkläre, welcher Teil der Rundungsregel noch offen ist.'],
    writing: ['Testnotiz für die Buchhaltung', 'Erläutere die erwarteten Ergebnisse für drei benachbarte Beträge.'],
    context: 'Über Preise und Grenzfälle beim Runden sprechen.',
  },
  'azure-01': {
    terms: 'CI/CD Azure Pipelines CI Continuous Integration Build Pfadfilter Trigger Branch YAML',
    syntax: ['Plusquamperfekt im Passiv', 'Ordne eine frühere Änderung und ihre Folge für den Build zeitlich ein.', 'Kausalsatz weil-Satz Vorgangspassiv'],
    dictation: ['Eine Bitte vor dem Test', 'Schreib die Nachricht zum nächsten Probelauf der Pipeline mit.'],
    shadow: ['Kleine Änderung zur Probe', 'Schlage eine gezielte Änderung für einen Testlauf vor.'],
    writing: ['Fehlerbeschreibung fürs Team', 'Beschreibe zwei Beobachtungen zum fehlenden Build und schlage einen Test vor.'],
    context: 'Änderungen an Pfaden und automatische Builds besprechen.',
  },
  'azure-02': {
    terms: 'Azure Boards GitHub Work Item Ticket Bibliothek Verknüpfung Traceability Bereitstellung',
    syntax: ['Nachvollziehbarkeit mit „sich lassen“', 'Beschreibe, wie eine Korrektur vom Ticket aus nachvollziehbar wird.', 'Passiversatz Temporalsatz indirekte Frage'],
    dictation: ['Wie weit ist die Korrektur?', 'Erfasse die Rückfrage des Supports zu den Leihfristen.'],
    shadow: ['Vom Ticket zur Buchung', 'Erkläre die Schritte am Beispiel eines Buchungssystems.'],
    writing: ['Statusmeldung an die Bibliothek', 'Unterscheide in einer höflichen E-Mail Entwicklung und Bereitstellung.'],
    context: 'Eine Aufgabe vom Ticket bis zur Auslieferung verfolgen.',
  },
  'azure-03': {
    terms: 'Azure Repos Git Pull Request PR Review Branch Policy Richtlinie Zustimmung Commit',
    syntax: ['Einwand mit „selbst wenn“', 'Formuliere einen Einwand gegen eine Ausnahme für kleine Änderungen.', 'Konzessivsatz Passiv Modalverb'],
    dictation: ['Prüfung zum Jahreswechsel', 'Halte die Aufgabenverteilung für zwei Grenzfälle im Fahrplan fest.'],
    shadow: ['Noch eine Prüfung nötig?', 'Begründe eine zweite Prüfung am Beispiel des Jahreswechsels.'],
    writing: ['Rückfrage im Pull Request', 'Kommentiere sachlich, weshalb eine erneute Prüfung nötig ist.'],
    context: 'Über Freigaben und Ausnahmen von Richtlinien sprechen.',
  },
  'azure-04': {
    terms: 'Git Revert Rollback Commit Historie Rücknahme Stornierung Buchung Hotfix',
    syntax: ['Trennbares Verb mit Infinitivgruppe', 'Verbinde die Rücknahme einer Änderung mit einer wichtigen Einschränkung.', 'Trennbare Verben ohne zu'],
    dictation: ['Vor der Auslieferung', 'Notiere den offenen Testwunsch für eine Gruppenbuchung.'],
    shadow: ['Nur einen Platz stornieren', 'Beschreibe, wie du die Teilstornierung eines Platzes prüfst.'],
    writing: ['Übergabe an die nächste Schicht', 'Halte Fehler, Korrektur und ausstehende Prüfung in einer Notiz fest.'],
    context: 'Eine Korrektur begründen und ihre Wirkung überprüfen.',
  },
  'azure-05': {
    terms: 'CI/CD Azure Pipelines Jobs Agenten Parallelität Kapazität Wartezeit Laufzeit dependsOn',
    syntax: ['Einschränkung mit „zwar … aber“', 'Unterscheide verfügbare Agenten und tatsächlich nutzbare Kapazität.', 'Konzessiv Konnektoren Satzverbindung'],
    dictation: ['Ein Versuch mit mehr Kapazität', 'Schreib die Anweisung für den nächsten Testlauf mit.'],
    shadow: ['Wenn eine Prüfung scheitert', 'Erkläre, was bei einem Fehler mit den weiteren Aufträgen passiert.'],
    writing: ['Bitte um einen Probelauf', 'Wirb bei der Teamleitung für einen Versuch mit parallelen Aufträgen.'],
    context: 'Über Engpässe und verfügbare Kapazität sprechen.',
  },
  'azure-06': {
    terms: 'CI/CD Azure Pipelines Tests Testbericht PublishTestResults Build Qualität Abnahme YAML',
    syntax: ['Ersatzinfinitiv im Nebensatz', 'Erkläre rückblickend, welche Auswirkung ein Testfehler hätte haben müssen.', 'Konjunktiv II Vergangenheit Modalverb Ersatzinfinitiv dass-Satz'],
    dictation: ['Ein zweiter Abnahmefall', 'Notiere den Bericht über zwei Versuche mit dem Testschritt.'],
    shadow: ['Die nächste Entscheidung', 'Schlage eine Uhrzeit für die nächste Abstimmung vor.'],
    writing: ['Kriterien für Testberichte', 'Formuliere zwei Abnahmekriterien für die Veröffentlichung der Ergebnisse.'],
    context: 'Eine fehlgeschlagene Prüfung und ihre Folgen schildern.',
  },
  'azure-07': {
    terms: 'CI/CD Azure Artifacts Paket Feed Version Freigabe Abhängigkeiten Release Promotion',
    syntax: ['Alternative mit „anstatt … zu“', 'Stelle zwei Wege zur Freigabe eines geprüften Pakets gegenüber.', 'Infinitiv mit zu Relativsatz trennbares Verb'],
    dictation: ['Die Partnerfirma wartet', 'Schreib die Terminabsprache zum Test einer Paketversion mit.'],
    shadow: ['Ferientermine im Kalender', 'Veranschauliche ein Risiko bei der Auslieferung einer neuen Fassung.'],
    writing: ['Nachricht an die Partnerfirma', 'Informiere die Partnerfirma über den Test der freigegebenen Version.'],
    context: 'Paketversionen, Abhängigkeiten und Fristen abstimmen.',
  },
  'azure-08': {
    terms: 'CI/CD Azure Pipelines Deployment Approval Genehmigung Produktion Umgebung Freigabe Prüfung',
    syntax: ['Relativsatz im dass-Satz', 'Präzisiere in einem Nebensatz, wer die Freigabe erteilen darf.', 'Nebensatz Relativpronomen dass-Satz'],
    dictation: ['Spätdienst in der Redaktion', 'Halte die Absprache zur Freigabe vor dem Versand fest.'],
    shadow: ['Noch vor der Mittagspause', 'Bitte um eine rechtzeitige Prüfung der neuen Fassung.'],
    writing: ['Freigaberegel fürs Handbuch', 'Erkläre im internen Handbuch die Freigabe der Produktionsumgebung.'],
    context: 'Verantwortung für die Bereitstellung klären.',
  },
  'azure-09': {
    terms: 'CI/CD Azure App Service Deployment Slots Swap Rollback Datenbank Spalte Platzierung',
    syntax: ['Gemeinsames Hilfsverb', 'Vergleiche, was ein Rückwechsel hätte wiederherstellen können.', 'Konjunktiv II Vergangenheit Hilfsverb Ellipse'],
    dictation: ['Nach dem ersten Lauf', 'Schreib die Rückmeldung zur Anzeige der Platzierungen mit.'],
    shadow: ['Rückwechsel im Wettkampf', 'Erkläre den Rückwechsel am Beispiel neuer Bestzeiten.'],
    writing: ['Anweisung für die Bereitschaft', 'Beschreibe das Vorgehen bei fehlenden Platzierungen nach dem Wechsel.'],
    context: 'Einen Wechsel und die Wiederherstellung von Daten erläutern.',
  },
  'azure-10': {
    terms: 'Azure Bicep IaC Infrastructure as Code What-If Infrastruktur Netzwerk Ressourcengruppe',
    syntax: ['Sachlicher Prüfauftrag', 'Formuliere den Klärungsbedarf vor einer Netzwerkänderung.', 'Temporalsatz Infinitiv mit zu indirekte Frage'],
    dictation: ['Eine zweite Vorschau', 'Erfasse den Bericht zum Vergleich verschiedener Umgebungen.'],
    shadow: ['Rückruf zur Vorschau', 'Vereinbare einen Rückruf für den nächsten Vormittag.'],
    writing: ['Einspruch im Pull Request', 'Bitte darum, eine Freigabe bis zur Klärung der Netzwerkänderung aufzuschieben.'],
    context: 'Abweichungen in einer Vorschau sachlich ansprechen.',
  },
  'azure-11': {
    terms: 'GitHub Actions OIDC RBAC Azure Identität Token Authentifizierung Autorisierung Rollen Rechte Passwort',
    syntax: ['Schlussfolgerung einschränken', 'Grenze die Aussagekraft einer erfolgreichen Anmeldung ein.', 'dass-Satz Nebensatz Perfekt Modalverb'],
    dictation: ['Eine Berechtigung fehlt', 'Notiere die Rückfrage zur Veröffentlichung der Abrechnungsanwendung.'],
    shadow: ['Mit der Eintrittskarte ins Theater', 'Veranschauliche den Unterschied zwischen Anmeldung und Berechtigung.'],
    writing: ['Anfrage an den Betrieb', 'Bitte schriftlich um Prüfung der Rollenzuweisung für die Abrechnung.'],
    context: 'Über Zugriffsrechte und den Umfang einer Rolle sprechen.',
  },
  'azure-12': {
    terms: 'CI/CD Azure Key Vault Secrets Schlüsseltresor Zugangsdaten Variablengruppe Rotation Sicherheit',
    syntax: ['Keine Pflicht mit „nicht brauchen“', 'Erkläre, wann die Auswahl in einer Variablengruppe unverändert bleiben darf.', 'Infinitiv mit zu Verneinung Modalverb'],
    dictation: ['Nachweis für die Übergabe', 'Schreib die Nachricht zum Testversand und zur Dokumentation mit.'],
    shadow: ['Ein vertraulicher Wert', 'Schlage vor, zur Dokumentation die Nummer des Laufs zu verwenden.'],
    writing: ['Anleitung zum Wechsel', 'Beschreibe für den Betrieb den nächsten Wechsel der Zugangsdaten.'],
    context: 'Vertrauliche Angaben und einen Testnachweis besprechen.',
  },
  'azure-13': {
    terms: 'Azure Boards Lead Time Cycle Time Kennzahlen Durchlaufzeit Zykluszeit Retrospektive Wartezeit',
    syntax: ['Gegenüberstellung mit „während“', 'Vergleiche die Entwicklung zweier Kennzahlen in einem Satz.', 'Adversativsatz Perfekt Gegensatz'],
    dictation: ['Eine weitere Stelle?', 'Halte den Vorschlag zur Untersuchung langer Wartezeiten fest.'],
    shadow: ['Wann kam die Antwort?', 'Begründe, warum du den Zeitpunkt der letzten Rückfrage brauchst.'],
    writing: ['Kurzbericht für die Teamleitung', 'Fasse die Kennzahlen zusammen und benenne den nächsten Untersuchungsschritt.'],
    context: 'Messwerte deuten und offene Fragen formulieren.',
  },
  'azure-14': {
    terms: 'Azure Monitor KQL Kusto Abfrage Fehlerquote Prozent Monitoring Anfragen Beschwerden',
    syntax: ['Kontrast mit „wohingegen“', 'Setze die absolute Fehlerzahl zur Fehlerquote in Beziehung.', 'Adversativsatz Perfekt reflexive Verben'],
    dictation: ['Eine Spitze nach dem Versand', 'Schreib die Bitte um eine genauere zeitliche Aufteilung mit.'],
    shadow: ['Beschwerden zeitlich zuordnen', 'Frag nach den genauen Uhrzeiten der letzten Beschwerden.'],
    writing: ['Korrektur im Teamchat', 'Ordne die Aussage zur Fehlerquote ein und nimm die Beschwerden ernst.'],
    context: 'Anteile, Zeiträume und absolute Zahlen vergleichen.',
  },
  'azure-15': {
    terms: 'Application Insights Log Analytics Distributed Tracing Trace Span Korrelation Latenz Performance Buchung',
    syntax: ['Zwei indirekte Fragen', 'Verbinde eine Beobachtung und eine offene Ursache in zwei Fragen.', 'Indirekte Fragesätze Nebensätze W-Fragen'],
    dictation: ['Ein Vergleich für Luis', 'Erfasse die Bitte um ein weiteres Beispiel aus dem Buchungsdienst.'],
    shadow: ['Langsames Bezahlen', 'Berichte von einem langsamen Aufruf beim Bezahlen.'],
    writing: ['Anfrage zum Sitzplandienst', 'Trenne in deiner Nachricht an das zuständige Team Beobachtung und Vermutung.'],
    context: 'Eine Anfrage über mehrere Dienste hinweg verfolgen.',
  },
}

function practiceFor(lesson: Lesson): PracticeItem[] {
  const { id, title, track, words } = lesson
  const preview = previews[id]
  const terms = title + ' ' + preview.terms
  const vocabulary = words.map(word => word.de + ' ' + word.en).join(' ')
  return [
    item('shadow', id, track, ...preview.shadow, terms),
    item('syntax', id, track, preview.syntax[0], preview.syntax[1], terms + ' ' + preview.syntax[2]),
    item('dictation', id, track, ...preview.dictation, terms),
    item('writing', id, track, ...preview.writing, terms),
    item('context', id, track, title, preview.context, terms + ' ' + vocabulary),
  ]
}

export const practiceIndex: PracticeItem[] = [
  item('lesen', 'hof', 'alltag', 'Die Bank unter der Kastanie',
    'Lies, wie die Hausgemeinschaft über eine Bank im Innenhof verhandelt.', 'Lokalreportage Nachbarschaft Mietparteien Hecke Hausversammlung Abstimmung'),
  item('lesen', 'reparatur', 'alltag', 'Was auf dem Laufzettel fehlt',
    'Untersuche, woran ein Reparaturcafé seinen Erfolg misst.', 'Kommentar im Vereinsheft Verein Ehrenamt Lampen Statistik Laufzettel'),
  item('lesen', 'nachtzug', 'alltag', 'Pünktlich und trotzdem zu früh',
    'Lies Leos Reisebrief über die Anfahrt zur Buchmesse im Nachtzug.', 'Persönlicher Reisebrief Bahn Reisen Hotel Übernachtung Kosten Fahrplan'),
  item('lesen', 'suche', 'code', 'Mir fehlen die Löcher',
    'Finde heraus, warum der Katalog einer Werkzeugbibliothek Fragen offenlässt.', 'Magazinbeitrag Suchfunktion Suchbegriffe Nutzererfahrung UX Benutzerfreundlichkeit Statistik'),
  item('lesen', 'barrierefrei', 'code', 'Zurück zum Dienstag',
    'Lies einen Testbericht über die Kursbuchung mit der Tastatur.', 'Brief aus der Testgruppe Barrierefreiheit Accessibility A11y Tastatur Fokus Screenreader Screen Reader'),
  item('lesen', 'datenimport', 'code', 'Sechzehn Umschläge zu wenig',
    'Rekonstruiere eine Datenpanne beim Versand von Mitgliedsausweisen.', 'Interner Rückblick Import Datenbank Migration Kennungen Datenqualität Mitgliedsnummern'),
  item('lesen', 'freigabe', 'azure', 'Vierzigmal Platz sieben',
    'Verfolge die Freigabe einer Korrektur an der Theaterkasse.', 'Bericht aus dem Spätdienst CI/CD Deployment Genehmigung Test Freigabe Produktion Approval'),
  item('lesen', 'paket', 'azure', 'Post aus der Packhalle',
    'Untersuche eine Störung in der Packhalle nach einer Auslieferung.', 'Interner Rundbrief CI/CD Drucker Etiketten Strichcode Lesegerät Artefakte Paketversion Release Versionierung Deployment'),
  item('lesen', 'messwerte', 'azure', 'Die Schlange vor der Schwimmschule',
    'Vergleiche die Wartezeit der Eltern mit den Messwerten der Anmeldung.', 'Reportage Monitoring Performance Latenz Telemetrie Anfragen Fehlerquote'),

  item('dialog', 'alltag-02', 'alltag', 'Abholung bei der Nachbarin',
    'Vereinbare mit der Spedition eine Abholung in deiner Abwesenheit.', 'Kunde Disponentin Lieferung Nachbarin Abholschein Reklamation Termin Möbel'),
  item('dialog', 'alltag-03', 'alltag', 'Das Klappern nach der Probe',
    'Finde mit der Chorleitung eine Lösung für den Lärm im Innenhof.', 'Nachbar Chorleiterin Nachbarschaft Chorprobe Lärm Beschwerde Kompromiss'),
  item('dialog', 'alltag-05', 'alltag', 'Erreichbar beim Spieleabend',
    'Handle eine Handyregel aus, die auch einen wichtigen Anruf zulässt.', 'Gastgeber Mitspielerin Handy Spielabend Ausnahme Familie Erreichbarkeit'),
  item('dialog', 'alltag-09', 'alltag', 'Zwei Objektive, ein Preis',
    'Verhandle über Preis und Zubehör einer gebrauchten Kamera.', 'Käufer Verkäuferin Kleinanzeige Verhandlung Reparatur Bildfehler Kauf'),
  item('dialog', 'alltag-12', 'alltag', 'Zählt die Vorbereitung mit?',
    'Kläre, wie ihr Unterricht und Vorbereitung im Tauschring abrechnet.', 'Klavierschüler Klavierlehrerin Klavierunterricht Zeitkonto Aufwand Absprache'),
  item('dialog', 'code-01', 'code', 'Gratis bis zur Kasse',
    'Sprich im Testteam über eine unerwartete Änderung der Versandkosten.', 'Tester Entwicklerin TypeScript Code Review Preis Versand Porto Warenkorb testen'),
  item('dialog', 'code-03', 'code', 'Wo bleibt Saal vier?',
    'Besprich mit der Kinoleitung eine Lücke im Reservierungsbericht.', 'Kinoleiter Datenanalystin SQL Datenbank Join Auswertung Buchungen Kino'),
  item('dialog', 'code-05', 'code', 'Berlin oder Bern?',
    'Stelle im Team eine vertauschte Reihenfolge in der Ortssuche nach.', 'Entwickler Testerin TypeScript asynchron Race Condition Suchergebnisse Fahrplan'),
  item('dialog', 'code-07', 'code', 'Wann läuft die Uhr?',
    'Prüfe mit der Teamleitung, wie aussagekräftig ein Zeitvergleich ist.', 'Programmierer Teamleiterin Python Benchmark Performance Sperrliste Laufzeit Messung'),
  item('dialog', 'code-11', 'code', 'Ein freier Tag?',
    'Kläre, was die Tourenliste bei einer Störung anzeigen soll.', 'Entwickler Disponentin App Fehlerbehandlung Zustände Netzwerk Support Fahrer'),
  item('dialog', 'azure-01', 'azure', 'Kein Test in Sicht',
    'Finde im Team heraus, warum die automatischen Tests ausblieben.', 'Entwickler Testerin CI/CD Build Trigger Pfadfilter Pipeline Tests Branch Git'),
  item('dialog', 'azure-04', 'azure', 'Die doppelte Erstattung',
    'Handle einen sicheren Weg zur Korrektur einer Portoerstattung aus.', 'Kundenberater Entwicklerin Git Revert Rollback Shop Buchhaltung Rückerstattung'),
  item('dialog', 'azure-08', 'azure', 'Kurz vor Redaktionsschluss',
    'Kläre unter Zeitdruck die Zuständigkeit für eine Freigabe.', 'Redakteur Administratorin CI/CD Deployment Approval Genehmigung Produktion Redaktion'),
  item('dialog', 'azure-12', 'azure', 'Der zweite Versanddienst',
    'Kläre, warum im neuen Versandweg eine Variable fehlt.', 'Administrator Entwicklerin CI/CD Azure Key Vault Schlüsseltresor Gruppe Variablen Secrets'),
  item('dialog', 'azure-14', 'azure', 'Doppelt so viele Fehler',
    'Ordne Beschwerden und Fehlerzahlen beim Kartenvorverkauf ein.', 'Teamleiter Analystin Azure Monitor KQL Monitoring Kennzahl Fehlerquote Statistik'),

  item('sql', 'ticket-filter', 'azure', 'Was muss in die Übergabe?',
    'Filtere offene Tickets nach Priorität und Wartezeit.', 'AND / OR WHERE Filter Bedingungen Klammern Azure Boards'),
  item('sql', 'versand-preis', 'code', 'Porto für kostenlose Pakete?',
    'Ermittle die Versandkosten bei fehlenden Preisangaben.', 'COALESCE NULL Ersatzwert Berechnung Preis'),
  item('sql', 'lauf-summe', 'azure', 'Zwei Läufe, dieselbe Dauer',
    'Vergleiche die Laufzeiten erfolgreicher Aufträge.', 'GROUP BY / HAVING COUNT SUM Aggregation gruppieren CI/CD Build Jobs'),
  item('sql', 'kino-belegung', 'code', 'Jeder Saal zählt',
    'Werte die Belegung aller Kinosäle aus, auch bei Stornierungen.', 'LEFT JOIN Verknüpfung Tabellen Reservierungen Buchungen Aggregation'),
  item('sql', 'archiv-seite', 'code', 'Kein Brief darf fehlen',
    'Lade die nächste Seite eines Archivs mit gleichen Veröffentlichungsdaten.', 'ORDER BY / LIMIT Pagination Sortierung Datum Seitenwechsel'),
  item('sql', 'build-pruefung', 'azure', 'Grün ohne Testnachweis',
    'Finde grüne Builds ohne bestandenen Integrationstest.', 'NOT EXISTS Unterabfrage Prüfung Testergebnisse Build Qualität CI/CD'),

  item('yaml', 'branch-filter', 'azure', 'Vor der Inventur',
    'Lege fest, auf welchen Branches ein Push die Bestandsprüfung startet.', 'Trigger CI Branchfilter Zweig release Git'),
  item('yaml', 'path-filter', 'azure', 'Die digitale Ausstellung',
    'Begrenze die Vorschau des Museums auf relevante Dateiänderungen.', 'Trigger CI Pfadfilter Dateien Verzeichnis Bilder'),
  item('yaml', 'mixed-push', 'azure', 'Fahrplan und Hilfe',
    'Prüfe Branches und Pfade bei Änderungen an mehreren Dateien.', 'Trigger CI Pfadfilter Branchfilter Push exclude include'),
  item('yaml', 'parallel', 'azure', 'Barrierefreie Vorschau',
    'Plane zwei unabhängige Prüfungen und den Start der Vorschau.', 'jobs Aufträge Barrierefreiheit parallel Abhängigkeiten dependsOn'),
  item('yaml', 'chain', 'azure', 'Umzug des Bibliothekskatalogs',
    'Ordne Import, Datenprüfungen und Bericht in einer Pipeline an.', 'jobs Datenbank Aufgaben Reihenfolge Parallelität dependsOn'),
  item('yaml', 'diagnostics', 'azure', 'Ein Alarm zu viel',
    'Steuere Protokoll und Alarm für verschiedene Testergebnisse.', 'jobs Bedingungen Abhängigkeiten condition Fehler Testdiagnose'),

  item('workshop', 'code-01', 'code', 'Kostenloser Versand',
    'Teste die Preisfunktion für fehlende Werte und kostenlosen Versand.', 'TypeScript Warenkorb Versandkosten null undefined'),
  item('workshop', 'code-03', 'code', 'Leere Kinosäle',
    'Prüfe, wie sich stornierte und fehlende Reservierungen auswirken.', 'SQL Join Datenbank Belegung COUNT Reservierung'),
  item('workshop', 'code-07', 'code', 'Die Sperrliste',
    'Filtere Empfänger und prüfe Reihenfolge und Wiederholungen.', 'Python Performance Liste Menge Filter'),
  item('workshop', 'code-08', 'code', 'Stand bei Schichtbeginn',
    'Teste, welche Aufträge in die morgendliche Liste gelangen.', 'C# CSharp .NET LINQ Abfrage Auswertung Zeitpunkt'),
  item('workshop', 'code-09', 'code', 'Seitenwechsel im Archiv',
    'Prüfe das Nachladen von Briefen mit gleichem Datum.', 'SQL Pagination Sortierung Archiv Datenbank'),

  item('pipelines', 'branches', 'azure', 'Das Archiv entlasten',
    'Wähle die Branches für den automatischen Start der Prüfung.', 'Branches Branchfilter Trigger Push Git CI release YAML'),
  item('pipelines', 'paths', 'azure', 'Nur relevante Dateien bauen',
    'Wähle Pfade für Änderungen an Anwendung und Dokumentation.', 'Pfade Pfadfilter Trigger Ordner Dateien Verzeichnis CI YAML'),
  item('pipelines', 'jobs', 'azure', 'Kein Paket vor dem Test',
    'Stimme parallele Prüfungen und den Paketbau aufeinander ab.', 'Aufträge Jobs Abhängigkeiten dependsOn Build Parallelität YAML'),
  item('pipelines', 'reports', 'azure', 'Ein grüner Lauf ohne Bericht?',
    'Teste die Veröffentlichung von Ergebnissen bei Fehlern.', 'Berichte PublishTestResults Testberichte Tests Veröffentlichung Fehler Build YAML'),

  ...lessons.flatMap(practiceFor),
  ...talks.map(t=>item('vortrag',t.id,t.track,t.title,
    'Wäge Alternativen ab, sprich frei und reagiere auf eine Rückfrage.',t.audience+' '+t.situation)),
  ...broadcasts.map(b=>item('radio',b.id,radioLesson(b).track,b.title,
    'Hör zu, prüfe drei Aussagen am Tonbeleg und begründe deine Meinung.',b.intro+' '+radioLesson(b).title)),
  ...gitTasks.map(g=>item('git',g.id,gitLessons[g.id].startsWith('azure-')?'azure':'code',g.title,
    g.skill+' und dem Team auf Deutsch berichten.',gitTerms[g.id])),
  ...incidents.map(t=>item('einsatz',t.id,t.lesson.startsWith('azure-')?'azure':'code',t.title,
    'Prüfe die Messwerte, hör die neue Meldung und übergib den Fall an dein Team.',[t.intro,t.task,...t.columns].join(' '))),
  ...jsTasks.map(t=>item('js',t.id,jsLessons[t.id].startsWith('azure-')?'azure':'code',t.title,
    t.skill+' · Korrigiere den Code und erkläre die Änderung.',t.entry+' '+t.mission)),
  ...grammar.map(g=>item('grammatik',g.id,g.track,g.title,
    grammarTopics[g.topic]+' · Finde den Fehler und wende die Regel selbst an.',grammarNotes[g.topic].terms)),
]
