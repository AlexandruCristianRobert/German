import type { GitCommit, GitScenario, Repo, Snapshot } from '../gitTypes'

// Each fixture is a short history with one line per tracked file.
function commit(id:string,message:string,changes:Snapshot,parent?:GitCommit):GitCommit {
  return {id,message,parents:parent?[parent.id]:[],files:{...parent?.files,...changes}}
}

function start(commits:GitCommit[],branches:Record<string,string>,branch:string,index?:Snapshot,work?:Snapshot):Repo {
  const files=index??commits.find(c=>c.id===branches[branch])!.files
  return {commits,branches,branch,index:{...files},work:{...(work??files)}}
}

function same(actual:Snapshot|undefined,expected:Snapshot) {
  return !!actual&&Object.keys(actual).length===Object.keys(expected).length&&
    Object.keys(expected).every(key=>actual[key]===expected[key])
}

function intact(repo:Repo,initial:Repo,added=0) {
  return repo.commits.length===initial.commits.length+added&&initial.commits.every((old,i)=>{
    const c=repo.commits[i]
    return c.id===old.id&&c.parents.join(' ')===old.parents.join(' ')&&same(c.files,old.files)
  })
}

function clean(repo:Repo) {
  const tip=repo.commits.find(c=>c.id===repo.branches[repo.branch])
  return same(tip?.files,repo.index)&&same(repo.index,repo.work)
}

// A learner may choose their own message, so a new commit has no prescribed ID.
// Check its ordered parents and origin separately from its contents.
function oneCommit(initial:Repo,goal:{
  branch:string
  parents:string[]
  kind:NonNullable<GitCommit['kind']>
  source?:string
  files:Snapshot
  labels:[string,string,string]
}):GitScenario['check'] {
  return repo=>{
    const id=repo.branches[goal.branch]
    const tip=repo.commits.find(c=>c.id===id)
    return [
      {label:goal.labels[0],pass:!!tip&&repo.branch===goal.branch&&same(repo.branches,{...initial.branches,[goal.branch]:id})},
      {label:goal.labels[1],pass:!!tip&&intact(repo,initial,1)&&tip===repo.commits.at(-1)&&
        tip.kind===goal.kind&&tip.source===goal.source&&tip.parents.join(' ')===goal.parents.join(' ')},
      {label:goal.labels[2],pass:same(tip?.files,goal.files)},
      {label:'Index und Arbeitskopie entsprechen dem aktuellen Commit.',pass:clean(repo)},
    ]
  }
}

const checkout=commit('b219fd3','Ersatzpreis für den Versand einführen',{
  'versand.ts':'return preis || 5',
  'notizen.md':'Retouren klären',
})
const shipping={...checkout.files,'versand.ts':'return preis ?? 5'}
const staged={...checkout.files,'notizen.md':'Retouren mit Lea klären'}
const versand=start([checkout],{main:checkout.id},'main',staged,{...staged,'versand.ts':shipping['versand.ts']})

const loan=commit('0e802ac','Verlängerung vor dem letzten Leihtag erlauben',{
  'frist.ts':'return heute < frist',
  'faelle.json':'[[6,7,true]]',
})
const lastDay={'frist.ts':'return heute <= frist','faelle.json':'[[6,7,true],[7,7,true]]'}
const ticket=start([loan],{main:loan.id},'main',loan.files,lastDay)

const timetable=commit('1f78c6e','Ankünfte exportieren',{
  'export.ts':'return [zug, ankunft]',
  'beispiel.csv':'N5,01:20',
})
const departure=commit('84a6db3','Abfahrtszeit ergänzen',{
  'export.ts':'return [zug, abfahrt, ankunft]',
  'beispiel.csv':'N5,23:50,01:20',
},timetable)
const night=commit('ab051da','Ankunftsdatum für Nachtzüge ausgeben',{
  'export.ts':'return [zug, abfahrt, datum, ankunft]',
  'beispiel.csv':'N5,23:50,2026-03-16,01:20',
},departure)
const schnell=start([timetable,departure,night],{main:timetable.id,review:night.id},'review')

const portal=commit('1da50bc','Mitglieder in Blöcken importieren',{
  'import.ini':'abbruch_pruefen = nie',
  'meldung.txt':'Import beendet',
})
const count=commit('f25749a','Gespeicherte Adressen zählen',{'meldung.txt':'Gespeicherte Adressen {anzahl}'},portal)
const stop=commit('79ad2f0','Vor jedem Block auf Abbruch prüfen',{'import.ini':'abbruch_pruefen = vor_jedem_block'},portal)
const vereinen=start([portal,count,stop],{main:count.id,'import-stopp':stop.id},'main')

