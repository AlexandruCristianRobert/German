import type { Skill } from './types'

type CheckItem = {
  area:'Grammatik'|'Ausdruck'|'Hörverstehen'
  title:string
  cue:string
  question:string
  options:string[]
  answer:number
  why:string
  target:[string,Skill]
  audio?:string
}
// Version 1 backups store answers by position. Keep the question order and
// the correct option indices stable, including in the paired transfer bank.
export const checkItems: CheckItem[]=[
  {
    area:'Grammatik',
    title:'Relativsätze mit Präpositionen',
    cue:'Auf wen bezieht sich das Relativpronomen? Prüfe die Zahl der Personen und den Fall nach „mit“.',
    question:'Ich kenne die Kollegin, mit ___ du den Fehler besprochen hast.',
    options:['der','die','denen'],answer:0,
    why:'„Mit“ verlangt den Dativ. Das Bezugswort „Kollegin“ ist feminin und steht im Singular.',
    target:['alltag-01','grammar'],
  },
  {
    area:'Ausdruck',
    title:'Höflich widersprechen',
    cue:'Erkenne zuerst einen Vorteil der Wartezeit an. Nenne dann einen Einwand und schlage eine Ergänzung vor.',
    question:'Ein Kollege hat deinen Vorschlag abgelehnt. Wie widersprichst du sachlich und bietest eine Lösung an?',
    options:['Du hast das Problem bestimmt nicht verstanden.','Den Einwand verstehe ich. Könnten wir beide Varianten testen?','Ich richte mich ganz nach dir.'],answer:1,
    why:'Du erkennst den Einwand an und schlägst einen konkreten Vergleich vor. Die dritte Antwort überlässt die Entscheidung ganz dem Kollegen.',
    target:['code-05','speaking'],
  },
  {
    area:'Hörverstehen',audio:'alltag-01',
    title:'Eine Planänderung verstehen',
    cue:'Hör auf die Korrektur des ursprünglichen Plans. Welcher Ort dient zur Orientierung und wo geht es wirklich los?',
    question:'Warum trifft sich die Gruppe an einem anderen Ort?',
    options:['Die Gruppe möchte vor dem Start frühstücken.','Die Bäckerei macht später auf.','Auf dem Weg am Kanal wird gebaut.'],answer:2,
    why:'„Der ganze Weg ist aufgerissen“ deutet auf Bauarbeiten hin. Die Bäckerei dient nur der Orientierung.',
    target:['alltag-01','listening'],
  },
  {
    area:'Grammatik',
    title:'Verpasste Möglichkeiten',
    cue:'Was hätte das Team prüfen müssen? Bilde den Bedingungssatz und sprich ihn danach noch einmal ohne „wenn“.',
    question:'Welche Aussage drückt eine nicht erfüllte Bedingung in der Vergangenheit aus?',
    options:['Wenn wir früher testen, sparen wir Zeit.','Hätten wir früher getestet, wäre der Fehler aufgefallen.','Als wir früher testeten, fiel der Fehler auf.'],answer:1,
    why:'Der Konjunktiv II der Vergangenheit verbindet „hätten“ oder „wären“ mit dem Partizip II. Hier ist die Chance bereits verpasst.',
    target:['code-06','grammar'],
  },
  {
    area:'Ausdruck',
    title:'Eine Ursache ergründen',
    cue:'Erkläre mit „auf den Grund gehen“, wozu der Vergleich mit schnelleren Buchungen dienen soll.',
    question:'Der Test schlägt nur gelegentlich fehl. Wir müssen dem Problem noch ___.',
    options:['auf den Grund gehen','in Kauf nehmen','zur Verfügung stehen'],answer:0,
    why:'Wer einem Problem auf den Grund geht, sucht nach der Ursache. „Dem Problem“ steht im Dativ. Wer einen Nachteil in Kauf nimmt, akzeptiert ihn.',
    target:['azure-15','writing'],
  },
  {
    area:'Hörverstehen',audio:'code-01',
    title:'Aufgaben auseinanderhalten',
    cue:'Achte auf „du“, „selbst“ und „zusammen“. Welche Aufgabe ist nur für dich bestimmt?',
    question:'Was wollen die beiden noch gemeinsam ausprobieren?',
    options:['Sie wollen die Lieferadresse ändern.','Sie wollen einen Rabatt einlösen.','Sie wollen ohne Preisangabe bestellen.'],answer:2,
    why:'Das Wort „zusammen“ bezieht sich auf das Durchspielen einer Bestellung ohne Preisangabe.',
    target:['code-01','listening'],
  },
  {
    area:'Grammatik',
    title:'Einen Gegensatz ausdrücken',
    cue:'Verbinde die beiden Beobachtungen. Formuliere den Gegensatz danach in zwei Hauptsätzen mit „trotzdem“.',
    question:'Die Änderung ist klein. ___ müssen wir die ganze Anwendung testen.',
    options:['Obwohl','Trotzdem','Damit'],answer:1,
    why:'„Trotzdem“ steht hier an der ersten Stelle im Hauptsatz, direkt vor dem konjugierten Verb „müssen“. „Obwohl“ würde einen Nebensatz einleiten.',
    target:['azure-14','grammar'],
  },
  {
    area:'Ausdruck',
    title:'Nach einer Frist fragen',
    cue:'Frag den Händler auch, bis wann du die schriftliche Bestätigung zur Rechnung erhältst. Bleib beim höflichen „Sie“.',
    question:'Du hast bereits zweimal wegen einer falschen Rechnung geschrieben. Bitte höflich um eine verbindliche Frist.',
    options:['Wann passiert hier endlich etwas?','Ich hätte die Rechnung gern irgendwann richtig.','Könnten Sie mir bitte mitteilen, bis wann ich die Korrektur erhalte?'],answer:2,
    why:'Mit „bis wann“ bittest du klar um eine Frist. Die Form „Könnten Sie“ hält den Ton höflich.',
    target:['alltag-02','writing'],
  },
  {
    area:'Hörverstehen',audio:'azure-01',
    title:'Prioritäten heraushören',
    cue:'Was kann bis morgen warten? Achte darauf, was Lea heute erledigen und was sie direkt danach tun soll.',
    question:'Welche Aufgabe ist weniger dringend?',
    options:['Die Anleitung verschieben.','Den Pfad zur Bibliothek ergänzen.','Die neue Regel überprüfen.'],answer:0,
    why:'Nur das Verschieben der Anleitung hat bis morgen Zeit. Lea soll den Pfad heute ergänzen, damit ihr Kollege die neue Regel testen kann.',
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
