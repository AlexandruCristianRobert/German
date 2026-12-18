import { useId } from 'react'
import { ChevronRight } from 'lucide-react'
import { useStudy } from './store'
import { practiceAgain, type PracticeAgain } from './recommendPractice'
import './strengthen.css'

type Statuses=Map<string,string>

function Suggestions({items,statuses}: {items: PracticeAgain[];statuses?:Statuses}) {
  return <ul>
    {items.map(item => <li key={item.href}>
      <a href={item.href}>
        <div className="strengthen-copy">
          <div><strong>{item.title}</strong><small>{item.evidence}</small>
            {statuses?.has(item.href)&&<small>{statuses.get(item.href)}</small>}
          </div>
          <span>{item.action}</span>
        </div>
        <ChevronRight size={18} aria-hidden="true"/>
      </a>
    </li>)}
  </ul>
}

export function Strengthen({expand = false,statuses}: {expand?: boolean;statuses?:Statuses}) {
  const {state} = useStudy()
  const heading = useId()
  const items = practiceAgain(state)
  if (!items.length) return null
  return <section className="panel strengthen" aria-labelledby={heading}>
    <h2 id={heading}>Gezielt wiederholen</h2>
    <Suggestions items={items.slice(0, 3)} statuses={statuses}/>
    {expand && items.length > 3 && <details>
      <summary>{items.length === 4 ? 'Eine weitere Übung' : (items.length - 3) + ' weitere Übungen'}</summary>
      <Suggestions items={items.slice(3)} statuses={statuses}/>
    </details>}
  </section>
}