const booking=commit('40f3bee','Druckansicht angepasst',{
  'plaetze.ts':'frei += 1',
  'kontakt.md':'Sprechstunde am Montag',
  'abrechnung.md':'Rechnungen im Konto',
})
const twice=commit('149dbee','Freie Plätze neu berechnet',{'plaetze.ts':'frei += 2'},booking)
const contact=commit('aba901f','Kontaktseite überarbeitet',{'kontakt.md':'Sprechstunde am Dienstag'},twice)
const help=commit('bd78ead','Hilfe zur Abrechnung ergänzt',{'abrechnung.md':'Rechnungen unter Konto und Zahlungen'},contact)
const ruecknahme=start([booking,twice,contact,help],{main:help.id,korrektur:help.id},'korrektur')

const courier=commit('c62d5e0','Touren für den Tag anzeigen',{
  'status.ini':'fehler = Heute keine Touren',
  'design.ini':'farbe = blau',
  'titel.txt':'Touren',
  'version.txt':'1.2.0',
})
const patch=commit('d340cbc','Versionsnummer für die Wartung erhöhen',{'version.txt':'1.2.1'},courier)
const color=commit('25dcd41','Farbe des Tourenplans ändern',{'design.ini':'farbe = gruen'},courier)
const connection=commit('a1ec307','Verbindungsfehler eindeutig melden',{'status.ini':'fehler = Verbindung unterbrochen'},color)
const title=commit('bab6005','Tourenübersicht umbenennen',{'titel.txt':'Mein Tagesplan'},connection)
const hotfix=start([courier,patch,color,connection,title],{stable:patch.id,feature:title.id},'feature')

