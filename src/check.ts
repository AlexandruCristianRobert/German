import type { Skill } from './types'

type CheckItem = {
  area:'Grammatik'|'Ausdruck'|'Hörverstehen'
  question:string
  options:string[]
  answer:number
  why:string
  target:[string,Skill]
  audio?:string
}
export const checkItems: CheckItem[]=[
  {
    area:'Grammatik',
    question:'Ich kenne die Kollegin, mit ___ du den Fehler besprochen hast.',
    options:['der','die','denen'],answer:0,
    why:'„Mit“ verlangt den Dativ. Das Bezugswort „Kollegin“ ist feminin und steht im Singular.',
    target:['alltag-01','grammar'],
  },
  {
    area:'Ausdruck',
    question:'Ein Kollege hat deinen Vorschlag abgelehnt. Wie widersprichst du sachlich und bietest eine Lösung an?',
    options:['Du hast das Problem bestimmt nicht verstanden.','Den Einwand verstehe ich. Könnten wir beide Varianten testen?','Ich richte mich ganz nach dir.'],answer:1,
    why:'Du erkennst den Einwand an und schlägst einen konkreten Vergleich vor. Die dritte Antwort überlässt die Entscheidung ganz dem Kollegen.',
    target:['code-01','writing'],
  },
  {
    area:'Hörverstehen',audio:'alltag-01',
    question:'Warum trifft sich die Gruppe an einem anderen Ort?',
    options:['Die Gruppe möchte vor dem Start frühstücken.','Die Bäckerei macht später auf.','Auf dem Weg am Kanal wird gebaut.'],answer:2,
    why:'„Der ganze Weg ist aufgerissen“ deutet auf Bauarbeiten hin. Die Bäckerei dient nur der Orientierung.',
    target:['alltag-01','listening'],
  },
  {
    area:'Grammatik',
    question:'Welche Aussage drückt eine nicht erfüllte Bedingung in der Vergangenheit aus?',
    options:['Wenn wir früher testen, sparen wir Zeit.','Hätten wir früher getestet, wäre der Fehler aufgefallen.','Als wir früher testeten, fiel der Fehler auf.'],answer:1,
    why:'Der Konjunktiv II der Vergangenheit verbindet „hätten“ oder „wären“ mit dem Partizip II. Hier ist die Chance bereits verpasst.',
    target:['code-01','grammar'],
  },
  {
    area:'Ausdruck',
    question:'Der Test schlägt nur gelegentlich fehl. Wir müssen der Ursache noch ___.',
    options:['auf den Grund gehen','in Kauf nehmen','zur Verfügung stehen'],answer:0,
    why:'„Einer Sache auf den Grund gehen“ bedeutet, sie gründlich zu untersuchen. „Etwas in Kauf nehmen“ bedeutet, einen Nachteil hinzunehmen.',
    target:['code-01','speaking'],
  },
  {
    area:'Hörverstehen',audio:'code-01',
    question:'Was wollen die beiden noch gemeinsam ausprobieren?',
    options:['Sie wollen die Lieferadresse ändern.','Sie wollen einen Rabatt einlösen.','Sie wollen ohne Preisangabe bestellen.'],answer:2,
    why:'Das Wort „zusammen“ bezieht sich auf das Durchspielen einer Bestellung ohne Preisangabe.',
    target:['code-01','listening'],
  },
  {
    area:'Grammatik',
    question:'Die Änderung ist klein. ___ müssen wir die ganze Anwendung testen.',
    options:['Obwohl','Trotzdem','Damit'],answer:1,
    why:'„Trotzdem“ steht hier an der ersten Stelle im Hauptsatz, direkt vor dem konjugierten Verb „müssen“. „Obwohl“ würde einen Nebensatz einleiten.',
    target:['code-02','grammar'],
  },
  {
    area:'Ausdruck',
    question:'Du hast bereits zweimal wegen einer falschen Rechnung geschrieben. Bitte höflich um eine verbindliche Frist.',
    options:['Wann passiert hier endlich etwas?','Ich hätte die Rechnung gern irgendwann richtig.','Könnten Sie mir bitte mitteilen, bis wann ich die Korrektur erhalte?'],answer:2,
    why:'Mit „bis wann“ bittest du klar um eine Frist. Die Form „Könnten Sie“ hält den Ton höflich.',
    target:['alltag-02','writing'],
  },
  {
    area:'Hörverstehen',audio:'azure-01',
    question:'Welche Aufgabe ist weniger dringend?',
    options:['Die Anleitung verschieben.','Den Pfad zur Bibliothek ergänzen.','Die neue Regel überprüfen.'],answer:0,
    why:'Der Sprecher verschiebt die Anleitung ausdrücklich auf morgen. Mit „wichtiger wäre mir“ lenkt er die Aufmerksamkeit auf den Pfad.',
    target:['azure-01','listening'],
  },
]

export function results(answers:number[]){
  const mistakes=checkItems.filter((q,i)=>q.answer!==answers[i])
  const areas=Array.from(new Set(checkItems.map(q=>q.area))).map(area=>({
    area, ok:checkItems.filter((q,i)=>q.area===area&&q.answer===answers[i]).length,
    total:checkItems.filter(q=>q.area===area).length,
  })).sort((a,b)=>a.ok/a.total-b.ok/b.total)
  return {mistakes,areas,score:checkItems.length-mistakes.length}
}
