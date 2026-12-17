import { useState } from 'react'
import { ArrowRight, Check, RotateCcw } from 'lucide-react'
import { checkItems, results } from './check'
import { localDay, record } from './learning'
import { findLesson } from './content'
import { useStudy } from './store'
import { LessonLink } from './Courses'
import { Player } from './Media'

export function Checkup(){
  const {state,set}=useStudy()
  const [answers,write]=useState<number[]>(state.check?.answers??[])
  const [selected,select]=useState(-1)
  const {mistakes,areas,score}=results(answers)
  const item=checkItems[answers.length]
  function next(){
    const updated=[...answers,selected]
    if(updated.length===checkItems.length){
      set(s=>({...record(s),check:{answers:updated,day:localDay()}}))
    }
    write(updated)
    select(-1)
    window.scrollTo(0,0)
    document.querySelector<HTMLElement>('main h1')?.focus()
  }
  return <main className="narrow stack">
    <h1 tabIndex={-1}>B2-Kurzcheck</h1>
    <p className="muted">Neun kurze Aufgaben zeigen dir, wo du wieder einsteigen kannst. Für eine offizielle Einstufung reicht dieser Selbstcheck nicht aus.</p>
    {item?<section key={answers.length} className="panel stack">
      <div className="row between"><strong>{item.area}</strong><span>Aufgabe {answers.length+1} von {checkItems.length}</span></div>
      <div className="bar"><span style={{width:answers.length/checkItems.length*100+'%'}}/></div>
      <h2>{item.question}</h2>
      {item.audio&&<Player file={item.audio+'-listening'}/>}
      {item.options.map((choice,i)=><button key={i} className={'choice '+(selected<0?'':i===item.answer?'correct':selected===i?'wrong':'')}
        disabled={selected>=0} onClick={()=>select(i)}><span>{String.fromCharCode(65+i)}</span>{choice}{i===item.answer&&selected>=0&&<Check/>}</button>)}
      {selected>=0&&<>
        <div role="status" className={'feedback '+(selected===item.answer?'good':'review')}>
          <strong>{selected===item.answer?'Richtig!':'Richtig ist „'+item.options[item.answer]+'“'}</strong>
          <p>{item.why}</p>
          {item.audio&&<details><summary>Transkript</summary>{findLesson(item.audio)?.listening}</details>}
        </div>
        <button className="primary" onClick={next}>{answers.length===checkItems.length-1?'Auswertung':'Weiter'}<ArrowRight/></button>
      </>}
    </section>:<>
      <section className="panel stack">
        <h2>{score} von {checkItems.length} richtig</h2>
        {areas.map(({area,ok,total})=><div key={area} className="row"><strong>{area}</strong><div className="bar grow"><span style={{width:ok/total*100+'%'}}/></div>{ok} / {total}</div>)}
        <p>{mistakes.length?'Beginne mit „'+areas[0].area+'“. Die folgenden Übungen passen zu deinen Antworten.':'Alle Aufgaben gelöst. Erkläre als Nächstes eine technische Entscheidung frei auf Deutsch.'}</p>
        <a className="primary" href={mistakes.length?'#drill/'+mistakes.find(q=>q.area===areas[0].area)!.target.join('/'):'#practice/speaking'}>Jetzt üben<ArrowRight/></a>
      </section>
      {!!mistakes.length&&<section className="panel rows"><h2>Deine Empfehlungen</h2>
        {mistakes.map(({target:[id,skill]})=><LessonLink key={id+skill} lesson={findLesson(id)!} skill={skill} repeat/>)}</section>}
      <button className="text-button" onClick={()=>write([])}><RotateCcw/>Check wiederholen</button>
    </>}
  </main>
}
