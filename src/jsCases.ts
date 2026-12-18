import { jsLimits, type JsCase, type JsRun, type JsValue } from './jsTypes'

function supported(value:unknown,level=0):value is JsValue{
  if(level>10)return false
  if(typeof value==='number')return Number.isFinite(value)
  if(value===null||typeof value!=='object')return true
  return Object.values(value).every(item=>supported(item,level+1))
}

export type Trial={input:JsValue;prediction?:string}
export function parseTrial(raw:string,prediction:string):Trial|string{
  if(!raw.trim())return 'Gib ein Beispiel im JSON-Format ein.'
  if(raw.length>jsLimits.input||prediction.length>jsLimits.output)return 'Kürze dein Beispiel.'
  let input:unknown
  try{input=JSON.parse(raw)}catch{return 'Prüfe die Eingabe. JSON braucht doppelte Anführungszeichen um Texte und Feldnamen.'}
  if(!supported(input))return 'Nutze endliche Zahlen und höchstens zehn verschachtelte Ebenen.'
  if(JSON.stringify(input).length>jsLimits.input)return 'Die Eingabe ist nach dem Ausschreiben der Zahlen zu lang.'
  if(!prediction.trim())return {input}
  let guess:unknown
  try{guess=JSON.parse(prediction)}catch{return 'Prüfe deine Vorhersage. Gib den erwarteten Wert als JSON ein.'}
  const simple=(v:unknown)=>v===null||typeof v!=='object'
  if(!supported(guess)||!(Array.isArray(guess)?guess.every(simple):simple(guess))){
    return 'Erlaubt sind Zahlen, Texte, true, false, null oder eine flache Liste dieser Werte.'
  }
  const value=JSON.stringify(guess)
  if(value.length>jsLimits.output)return 'Die Vorhersage ist nach dem Ausschreiben der Zahlen zu lang.'
  return {input,prediction:value}
}

export function matches(run:JsRun,expected:JsCase['expected']){
  return !run.error&&run.output===JSON.stringify(expected)
}

export function passedCases(cases:JsCase[],runs:JsRun[]){
  return cases.length>0&&runs.length===cases.length&&cases.every((item,i)=>matches(runs[i],item.expected))
}

export function difference(run:JsRun,expected:JsCase['expected']){
  if(run.error||run.output===undefined)return run.error??'Kein Ergebnis.'
  if(matches(run,expected))return ''
  const value=JSON.parse(run.output)
  if(value===null||expected===null)return 'Wann soll die Funktion null zurückgeben?'
  if(Array.isArray(value)&&Array.isArray(expected)){
    if(value.length!==expected.length)return 'Prüfe die Anzahl der Elemente.'
    const index=expected.findIndex((v,i)=>v!==value[i])
    return 'Die erste Abweichung steht an Position '+(index+1)+'.'
  }
  if(typeof value!==typeof expected)return 'Prüfe den Datentyp. Text steht in Anführungszeichen.'
  if(typeof value==='string')return 'Vergleiche Schreibweise, Leerzeichen und Großbuchstaben.'
  if(typeof value==='boolean')return 'Welche Bedingung muss bei dieser Eingabe erfüllt sein?'
  return 'Gehe die Rechnung für diesen Fall Schritt für Schritt durch.'
}

export function diagnostic(runs:JsRun[],source:string){
  const first=runs.find(r=>r.error)?.error
  if(!first)return
  const line=Number(first.match(/\bZeile (\d+)/u)?.[1])
  return {message:first,line:line>0&&line<=source.split('\n').length?line:undefined}
}