export const gitTasks:GitScenario[]=[
  {
    id:'versand',
    title:'Versandkosten ohne die private Notiz',
    skill:'Änderungen gezielt vormerken',
    mission:'Bei einem Preis von null Euro verlangt die Kasse fünf Euro Versand. Du hast versand.ts korrigiert, aber versehentlich notizen.md vorgemerkt. Bereite auf main nur die Versandkorrektur für den nächsten Commit vor. Behalte beide lokalen Änderungen und erstelle noch keinen Commit.',
    initial:versand,
    check:repo=>[
      {label:'Im Index steht wieder die ursprüngliche Fassung von notizen.md.',pass:repo.index['notizen.md']===checkout.files['notizen.md']},
      {label:'Nur die Korrektur aus versand.ts ist vorgemerkt.',pass:same(repo.index,shipping)},
      {label:'Beide lokalen Änderungen bleiben in der Arbeitskopie erhalten.',pass:same(repo.work,versand.work)},
      {label:'Es gibt nur main und der Verlauf ist unverändert.',pass:repo.branch==='main'&&same(repo.branches,versand.branches)&&intact(repo,versand)},
    ],
    hint:'Mit „git restore --staged“ nimmst du eine Datei aus der Auswahl für den nächsten Commit. Mit „git add“ merkst du den aktuellen Inhalt einer Datei vor.',
    solution:['git restore --staged notizen.md','git add versand.ts'],
    why:'Im Index liegt die Auswahl für den nächsten Commit. Bei notizen.md hast du nur den Index auf den letzten Stand von main zurückgesetzt. Der Zusatz zu Lea bleibt in der Arbeitskopie. In versand.ts bleibt ein Preis von null Euro nun gültig.',
    source:'https://git-scm.com/docs/git-restore',
    language:{
      sentence:'Bitte prüfe vor dem Commit, ___ wirklich nur die Versandkorrektur vorgemerkt ist.',
      answers:['ob'],
      cue:'Leite eine indirekte Frage ein, die man mit Ja oder Nein beantworten kann.',
      why:'Mit „ob“ bleibt die Antwort offen. In der indirekten Frage steht das gebeugte Verb „ist“ am Ende.',
      task:'Antworte deiner Kollegin im Review. Erkläre den Fehler bei null Euro und was du mit der Notiz gemacht hast.',
      starter:'Bei einem Preis von null Euro',
      model:'Bei einem Preis von null Euro griff bisher der Ersatzwert von fünf Euro. Jetzt bleibt der Versand kostenlos. Für den nächsten Commit ist nur die Korrektur vorgemerkt. Meine Notiz steht noch in der Arbeitskopie.',
      checklist:['Ich erkläre, warum die Kasse fünf Euro berechnet hat.','Ich unterscheide zwischen der vorgemerkten Korrektur und der lokalen Notiz.'],
    },
  },
  {
    id:'ticket',
    title:'Verlängern am letzten Leihtag',
    skill:'Einen eigenen Branch anlegen',
    mission:'Zu Ticket 842 hast du die Fristprüfung und den Testfall für den letzten Leihtag schon lokal geändert. Du bist noch auf main. Erstelle von dort den Branch fix-842 und fasse beide Änderungen dort in einem einzigen Commit zusammen. Lass main unverändert.',
    initial:ticket,
    check:oneCommit(ticket,{
      branch:'fix-842',kind:'commit',parents:[loan.id],files:lastDay,
      labels:['Du bist auf fix-842, dem einzigen neuen Branch. Der Stand von main ist unverändert.','Auf den bisherigen Stand von main folgt genau ein neuer Commit auf fix-842.','Dieser Commit enthält die Fristkorrektur und den neuen Testfall.'],
    }),
    hint:'„git switch -c“ erstellt einen Branch und wechselt direkt dorthin. Die lokalen Änderungen kannst du in diesem Fall mitnehmen, weil der neue Branch am aktuellen Commit beginnt.',
    solution:['git switch -c fix-842','git add frist.ts','git add faelle.json','git commit -m "Letzten Leihtag zulassen und testen"'],
    why:'Der neue Branch beginnt am selben Commit wie main. Erst der Commit mit den beiden vorgemerkten Dateien bewegt fix-842 weiter. Der Branchname erleichtert die Zuordnung zum Ticket. Eine Bereitstellung ist damit noch nicht erfolgt.',
    source:'https://git-scm.com/docs/git-switch',
    language:{
      sentence:'Bevor wir der Bibliothek antworten, muss die Änderung noch ___ werden.',
      answers:['geprüft'],
      cue:'Vervollständige den Passivinfinitiv mit der passenden Form von „prüfen“.',
      why:'Nach „muss“ steht hier der Passivinfinitiv. Er besteht aus dem Partizip „geprüft“ und dem Infinitiv „werden“.',
      task:'Schreib dem Support zu Ticket 842, welchen Grenzfall der Test abdeckt, wo die Korrektur liegt und ob sie schon bereitgestellt wurde.',
      starter:'Zu Ticket 842 habe ich',
      model:'Zu Ticket 842 habe ich die Fristprüfung auf fix-842 angepasst. Der neue Test prüft, ob sich ein Buch auch am letzten Leihtag verlängern lässt. Die Änderung liegt bislang nur auf meinem lokalen Branch. Bitte melde der Bibliothek noch keine Bereitstellung.',
      checklist:['Ich benenne den letzten Leihtag als Grenzfall.','Ich nenne den Branch und mache den Stand der Bereitstellung deutlich.'],
    },
  },
  {
    id:'schnell',
    title:'Der Nachtzug fährt über Mitternacht',
    skill:'Fast-Forward ohne Merge-Commit',
    mission:'Nach der ersten Prüfung kam das Ankunftsdatum für Nachtzüge hinzu. Tom und Nele haben den erweiterten Export inzwischen freigegeben. Du bist auf review. Ziehe main in deiner lokalen Kopie auf den freigegebenen Stand vor. Es darf kein neuer Commit entstehen. Behalte review und bleibe zum Schluss auf main.',
    initial:schnell,
    check:repo=>[
      {label:'Du arbeitest auf main.',pass:repo.branch==='main'},
      {label:'Nur die Branches main und review sind vorhanden. Beide zeigen auf den freigegebenen Stand.',pass:same(repo.branches,{main:night.id,review:night.id})},
      {label:'Alle bisherigen Commits sind erhalten und es gibt keinen zusätzlichen Commit.',pass:intact(repo,schnell)},
      {label:'Im Index und in der Arbeitskopie steht der geprüfte Export.',pass:same(repo.index,night.files)&&same(repo.work,night.files)},
    ],
    hint:'„git merge“ aktualisiert den gerade ausgewählten Branch. Wechsle zuerst zum Ziel. Die Option „--ff-only“ erlaubt ausschließlich ein Vorziehen ohne neuen Commit.',
    solution:['git switch main','git merge --ff-only review'],
    why:'Der bisherige Stand von main ist ein Vorfahr des letzten Commits auf review. Git kann den Verweis von main direkt auf diesen Commit verschieben. Die beiden geprüften Änderungen bleiben einzeln im Verlauf sichtbar.',
    source:'https://git-scm.com/docs/git-merge',
    language:{
      sentence:'Der neue Commit, ___ Tom und Nele zugestimmt haben, ergänzt das Ankunftsdatum.',
      answers:['dem','welchem'],
      cue:'Setze das Relativpronomen für „der neue Commit“ in den Fall, den „zustimmen“ verlangt.',
      why:'Man stimmt einer Sache zu. Das Relativpronomen steht deshalb im Dativ Singular. „Dem“ und das förmlichere „welchem“ sind beide möglich.',
      task:'Erkläre im Review, weshalb Tom und Nele erneut zugestimmt haben und warum kein zusätzlicher Commit nötig war.',
      starter:'Nach der ersten Prüfung',
      model:'Nach der ersten Prüfung kam das Ankunftsdatum für Nachtzüge hinzu. Tom und Nele haben deshalb die neue Fassung noch einmal geprüft und freigegeben. Da auf main inzwischen nichts hinzugekommen war, konnte ich den Branch ohne zusätzlichen Commit vorziehen.',
      checklist:['Ich nenne die Änderung nach der ersten Prüfung.','Ich begründe, warum ein Fast-Forward möglich war.'],
    },
  },
  {
    id:'vereinen',
    title:'Ein Abbruch mit verlässlicher Anzeige',
    skill:'Zwei Entwicklungszweige vereinen',
    mission:'Im Mitgliederportal zeigt main neuerdings die Zahl der gespeicherten Adressen an. Auf import-stopp prüft der Import vor jedem Block, ob ein Abbruch vorliegt. Führe beide Entwicklungen in genau einem Merge-Commit auf main zusammen. Lass import-stopp unverändert.',
    initial:vereinen,
    check:oneCommit(vereinen,{
      branch:'main',kind:'merge',parents:[count.id,stop.id],files:{...count.files,'import.ini':stop.files['import.ini']},
      labels:['Du bist auf main. Der einzige weitere Branch import-stopp bleibt unverändert.','Ein Merge-Commit auf main verbindet die beiden bisherigen Endpunkte.','Der gemeinsame Stand enthält die Abbruchprüfung und die Anzeige der Anzahl.'],
    }),
    hint:'Beide Branches haben seit der Trennung eigene Commits erhalten. „--ff-only“ reicht deshalb nicht aus. Wähle den Branch als Ziel, auf dem der gemeinsame Stand entstehen soll.',
    solution:['git merge import-stopp'],
    why:'Die Anzeige und die Abbruchprüfung betreffen verschiedene Dateien. Git kann hier beide Änderungen übernehmen. Der Merge-Commit hat zwei Eltern, den bisherigen Stand von main und den Stand von import-stopp.',
    source:'https://git-scm.com/docs/git-merge',
    language:{
      sentence:'Die Zahl der bereits ___ Adressen erscheint auch nach einem Abbruch.',
      answers:['gespeicherten'],
      cue:'Beuge das Partizip II von „speichern“ nach dem bestimmten Artikel im Genitiv Plural.',
      why:'„Der Adressen“ steht im Genitiv Plural. Nach dem bestimmten Artikel erhält das Partizip als Adjektiv die Endung „-en“.',
      task:'Schreib dem Produktteam, wann der Import nach einem Abbruch anhält und woran die Sachbearbeiterin erkennt, wie weit er gekommen ist.',
      starter:'Wenn jemand auf „Abbrechen“ klickt,',
      model:'Wenn jemand auf „Abbrechen“ klickt, wird der angefangene Block noch gespeichert. Vor dem nächsten Block hält der Import an. Die Sachbearbeiterin sieht anschließend, wie viele Adressen tatsächlich gespeichert wurden.',
      checklist:['Ich erkläre, was mit dem angefangenen Block passiert.','Ich beschreibe den Nutzen der neuen Anzeige.'],
    },
  },
  {
    id:'ruecknahme',
    title:'Ein freier Platz statt zwei',
    skill:'Einen Commit gezielt zurücknehmen',
    mission:'Seit „Freie Plätze neu berechnet“ werden bei einer Stornierung zwei Plätze frei. Danach haben zwei Teams die Hilfeseiten überarbeitet. Du bist auf korrektur, einem Branch vom aktuellen Stand von main. Nimm nur die fehlerhafte Änderung in einem Gegencommit zurück. Bewahre beide Hilfetexte und lass main unverändert.',
    initial:ruecknahme,
    check:oneCommit(ruecknahme,{
      branch:'korrektur',kind:'revert',source:twice.id,parents:[help.id],files:{...help.files,'plaetze.ts':booking.files['plaetze.ts']},
      labels:['Du bist auf korrektur. Der einzige weitere Branch main ist unverändert.','Ein neuer Gegencommit auf korrektur nimmt die fehlerhafte Berechnung zurück.','Eine Stornierung gibt einen Platz frei und beide neuen Hilfetexte sind erhalten.'],
    }),
    hint:'Suche mit „git log“ die Kennung von „Freie Plätze neu berechnet“. Übergib sie an „git revert“, auch wenn der Commit schon weiter zurückliegt.',
    solution:['git revert 149dbee'],
    why:'Der Gegencommit kehrt die Änderung aus 149dbee um und baut auf dem neuesten Stand auf. Die ursprüngliche Änderung und die späteren Hilfetexte bleiben im Verlauf sichtbar. Vor der Übernahme in main steht noch die Prüfung der Stornierung aus.',
    source:'https://git-scm.com/docs/git-revert',
    language:{
      sentence:'Wir nehmen die fehlerhafte Änderung zurück, ___ den gemeinsamen Verlauf umzuschreiben.',
      answers:['ohne'],
      cue:'Leite die Infinitivgruppe mit einem Wort ein, das eine vermiedene Handlung ausdrückt. Es hat vier Buchstaben.',
      why:'„Ohne … zu“ beschreibt, was bei einer Handlung ausbleibt. Beide Handlungen beziehen sich hier auf dasselbe Subjekt „wir“.',
      task:'Hinterlasse der nächsten Schicht eine Notiz zur Rücknahme. Nenne die erhaltenen Änderungen und einen konkreten Test vor der Freigabe.',
      starter:'Auf dem Branch korrektur',
      model:'Auf dem Branch korrektur habe ich die doppelte Freigabe von Plätzen rückgängig gemacht. Die Änderungen an der Kontaktseite und der Hilfe zur Abrechnung sind erhalten. Storniert bitte vor der Freigabe eine einzelne Buchung und prüft, ob genau ein Platz frei wird.',
      checklist:['Ich nenne die Rücknahme und beide erhaltenen Änderungen.','Ich beschreibe den Test mit seinem erwarteten Ergebnis.'],
    },
  },
  {
    id:'hotfix',
    title:'Keine Verbindung oder keine Touren?',
    skill:'Einen einzelnen Commit übernehmen',
    mission:'Die App für Paketboten meldet bei einem Verbindungsfehler „Heute keine Touren“. Auf feature ist die Meldung schon korrigiert. Übernimm genau diesen Commit mit „git cherry-pick“ auf stable. Bewahre dort die bisherige Farbe, den Titel und die Versionsnummer. Lass feature unverändert und bleibe auf stable.',
    initial:hotfix,
    check:oneCommit(hotfix,{
      branch:'stable',kind:'cherry-pick',source:connection.id,parents:[patch.id],files:{...patch.files,'status.ini':connection.files['status.ini']},
      labels:['Du bist auf stable. Der einzige weitere Branch feature bleibt unverändert.','Auf stable übernimmt genau ein neuer Commit die Korrektur der Fehlermeldung.','Die Meldung ist korrigiert. Farbe, Titel und Versionsnummer bleiben wie zuvor auf stable.'],
    }),
    hint:'Suche auf feature im Verlauf nach „Verbindungsfehler eindeutig melden“. Wechsle dann zum Zielbranch und übergib nur die Kennung dieses Commits an „git cherry-pick“.',
    solution:['git switch stable','git cherry-pick a1ec307'],
    why:'Git wendet die Änderung des ausgewählten Commits auf stable an und erzeugt dort einen neuen Commit. Die Farbänderung davor und der neue Titel danach bleiben auf feature. Auch die eigene Versionsnummer von stable bleibt erhalten.',
    source:'https://git-scm.com/docs/git-cherry-pick',
    language:{
      sentence:'Die neue Meldung weist die Fahrer ___ hin, dass die Verbindung unterbrochen ist.',
      answers:['darauf'],
      cue:'Bilde aus „da“ und der Präposition zu „hinweisen“ einen Verweis auf den Nebensatz.',
      why:'Man weist jemanden auf etwas hin. Vor dem Vokal in „auf“ verbindet ein „r“ die beiden Teile von „darauf“.',
      task:'Erkläre dem Support den Unterschied zwischen einer Störung und einem bestätigten leeren Tourenplan. Sag auch, welche sichtbaren Änderungen auf feature bleiben.',
      starter:'Wenn die Verbindung abbricht,',
      model:'Wenn die Verbindung abbricht, meldet die App jetzt ausdrücklich eine Störung. „Heute keine Touren“ ist nur dann richtig, wenn die Zentrale erfolgreich geantwortet hat und keine Aufträge vorliegen. Die neue Farbe und der geänderte Titel bleiben vorerst auf feature.',
      checklist:['Ich unterscheide eine Störung von einem bestätigten leeren Ergebnis.','Ich benenne beide sichtbaren Änderungen, die nicht übernommen wurden.'],
    },
  },
]
