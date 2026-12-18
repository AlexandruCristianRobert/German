import type { JsTask } from '../jsTypes'

export const jsTasks:JsTask[]=[
  {
    id:'porto',
    entry:'porto',
    title:'Porto ab 50 Euro',
    skill:'Grenzwerte prüfen',
    mission:'An der Kasse gilt die Aktion „Ab 50 Euro versandkostenfrei“. Die Funktion erhält den Warenwert in ganzen Cent. Gib die Versandkosten in Cent zurück. Unter 50 Euro kostet der Versand 500 Cent, ab 50 Euro entfällt das Porto.',
    starter:`function porto(wertCent) {
  return wertCent > 5000 ? 0 : 500
}`,
    solution:`function porto(wertCent) {
  return wertCent >= 5000 ? 0 : 500
}`,
    hint:'Vergleiche die drei Warenwerte 4999, 5000 und 5001. Auf welcher Seite der Grenze liegt der mittlere Wert laut Aktion?',
    why:'„Ab“ schließt den Grenzwert ein. Beim Vergleich mit > fallen bei einem Warenwert von genau 5000 Cent noch Versandkosten an. Mit >= entfällt auch in diesem Fall das Porto.',
    cases:[
      {label:'Kleine Bestellung',input:800,expected:500},
      {label:'Ein Cent darunter',input:4999,expected:500},
      {label:'Genau 50 Euro',input:5000,expected:0},
      {label:'Ein Cent darüber',input:5001,expected:0},
      {label:'Unterste Centgrenze',input:1,expected:500},
      {label:'Große Bestellung',input:15600,expected:0},
    ],
    language:{
      sentence:'Bei einer Bestellung, ___ Warenwert genau fünfzig Euro beträgt, entfällt das Porto.',
      answers:['deren'],
      cue:'Ergänze das Relativpronomen im Genitiv. Es bezieht sich auf „Bestellung“.',
      why:'Wessen Warenwert ist gemeint? Der Warenwert der Bestellung. Für ein feminines Bezugswort im Singular lautet das Relativpronomen im Genitiv „deren“.',
      task:'Schreib deiner Kollegin einen kurzen Kommentar zum Code. Beschreibe den bisherigen Fehler bei genau 50 Euro und bitte sie höflich um einen Test für diesen Betrag.',
      starter:'Mir ist aufgefallen, dass',
      model:'Mir ist aufgefallen, dass die Kasse bei genau 50 Euro noch fünf Euro Porto berechnet hat. Könntest du einen Test ergänzen, der für diesen Warenwert null Cent Versandkosten erwartet?',
      checklist:['Ich nenne den Betrag und das bisherige Porto.','Ich bitte höflich um einen Test an der Grenze.'],
    },
  },
  {
    id:'doppelt',
    entry:'empfaenger',
    title:'Ein Rundbrief pro Person',
    skill:'Reihenfolge erhalten',
    mission:'Zwei Anmeldelisten wurden zusammengeführt. Für den Versand soll jede Empfängernummer genau einmal vorkommen. Gib die Nummern als Liste in der Reihenfolge zurück, in der sie zum ersten Mal auftauchen. Alle Nummern sind positive ganze Zahlen.',
    starter:`function empfaenger(nummern) {
  return nummern.filter((nr, i) =>
    nummern.lastIndexOf(nr) === i
  )
}`,
    solution:`function empfaenger(nummern) {
  return [...new Set(nummern)]
}`,
    hint:'Schau dir die beiden Vorkommen der 8 in [8, 2, 8] an. Welchen Index liefert lastIndexOf für die 8?',
    why:'lastIndexOf behält hier jeweils den letzten Eintrag. Damit rutscht die 8 hinter die 2. Ein Set merkt sich jede Nummer beim ersten Einfügen und behält diese Reihenfolge bei.',
    cases:[
      {label:'Keine Anmeldungen',input:[],expected:[]},
      {label:'Schon eindeutig',input:[17,4,11],expected:[17,4,11]},
      {label:'Direkt hintereinander',input:[5,5,8,8],expected:[5,8]},
      {label:'Erste Nummer am Ende',input:[8,2,8],expected:[8,2]},
      {label:'Drei Anmeldungen derselben Person',input:[46,46,46],expected:[46]},
      {label:'Erste und letzte Nummer gleich',input:[12,2,1,2,12],expected:[12,2,1]},
      {label:'Mehrere Überschneidungen',input:[32,4,8,4,17,32,8],expected:[32,4,8,17]},
    ],
    language:{
      sentence:'Wir entfernen doppelte Anmeldungen, ohne die Reihenfolge der ersten Einträge ___.',
      answers:['zu verändern'],
      cue:'Ergänze die Infinitivgruppe mit „verändern“ und „zu“.',
      why:'„Ohne … zu“ beschreibt hier, was beim Entfernen ausbleibt. Bei „verändern“ steht „zu“ vor dem ganzen Verb, weil „ver-“ untrennbar ist.',
      task:'Erkläre dem Versandteam anhand der Nummern 8, 2 und 8, wie sich die Reihenfolge durch die Korrektur ändert. Begründe, welche Anmeldung zählt.',
      starter:'Bei der Folge 8, 2, 8',
      model:'Bei der Folge 8, 2, 8 stand bisher die 2 ganz vorn. Jetzt bleibt die 8 an erster Stelle, weil für den Versand die erste Anmeldung zählt.',
      checklist:['Ich vergleiche die alte mit der neuen Reihenfolge.','Ich begründe, warum die 8 vorn bleibt.'],
    },
  },
  {
    id:'seite',
    entry:'archivseite',
    title:'Briefe am Seitenwechsel',
    skill:'Sortieren und aufteilen',
    mission:'Das Archiv zeigt Briefe aus einem Monat. Sortiere alle Briefe nach Veröffentlichungstag (tag) absteigend. Bei gleichem Tag kommt die höhere Archivnummer (nr) zuerst. Gib nur die Nummern der gewünschten Seite zurück. Die erste Seite hat die Nummer 1, groesse ist die Zahl der Plätze pro Seite. Hinter der letzten Seite ist die Liste leer.',
    starter:`function archivseite(daten) {
  const { briefe, seite, groesse } = daten
  const start = (seite - 1) * groesse
  return briefe.slice(start, start + groesse)
    .sort((a, b) => b.tag - a.tag)
    .map(brief => brief.nr)
}`,
    solution:`function archivseite(daten) {
  const { briefe, seite, groesse } = daten
  const start = (seite - 1) * groesse
  return [...briefe]
    .sort((a, b) => b.tag - a.tag || b.nr - a.nr)
    .slice(start, start + groesse)
    .map(brief => brief.nr)
}`,
    hint:'Kann der neueste Brief noch auf die erste Seite gelangen, wenn du ihn vorher abgeschnitten hast? Überlege auch, was der Vergleich bei gleichem Tag liefern soll.',
    why:'Erst nach dem Sortieren aller Briefe stehen die Seitengrenzen fest. Ergibt der Vergleich der Tage null, entscheidet die Nummer. So bleibt die Reihenfolge auch dann eindeutig, wenn ein ganzer Stapel am selben Tag erschienen ist.',
    cases:[
      {label:'Alle auf einer Seite',input:{briefe:[{tag:3,nr:80},{tag:9,nr:12}],seite:1,groesse:2},expected:[12,80]},
      {label:'Neuester Brief steht hinten',input:{briefe:[{tag:1,nr:30},{tag:8,nr:7},{tag:9,nr:11}],seite:1,groesse:2},expected:[11,7]},
      {label:'Ein Tag, zwei Nummern',input:{briefe:[{tag:6,nr:2},{tag:6,nr:10}],seite:1,groesse:2},expected:[10,2]},
      {label:'Stapel auf Seite eins',input:{briefe:[{tag:7,nr:3},{tag:7,nr:9},{tag:7,nr:5},{tag:8,nr:1}],seite:1,groesse:2},expected:[1,9]},
      {label:'Fortsetzung auf Seite zwei',input:{briefe:[{tag:7,nr:3},{tag:7,nr:9},{tag:7,nr:5},{tag:8,nr:1}],seite:2,groesse:2},expected:[5,3]},
      {label:'Letzte Seite mit freiem Platz',input:{briefe:[{tag:3,nr:1},{tag:2,nr:2},{tag:1,nr:3}],seite:2,groesse:2},expected:[3]},
      {label:'Ein Platz auf Seite drei',input:{briefe:[{tag:5,nr:19},{tag:6,nr:12},{tag:5,nr:29}],seite:3,groesse:1},expected:[19]},
      {label:'Hinter dem letzten Brief',input:{briefe:[{tag:31,nr:21}],seite:2,groesse:1},expected:[]},
    ],
    language:{
      sentence:'Nachdem die Anwendung alle Briefe ___, zeigt sie die gewünschte Seite an.',
      answers:['sortiert hat'],
      cue:'Setze „sortieren“ im Perfekt Aktiv ein. Die Anwendung führt den Vorgang aus.',
      why:'„Nachdem“ leitet einen Nebensatz ein. Das Perfekt kennzeichnet den bereits abgeschlossenen Schritt. Das gebeugte Hilfsverb „hat“ steht am Ende.',
      task:'Schreib der Archivarin in der Sie-Form, wie ihr die Reihenfolge festlegt. Bitte sie, beim Blättern besonders auf Briefe vom selben Tag zu achten.',
      starter:'Wir ordnen die Briefe zunächst',
      model:'Wir ordnen die Briefe zunächst vom neuesten zum ältesten. Bei gleichem Veröffentlichungstag steht die höhere Nummer vorn. Könnten Sie beim Seitenwechsel prüfen, ob diese Reihenfolge auch innerhalb eines Tages erhalten bleibt?',
      checklist:['Ich erkläre beide Sortierregeln.','Ich bitte die Archivarin um eine konkrete Kontrolle beim Blättern.'],
    },
  },
  {
    id:'status',
    entry:'tourenstatus',
    title:'Heute wirklich frei?',
    skill:'Fehlende Werte erkennen',
    mission:'Die App für Paketboten liefert einen kurzen Status als Text. Ist das Feld fehler auf true gesetzt, gilt immer „Fehler“, auch wenn noch alte Touren vorliegen. Fehlt ohne Fehlermeldung das Feld touren, gilt „Lädt“. Eine übermittelte leere Liste bedeutet „Keine Touren“, eine Liste mit Einträgen „Bereit“.',
    starter:`function tourenstatus(antwort) {
  const anzahl = antwort.touren?.length ?? 0
  if (anzahl === 0) return "Keine Touren"
  if (antwort.fehler) return "Fehler"
  return "Bereit"
}`,
    solution:`function tourenstatus(antwort) {
  if (antwort.fehler) return "Fehler"
  if (antwort.touren === undefined) return "Lädt"
  if (antwort.touren.length === 0) return "Keine Touren"
  return "Bereit"
}`,
    hint:'Welche Information geht verloren, wenn du bei einer fehlenden Liste als Länge 0 einsetzt? Prüfe zuerst, ob du der Liste überhaupt vertrauen kannst.',
    why:'Ein Fehler hat Vorrang. Ohne Fehler ist ein fehlendes Feld ein Zeichen dafür, dass die Antwort noch aussteht. Erst eine tatsächlich übermittelte Liste mit Länge null bestätigt, dass es keine Touren gibt.',
    cases:[
      {label:'Antwort steht noch aus',input:{fehler:false},expected:'Lädt'},
      {label:'Bestätigter freier Tag',input:{fehler:false,touren:[]},expected:'Keine Touren'},
      {label:'Ein Auftrag',input:{fehler:false,touren:['Süd']},expected:'Bereit'},
      {label:'Zwei Aufträge',input:{fehler:false,touren:['Nord','West']},expected:'Bereit'},
      {label:'Fehler vor der ersten Antwort',input:{fehler:true},expected:'Fehler'},
      {label:'Fehler bei leerer Liste',input:{fehler:true,touren:[]},expected:'Fehler'},
      {label:'Fehler mit alten Touren',input:{fehler:true,touren:['Ost']},expected:'Fehler'},
    ],
    language:{
      sentence:'Der Support weist ___ hin, dass eine fehlende Antwort keinen freien Tag bedeutet.',
      answers:['darauf'],
      cue:'Bilde das Pronominaladverb zu „auf etwas hinweisen“.',
      why:'„Darauf“ verweist auf den folgenden dass-Satz. Vor dem Vokal in „auf“ verbindet ein r die beiden Teile „da“ und „auf“.',
      task:'Schreib dem Support eine kurze Gesprächshilfe. Erkläre den Unterschied zwischen „Lädt“ und „Keine Touren“ und schlage eine Rückfrage für einen Anruf vor.',
      starter:'Solange die App „Lädt“ anzeigt,',
      model:'Solange die App „Lädt“ anzeigt, steht die Antwort noch aus. Erst „Keine Touren“ bestätigt eine leere Liste. Fragt am Telefon bitte nach, welche Meldung gerade auf dem Bildschirm steht.',
      checklist:['Ich unterscheide eine fehlende von einer leeren Antwort.','Ich schlage eine konkrete Rückfrage vor.'],
    },
  },
  {
    id:'rabatt',
    entry:'endpreis',
    title:'Ein Cent beim Rabatt',
    skill:'Geldbeträge runden',
    mission:'Der Copyshop gewährt einen Rabatt auf die gesamte Rechnung. Die Liste posten enthält bis zu 100 Einzelpreise in ganzen Cent, jeweils von 0 bis 100000. Im Feld prozent steht der Rabatt als ganze Zahl von 0 bis 100. Gib den Endpreis in ganzen Cent zurück. Runde erst nach Abzug des Rabatts vom Gesamtbetrag auf den nächsten Cent. Bei genau einem halben Cent gilt der höhere Wert.',
    starter:`function endpreis(rechnung) {
  const { posten, prozent } = rechnung
  return posten.reduce((summe, cent) =>
    summe + Math.round(cent * (100 - prozent) / 100), 0)
}`,
    solution:`function endpreis(rechnung) {
  const { posten, prozent } = rechnung
  const summe = posten.reduce((s, cent) => s + cent, 0)
  return Math.round(summe * (100 - prozent) / 100)
}`,
    hint:'Zwei Posten zu je 199 Cent kosten zusammen 398 Cent. Halbiere erst jeden Posten für sich und dann die Summe. An welcher Stelle rundest du jeweils?',
    why:'Rundest du 99,5 Cent zweimal auf, erhältst du 200 Cent. Die Hälfte von 398 Cent beträgt dagegen genau 199 Cent. Deshalb addieren wir erst die ganzen Centbeträge und runden den Endpreis nur einmal.',
    cases:[
      {label:'Zweimal ein halber Cent',input:{posten:[199,199],prozent:50},expected:199},
      {label:'Einzelrundung wäre zu niedrig',input:{posten:[103,103],prozent:20},expected:165},
      {label:'Genau zwischen zwei Centwerten',input:{posten:[469],prozent:50},expected:235},
      {label:'Genau 16,5 Cent nach Abzug',input:{posten:[25],prozent:34},expected:17},
      {label:'Knapp unter der Hälfte',input:{posten:[201],prozent:51},expected:98},
      {label:'Ohne Rabatt',input:{posten:[230,10,90],prozent:0},expected:330},
      {label:'Voller Nachlass',input:{posten:[45,99],prozent:100},expected:0},
      {label:'Leere Rechnung',input:{posten:[],prozent:15},expected:0},
    ],
    language:{
      sentence:'Bei getrennter Rundung ___ der Kunde gestern einen Cent zu viel bezahlt.',
      answers:['hätte'],
      cue:'Ergänze das Hilfsverb „haben“ im Konjunktiv II für eine nicht eingetretene Folge.',
      why:'„Hätte bezahlt“ beschreibt eine gedachte Folge in der Vergangenheit. Die Verbform richtet sich nach dem Subjekt „der Kunde“.',
      task:'Halte für die Buchhaltung die Rundungsregel fest. Rechne den Fall mit zwei Posten zu je 199 Cent und 50 Prozent Rabatt vor und nenne den Unterschied zum alten Verfahren.',
      starter:'Künftig runden wir erst, wenn',
      model:'Künftig runden wir erst, wenn der Rabatt vom Gesamtbetrag abgezogen ist. Bei zwei Posten zu je 199 Cent zahlen Kunden nach 50 Prozent Rabatt genau 199 Cent. Bisher waren es durch die Einzelrundung 200 Cent.',
      checklist:['Ich lege den Zeitpunkt der Rundung fest.','Ich vergleiche beide Endpreise am konkreten Beispiel.'],
    },
  },
  {
    id:'tests',
    entry:'freigabe',
    title:'Grünes Licht für die Demo?',
    skill:'Prüfbedingungen verknüpfen',
    mission:'Vor der Vorführung liest euer Skript alle Testberichte eines Laufs ein. Jeder Bericht zählt bestandene und fehlgeschlagene Tests. Gib nur dann true zurück, wenn insgesamt mindestens ein Test bestanden wurde und in keinem Bericht ein Fehler steht. Ohne Berichte oder ohne ausgeführte Tests gilt false.',
    starter:`function freigabe(berichte) {
  return berichte.some(b =>
    b.bestanden > 0 && b.fehlgeschlagen === 0
  )
}`,
    solution:`function freigabe(berichte) {
  return berichte.some(b => b.bestanden > 0)
    && berichte.every(b => b.fehlgeschlagen === 0)
}`,
    hint:'Ein Bericht ist fehlerfrei, ein anderer enthält einen Fehlschlag. Welche Bedingung muss für alle Berichte gelten, welche nur für einen?',
    why:'some reicht für den Nachweis eines bestandenen Tests. Mit every prüfst du zusätzlich, dass alle Berichte fehlerfrei sind. Bei einer leeren Liste wäre every allein wahr, obwohl kein einziger Test gelaufen ist.',
    cases:[
      {label:'Kein Bericht',input:[],expected:false},
      {label:'Keine Tests ausgeführt',input:[{bestanden:0,fehlgeschlagen:0}],expected:false},
      {label:'Alle bestanden',input:[{bestanden:18,fehlgeschlagen:0},{bestanden:2,fehlgeschlagen:0}],expected:true},
      {label:'Ein fehlerhafter Bericht',input:[{bestanden:9,fehlgeschlagen:1}],expected:false},
      {label:'Fehler im zweiten Bericht',input:[{bestanden:10,fehlgeschlagen:0},{bestanden:0,fehlgeschlagen:2}],expected:false},
      {label:'Fehler vor einem grünen Bericht',input:[{bestanden:4,fehlgeschlagen:1},{bestanden:3,fehlgeschlagen:0}],expected:false},
      {label:'Leerer Abschlussbericht',input:[{bestanden:1,fehlgeschlagen:0},{bestanden:0,fehlgeschlagen:0}],expected:true},
      {label:'Leerer Bericht neben erfolgreichen Tests',input:[{bestanden:0,fehlgeschlagen:0},{bestanden:11,fehlgeschlagen:0}],expected:true},
    ],
    language:{
      sentence:'Der fehlerhafte Stand hätte für die Vorführung nicht ___ dürfen.',
      answers:['freigegeben werden'],
      cue:'Setze „freigeben“ im Infinitiv des Vorgangspassivs ein.',
      why:'Der Stand wird freigegeben. Der passive Infinitiv besteht aus dem Partizip II „freigegeben“ und „werden“. Nach „hätte“ steht hier auch das Modalverb am Ende im Infinitiv.',
      task:'Antworte im Teamchat auf die Bitte, trotz eines fehlgeschlagenen Tests mit der Demo zu beginnen. Lehne begründet ab und nenne die Voraussetzung für einen neuen Versuch.',
      starter:'Ich würde die Vorführung verschieben, weil',
      model:'Ich würde die Vorführung verschieben, weil selbst ein einziger fehlgeschlagener Test die Freigabe verhindert. Lasst uns den Fehler beheben und erst starten, wenn beim nächsten Lauf mindestens ein Test bestanden wurde und keiner fehlgeschlagen ist.',
      checklist:['Ich begründe, warum ich die Demo verschieben möchte.','Ich nenne beide Bedingungen für die Freigabe.'],
    },
  },
  {
    id:'pakete',
    entry:'paketversion',
    title:'Welche Version geht raus?',
    skill:'Versionsnummern vergleichen',
    mission:'Eine Partnerfirma soll die höchste bereits abgenommene Version der Kalenderbibliothek erhalten. Gib ihre Versionsnummer als Text zurück. Ist bei keinem Paket das Feld abgenommen auf true gesetzt, gib null zurück. Jede Versionsnummer besteht aus drei durch Punkte getrennten ganzen Zahlen von 0 bis 999 ohne führende Nullen. Vergleiche sie von links nach rechts.',
    starter:`function paketversion(pakete) {
  const versionen = pakete
    .filter(p => p.abgenommen)
    .map(p => p.version)
  return versionen.sort().pop() ?? null
}`,
    solution:`function paketversion(pakete) {
  const versionen = pakete
    .filter(p => p.abgenommen)
    .map(p => p.version)
  versionen.sort((a, b) => {
    const [x, y, z] = a.split(".").map(Number)
    const [u, v, w] = b.split(".").map(Number)
    return x - u || y - v || z - w
  })
  return versionen.pop() ?? null
}`,
    hint:'Vergleiche „1.9.0“ und „1.10.0“ zuerst als Text und dann Zahl für Zahl. Welche Teile musst du noch prüfen, wenn die erste Zahl gleich ist?',
    why:'Standardmäßig vergleicht sort die Versionsnummern als Text. Dann steht die Ziffer 9 hinter der 1 von 10. Wir vergleichen die drei Teile als Zahlen und gehen nur bei Gleichstand zum nächsten Teil über.',
    cases:[
      {label:'Keine Pakete',input:[],expected:null},
      {label:'Abnahme steht aus',input:[{version:'1.0.0',abgenommen:false}],expected:null},
      {label:'Neueste Version gesperrt',input:[{version:'2.0.0',abgenommen:false},{version:'1.9.3',abgenommen:true}],expected:'1.9.3'},
      {label:'Zweistellige Hauptversion',input:[{version:'10.0.0',abgenommen:true},{version:'9.99.99',abgenommen:true}],expected:'10.0.0'},
      {label:'Mittlere Zahl entscheidet',input:[{version:'1.9.9',abgenommen:true},{version:'1.10.0',abgenommen:true}],expected:'1.10.0'},
      {label:'Letzte Zahl entscheidet',input:[{version:'1.2.10',abgenommen:true},{version:'1.2.8',abgenommen:true},{version:'1.2.11',abgenommen:false}],expected:'1.2.10'},
      {label:'Neue Korrekturversion am Ende',input:[{version:'1.2.9',abgenommen:true},{version:'1.2.10',abgenommen:true}],expected:'1.2.10'},
      {label:'Erste Zahl hat Vorrang',input:[{version:'3.0.0',abgenommen:true},{version:'2.80.99',abgenommen:true}],expected:'3.0.0'},
    ],
    language:{
      sentence:'Die gestern ___ Version liegt bereits im Paketarchiv.',
      answers:['abgenommene'],
      cue:'Verwende das Partizip II von „abnehmen“ als Adjektiv mit der passenden Endung.',
      why:'Das Partizip „abgenommen“ steht vor dem Nomen und wird wie ein Adjektiv gebeugt. Nach „die“ im Nominativ Singular bekommt es hier die Endung „-e“.',
      task:'Schreib der Partnerfirma in der Sie-Form. Die Versionen 1.9.9 und 1.10.0 sind abgenommen, 2.0.0 noch nicht. Kündige die Lieferung an und begründe die Auswahl.',
      starter:'Sie erhalten die Version',
      model:'Sie erhalten die Version 1.10.0, da sie die höchste bereits abgenommene Version ist. Sie folgt auf 1.9.9. Die Version 2.0.0 können wir Ihnen erst anbieten, wenn die Abnahme abgeschlossen ist.',
      checklist:['Ich kündige die richtige Version an und spreche die Firma höflich an.','Ich erkläre, warum die höhere Hauptversion ausscheidet.'],
    },
  },
  {
    id:'quote',
    entry:'fehlerquote',
    title:'Mehr Fehler, bessere Quote?',
    skill:'Anteile gewichten',
    mission:'Jedes Zeitfenster enthält die Zahl aller Anfragen (anfragen) und die Zahl der fehlgeschlagenen Anfragen (fehler). Gib die Fehlerquote über alle Fenster als Prozentzahl zurück. Runde erst das Ergebnis auf zwei Nachkommastellen, bei Gleichstand aufwärts. Wenn insgesamt keine Anfragen vorliegen, gib null zurück.',
    starter:`function fehlerquote(fenster) {
  const aktiv = fenster.filter(f => f.anfragen > 0)
  if (!aktiv.length) return null
  const summe = aktiv.reduce((s, f) =>
    s + f.fehler / f.anfragen, 0)
  return Math.round(summe * 10000 / aktiv.length) / 100
}`,
    solution:`function fehlerquote(fenster) {
  const anfragen = fenster.reduce((s, f) => s + f.anfragen, 0)
  if (!anfragen) return null
  const fehler = fenster.reduce((s, f) => s + f.fehler, 0)
  return Math.round(fehler * 10000 / anfragen) / 100
}`,
    hint:'Ein Fehler bei einer Anfrage und kein Fehler bei 99 weiteren Anfragen ergeben zusammen einen Fehler bei 100 Anfragen. Was geht verloren, wenn beide Fenster gleich viel zählen?',
    why:'Der Durchschnitt der Einzelquoten gibt einem ruhigen Zeitfenster zu viel Gewicht. Teile die Summe aller Fehler durch die Zahl aller Anfragen. Der Faktor 10000 rechnet den Anteil in Hundertstel eines Prozentpunkts um, damit du erst am Schluss rundest.',
    cases:[
      {label:'Keine Messwerte',input:[],expected:null},
      {label:'Keine Anfragen',input:[{anfragen:0,fehler:0}],expected:null},
      {label:'Keine Fehler trotz Verkehr',input:[{anfragen:24,fehler:0},{anfragen:0,fehler:0}],expected:0},
      {label:'Ein Drittel',input:[{anfragen:3,fehler:1}],expected:33.33},
      {label:'Genau auf der Rundungsgrenze',input:[{anfragen:32,fehler:1}],expected:3.13},
      {label:'Zwei unterschiedlich starke Viertelstunden',input:[{anfragen:1000,fehler:20},{anfragen:4000,fehler:40}],expected:1.2},
      {label:'Genau 7,125 Prozent',input:[{anfragen:800,fehler:57}],expected:7.13},
      {label:'Ein Ausfall im ruhigen Fenster',input:[{anfragen:1,fehler:1},{anfragen:0,fehler:0},{anfragen:99,fehler:0}],expected:1},
    ],
    language:{
      sentence:'Trotz ___ Fehlerzahlen ist die Quote in der zweiten Viertelstunde gesunken.',
      answers:['höherer'],
      cue:'Setze „hoch“ im Komparativ ein. Verwende den Genitiv Plural ohne Artikel.',
      why:'Der Komparativ von „hoch“ lautet „höher“. Ohne Artikel trägt das Adjektiv die starke Endung „-er“ für den Genitiv Plural. Zusammen ergibt das „höherer“.',
      task:'Erkläre dem Kundendienst, wie sich 20 Fehler bei 1000 Anfragen und anschließend 40 bei 4000 Anfragen einordnen lassen. Vergleiche beide Quoten und nenne den Wert für die gesamte halbe Stunde.',
      starter:'Obwohl sich die Zahl der Fehler verdoppelt hat,',
      model:'Obwohl sich die Zahl der Fehler verdoppelt hat, ist die Quote von zwei auf ein Prozent gesunken. In der zweiten Viertelstunde gingen viermal so viele Anfragen ein. Insgesamt waren 60 von 5000 Anfragen betroffen, also 1,2 Prozent.',
      checklist:['Ich erkläre den Unterschied zwischen Fehlerzahl und Quote.','Ich nenne beide Einzelquoten und die gemeinsame Quote.'],
    },
  },
]
