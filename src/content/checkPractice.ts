export type TransferItem = {
  prompt:string
  before:string
  after:string
  answers:string[]
  hint:string
  why:string
  audio?:string
}

// Each position revisits the corresponding Kurzcheck skill in a new situation.
export const transferItems:TransferItem[] = [
  {
    prompt:'Ergänze das Relativpronomen in der Nachricht über deine Bewerbung.',
    before:'Der Betrieb, bei',
    after:'ich mich beworben habe, lädt mich zum Gespräch ein.',
    answers:['dem','welchem'],
    hint:'Bestimme zuerst Genus und Zahl von „Betrieb“. Die Präposition „bei“ legt den Fall fest.',
    why:'„Bei“ verlangt den Dativ. Zum maskulinen Singular „der Betrieb“ passt „dem“. Die Variante „welchem“ klingt etwas förmlicher.',
  },
  {
    prompt:'Dein Kollege will alle Filialen auf einmal umstellen. Mach mit „halten“ im Konjunktiv II einen vorsichtigen Gegenvorschlag.',
    before:'Ich verstehe, dass du Zeit sparen willst. Was',
    after:'du davon, erst eine einzige Filiale umzustellen?',
    answers:['hieltest'],
    hint:'Geh von der Vergangenheitsform „ich hielt“ aus und bilde die Form für „du“.',
    why:'„Was hieltest du davon, …?“ lädt dein Gegenüber ein, die Alternative abzuwägen. „Was hältst du davon?“ ist ebenfalls höflich, steht aber im Indikativ.',
  },
  {
    audio:'alltag-04',
    prompt:'Du notierst die neue Reihenfolge für die Fotografin. Welche Aufnahmen sind zuerst dran? Übernimm das zusammengesetzte Wort aus der Nachricht.',
    before:'Die Fotografin soll schon mal mit den',
    after:'anfangen.',
    answers:['Familienbildern'],
    hint:'Achte auf „schon“ und „hinterher“. Nach „mit den“ brauchst du den Dativ Plural.',
    why:'Die Fotos mit den Freunden kommen erst später dran. Die Fotografin kann also schon mit den Familienbildern beginnen.',
  },
  {
    prompt:'Der Nachsendeauftrag kam zu spät. Ergänze das Hilfsverb für die verpasste Möglichkeit im Passiv.',
    before:'Wenn wir den Umzug rechtzeitig gemeldet hätten,',
    after:'die Briefe an die neue Adresse geschickt worden.',
    answers:['wären'],
    hint:'Geh von „Die Briefe sind geschickt worden“ aus und setze das Hilfsverb in den Konjunktiv II.',
    why:'Im Passiv der Vergangenheit wird aus „sind geschickt worden“ hier „wären geschickt worden“. Die Briefe stehen im Plural.',
  },
  {
    prompt:'Du willst die Ursache eines Geräuschs klären. Ergänze die drei fehlenden Wörter der festen Wendung mit „gehen“.',
    before:'Bevor wir eine neue Pumpe bestellen, sollten wir diesem Klopfen',
    after:'gehen.',
    answers:['auf den Grund'],
    hint:'Stell dir vor, du tauchst bis zum Boden eines Sees. Die Wendung enthält eine Präposition, einen Artikel und ein Nomen.',
    why:'„Diesem Klopfen“ steht im Dativ. In der festen Wendung „einer Sache auf den Grund gehen“ bleibt „auf den Grund“ unverändert.',
  },
  {
    audio:'code-08',
    prompt:'Was soll das Team für die Schichtleitung festhalten? Ergänze das Nomen im Plural aus dem Gespräch.',
    before:'Die Kollegin kann weitere Angaben selbst nachsehen. Das Team sammelt zunächst nur die',
    after:'in einer eigenen Liste.',
    answers:['Nummern'],
    hint:'Hör darauf, welche Angaben laut Nachricht völlig ausreichen.',
    why:'Die Nummern kommen auf die Liste. Namen und genaue Beschreibungen kann die Kollegin bei Bedarf selbst im System nachsehen.',
  },
  {
    prompt:'Formuliere „Obwohl die Datei winzig ist, dauert das Hochladen mehrere Minuten“ in zwei Hauptsätzen. Beginne den zweiten mit „trotzdem“ und ergänze auch das Verb.',
    before:'Die Datei ist winzig.',
    after:'das Hochladen mehrere Minuten.',
    answers:['Trotzdem dauert'],
    hint:'Was steht im Hauptsatz direkt hinter dem ersten Satzglied? Das Subjekt „das Hochladen“ folgt erst danach.',
    why:'„Trotzdem“ besetzt die erste Stelle. Direkt danach steht das konjugierte Verb „dauert“. Bei „obwohl“ steht das Verb am Ende des Nebensatzes.',
  },
  {
    prompt:'Du möchtest dich für eine Fortbildung anmelden. Frag mit zwei Wörtern nach dem spätesten Abgabetermin.',
    before:'Könnten Sie mir bitte mitteilen,',
    after:'ich die Unterlagen spätestens einreichen muss?',
    answers:['bis wann'],
    hint:'Verbinde die Präposition für das Ende eines Zeitraums mit dem Fragewort für einen Zeitpunkt.',
    why:'„Bis wann“ fragt nach einer Frist. Im indirekten Fragesatz steht das konjugierte Verb „muss“ am Ende.',
  },
  {
    audio:'azure-07',
    prompt:'Wann könnte die Partnerfirma zur Not noch testen? Übernimm die genaue Zeitangabe aus der Nachricht.',
    before:'Falls es heute zu knapp wird, könnte die Partnerfirma auch',
    after:'testen.',
    answers:['morgen früh'],
    hint:'Unterscheide den Wunschtermin vom Ausweichtermin. Gesucht sind zwei Wörter.',
    why:'Heute Nachmittag wäre der Partnerfirma am liebsten. „Wenn es knapp wird“ leitet den späteren Termin ein, der ihr ebenfalls reicht.',
  },
]
