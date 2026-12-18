import { useStudy } from './store'
import { courses, selectChapter, totals } from './courseLogic'
import type { Track } from './types'

export default function CourseSummary({track}:{track?:Track}){
  const {state}=useStudy()
  const mode=track??state.course?.mode??state.focus
  const next=selectChapter(state,mode)
  const {done,total,weak}=totals(state,mode)
  if(done===total)return <>Alle {total} Übungen bearbeitet{weak?' · '+weak+' zum Wiederholen':''}</>
  return <>Kapitel {courses[mode].indexOf(next)+1} · {next.title}</>
}
