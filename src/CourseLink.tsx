import { lazy, Suspense } from 'react'
import { ChevronRight, Route } from 'lucide-react'
import { useStudy } from './store'
import type { Track } from './types'
import './courseLink.css'

const Summary=lazy(()=>import('./CourseSummary'))
export function CourseLink({track}:{track?:Track}){
  const {state}=useStudy()
  const label=state.course&&(!track||state.course.chapter.startsWith(track+'-'))?'B2-Kurs fortsetzen':'B2-Kurs entdecken'
  const lead='In vier Schritten vom Verstehen zum eigenen Beitrag.'
  return <a className="row course-link" href={track?'#kurs/'+track:'#kurs'}>
    <span className="row"><Route/></span>
    <div className="grow">
      <strong>{label}</strong>
      <p className="muted">{state.course?<Suspense fallback={lead}><Summary track={track}/></Suspense>:lead}</p>
    </div>
    <ChevronRight/>
  </a>
}
